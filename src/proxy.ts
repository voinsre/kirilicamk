import { NextResponse, type NextRequest } from "next/server";
import catalog from "./data/fonts.json";
import { motionIds } from "./lib/motions";

// With Cache Components the page shell streams with a 200 before the page can call notFound(),
// so unknown font slugs and unknown motion preset ids are answered here, before streaming starts,
// with a real 404.
const known: Record<string, Set<string>> = {
  fonts: new Set<string>([...catalog.fonts.map((f) => f.slug), "failed"]),
  motion: new Set<string>(motionIds),
};

export function proxy(request: NextRequest) {
  const [, , section, raw = ""] = request.nextUrl.pathname.split("/");
  const slug = decodeURIComponent(raw);
  if (known[section]?.has(slug)) return NextResponse.next();
  const kind = section === "motion" ? "motion" : "font";
  return NextResponse.rewrite(new URL(`/_/unknown/${kind}/` + encodeURIComponent(slug), request.url), { status: 404 });
}

export const config = {
  matcher: ["/:lang(mk|en)/fonts/:slug", "/:lang(mk|en)/motion/:id"],
};
