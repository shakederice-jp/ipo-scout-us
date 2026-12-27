export const maxDuration = 300;
import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@supabase/supabase-js";
import { notifyAdmin } from "@/lib/notify-admin";

// 2026/12/27新設: 米国IPO銘柄が「楽天証券」「SBI証券」で売買できるか(取扱いあり)を、AIのWeb検索で調べて自動で付ける。
//   背景: 米国IPOは件数が多く、日本の投資家が買えない銘柄まで分析すると手間が大きい。
//         管理画面の一覧に「楽天」「SBI」の印を出して、買える銘柄から先に分析できるようにするため。
//   調べ方: 楽天証券・SBI証券の公式サイトと、複数のIPO情報サイトを検索の対象にする(下の SEARCH_DOMAINS)。
//   付ける条件(嘘の表示を防ぐため厳しくしている):
//     ・公式サイト(楽天証券=rakuten-sec.co.jp / SBI証券=sbisec.co.jp)に、その銘柄の取扱いが載っていた場合
//     ・または、公式以外の2つ以上の別サイトが、どちらもその銘柄の取扱いを載せていた場合
//     どちらの場合も、AIが答えたURLが「実際に検索結果に出てきたURL」であることを確かめる(作り話のURLを防ぐ)。
//     1つの非公式サイトだけの情報は、付けずに管理者へのメールで「候補」として知らせる。
//   付けるだけで、外すことはしない(誤って消さないため)。
//   既に付いている会社はその会社の分を飛ばす。調べた日・根拠のURLは jp_brokers_evidence 列に残す(列がなくても動く)。
// 動作確認: 管理画面にログインしたまま /ipo-us/api/cron/jp-brokers-scan?dry=1 を開くと、何も書き込まずに結果だけ見られる。
//   ?limit=N で1回に調べる会社数を変えられる(標準は6社)。?force=1 で最近調べた会社も調べ直す。

const MODEL = "claude-haiku-4-5";
const PER_RUN = 6;
const CONCURRENCY = 3;
const RECHECK_DAYS = 7;

const OFFICIAL: Record<"rakuten" | "sbi", RegExp> = {
  rakuten: /(^|\.)rakuten-sec\.co\.jp$/i,
  sbi: /(^|\.)sbisec\.co\.jp$/i,
};
// 検索の対象にするサイト(公式 + 複数のIPO情報サイト)
const SEARCH_DOMAINS = [
  "rakuten-sec.co.jp", "sbisec.co.jp",
  "ipokiso.com", "ipokabu.net", "kabukiso.com", "minkabu.jp", "kabutan.jp", "diamond.jp", "prtimes.jp",
];

const getSupabase = () => createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

type BrokerKey = "rakuten" | "sbi";
type Verdict = { status: "yes" | "no" | "unknown"; sources: { url: string; quote?: string }[] };

function hostOf(url: string): string {
  try { return new URL(url).hostname.toLowerCase(); } catch { return ""; }
}
function baseDomain(host: string): string {
  const p = host.split(".");
  return p.slice(-2).join(".");
}

