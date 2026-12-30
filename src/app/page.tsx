import type { Metadata } from "next";
import CalendarClient from "@/components/CalendarClient";
import { getPublicCompanies } from "@/lib/get-companies";
import { CheckoutButton } from "@/components/CheckoutButton";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Zap, Crown, AlertCircle, User } from "lucide-react";
import { jpyMonth } from "@/lib/pricing";
import { isAnthropicCompany } from "@/lib/public-free";
import { ANTHROPIC_SLUG } from "@/lib/anthropic-seo";
import { SHOWCASE_MODE } from "@/lib/showcase";


// 姉妹サイト(2026/11/19新設): 大手町調査室九課の全サイトへの相互リンク。
const SISTER_SITES: [string, string][] = [
  ["IPO分析アプリ(日本版)", "https://finance-tower.com/ipo-jp"],
  ["IPO投資の教科書", "https://finance-tower.com/learn"],
  ["会員登録ガイド", "https://finance-tower.com/guide"],
  ["中学生・高校生のためのお金の流れ入門", "https://finance-tower.com/money-flow"],
  ["大学生向け 人生設計・マネープラン入門", "https://finance-tower.com/students"],
  ["宇宙ビジネスの基礎知識", "https://finance-tower.com/space"],
  ["未来の電力ビジネスの基礎知識", "https://finance-tower.com/power"],
  ["メモレバ(AIダイエット手帳)", "https://finance-tower.com/diet"],
  ["大手町調査室九課", "https://finance-tower.com"],
];


