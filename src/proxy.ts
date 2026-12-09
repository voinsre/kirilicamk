import { NextResponse, type NextRequest } from "next/server";
import catalog from "./data/fonts.json";

// With Cache Components the page shell streams with a 200 before the page can call notFound(),
// so unknown font slugs are answered here, before streaming starts, with a real 404.
const known = new Set<string>([...catalog.fonts.map((f) => f.slug), "failed"]);

export function proxy(request: NextRequest) {
  const slug = decodeURIComponent(request.nextUrl.pathname.split("/")[3] ?? "");
  if (known.has(slug)) return NextResponse.next();
  return NextResponse.rewrite(new URL("/_/unknown/font/" + encodeURIComponent(slug), request.url), { status: 404 });
}

export const config = {
  matcher: "/:lang(mk|en)/fonts/:slug",
};