async function askOne(anthropic: Anthropic, c: any): Promise<{ verdicts: Record<BrokerKey, Verdict>; seen: Set<string> }> {
  const seen = new Set<string>();
  const res = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 2500,
    tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 6, allowed_domains: SEARCH_DOMAINS } as any],
    messages: [{
      role: "user",
      content:
`米国IPO銘柄「${c.name}」(ティッカー: ${c.ticker ?? "未定"}、${c.exchange ?? ""})が、日本の「楽天証券」「SBI証券」で取り扱われているかを調べてください。
「取扱いあり」とは、その証券会社で上場後に売買できる、または上場前に購入申込(ブックビルディング・抽選)ができることです。
楽天証券・SBI証券の公式サイトのお知らせ(米国株式の新規取扱銘柄、米国IPOの取扱い)を最優先で探し、次に複数のIPO情報サイトで確かめてください。
【厳守】
・その会社名またはティッカーが、その証券会社の取扱いとして明記されたページを見つけたときだけ "yes" にしてください。
・見つからない、または古い・あいまいなときは "unknown" にしてください。推測では絶対に "yes" にしないでください。
・"no" は、その証券会社が取り扱わないと明記したページがあるときだけです。
・sources には、根拠にした検索結果のURLだけを入れてください(URLを作らない)。quote は、そのページにある該当部分の短い引用です。
最後に、次のJSONだけを出力してください(前後に文章を付けない)。
{"rakuten":{"status":"yes|no|unknown","sources":[{"url":"","quote":""}]},"sbi":{"status":"yes|no|unknown","sources":[{"url":"","quote":""}]}}`
    }],
  });

  let text = "";
  for (const b of res.content as any[]) {
    if (b.type === "text") {
      text += b.text + "\n";
      for (const cit of b.citations ?? []) if (cit?.url) seen.add(cit.url);
    }
    if (b.type === "web_search_tool_result" && Array.isArray(b.content)) {
      for (const r of b.content) if (r?.url) seen.add(r.url);
    }
  }
  const m = text.match(/\{[\s\S]*\}\s*$/) ?? text.match(/\{[\s\S]*\}/);
  const empty: Verdict = { status: "unknown", sources: [] };
  let parsed: any = {};
  try { parsed = m ? JSON.parse(m[0]) : {}; } catch { parsed = {}; }
  const norm = (v: any): Verdict => ({
    status: v?.status === "yes" || v?.status === "no" ? v.status : "unknown",
    sources: Array.isArray(v?.sources) ? v.sources.filter((s: any) => typeof s?.url === "string").slice(0, 4) : [],
  });
  return { verdicts: { rakuten: parsed?.rakuten ? norm(parsed.rakuten) : empty, sbi: parsed?.sbi ? norm(parsed.sbi) : empty }, seen };
}

// 付けてよいか判定する。 official=公式サイトの根拠 / multi=公式以外の2サイト以上の根拠 / candidate=1サイトだけ(付けない)
function judge(broker: BrokerKey, v: Verdict, seen: Set<string>): { result: "official" | "multi" | "candidate" | "none"; urls: string[] } {
  if (v.status !== "yes") return { result: "none", urls: [] };
  const real = v.sources.filter(s => seen.has(s.url));
  const official = real.filter(s => OFFICIAL[broker].test(hostOf(s.url)));
  if (official.length > 0) return { result: "official", urls: official.map(s => s.url) };
  const others = real.filter(s => !/(^|\.)(rakuten-sec|sbisec)\.co\.jp$/i.test(hostOf(s.url)));
  const domains = new Set(others.map(s => baseDomain(hostOf(s.url))));
  if (domains.size >= 2) return { result: "multi", urls: others.map(s => s.url) };
  if (others.length > 0) return { result: "candidate", urls: others.map(s => s.url) };
  return { result: "none", urls: [] };
}

