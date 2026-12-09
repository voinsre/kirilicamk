// Google Analytics events. Silently does nothing when the tag is absent (opt-out, ad blocker,
// server render), so a call can never break the page.
type GtagWindow = Window & { gtag?: (...args: unknown[]) => void };

export function sendEvent(eventName: string, params?: Record<string, unknown>): void {
  if (typeof window === "undefined") return;
  const w = window as GtagWindow;
  if (typeof w.gtag !== "function") return;
  try { w.gtag("event", eventName, params ?? {}); } catch { /* never break the UI */ }
}
