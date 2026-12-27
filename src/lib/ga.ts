// 2026/12/27新設(サイト分析の改善): GA4へ「会員登録」「申込ボタン」などの成果を送るための小さな部品。
// GA4の設置(src/app/layout.tsx)で window.gtag を用意している。計測が無効(管理画面・運営者本人)の
// ときや、広告ブロッカー等で読み込めないときは、何も起きずに静かに終わる(画面は壊れない)。
export function trackEvent(name: string, params: Record<string, string | number | boolean | null | undefined> = {}) {
  try {
    const w = window as unknown as { gtag?: (...a: unknown[]) => void };
    if (typeof w.gtag === "function") w.gtag("event", name, params);
  } catch {
    // 計測の失敗でサイトの動作を妨げない
  }
}