export const metadata: Metadata = {
  title: { absolute: "米国IPO企業情報AI分析レポート｜大手町調査室九課" },
  description: "米国IPOの上場スケジュールと、目論見書(S-1)のAI分析を日本語で。上場日・公募価格・ロックアップ解除日・日本からの買い方を銘柄ごとに掲載。大手町調査室九課が運営。",
  openGraph: {
    title: "米国IPO企業情報AI分析レポート｜大手町調査室九課",
    description: "米国IPOの上場スケジュールと目論見書のAI分析を日本語で。上場日・公募価格・ロックアップ解除日・買い方を銘柄ごとに掲載。",
    url: "https://finance-tower.com/ipo-us",
    siteName: "大手町調査室九課",
    locale: "ja_JP",
    type: "website",
    images: [{ url: "https://finance-tower.com/ipo-us/ogp.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "米国IPO企業情報AI分析レポート｜大手町調査室九課",
    description: "米国IPOの上場スケジュールと目論見書のAI分析を日本語で。上場日・公募価格・ロックアップ解除日・買い方を銘柄ごとに掲載。",
    images: ["https://finance-tower.com/ipo-us/ogp.png"],
  },
  alternates: { canonical: "https://finance-tower.com/ipo-us" },
};

// 2026/12/27新設(サイト分析の改善): 検索エンジン・AI向けの構造化データ(FAQPage・WebSite・Organization)。
// アクセス解析で米国版のトップに構造化データが無かったため追加した。画面に出す「よくある質問」と
// 同じ内容を使うので、見た目と構造化データは必ず一致する(Googleのガイドラインに沿うため)。
const TOP_FAQ: { q: string; a: string }[] = [
  { q: "米国IPOとは何ですか？", a: "米国の証券取引所（NYSEやNasdaq）に、企業が新しく株式を上場することです。上場にあたって、企業は株式の一部を投資家に売り出します。" },
  { q: "目論見書（S-1）とは何ですか？", a: "米国で上場する企業が、SEC（米国証券取引委員会）に提出する書類です。事業内容や財務の状況、リスクなどが書かれていて、SECの電子開示システム「EDGAR」で誰でも読めます。外国の企業の場合は、F-1という書類になります。" },
  { q: "日本から米国IPOに参加できますか？", a: "取扱いのある証券会社は限られています。取扱いの有無や条件は銘柄ごとに異なるため、最新の状況は各証券会社の公式ページでご確認ください。" },
  { q: "ロックアップとは何ですか？", a: "上場後の一定期間に、大株主などが保有する株式を売れないようにする取り決めです。期間が終わると売却できるようになり、株価が動く場合があります。" },
  { q: "このサイトの分析は投資助言ですか？", a: "いいえ。目論見書をAIが要約・整理した判断材料の提供です。投資勧誘ではありません。最終的な投資判断は、ご自身の責任でお願いします。" },
];

const TOP_JSON_LD = [
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "大手町調査室九課",
    "url": "https://finance-tower.com",
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "米国IPO企業情報AI分析レポート",
    "url": "https://finance-tower.com/ipo-us",
    "inLanguage": "ja",
    "publisher": { "@type": "Organization", "name": "大手町調査室九課", "url": "https://finance-tower.com" },
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": TOP_FAQ.map((f) => ({ "@type": "Question", "name": f.q, "acceptedAnswer": { "@type": "Answer", "text": f.a } })),
  },
];

const cardStyle: React.CSSProperties = {
  backgroundColor: "white",
  borderRadius: 16,
  border: "1px solid #C7D3E3",
  overflow: "hidden",
};

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>;
}) {
  const params = await searchParams;
  const supabase = createSupabaseServerClient();
  const { data: { session } } = supabase
    ? await supabase.auth.getSession()
    : { data: { session: null } };
  const userId = session?.user?.id ?? null;
  // 銘柄一覧は、サーバー側で取得して最初のHTMLに入れる(失敗したときは、ブラウザ側で取得する従来の動きに戻る)
  let initialCompanies: any[] | undefined;
  try { initialCompanies = await getPublicCompanies(); } catch { initialCompanies = undefined; }

  return (
    <div style={{ backgroundColor:"#F5F4EF", minHeight:"100vh", fontFamily:"'Noto Sans JP','Hiragino Kaku Gothic ProN',sans-serif" }}>
      {TOP_JSON_LD.map((j, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(j) }} />)}

<style>{`
        @media (max-width: 700px) {
          .top-sidebar { flex: 1 1 100% !important; min-width: 0 !important; max-width: 100% !important; }
        }
      `}</style>

      {/* 決済結果バナー */}
      {!SHOWCASE_MODE && params.checkout === "success" && (
        <div style={{ margin:"12px 16px 0", borderRadius:12, padding:"10px 16px", display:"flex", alignItems:"center", gap:8, backgroundColor:"#dcfce7", border:"1px solid #bbf7d0" }}>
          <span style={{ fontSize:16 }}>🎉</span>
          <p style={{ fontSize:13, fontWeight:700, color:"#15803d", margin:0 }}>お支払いが完了しました。プレミアムプランへようこそ！</p>
        </div>
      )}
      {!SHOWCASE_MODE && params.checkout === "cancel" && (
        <div style={{ margin:"12px 16px 0", borderRadius:12, padding:"10px 16px", display:"flex", alignItems:"center", gap:8, backgroundColor:"#fffbeb", border:"1px solid #fde68a" }}>
          <AlertCircle size={14} color="#d97706" />
          <p style={{ fontSize:13, color:"#92400e", margin:0 }}>決済はキャンセルされました。</p>
        </div>
      )}


      {/* 2026/10追加: サイトの仕組みを伝えるリード文(誇大にならないよう、事実の説明にとどめる) */}
      <div style={{ maxWidth:1200, margin:"0 auto", padding:"16px 16px 0" }}>
        <div style={{ background:"linear-gradient(135deg, #0F1F36 0%, #1E3A66 100%)", borderRadius:16, padding:"22px 22px 18px" }}>
          <div style={{ fontSize:11, fontWeight:700, color:"#C7D3E3", letterSpacing:"0.08em", marginBottom:8 }}>このサイトの仕組み</div>
          <h1 style={{ fontSize:"clamp(17px, 3.2vw, 22px)", fontWeight:900, color:"#ffffff", lineHeight:1.5, margin:"0 0 10px" }}>
            米国IPOの目論見書を、AIが日本語で読み解きます
          </h1>
          <p style={{ fontSize:13, color:"rgba(255,255,255,0.85)", lineHeight:1.9, margin:"0 0 14px", maxWidth:820 }}>
            米国のIPOでは、日本の目論見書にあたる書類（S-1／F-1）が公開されます。公開される場所は、SEC（米国証券取引委員会）の電子開示システム「EDGAR」です。
            当サイトでは、この英語の書類をAIが読み込みます。そしてIPOの判断材料になる部分だけを要約し、日本語でお届けします。
            銘柄ごとに、上場日・公募価格・ロックアップ（売却制限）の解除日・日本からの買い方を確認できます。
          </p>
          <p style={{ fontSize:11.5, color:"#C7D3E3", lineHeight:1.8, margin:0 }}>
            ※ 要約・翻訳はAIによる自動生成です。投資勧誘ではありません。投資判断の前には、EDGARの原文もあわせてご確認ください。
            <a href="/ipo-us/guide" style={{ color:"#ffffff", marginLeft:10, textDecoration:"underline" }}>このサイトの使い方</a>
            <a href="/ipo-us/schedule" style={{ color:"#ffffff", marginLeft:10, textDecoration:"underline" }}>上場スケジュール一覧</a>
          </p>
        </div>
      </div>

      {/* メインレイアウト */}
      <div style={{ maxWidth:1200, margin:"0 auto", padding:"16px 16px 40px", display:"flex", flexWrap:"wrap", gap:16, alignItems:"flex-start" }}>

        {/* 左：カレンダー＋IPO一覧 */}
        <div style={{ flex:"1 1 560px", minWidth:0 }}>
          {/* 上場スケジュール(月ごとの一覧表)への目立つリンク */}
          <a href="/ipo-us/schedule" style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:10, padding:"12px 16px", marginBottom:12, borderRadius:14, backgroundColor:"#1E3A66", textDecoration:"none", boxShadow:"0 2px 8px rgba(30,58,102,0.25)" }}>
            <span style={{ display:"flex", alignItems:"center", gap:10, minWidth:0 }}>
              <span style={{ fontSize:20 }}>📋</span>
              <span style={{ display:"flex", flexDirection:"column", minWidth:0 }}>
                <span style={{ fontSize:14, fontWeight:900, color:"#ffffff", lineHeight:1.4 }}>上場スケジュールを一覧表で見る</span>
                <span style={{ fontSize:11, color:"#C7D3E3", lineHeight:1.5 }}>上場日・公募価格・ロックアップ解除日を月ごとに</span>
              </span>
            </span>
            <span style={{ fontSize:16, fontWeight:900, color:"#ffffff", flexShrink:0 }}>→</span>
          </a>
          {/* 注目銘柄: Anthropic(全員に無料で公開)。登録されているときだけ表示する */}
          {(initialCompanies ?? []).some((c: any) => isAnthropicCompany(c)) && (
            <a href={`/ipo-us/analysis/${ANTHROPIC_SLUG}`} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:10, padding:"12px 16px", marginBottom:12, borderRadius:14, backgroundColor:"#fffbeb", border:"1.5px solid #f59e0b", textDecoration:"none" }}>
              <span style={{ display:"flex", flexDirection:"column", minWidth:0 }}>
                <span style={{ fontSize:14, fontWeight:900, color:"#0F1F36", lineHeight:1.4 }}>🌟 注目：Anthropic（アンソロピック）のIPO</span>
                <span style={{ fontSize:11, color:"#92400e", lineHeight:1.5 }}>上場日・価格帯・ロックアップ・日本からの買い方。{SHOWCASE_MODE ? "どなたでもお読みいただけます" : "どなたでも無料で読めます"}</span>
              </span>
              <span style={{ fontSize:16, fontWeight:900, color:"#92400e", flexShrink:0 }}>→</span>
            </a>
          )}
          <CalendarClient initialCompanies={initialCompanies} />
        </div>

        {/* 右：サイドバー */}
        <aside className="top-sidebar" style={{ flex:"0 0 300px", minWidth:280, display:"flex", flexDirection:"column", gap:12 }}>

          {/* 料金プランページへのリンク */}
          {!SHOWCASE_MODE && (
<a href="/ipo-us/plans" style={{ ...cardStyle, display:"flex", alignItems:"center", justifyContent:"space-between", padding:"12px 16px", backgroundColor:"#E8EDF5", textDecoration:"none", border:"1.5px solid #1E3A66" }}>
            <div>
              <div style={{ fontSize:12, fontWeight:900, color:"#0F1F36" }}>📋 料金プランを見る</div>
              <div style={{ fontSize:10, color:"#3D5A85", marginTop:2 }}>無料〜{jpyMonth("plan_c")}・有料3プラン比較</div>
            </div>
            <span style={{ fontSize:16, color:"#1E3A66" }}>→</span>
          </a>
)}

          {/* 2026/10/31追加(米国版の紹介制度): 紹介プログラムがマイページの奥にしかなく気づかれにくいため、トップページからも露出させる。 */}
          {!SHOWCASE_MODE && (
<a href="/ipo-us/mypage" style={{ ...cardStyle, display:"flex", alignItems:"center", justifyContent:"space-between", padding:"12px 16px", backgroundColor:"#fef2f2", textDecoration:"none", border:"1.5px solid #dc2626" }}>
            <div>
              <div style={{ fontSize:12, fontWeight:900, color:"#0F1F36" }}>🎁 紹介で有料分析2ヶ月読み放題（SNSでの紹介もOK）</div>
              <div style={{ fontSize:10, color:"#b91c1c", marginTop:2, fontWeight:700 }}>🎉 先着300名限定キャンペーン実施中</div>
            </div>
            <span style={{ fontSize:16, color:"#dc2626" }}>→</span>
          </a>
)}

          {/* 購入パネル */}
          {!SHOWCASE_MODE && (
<div style={cardStyle}>
            <div style={{ padding:"12px 16px", backgroundColor:"#1E3A66", display:"flex", alignItems:"center", gap:8 }}>
              <Crown size={16} color="#ffffff" />
              <div>
                <div style={{ fontWeight:900, fontSize:13, color:"#ffffff" }}>有料プランのお申込み</div>
                <div style={{ fontSize:10, color:"#C7D3E3" }}>Stripeで安全決済 🔒</div>
              </div>
            </div>
            <div style={{ padding:16, backgroundColor:"white" }}>
              <CheckoutButton availablePlans={["plan_a", "plan_b", "plan_c"]} defaultPlan="plan_c" />
              <p style={{ fontSize:10, color:"#64748b", marginTop:10, lineHeight:1.6 }}>
                💡 各IPOレポートの単一購入は、各銘柄の分析ページからお申込みいただけます。
              </p>
            </div>
          </div>
)}

