import type { Metadata } from "next";

import { CmsPage } from "@/components/CmsPage";
import { getPageByPath, getSiteInfo } from "@/lib/cms";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const [page, site] = await Promise.all([getPageByPath("/"), getSiteInfo()]);
  return page ? pageMetadata(page, "/", site) : {};
}

export default async function Home() {
  return <CmsPage path="/" />;
}
