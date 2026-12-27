import type { Metadata } from "next";
import "./globals.css";
import Script from "next/script";
import AppHeader from "@/components/AppHeader";
import InstallPwaButton from "@/components/InstallPwaButton";
import ReferralCapture from "@/components/ReferralCapture";
import AnalyticsClicks from "@/components/AnalyticsClicks";
import { AppProvider } from "@/contexts/AppContext";

export const metadata: Metadata = {
  title: {
    default: "米国IPO企業情報AI分析レポート｜大手町調査室九課",
    template: "%s",
  },
  description: "米国IPOの目論見書をAIが日本語で要約。初日騰落率の見通し・スコアリング・需給分析・財務分析などの判断材料を掲載します。",
  keywords: ["IPO", "米国IPO", "新規上場", "投資", "分析", "米国株", "SEC", "S-1"],
  verification: {
    // Search Consoleの所有権確認用。米国版(ipo-us)の確認用に追加した分と、以前からある分の両方を残す
    google: ["QkiBSGZYFOhFzNmdi5-3AYgYYFSxUXuVEzStGB8IuZ8", "zxV54LwwUEhL4EUHpiVivnO2KykbnhJ3CGS6w01bYH4"],
  },
};

// 米国版専用のGA4(プロパティ「IPO Scout-US」)。以前の別サイト用ID(G-27Z6…)から差し替え
const GA_ID = "G-FQ31NQ4DV6";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700;900&family=Inter:wght@400;500;600;700&family=Oswald:wght@500;600;700&family=Anton&family=IBM+Plex+Mono:wght@500;600&display=swap" rel="stylesheet" />
        {/* 2026/10/29追加: 「ホーム画面に追加」対応。設定ファイル・アイコン・iPhone用のアイコン名を設定し、
            Service Workerを登録する(オフラインのキャッシュ等はせず、追加できるようにするための最低限の対応)。
            ?v=3 は、古いアイコンの記憶を避けるための印。 */}
        <link rel="manifest" href="/ipo-us/manifest.json?v=3" />
        <meta name="theme-color" content="#1E3A66" />
        <meta name="apple-mobile-web-app-title" content="AI×IPO 米国" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <link rel="apple-touch-icon" href="/ipo-us/apple-touch-icon.png?v=3" />
        <link rel="icon" href="/ipo-us/icon-192.png?v=3" type="image/png" />
        <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
        <Script id="sw-register" strategy="afterInteractive">{`
          if ('serviceWorker' in navigator) {
            window.addEventListener('load', function () {
              navigator.serviceWorker.register('/ipo-us/sw.js').catch(function () {});
            });
          }
        `}</Script>
        {/* 2026/12/27変更(サイト分析の改善): 運営者本人のアクセスをアクセス解析から外す。
            管理画面(/ipo-us/admin 配下)は計測しない。「?ga_off=1」を付けて開いたブラウザは以後ずっと計測しない(「?ga_off=0」で解除)。 */}
        <Script id="ga4-init" strategy="afterInteractive">{`
          (function(){
            try {
              var q = location.search || '';
              if (q.indexOf('ga_off=1') !== -1) localStorage.setItem('ga_off', '1');
              if (q.indexOf('ga_off=0') !== -1) localStorage.removeItem('ga_off');
              var off = localStorage.getItem('ga_off') === '1' || location.pathname.indexOf('/ipo-us/admin') === 0;
              if (off) window['ga-disable-${GA_ID}'] = true;
            } catch (e) {}
          })();
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          window.gtag = gtag;
          gtag('js', new Date());
          gtag('config', '${GA_ID}');
        `}</Script>
      </head>
      <body>
        <AppProvider>
          <AppHeader />
          <div className="app-content">{children}</div>
          {/* 2026/10/29: ホーム画面に追加の案内(スマホで2ページ目以降を見たときだけ、下に小さく出る) */}
          <InstallPwaButton />
          {/* 2026/10/31: 友達紹介のリンク(?ref=コード)で来た人の紹介コードを、どのページからでも一時保存する(表示なし) */}
          <ReferralCapture />
          <AnalyticsClicks />
        </AppProvider>
      </body>
    </html>
  );
}