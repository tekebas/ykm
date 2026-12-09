import type { Metadata } from "next";

import { CmsPage } from "@/components/CmsPage";
import { getPageByPath } from "@/lib/cms";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageByPath("/");
  return page ? pageMetadata(page, "/") : {};
}

export default async function Home() {
  return <CmsPage path="/" />;
}