{/* 日本から買うには(楽天証券・SBI証券の公式ページへのリンク付き) */}
<div style={{ ...cardStyle, padding:"12px 16px", backgroundColor:"#F5F4EF", border:"1.5px solid #C7D3E3" }}>
            <div style={{ fontSize:12, fontWeight:900, color:"#0F1F36", marginBottom:4 }}>🇯🇵 日本から米国IPOを買うには</div>
            <div style={{ fontSize:10, color:"#3D5A85", lineHeight:1.7, marginBottom:8 }}>取扱いのある証券会社は限られています。最新の状況は各社の公式ページで確認してください。</div>
            <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:8 }}>
              <a href="https://www.rakuten-sec.co.jp/web/us/ipo/" target="_blank" rel="noopener noreferrer" style={{ fontSize:11, fontWeight:800, color:"#1E3A66", backgroundColor:"#E8EDF5", border:"1px solid #C7D3E3", borderRadius:999, padding:"4px 12px", textDecoration:"none" }}>楽天証券 ↗</a>
              <a href="https://member.c.sbisec.co.jp/foreign/home" target="_blank" rel="noopener noreferrer" style={{ fontSize:11, fontWeight:800, color:"#1E3A66", backgroundColor:"#E8EDF5", border:"1px solid #C7D3E3", borderRadius:999, padding:"4px 12px", textDecoration:"none" }}>SBI証券 ↗</a>
            </div>
            <div style={{ fontSize:10, color:"#64748b", lineHeight:1.7, marginBottom:8 }}>※SBI証券：新規IPOは、このリンクを開いたあと「IPOスピードキャッチ！(米国・中国)」の欄をご覧ください。取扱予定の新規上場銘柄を確認できます(ログインが必要な場合があります)。</div>
            <a href="/ipo-us/how-to-buy" style={{ fontSize:11, fontWeight:700, color:"#1E3A66", textDecoration:"none" }}>参加する方法を見る →</a>
          </div>

