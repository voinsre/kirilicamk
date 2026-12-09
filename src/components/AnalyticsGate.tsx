"use client";

import { useEffect, useSyncExternalStore } from "react";
import { GoogleAnalytics } from "@next/third-parties/google";

// Owner opt-out that does not depend on the IP address: open any page with ?noga=1 and this
// browser never loads Google Analytics again (?noga=0 turns it back on).
const OPT_OUT_KEY = "noga";

// The moderation page is not tracked when a visit starts there.
const EXCLUDED = /^\/(mk|en)\/admin(\/|$)/;

const flag = () => new URLSearchParams(window.location.search).get("noga");

// Read once per page load: the tag cannot be unloaded after it has mounted.
function allowed(): boolean {
  if (EXCLUDED.test(window.location.pathname)) return false;
  const f = flag();
  if (f === "1") return false;
  if (f === "0") return true;
  try { return localStorage.getItem(OPT_OUT_KEY) !== "1"; } catch { return true; }
}
const subscribe = () => () => {};

export default function AnalyticsGate({ gaId }: { gaId: string }) {
  // false on the server and during hydration, the real answer right after
  const enabled = useSyncExternalStore(subscribe, allowed, () => false);

  useEffect(() => {
    try {
      const f = flag();
      if (f === "1") localStorage.setItem(OPT_OUT_KEY, "1");
      else if (f === "0") localStorage.removeItem(OPT_OUT_KEY);
    } catch { /* storage blocked: the choice lasts for this page only */ }
  }, []);

  return enabled ? <GoogleAnalytics gaId={gaId} /> : null;
}
