import type { Metadata } from "next";

import { absoluteUrl } from "./site";
import type { BasePage } from "./types";

export function pageMetadata(page: BasePage, path: string): Metadata {
  const title = page.meta.seo_title || page.title;
  const description = page.meta.search_description || page.search_description || undefined;
  const og = page.og_image;
  return {
    title,
    description,
    alternates: { canonical: absoluteUrl(path) },
    robots: page.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      type: "website",
      locale: "tr_TR",
      url: absoluteUrl(path),
      title,
      description,
      images: og ? [{ url: og.url, width: og.width, height: og.height, alt: og.alt }] : undefined,
    },
  };
}
