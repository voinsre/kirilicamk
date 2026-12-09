// Admin sign-in for the moderation page: one shared ADMIN_TOKEN, typed once, then an httpOnly cookie.
import { createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_COOKIE = "kmk_admin";
export const ADMIN_COOKIE_DAYS = 30;

const same = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** False when no token is configured: the admin page then cannot be used at all. */
export const adminConfigured = () => (process.env.ADMIN_TOKEN ?? "").length >= 16;

export const tokenMatches = (given: unknown) => adminConfigured() && typeof given === "string" && same(given, process.env.ADMIN_TOKEN!);

/** What the cookie holds: a value derived from the token, never the token itself. */
export const sessionValue = () => createHmac("sha256", process.env.ADMIN_TOKEN ?? "").update("kmk-admin-session-v1").digest("hex");

export const isAdmin = (cookie: string | undefined) => adminConfigured() && typeof cookie === "string" && same(cookie, sessionValue());
