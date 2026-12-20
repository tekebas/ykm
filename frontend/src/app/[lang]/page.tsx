import type { Metadata } from "next";

import { CmsPage } from "@/components/CmsPage";
import { langPrefix } from "@/i18n/config";
import { getAlternates } from "@/i18n/paths";
import { getLang } from "@/i18n/server";
import { getPageByPath, getSiteInfo } from "@/lib/cms";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  const path = `${langPrefix(lang)}/`;
  const [page, site, alternates] = await Promise.all([getPageByPath(path), getSiteInfo(lang), getAlternates(path)]);
  return page ? pageMetadata(page, path, site, { lang, alternates }) : {};
}

export default async function Home() {
  const lang = await getLang();
  return <CmsPage path={`${langPrefix(lang)}/`} />;
}
