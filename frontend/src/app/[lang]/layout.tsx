import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";

import { Analytics } from "@/components/analytics/Analytics";
import { Assistant } from "@/components/assistant/Assistant";
import { AssistantBand } from "@/components/assistant/AssistantBand";
import { JsonLd } from "@/components/JsonLd";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { LangProvider } from "@/i18n/client";
import { isLang, LANG_META, LANGS } from "@/i18n/config";
import { clientLinks } from "@/i18n/paths";
import { getLang, getT } from "@/i18n/server";
import { MESSAGES } from "@/i18n/translate";
import { getSiteInfo } from "@/lib/cms";
import { organizationLd, websiteLd } from "@/lib/jsonld";
import { clipDescription, orgDescription, shareImage } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

import "../globals.css";

/** Üç dil derlemede üretilir; proxy Türkçe (öneksiz) adresleri /tr'ye yeniden yazar. */
export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  const t = await getT();
  const site = await getSiteInfo(lang);
  const { organization } = site;
  const image = shareImage(site);
  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: `${t("Kentsel Dönüşüm ve İnşaat")} | ${organization.brand_name}`,
      template: `%s | ${organization.brand_name}`,
    },
    description: clipDescription(orgDescription(site, lang)),
    openGraph: { siteName: organization.brand_name, locale: LANG_META[lang].og, type: "website", images: [image] },
    twitter: { card: "summary_large_image", images: [image.url] },
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = { themeColor: "#0a0f2e", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang: raw } = await params;
  if (!isLang(raw)) notFound();
  const lang = raw;
  const t = await getT();
  const [site, links] = await Promise.all([getSiteInfo(lang), clientLinks(lang)]);
  return (
    <html lang={lang} dir={LANG_META[lang].dir}>
      <body className="flex min-h-screen flex-col bg-ground font-sans text-fg antialiased">
        <LangProvider lang={lang} messages={MESSAGES[lang]} links={links}>
          <a href="#icerik" className="sr-only focus:not-sr-only">{t("İçeriğe geç")}</a>
          <SiteHeader brand={site.organization.brand_name} />
          <main id="icerik" className="flex-1">{children}</main>
          <AssistantBand />
          <SiteFooter site={site} />
          <Analytics />
          <Assistant />
          <WhatsAppButton number={site.organization.whatsapp} brand={site.organization.brand_name} />
        </LangProvider>
        {/* Her sayfada: WebPage.isPartOf ve Article.publisher bu düğümlere @id ile bağlanır */}
        <JsonLd data={[organizationLd(site, lang), websiteLd(site, lang)]} />
      </body>
    </html>
  );
}
