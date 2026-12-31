import { NextResponse, type NextRequest } from "next/server";

import { DEFAULT_LANG, internalStaticPath, publicStaticPath, splitLang } from "@/i18n/config";
import { fromMdPath, hasMarkdown, prefersMarkdown } from "@/lib/md-path";
import { pageExists } from "@/lib/page-exists";

/**
 * Dil yönlendirmesi. Tüm sayfa rotaları `app/[lang]/` altındadır:
 *   /hakkimizda/                              → (iç) /tr/hakkimizda/      Türkçe adresler öneksiz kalır
 *   /en/about-us/                             → /en/about-us/            CMS sayfası, slug panelde
 *   /en/urban-transformation/knowledge-base/  → (iç) /en/kentsel-donusum/bilgi-bankasi/  kod sayfası
 *   /tr/...                                   → 308 /...                  tek adres (kopya içerik yok)
 *   /en/kentsel-donusum/bilgi-bankasi/        → 308 /en/urban-transformation/knowledge-base/
 * Sayfaların Markdown sürümü (app/md):
 *   /hakkimizda.md                            → (iç) /md/tr/hakkimizda/  kopya sayılmasın diye noindex
 *   /hakkimizda/ + Accept: text/markdown      → (iç) aynı; adres değişmez (HTML yanıtlarının Vary'si nginx'te)
 * Olmayan adres                               → 404 + (iç) /<dil>/sayfa-yok/  gövdesi sunucuda üretilir, botlar da okur
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const mdOf = fromMdPath(pathname);
  if (mdOf) {
    if (!hasMarkdown(mdOf)) return new NextResponse(null, { status: 404 });
    return rewriteToMarkdown(request, mdOf, { "X-Robots-Tag": "noindex" });
  }

  if (pathname === `/${DEFAULT_LANG}` || pathname.startsWith(`/${DEFAULT_LANG}/`)) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(DEFAULT_LANG.length + 1) || "/";
    return NextResponse.redirect(url, 308);
  }

  const { lang, rest } = splitLang(pathname);
  if (hasMarkdown(pathname) && prefersMarkdown(request.headers.get("accept"))) {
    return rewriteToMarkdown(request, pathname, { Vary: "Accept" });
  }
  // Kod rotasının Türkçe yolu /en/ altında yazılmışsa önce aşağıdaki kalıcı yönlendirme çalışır
  const publicPath = lang === DEFAULT_LANG ? null : publicStaticPath(rest);
  if (!publicPath && !(await pageExists(pathname))) {
    const url = request.nextUrl.clone();
    url.pathname = `/${lang}/sayfa-yok/`;
    url.search = "";
    return NextResponse.rewrite(url, { status: 404 });
  }
  if (lang === DEFAULT_LANG) {
    const url = request.nextUrl.clone();
    url.pathname = `/${DEFAULT_LANG}${pathname}`;
    return NextResponse.rewrite(url);
  }

  // Çeviri adresinde iç (Türkçe) kod rotası yazılmışsa İngilizce adrese kalıcı yönlendir
  if (publicPath) {
    const url = request.nextUrl.clone();
    url.pathname = `/${lang}${publicPath}`;
    return NextResponse.redirect(url, 308);
  }
  // Ön teklif linki yalnız Türkçe
  if (rest.startsWith("/on-teklif/")) return new NextResponse(null, { status: 404 });

  const internal = internalStaticPath(rest);
  if (internal) {
    const url = request.nextUrl.clone();
    url.pathname = `/${lang}${internal}`;
    return NextResponse.rewrite(url);
  }
  return NextResponse.next();
}

function rewriteToMarkdown(request: NextRequest, page: string, headers: Record<string, string>) {
  const { lang, rest } = splitLang(page);
  const url = request.nextUrl.clone();
  url.pathname = `/md/${lang}${rest}`;
  url.search = "";
  return NextResponse.rewrite(url, { headers });
}

export const config = {
  // API, Next iç dosyaları, CMS medyası, public/ dosyaları ve kökteki üretilen dosyalar (sitemap, robots, llms)
  matcher: [
    "/((?!api/|_next/|__next|media/|documents/|brand/|decor/|video/|cms/|sitemap|robots\\.txt|llms|og-default\\.png|icon\\.svg|apple-icon\\.png|favicon\\.ico|[0-9a-f]{32}\\.txt).*)",
  ],
};
