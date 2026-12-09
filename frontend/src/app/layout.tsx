import type { Metadata, Viewport } from "next";

import { JsonLd } from "@/components/JsonLd";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getSiteInfo } from "@/lib/cms";
import { organizationLd } from "@/lib/jsonld";
import { SITE_URL } from "@/lib/site";

import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const { organization } = await getSiteInfo();
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: `Kentsel Dönüşüm ve İnşaat | ${organization.brand_name}`, template: `%s | ${organization.brand_name}` },
    description: organization.short_description || undefined,
    openGraph: { siteName: organization.brand_name, locale: "tr_TR", type: "website" },
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = { themeColor: "#c2410c", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const site = await getSiteInfo();
  return (
    <html lang="tr">
      <body className="flex min-h-screen flex-col bg-white font-sans text-stone-900 antialiased">
        <a href="#icerik" className="sr-only focus:not-sr-only">İçeriğe geç</a>
        <SiteHeader brand={site.organization.brand_name} />
        <main id="icerik" className="flex-1">{children}</main>
        <SiteFooter site={site} />
        <JsonLd data={organizationLd(site)} />
      </body>
    </html>
  );
}
