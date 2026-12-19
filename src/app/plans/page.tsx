import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SHOWCASE_MODE } from "@/lib/showcase";
import { PlanButton } from "@/components/PlanButton";
import { jpy, jpyPerItem } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "料金プラン｜大手町調査室九課",
  description: "米国IPO企業情報AI分析レポートの料金プラン一覧。無料のほか、有料は分析見放題プラン(A)・分析見放題＋通知プラン(B)・フルパックプラン(C)の3つをご用意。",
};

const C = {
  teal: "#1E3A66", nav: "#1E3A66", dark: "#0F1F36",
  light: "#f0fafa", border: "#C7D3E3", mid: "#3D5A85",
};

// 2026/10/24: 通知プラン・レポート無制限・コンプリートパックを廃止し、A 分析見放題プラン / B 分析見放題＋通知プラン / C フルパックプラン の3つにした
// (日本版と共通のプラン・共通の料金)。「一番人気」などのバッジは付けず、同じ扱いで並べる。
type Row = { label: string; value: string; ok: boolean };
const rowsFor = (o: { reports: string; notify: boolean; slides: boolean; single: string }): Row[] => [
  { label: "AI分析レポート", value: o.reports, ok: true },
  { label: "カレンダー・メモ機能", value: "あり", ok: true },
  { label: "週次メール通知", value: o.notify ? "あり" : "なし", ok: o.notify },
  { label: "価格決定・上場日通知", value: o.notify ? "あり" : "なし", ok: o.notify },
  { label: "ロックアップ解除通知", value: o.notify ? "あり" : "なし", ok: o.notify },
  { label: "週刊スライド・予定の自動登録（日本版の機能）", value: o.slides ? "あり" : "なし", ok: o.slides },
  { label: "シングル購入", value: o.single, ok: true },
];

const plans = [
  {
    id: "free",
    name: "無料",
    price: "¥0",
    period: "",
    color: "#64748b",
    bg: "#f8fafc",
    border: "#e2e8f0",
    badge: null as string | null,
    target: "まずIPO投資を始めてみたい方・月2銘柄で十分な方",
    features: rowsFor({ reports: "月2銘柄", notify: false, slides: false, single: jpyPerItem("single") }),
  },
  {
    id: "plan_a",
    name: "A　分析見放題プラン",
    price: jpy("plan_a"),
    period: "/月",
    color: "#0369a1",
    bg: "#eff6ff",
    border: "#bfdbfe",
    badge: null as string | null,
    target: "毎月すべての銘柄を研究したい方・情報量を重視する方",
    features: rowsFor({ reports: "無制限", notify: false, slides: false, single: "不要" }),
  },
  {
    id: "plan_b",
    name: "B　分析見放題＋通知プラン",
    price: jpy("plan_b"),
    period: "/月",
    color: "#7c3aed",
    bg: "#f5f3ff",
    border: "#c4b5fd",
    badge: null as string | null,
    target: "分析も通知も両方ほしい方・価格決定日や上場日を逃したくない方",
    features: rowsFor({ reports: "無制限", notify: true, slides: false, single: "不要" }),
  },
  {
    id: "plan_c",
    name: "C　フルパックプラン",
    price: jpy("plan_c"),
    period: "/月",
    color: C.nav,
    bg: "#E8EDF5",
    border: C.teal,
    badge: null as string | null,
    target: "忙しくても要点だけ押さえたい方・1週間の動きをまとめて見たい方",
    features: rowsFor({ reports: "無制限", notify: true, slides: true, single: "不要" }),
  },
];

const faqs = [
  { q: "いつでも解約できますか？", a: "はい。マイページからいつでもキャンセル可能です。解約後は当月末まで引き続きご利用いただけます。" },
  { q: "無料プランに期限はありますか？", a: "ありません。登録不要でずっと無料でご利用いただけます。" },
  { q: "決済は安全ですか？", a: "はい。世界標準の決済サービス「Stripe」を使用しています。カード情報の入力はStripeの専用画面で行い、当サービスでは保持しません。会員登録で取得するのもメールアドレスとパスワードだけです。" },
  { q: "プランの変更はできますか？", a: "はい。マイページからいつでもプランの変更・アップグレードが可能です。" },
  { q: "日本版・米国版は別々の契約ですか？", a: "いいえ。料金は日本版と同じで、プランは日本版・米国版で共通です。同じメールアドレスで両方に登録してください。どちらか一方で加入したプラン（A 分析見放題プラン・B 分析見放題＋通知プラン・C フルパックプラン）が両方のサイトで有効になります。解約・変更も両方に反映されます。なおシングルレポートは、購入した銘柄だけが読めます。" },
  { q: "シングルレポートとは何ですか？", a: "サブスク不要で、気になる1銘柄だけを" + jpy("single") + "で購入できるプランです。無料枠の2銘柄以外を読みたい場合にご利用ください。" },
];

