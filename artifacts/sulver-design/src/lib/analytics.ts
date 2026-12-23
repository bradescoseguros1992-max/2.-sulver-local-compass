import { usesRemoteServiceApi } from "@/lib/api-mode";

export type SiteEventName =
  "page_view" | "chat_opened" | "chat_message_sent" | "quote_request_submitted";

export function trackSiteEvent(eventName: SiteEventName, pagePath?: string): void {
  if (!usesRemoteServiceApi || typeof window === "undefined") return;

  const safePath = pagePath ?? window.location.pathname;
  void fetch(`${import.meta.env.BASE_URL}api/analytics/events`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ eventName, pagePath: safePath }),
    keepalive: true,
  }).catch(() => {
    // Analytics must not interrupt a visitor's primary action.
  });
}
