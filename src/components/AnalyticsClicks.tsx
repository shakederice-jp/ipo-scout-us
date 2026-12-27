"use client";

// 2026/12/27新設(サイト分析の改善): 会員登録ページ・料金ページへ進むリンクが押された回数を
// GA4に送る。リンクごとに個別のコードを書かず、ページ全体で1か所だけクリックを見ている。
//   /ipo-us/auth  を開くリンク → イベント名 cta_signup_click
//   /ipo-us/plans を開くリンク → イベント名 cta_plans_click
// どのページのどの文言のリンクが押されたかも一緒に記録する。
import { useEffect } from "react";
import { trackEvent } from "@/lib/ga";

export default function AnalyticsClicks() {
  useEffect(() => {
    function onClick(e: MouseEvent) {
      const el = (e.target as HTMLElement | null)?.closest?.("a");
      if (!el) return;
      const href = el.getAttribute("href") || "";
      let name: string | null = null;
      if (/^\/ipo-us\/auth(\?|$|\/)/.test(href)) name = "cta_signup_click";
      else if (/^\/ipo-us\/plans(\?|$|\/)/.test(href)) name = "cta_plans_click";
      if (!name) return;
      trackEvent(name, {
        page_path: location.pathname,
        link_text: (el.textContent || "").trim().slice(0, 40),
      });
    }
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true } as EventListenerOptions);
  }, []);
  return null;
}
