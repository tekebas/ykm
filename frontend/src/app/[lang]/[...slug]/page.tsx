import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CmsPage } from "@/components/CmsPage";
import { langPrefix } from "@/i18n/config";
import { getAlternates } from "@/i18n/paths";
import { getLang } from "@/i18n/server";
import { getPageByPath, getSiteInfo, listAllPages } from "@/lib/cms";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string[] }> };

export const revalidate = 3600;
export const dynamicParams = true; // build'de olmayan yeni sayfalar istek anında üretilir (ISR)

/** Adres: Türkçe /hakkimizda/, çeviri /en/about-us/ (CMS bu yolla bulur). */
const toUrlPath = (prefix: string, slug: string[]) => `${prefix}/${slug.map(decodeURIComponent).join("/")}/`;

export async function generateStaticParams({ params }: { params: { lang: string } }) {
  try {
    const lang = params.lang as Parameters<typeof listAllPages>[0];
    const prefix = langPrefix(lang ?? "tr");
    const pages = await listAllPages(lang);
    return pages
      .map((p) => p.path.slice(prefix.length))
      .filter((p) => p !== "/" && p !== "")
      .map((p) => ({ slug: p.split("/").filter(Boolean) }));
  } catch {
    return []; // CMS build sırasında yoksa sayfalar ilk istekte üretilir
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = await getLang();
  const path = toUrlPath(langPrefix(lang), (await params).slug);
  const [page, site, alternates] = await Promise.all([getPageByPath(path), getSiteInfo(lang), getAlternates(path)]);
  return page ? pageMetadata(page, path, site, { lang, alternates }) : {};
}

export default async function Page({ params }: Props) {
  const lang = await getLang();
  const path = toUrlPath(langPrefix(lang), (await params).slug);
  const page = await getPageByPath(path);
  if (!page) notFound();
  return <CmsPage path={path} page={page} />;
}