{/* IPO投資ガイドへのリンク */}
<a href="/ipo-us/ipo-guide" style={{ ...cardStyle, display:"flex", alignItems:"center", justifyContent:"space-between", padding:"12px 16px", backgroundColor:"#f0fdf4", textDecoration:"none", border:"1.5px solid #22c55e" }}>
            <div>
              <div style={{ fontSize:12, fontWeight:900, color:"#0F1F36" }}>💡 IPO投資で資産を増やす法則</div>
              <div style={{ fontSize:10, color:"#15803d", marginTop:2 }}>超短期・短期・長期の実践的戦略</div>
            </div>
            <span style={{ fontSize:16, color:"#22c55e" }}>→</span>
          </a>

                   {/* マイページ（冒頭） */}
          <a href="/ipo-us/mypage" style={{ ...cardStyle, display:"flex", alignItems:"center", justifyContent:"center", gap:8, padding:"14px 16px", backgroundColor:"#f59e0b", border:"2px solid #d97706", textDecoration:"none", fontWeight:900, fontSize:14, color:"white", boxShadow:"0 2px 8px rgba(245,158,11,0.25)" }}>
            <User size={16} color="white" />
            {SHOWCASE_MODE ? "👤 マイページ" : "👤 マイページ・通知設定"}
          </a>