export async function GET(req: NextRequest) {
  const dry = req.nextUrl.searchParams.get("dry") === "1";
  const force = req.nextUrl.searchParams.get("force") === "1";
  const limit = Math.max(1, Math.min(20, Number(req.nextUrl.searchParams.get("limit")) || PER_RUN));

  const supabase = getSupabase();
  // jp_brokers_evidence 列がまだ無くても動くようにする
  let rows: any[] | null = null;
  let hasEvidenceCol = true;
  {
    const r1 = await supabase.from("ipo_companies")
      .select("id, name, ticker, exchange, listing_date, sec_stage, jp_brokers, jp_brokers_evidence");
    if (r1.error) {
      hasEvidenceCol = false;
      const r2 = await supabase.from("ipo_companies").select("id, name, ticker, exchange, listing_date, sec_stage, jp_brokers");
      if (r2.error) return NextResponse.json({ error: r2.error.message }, { status: 500 });
      rows = r2.data as any[];
    } else rows = r1.data as any[];
  }

  const today = new Date().toISOString().slice(0, 10);
  const sixtyAgo = new Date(Date.now() - 60 * 86400000).toISOString().slice(0, 10);
  const recheckBefore = Date.now() - RECHECK_DAYS * 86400000;

  // 対象: 撤回以外で、これから上場する銘柄・最近60日以内に上場した銘柄・上場日未定の銘柄。楽天・SBIの両方がすでに付いている会社は飛ばす
  const candidates = (rows ?? []).filter(c => {
    if (c.sec_stage === "withdrawn") return false;
    const d = c.listing_date ? String(c.listing_date).slice(0, 10) : "";
    if (d && d < sixtyAgo) return false;
    const have: string[] = Array.isArray(c.jp_brokers) ? c.jp_brokers : [];
    if (have.includes("rakuten") && have.includes("sbi")) return false;
    const checked = c.jp_brokers_evidence?.checked_at ? new Date(c.jp_brokers_evidence.checked_at).getTime() : 0;
    if (!force && checked > recheckBefore) return false;
    return true;
  });
  // 優先順: これから上場(日付が近い順) → 上場日未定 → 最近上場
  const rank = (c: any) => {
    const d = c.listing_date ? String(c.listing_date).slice(0, 10) : "";
    if (d && d >= today) return [0, d];
    if (!d) return [1, ""];
    return [2, d];
  };
  candidates.sort((a, b) => {
    const [ra, da] = rank(a) as [number, string];
    const [rb, db] = rank(b) as [number, string];
    return ra - rb || da.localeCompare(db);
  });
  // 列がない(調べた日を残せない)場合は、毎回同じ銘柄にならないよう、日ごとに開始位置をずらす
  const start = hasEvidenceCol || candidates.length === 0 ? 0 : (Math.floor(Date.now() / 86400000) * limit) % candidates.length;
  const targets = [...candidates.slice(start), ...candidates.slice(0, start)].slice(0, limit);

  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });
  const report: any[] = [];
  const applied: string[] = [];
  const candidatesMail: string[] = [];
  const errors: string[] = [];

  let next = 0;
  const worker = async () => {
    while (true) {
      const i = next++;
      if (i >= targets.length) return;
      const c = targets[i];
      try {
        const { verdicts, seen } = await askOne(anthropic, c);
        const have: string[] = Array.isArray(c.jp_brokers) ? [...c.jp_brokers] : [];
        const evidence: any = { ...(c.jp_brokers_evidence ?? {}), checked_at: new Date().toISOString() };
        const line: any = { name: c.name, ticker: c.ticker };
        for (const b of ["rakuten", "sbi"] as BrokerKey[]) {
          const j = judge(b, verdicts[b], seen);
          line[b] = j.result;
          if ((j.result === "official" || j.result === "multi") && !have.includes(b)) {
            have.push(b);
            evidence[b] = { type: j.result, urls: j.urls.slice(0, 3), at: new Date().toISOString() };
            applied.push(`${c.name}(${c.ticker ?? "-"}) → ${b === "rakuten" ? "楽天証券" : "SBI証券"}(${j.result === "official" ? "公式サイト" : "複数のIPOサイト"}: ${j.urls[0]})`);
          } else if (j.result === "candidate") {
            candidatesMail.push(`${c.name}(${c.ticker ?? "-"}) ${b === "rakuten" ? "楽天証券" : "SBI証券"}の候補: ${j.urls[0]}`);
          }
        }
        report.push(line);
        if (!dry) {
          const patch: any = { jp_brokers: have };
          if (hasEvidenceCol) patch.jp_brokers_evidence = evidence;
          const { error } = await supabase.from("ipo_companies").update(patch).eq("id", c.id);
          if (error) errors.push(`${c.name}: ${error.message}`);
        }
      } catch (e: any) {
        errors.push(`${c.name}: ${e?.message ?? e}`);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, targets.length) }, worker));

  if (!dry) {
    if (applied.length > 0) await notifyAdmin("「楽天・SBIで取扱いあり」を自動で付けました", applied.join("\n"), "info");
    if (candidatesMail.length > 0) await notifyAdmin("楽天・SBIの取扱い候補(1つのサイトだけの情報のため、印は付けていません)", candidatesMail.join("\n"), "info");
    if (errors.length > 0 && errors.length >= targets.length && targets.length > 0) {
      await notifyAdmin("楽天・SBIの取扱い確認が失敗しました", errors.join("\n"), "warn");
    }
  }

  return NextResponse.json({
    dry, checked: targets.length, remaining: Math.max(0, candidates.length - targets.length),
    has_evidence_column: hasEvidenceCol, applied, candidates: candidatesMail, errors, report,
  });
}
