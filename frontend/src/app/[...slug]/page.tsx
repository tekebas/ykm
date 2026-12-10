import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CmsPage } from "@/components/CmsPage";
import { getPageByPath, getSiteInfo, listAllPages } from "@/lib/cms";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string[] }> };

export const revalidate = 3600;
export const dynamicParams = true; // build'de olmayan yeni sayfalar istek anında üretilir (ISR)

const toUrlPath = (slug: string[]) => `/${slug.map(decodeURIComponent).join("/")}/`;

export async function generateStaticParams() {
  try {
    const pages = await listAllPages();
    return pages.filter((p) => p.path !== "/").map((p) => ({ slug: p.path.split("/").filter(Boolean) }));
  } catch {
    return []; // CMS build sırasında yoksa sayfalar ilk istekte üretilir
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const path = toUrlPath((await params).slug);
  const [page, site] = await Promise.all([getPageByPath(path), getSiteInfo()]);
  return page ? pageMetadata(page, path, site) : {};
}

export default async function Page({ params }: Props) {
  const path = toUrlPath((await params).slug);
  const page = await getPageByPath(path);
  if (!page) notFound();
  return <CmsPage path={path} page={page} />;
}