export default function PlansPage() {
  if (SHOWCASE_MODE) notFound(); // 2026/12/19: 公開用モードでは料金ページを表示しない
  return (
    <div style={{ backgroundColor: C.light, minHeight: "100vh", fontFamily: "'Noto Sans JP',sans-serif" }}>

      {/* ヒーロー */}
      <div style={{ background: `linear-gradient(135deg, ${C.dark} 0%, ${C.nav} 100%)`, padding: "56px 24px 64px" }}>
        <div style={{ maxWidth: 800, margin: "0 auto", textAlign: "center" }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "#C7D3E3", letterSpacing: "0.1em", marginBottom: 16 }}>PRICING</div>
          <h1 style={{ fontSize: "clamp(24px,4vw,36px)", fontWeight: 900, color: "white", lineHeight: 1.4, marginBottom: 12 }}>
            あなたのIPO投資スタイルに合わせて<br/>選べる3つの有料プラン
          </h1>
          <p style={{ fontSize: 14, color: "rgba(255,255,255,0.7)", lineHeight: 1.9 }}>
            まずは無料からお試しいただけます。いつでもアップグレード・解約が可能です。
          </p>
        </div>
      </div>

      <div style={{ maxWidth: 900, margin: "0 auto", padding: "0 16px 80px" }}>

        {/* プランカード */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, marginTop: "-32px" }}>
          {plans.map(plan => (
            <div key={plan.id} style={{ backgroundColor: "white", borderRadius: 20, border: `2px solid ${plan.border}`, overflow: "hidden", boxShadow: plan.badge ? "0 4px 24px rgba(102,195,198,0.2)" : "0 2px 8px rgba(0,0,0,0.06)", position: "relative" }}>
              {plan.badge && (
                <div style={{ backgroundColor: C.teal, color: "#ffffff", fontSize: 11, fontWeight: 900, textAlign: "center", padding: "6px 0" }}>
                  {plan.badge}
                </div>
              )}
              <div style={{ backgroundColor: plan.bg, padding: "20px 20px 16px" }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: plan.color, marginBottom: 6 }}>{plan.name}</div>
                <div style={{ display: "flex", alignItems: "baseline", gap: 2 }}>
                  <span style={{ fontSize: 32, fontWeight: 900, color: plan.color }}>{plan.price}</span>
                  <span style={{ fontSize: 13, color: plan.color, opacity: 0.7 }}>{plan.period}</span>
                </div>
                <p style={{ fontSize: 11, color: "#64748b", lineHeight: 1.7, marginTop: 8, minHeight: 44 }}>{plan.target}</p>
              </div>
              <div style={{ padding: "16px 20px 20px" }}>
                {plan.features.map((f, i) => (
                  <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: i < plan.features.length - 1 ? `1px solid ${C.border}` : "none" }}>
                    <span style={{ fontSize: 11, color: "#475569" }}>{f.label}</span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: f.ok ? plan.color : "#cbd5e1" }}>{f.ok ? "✅" : "❌"} {f.value}</span>
                  </div>
                ))}
                {plan.id === "free" ? (
                  <a href="/ipo-us" style={{ display: "block", marginTop: 16, padding: "10px", backgroundColor: plan.bg, color: plan.color, borderRadius: 10, fontWeight: 900, fontSize: 13, textDecoration: "none", textAlign: "center", border: `1px solid ${plan.border}` }}>
                    無料で始める →
                  </a>
                ) : (
                  <>
                    <PlanButton
                      plan={plan.id as "plan_a" | "plan_b" | "plan_c"}
                      label="このプランを申し込む →"
                      style={{ display: "block", width: "100%", marginTop: 16, padding: "12px 10px", backgroundColor: plan.color, color: "#ffffff", borderRadius: 10, fontWeight: 900, fontSize: 13, textAlign: "center", border: "none" }}
                    />
                    <p style={{ fontSize: 10, color: "#64748b", textAlign: "center", margin: "8px 0 0", lineHeight: 1.6 }}>
                      クレジットカードで今すぐお支払い（Stripeで安全決済）
                    </p>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>

        <p style={{ fontSize: 11, color: "#64748b", lineHeight: 1.8, marginTop: 16, textAlign: "center" }}>
          ※ 日本版と同じ料金です。日本版・米国版どちらで加入しても、同じメールアドレスで登録した両方のサイトで利用できます。
        </p>

        {/* 安心してお申し込みいただくために(2026/10/24新設・日米共通の文面) */}
        <div style={{ marginTop: 24, backgroundColor: "#ecfdf5", border: "2px solid #6ee7b7", borderRadius: 16, padding: "20px 22px" }}>
          <div style={{ fontSize: 15, fontWeight: 900, color: "#065f46", marginBottom: 6 }}>🔒 安心してお申し込みいただくために</div>
          <p style={{ fontSize: 12, color: "#047857", lineHeight: 1.8, margin: "0 0 14px" }}>
            情報漏洩のニュースが続く今、「そもそも漏れて困る情報を持たない」ことを基本に、このサイトを作っています。
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 10 }}>
            {[
              { t: "カード番号は当サイトに残りません", d: "カード情報の入力は、世界標準の決済サービス「Stripe」の専用画面で行います。当サイトのサーバーを通らず、保存もしません。" },
              { t: "預かる個人情報は最小限", d: "会員登録で取得するのは、メールアドレスとパスワードだけです。氏名・住所・電話番号はお聞きしません。" },
              { t: "パスワードは運営者にも見えません", d: "パスワードは、認証サービス「Supabase」が暗号化して管理します。当社が中身を見ることはできません。" },
              { t: "通信はすべて暗号化", d: "サイトとの通信は常時HTTPS（暗号化通信）で保護しています。" },
            ].map((s) => (
              <div key={s.t} style={{ backgroundColor: "white", border: "1px solid #a7f3d0", borderRadius: 12, padding: "12px 14px" }}>
                <div style={{ fontSize: 12, fontWeight: 900, color: "#065f46", marginBottom: 4 }}>✅ {s.t}</div>
                <div style={{ fontSize: 11, color: "#475569", lineHeight: 1.7 }}>{s.d}</div>
              </div>
            ))}
          </div>
          <p style={{ fontSize: 11, color: "#64748b", lineHeight: 1.7, margin: "12px 0 0" }}>
            詳しくは<a href="/ipo-us/privacy" style={{ color: "#047857", fontWeight: 700 }}>プライバシーポリシー</a>をご覧ください。
          </p>
        </div>

        {/* お申し込みの流れ */}
        <div style={{ marginTop: 24, backgroundColor: "white", border: `1px solid ${C.border}`, borderRadius: 14, padding: "16px 20px" }}>
          <div style={{ fontSize: 13, fontWeight: 900, color: C.dark, marginBottom: 10 }}>お申し込みの流れ（約2分）</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10 }}>
            {[
              { n: "①", t: "上のプランの「このプランを申し込む」を押す" },
              { n: "②", t: "会員登録（無料・初回のみ）またはログイン" },
              { n: "③", t: "カード情報を入力して完了（すぐに使えます）" },
            ].map((st) => (
              <div key={st.n} style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 12, color: "#475569", lineHeight: 1.7 }}>
                <span style={{ fontWeight: 900, color: C.nav }}>{st.n}</span>
                <span>{st.t}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 比較表 */}
        <div style={{ marginTop: 56 }}>
          <h2 style={{ fontSize: 20, fontWeight: 900, color: C.dark, textAlign: "center", marginBottom: 24 }}>プラン比較表</h2>
          <div style={{ backgroundColor: "white", borderRadius: 16, border: `1px solid ${C.border}`, overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 560 }}>
                <thead>
                  <tr style={{ backgroundColor: C.nav }}>
                    <th style={{ padding: "14px 16px", textAlign: "left", color: "white", fontWeight: 700, width: "30%" }}>機能</th>
                    {plans.map(p => (
                      <th key={p.id} style={{ padding: "14px 12px", textAlign: "center", color: p.badge ? C.teal : "rgba(255,255,255,0.8)", fontWeight: p.badge ? 900 : 700, fontSize: 12 }}>
                        {p.name}<br/>
                        <span style={{ fontSize: 14, fontWeight: 900 }}>{p.price}</span>
                        <span style={{ fontSize: 10 }}>{p.period}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    { label: "AI分析レポート",      values: ["月2銘柄", "無制限", "無制限", "無制限"] },
                    { label: "カレンダー・メモ",     values: ["✅", "✅", "✅", "✅"] },
                    { label: "週次メール通知",       values: ["❌", "❌", "✅", "✅"] },
                    { label: "価格決定・上場日通知", values: ["❌", "❌", "✅", "✅"] },
                    { label: "ロックアップ解除通知", values: ["❌", "❌", "✅", "✅"] },
                    { label: "週刊スライド・予定の自動登録（日本版）", values: ["❌", "❌", "❌", "✅"] },
                    { label: "シングル購入",         values: [jpyPerItem("single"), "不要", "不要", "不要"] },
                  ].map((row, i) => (
                    <tr key={i} style={{ borderBottom: `1px solid ${C.border}`, backgroundColor: i % 2 === 0 ? "white" : C.light }}>
                      <td style={{ padding: "12px 16px", fontWeight: 600, color: C.dark, fontSize: 12 }}>{row.label}</td>
                      {row.values.map((v, j) => (
                        <td key={j} style={{ padding: "12px 12px", textAlign: "center", fontSize: 12, color: v === "❌" ? "#cbd5e1" : plans[j].color, fontWeight: 700 }}>{v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* シングルレポート */}
        <div style={{ marginTop: 40, backgroundColor: "white", borderRadius: 16, border: `1px solid #fde68a`, padding: "24px 28px", display: "flex", alignItems: "flex-start", gap: 16 }}>
          <div style={{ fontSize: 36, flexShrink: 0 }}>🎯</div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
              <h3 style={{ fontSize: 16, fontWeight: 900, color: C.dark, margin: 0 }}>シングルレポート</h3>
              <span style={{ fontSize: 20, fontWeight: 900, color: "#d97706" }}>{jpyPerItem("single")}</span>
            </div>
            <p style={{ fontSize: 13, color: "#475569", lineHeight: 1.9, margin: 0 }}>
              「この銘柄だけ読みたい」という方向け。サブスク不要で、気になる1銘柄だけを購入できます。<br/>
              無料枠（月2銘柄）を使い切った後でも、特定の銘柄だけピックアップしてお読みいただけます。<br/>
              お申し込みは、各銘柄の分析ページにある「この銘柄だけ読む」ボタンから行えます。
            </p>
          </div>
        </div>

        {/* FAQ */}
        <div style={{ marginTop: 56 }}>
          <h2 style={{ fontSize: 20, fontWeight: 900, color: C.dark, textAlign: "center", marginBottom: 24 }}>よくある質問</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {faqs.map((faq, i) => (
              <div key={i} style={{ backgroundColor: "white", borderRadius: 14, border: `1px solid ${C.border}`, padding: "18px 20px" }}>
                <div style={{ fontSize: 13, fontWeight: 900, color: C.nav, marginBottom: 8 }}>Q. {faq.q}</div>
                <div style={{ fontSize: 13, color: "#475569", lineHeight: 1.8 }}>A. {faq.a}</div>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div style={{ marginTop: 56, background: `linear-gradient(135deg, ${C.dark} 0%, ${C.nav} 100%)`, borderRadius: 20, padding: "40px 32px", textAlign: "center" }}>
          <h2 style={{ fontSize: 20, fontWeight: 900, color: "white", marginBottom: 12 }}>まずは無料でお試しください</h2>
          <p style={{ fontSize: 13, color: "rgba(255,255,255,0.7)", lineHeight: 1.9, marginBottom: 24 }}>
            毎月最初の2銘柄は完全無料。登録不要ですぐ読めます。
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <a href="/ipo-us" style={{ padding: "12px 28px", backgroundColor: C.teal, color: "#ffffff", borderRadius: 10, fontWeight: 900, fontSize: 14, textDecoration: "none" }}>
              無料で始める →
            </a>
            <a href="/ipo-us/auth" style={{ padding: "12px 28px", backgroundColor: "rgba(255,255,255,0.1)", color: "white", borderRadius: 10, fontWeight: 700, fontSize: 14, textDecoration: "none", border: "1px solid rgba(255,255,255,0.3)" }}>
              アカウント登録
            </a>
          </div>
        </div>

      </div>
    </div>
  );
}