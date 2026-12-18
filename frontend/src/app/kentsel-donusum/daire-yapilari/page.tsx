import type { Metadata } from "next";
import Link from "next/link";

import { JsonLd } from "@/components/JsonLd";
import { Crumbs, KbFooterCta, KdSubnav } from "@/components/kb/KbChrome";
import { fmtDate } from "@/components/PageChrome";
import { getSiteInfo } from "@/lib/cms";
import { webPageLd } from "@/lib/jsonld";
import { staticMetadata } from "@/lib/seo";

import spec from "../../../../content/kentsel-donusum/daire-yapilari.json";

const PATH = "/kentsel-donusum/daire-yapilari/";
const TITLE = "Daire Yapılarımız: Teknik Şartname";
const DESCRIPTION =
  "Kanca İnşaat dairelerinde kullanılan standartlar: C35 beton, 4 cm taşyünü yalıtım, 13,5 cm dış duvar, ısı camlı PVC doğrama, Vesbo ve ECA tesisat. Teknik şartnamemiz açık.";

type Group = { key: string; title: string; summary: string; rows: string[][]; note?: string };

export async function generateMetadata(): Promise<Metadata> {
  return staticMetadata(await getSiteInfo(), { title: TITLE, description: DESCRIPTION, path: PATH });
}

export default function Page() {
  const groups = spec.groups as Group[];
  return (
    <>
      <KdSubnav current={PATH} />
      <Crumbs items={[{ name: "Kentsel Dönüşüm", path: "/kentsel-donusum/" }, { name: spec.title, path: PATH }]} />
      <header className="container-x pb-10 pt-6 md:pb-14 md:pt-10">
        <p className="eyebrow text-gilt">Teknik şartname</p>
        <h1 className="display mt-4 max-w-4xl text-[2.6rem] leading-[1.02] md:text-7xl">{spec.title}</h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-stone-700 md:text-xl">{spec.intro}</p>
        <dl className="mt-10 grid grid-cols-2 gap-px border border-white/15 bg-white/15 lg:grid-cols-4">
          {spec.highlights.map((h) => (
            <div key={h.label} className="flex flex-col bg-raised p-5 md:p-7">
              <dt className="order-2 mt-2 text-[15px] leading-snug text-stone-600 md:text-base">{h.label}</dt>
              <dd className="display order-1 text-[2.6rem] leading-none text-gilt md:text-6xl">{h.value}</dd>
            </div>
          ))}
        </dl>
      </header>

      {/* Bölüm çapaları: uzun sayfada hızlı geçiş (parametre yok) */}
      <nav aria-label="Şartname bölümleri" className="sticky top-20 z-30 border-y border-white/10 bg-ground/95 backdrop-blur">
        <ul className="container-x flex gap-1 overflow-x-auto py-1.5 [scrollbar-width:none]">
          {groups.map((g) => (
            <li key={g.key} className="shrink-0">
              <a href={`#${g.key}`} className="flex min-h-11 items-center whitespace-nowrap px-3 text-base text-stone-700 hover:text-gilt">
                {g.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="container-x grid gap-5 py-10 md:py-16 lg:grid-cols-2 lg:gap-6">
        {groups.map((g, i) => (
          <section key={g.key} id={g.key} aria-labelledby={`${g.key}-baslik`} className="scroll-mt-36 border border-white/15 bg-raised p-6 md:p-9">
            <p className="eyebrow text-stone-500">{String(i + 1).padStart(2, "0")}</p>
            <h2 id={`${g.key}-baslik`} className="display mt-2 text-[2rem] leading-tight md:text-[2.5rem]">{g.title}</h2>
            <p className="mt-2 text-[17px] leading-relaxed text-gilt">{g.summary}</p>
            <dl className="mt-5 border-t hairline">
              {g.rows.map(([k, v]) => (
                <div key={k} className="grid gap-1 border-b hairline py-3.5 sm:grid-cols-[11rem_1fr] sm:gap-5">
                  <dt className="text-[15px] font-medium uppercase tracking-[0.08em] text-stone-500">{k}</dt>
                  <dd className="text-[17px] leading-snug text-fg md:text-lg">{v}</dd>
                </div>
              ))}
            </dl>
            {g.note ? <p className="mt-4 text-[15px] leading-relaxed text-stone-500">{g.note}</p> : null}
          </section>
        ))}
      </div>

      <section className="container-x pb-14 md:pb-20">
        <div role="note" className="border-l-2 border-gilt bg-raised px-6 py-5 text-[17px] leading-relaxed text-stone-700">
          <b className="font-medium text-fg">Şartname sözleşmenin ekidir.</b> Buradaki standartlar genel teknik şartnamemizin
          özetidir ({fmtDate(spec.updated)}). Her binada geçerli olan, kat malikleriyle imzalanan sözleşmenin ekindeki
          şartnamedir; maliklerin talebiyle eşdeğer veya daha üst nitelikte malzemeyle değiştirilebilir. Sözleşmede nelere
          bakmanız gerektiğini{" "}
          <Link href="/kentsel-donusum/bilgi-bankasi/muteahhit-sozlesmesinde-dikkat-edilecekler/" className="text-accent underline underline-offset-4">
            bilgi bankasında
          </Link>{" "}
          anlattık.
        </div>
      </section>
      <KbFooterCta />
      <JsonLd data={webPageLd({ type: "WebPage", name: TITLE, description: DESCRIPTION, path: PATH, dateModified: spec.updated })} />
    </>
  );
}
