import { lang } from "next/root-params";
import NotFoundBody from "@/components/NotFoundBody";
import { isLocale } from "@/lib/i18n";

export default async function NotFound() {
  const l = await lang();
  return <NotFoundBody lang={isLocale(l) ? l : "mk"} />;
}
