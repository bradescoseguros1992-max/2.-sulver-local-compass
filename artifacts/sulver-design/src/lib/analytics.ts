export type SiteEventName =
  "page_view" | "chat_opened" | "chat_message_sent" | "quote_request_submitted";

const phpApiEnabled = import.meta.env["VITE_SULVER_API_MODE"] === "php";

export function trackSiteEvent(eventName: SiteEventName, pagePath?: string): void {
  if (!phpApiEnabled || typeof window === "undefined") return;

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