{/* サービス説明・免責一言 */}
<div style={{ ...cardStyle, padding:"12px 14px", backgroundColor:"#f8fefe", display:"flex", alignItems:"flex-start", gap:8 }}>
            <span style={{ fontSize:13, flexShrink:0 }}>📋</span>
            <p style={{ fontSize:10, color:"#3D5A85", lineHeight:1.8, margin:0 }}>
              本サービスは、IPO銘柄が米国証券取引委員会（SEC）に提出する目論見書（S-1 / 424B4）をAIが解析・要約します。目的は、投資判断に役立つ情報の抽出です。目論見書に記載のない情報は「不明」「データ不足」と表示されます。AIによる試算・評価であり、投資勧誘ではありません。
            </p>
          </div>

          {/* 通知案内 */}
          {!SHOWCASE_MODE && (
<div style={{ ...cardStyle, padding:16 }}>
            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8 }}>
              <Zap size={16} color="#1E3A66" />
              <span style={{ fontWeight:900, fontSize:13, color:"#0F1F36" }}>通知サービス</span>
            </div>
            <p style={{ fontSize:12, color:"#3D5A85", lineHeight:1.7, margin:"0 0 12px" }}>
              上場日・価格決定・ロックアップ解除を<strong style={{ color:"#0F1F36" }}>前週金曜日18時</strong>にまとめてお届けします。
            </p>
            {[{ label:"B 分析見放題＋通知プラン", price:jpyMonth("plan_b") }, { label:"C フルパックプラン", price:jpyMonth("plan_c") }].map(item => (
              <div key={item.label} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", borderRadius:10, padding:"8px 12px", marginBottom:6, backgroundColor:"#F5F4EF", border:"1px solid #E3E8F0" }}>
                <span style={{ fontSize:11, fontWeight:700, color:"#1E3A66" }}>{item.label}</span>
                <span style={{ fontSize:11, fontWeight:900, color:"#1E3A66" }}>{item.price}</span>
              </div>
            ))}
          </div>
)}

        </aside>
      </div>

      {/* 2026/12/27新設(サイト分析の改善): よくある質問(構造化データのFAQPageと同じ内容) */}
      <section aria-label="米国IPOのよくある質問" style={{ maxWidth:1200, margin:"0 auto", padding:"0 16px 32px" }}>
        <div style={{ ...cardStyle, padding:"18px 20px" }}>
          <h2 style={{ fontSize:16, fontWeight:900, color:"#0F1F36", margin:"0 0 12px" }}>米国IPOのよくある質問</h2>
          {TOP_FAQ.map((f, i) => (
            <div key={i} style={{ marginBottom: i === TOP_FAQ.length - 1 ? 0 : 12 }}>
              <h3 style={{ fontSize:13, fontWeight:900, color:"#1E3A66", margin:"0 0 4px" }}>{f.q}</h3>
              <p style={{ fontSize:12, color:"#334155", lineHeight:1.8, margin:0 }}>{f.a}</p>
            </div>
          ))}
          <p style={{ fontSize:11, color:"#64748b", lineHeight:1.8, margin:"12px 0 0" }}>
            もっと詳しくは、<a href="/ipo-us/glossary" style={{ color:"#1E3A66", fontWeight:700 }}>用語集</a>と<a href="/ipo-us/how-to-buy" style={{ color:"#1E3A66", fontWeight:700 }}>日本からの買い方</a>をご覧ください。
          </p>
        </div>
      </section>

      {/* フッター */}
      <footer style={{ borderTop:"1px solid #C7D3E3", backgroundColor:"white", padding:"24px 16px", textAlign:"center" }}>
        <div style={{ display:"flex", flexWrap:"wrap", justifyContent:"center", columnGap:20, rowGap:8, marginBottom:12 }}>
          {!SHOWCASE_MODE && <a href="/ipo-us/tokushoho" style={{ fontSize:11, color:"#1E3A66", textDecoration:"none", whiteSpace:"nowrap" }}>特定商取引法に基づく表記</a>}
          <a href="/ipo-us/privacy" style={{ fontSize:11, color:"#1E3A66", textDecoration:"none", whiteSpace:"nowrap" }}>プライバシーポリシー</a>
          <a href="/ipo-us/contact" style={{ fontSize:11, color:"#1E3A66", textDecoration:"none", whiteSpace:"nowrap" }}>お問い合わせ</a>
          <a href="/ipo-us/schedule" style={{ fontSize:11, color:"#1E3A66", textDecoration:"none", whiteSpace:"nowrap" }}>📅 上場スケジュール</a>
          <a href="/ipo-us/glossary" style={{ fontSize:11, color:"#1E3A66", textDecoration:"none", whiteSpace:"nowrap" }}>📖 用語集</a>
          <a href="/ipo-us/guide" style={{ fontSize:11, color:"#1E3A66", textDecoration:"none", whiteSpace:"nowrap" }}>このサイトの使い方</a>
          <a href="/ipo-us/how-to-buy" style={{ fontSize:11, color:"#1E3A66", textDecoration:"none", whiteSpace:"nowrap" }}>日本からの買い方</a>
          {!SHOWCASE_MODE && <a href="/ipo-us/plans" style={{ fontSize:11, color:"#1E3A66", textDecoration:"none", whiteSpace:"nowrap" }}>料金プラン</a>}
          <a href="/ipo-us/ipo-guide" style={{ fontSize:11, color:"#1E3A66", textDecoration:"none", whiteSpace:"nowrap" }}>💡 IPO投資の法則</a>
          <a href="/ipo-us/install" style={{ fontSize:11, color:"#1E3A66", textDecoration:"none", whiteSpace:"nowrap" }}>📲 ホーム画面に追加</a>
        </div>
        <div style={{ display:"flex", flexWrap:"wrap", justifyContent:"center", columnGap:14, rowGap:8, marginBottom:12 }}>
          <span style={{ fontSize:11, color:"#94a3b8", whiteSpace:"nowrap" }}>姉妹サイト:</span>
          {SISTER_SITES.map(([name, url]) => (
            <a key={url} href={url} style={{ fontSize:11, color:"#1E3A66", textDecoration:"none", whiteSpace:"nowrap" }}>{name}</a>
          ))}
        </div>
        <p style={{ fontSize:10, color:"#94a3b8", lineHeight:1.7, margin:0 }}>
          本サービスの分析・スコアはAIによる試算値であり、投資勧誘ではありません。<br/>
          最終的な投資判断はご自身の責任のもとで行ってください。<br/>
          © 2027 大手町調査室九課｜本サービスのコンテンツ・AI分析結果の無断転載・複製を禁じます。
        </p>
      </footer>
    </div>
  );
}