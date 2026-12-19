// 2026/12/19新設: 公開用(展示)モード。
// ・料金・プラン・紹介特典・無料枠(月2銘柄)・購入ボタンなど、収益に関する表示をすべて隠す。
// ・全銘柄の分析レポートを、ログインなしで誰でも読めるようにする。
// Vercelの環境変数 NEXT_PUBLIC_SHOWCASE_MODE を 1 にして再デプロイすると有効になる。
// 0 にするか削除して再デプロイすると、元の表示(料金・プラン・無料枠)に戻る。
export const SHOWCASE_MODE = process.env.NEXT_PUBLIC_SHOWCASE_MODE === "1";
