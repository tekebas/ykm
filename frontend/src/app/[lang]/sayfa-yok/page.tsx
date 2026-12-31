import type { Metadata } from "next";

import { getT } from "@/i18n/server";

import NotFound from "../not-found";

/** Olmayan adreslerin 404 sayfası: proxy buraya 404 koduyla yazar (bkz. lib/page-exists.ts). */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  const title = t("Sayfa bulunamadı");
  const description = t("Aradığınız sayfa taşınmış veya kaldırılmış olabilir.");
  return { title, description, openGraph: { title, description }, robots: { index: false, follow: true } };
}

export default NotFound;
