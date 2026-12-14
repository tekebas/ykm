import type { Metadata, Viewport } from "next";

import { Analytics } from "@/components/analytics/Analytics";
import { JsonLd } from "@/components/JsonLd";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { MobileActionBar } from "@/components/layout/MobileActionBar";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getSiteInfo } from "@/lib/cms";
import { organizationLd, websiteLd } from "@/lib/jsonld";
import { shareImage } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteInfo();
  const { organization } = site;
  const image = shareImage(site);
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: `Kentsel Dönüşüm ve İnşaat | ${organization.brand_name}`, template: `%s | ${organization.brand_name}` },
    description: organization.short_description || undefined,
    openGraph: { siteName: organization.brand_name, locale: "tr_TR", type: "website", images: [image] },
    twitter: { card: "summary_large_image", images: [image.url] },
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = { themeColor: "#12110f", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const site = await getSiteInfo();
  return (
    <html lang="tr">
      <body className="flex min-h-screen flex-col bg-paper font-sans text-ink antialiased">
        <a href="#icerik" className="sr-only focus:not-sr-only">İçeriğe geç</a>
        <SiteHeader brand={site.organization.brand_name} />
        <main id="icerik" className="flex-1">{children}</main>
        <SiteFooter site={site} />
        <Analytics />
        <WhatsAppButton number={site.organization.whatsapp} brand={site.organization.brand_name} />
        <MobileActionBar phone={site.organization.phone} whatsapp={site.organization.whatsapp} />
        {/* Her sayfada: WebPage.isPartOf ve Article.publisher bu düğümlere @id ile bağlanır */}
        <JsonLd data={[organizationLd(site), websiteLd(site)]} />
      </body>
    </html>
  );
}
