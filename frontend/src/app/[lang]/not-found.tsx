import Link from "next/link";

import { langPrefix } from "@/i18n/config";
import { getLang, getT } from "@/i18n/server";

export default async function NotFound() {
  const [lang, t] = await Promise.all([getLang().catch(() => "tr" as const), getT().catch(() => (s: string) => s)]);
  return (
    <div className="container-x py-32 md:py-44">
      <p className="eyebrow text-accent">404</p>
      <h1 className="display mt-6 text-6xl md:text-8xl">{t("Sayfa bulunamadı")}</h1>
      <p className="mt-6 max-w-lg text-lg text-stone-600">{t("Aradığınız sayfa taşınmış veya kaldırılmış olabilir.")}</p>
      <Link href={`${langPrefix(lang)}/`} className="link-line mt-12 text-fg">
        {t("Ana sayfaya dön")}
      </Link>
    </div>
  );
}
