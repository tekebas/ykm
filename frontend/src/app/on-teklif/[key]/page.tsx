import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PreQuoteResponse } from "@/components/prequote/PreQuoteResponse";
import { date, money, qty, type PreQuoteData } from "@/components/prequote/types";
import { leadsApi } from "@/lib/backend";
import { withBase } from "@/lib/site";

const phoneLabel = (e164: string) => {
  const m = /^\+90(\d{3})(\d{3})(\d{2})(\d{2})$/.exec(e164);
  return m ? `0${m[1]} ${m[2]} ${m[3]} ${m[4]}` : e164;
};

export const dynamic = "force-dynamic";

// Kişiye özel belge: indekslenmez, paylaşım önizlemesinde içerik göstermez
export const metadata: Metadata = {
  title: "Ön teklifiniz",
  robots: { index: false, follow: false },
  openGraph: null,
  twitter: null,
};

async function load(key: string): Promise<PreQuoteData | null> {
  if (!/^[A-Za-z0-9_-]{16,40}$/.test(key)) return null;
  const res = await leadsApi(`prequotes/${key}/`);
  if (!res.ok) return null;
  return (await res.json()) as PreQuoteData;
}

export default async function PreQuotePage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const pq = await load(key);
  if (!pq) notFound();
  const place = [pq.neighbourhood, pq.district, "İstanbul"].filter(Boolean).join(", ");
  const priced = pq.lines.some((l) => l.unit_price != null);

  return (
    <div className="bg-sand">
      <div className="container-x py-14 md:py-20">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <header className="min-w-0 lg:col-span-4">
            <div className="lg:sticky lg:top-28">
              <p className="eyebrow text-brand">Ön teklif · {pq.number}</p>
              <h1 className="display mt-6 text-[2.6rem] leading-[1.04] md:text-5xl">
                {pq.customer_first_name ? `Sayın ${pq.customer_first_name}, ön teklifiniz` : "Ön teklifiniz"}
              </h1>
              <dl className="mt-8 space-y-3 border-t hairline pt-6 text-[15px]">
                <div className="flex justify-between gap-4"><dt className="text-stone-600">Teklif türü</dt><dd>{pq.kind_label}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-stone-600">Konum</dt><dd className="text-right">{place}</dd></div>
                {pq.sent_at ? <div className="flex justify-between gap-4"><dt className="text-stone-600">Tarih</dt><dd>{date(pq.sent_at)}</dd></div> : null}
                <div className="flex justify-between gap-4"><dt className="text-stone-600">Geçerlilik</dt><dd>{date(pq.valid_until)}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-stone-600">Durum</dt><dd>{pq.status_label}</dd></div>
              </dl>
              <a href={withBase(`/api/on-teklif/${key}/pdf/`)} className="link-line mt-8 text-ink" target="_blank" rel="noopener">
                PDF olarak indir
              </a>
            </div>
          </header>

          <div className="min-w-0 space-y-10 lg:col-span-8">
            <section className="bg-white p-6 md:p-10">
              {pq.summary ? <p className="text-lg font-light leading-relaxed">{pq.summary}</p> : null}

              {pq.terms.length ? (
                <>
                  <h2 className="eyebrow mt-8 text-brand">Ana şartlar</h2>
                  <dl className="mt-4">
                    {pq.terms.map((t) => (
                      <div key={t.label} className="flex justify-between gap-6 border-b hairline py-3 text-[15px]">
                        <dt className="text-stone-600">{t.label}</dt>
                        <dd className="text-right font-medium">{t.value}</dd>
                      </div>
                    ))}
                  </dl>
                </>
              ) : null}

              {pq.lines.length ? (
                <>
                  <h2 className="eyebrow mt-10 text-brand">Kalemler</h2>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[520px] text-left text-[15px]">
                      <thead>
                        <tr className="eyebrow border-b border-brand !text-[10px] text-stone-600">
                          <th className="py-3 font-normal">Kalem</th>
                          <th className="py-3 text-right font-normal">Miktar</th>
                          {priced ? <th className="py-3 text-right font-normal">Birim fiyat</th> : null}
                          {priced ? <th className="py-3 text-right font-normal">Tutar</th> : null}
                        </tr>
                      </thead>
                      <tbody>
                        {pq.lines.map((l, i) => (
                          <tr key={i} className="border-b hairline align-top">
                            <td className="py-3 pr-4">
                              {l.label}
                              {l.detail ? <span className="block text-sm text-stone-500">{l.detail}</span> : null}
                            </td>
                            <td className="py-3 text-right whitespace-nowrap">{qty(l.quantity, l.unit)}</td>
                            {priced ? <td className="py-3 text-right whitespace-nowrap">{money(l.unit_price)}</td> : null}
                            {priced ? <td className="py-3 text-right whitespace-nowrap">{money(l.amount)}</td> : null}
                          </tr>
                        ))}
                      </tbody>
                      {pq.total ? (
                        <tfoot>
                          <tr className="bg-stone-100">
                            <td className="py-3 pl-2 font-medium" colSpan={priced ? 3 : 1}>
                              Toplam <span className="text-sm font-normal text-stone-500">({pq.prices_include_vat ? "KDV dahil" : "KDV hariç"})</span>
                            </td>
                            <td className="py-3 pr-2 text-right font-medium whitespace-nowrap">{money(pq.total)}</td>
                          </tr>
                        </tfoot>
                      ) : null}
                    </table>
                  </div>
                </>
              ) : null}

              {pq.assumptions.length ? (
                <>
                  <h2 className="eyebrow mt-10 text-brand">Varsayımlar ve kapsam</h2>
                  <ul className="mt-4 list-disc space-y-2 pl-5 text-[15px] font-light text-stone-700">
                    {pq.assumptions.map((a) => <li key={a}>{a}</li>)}
                  </ul>
                </>
              ) : null}

              {pq.support_program_note ? (
                <>
                  <h2 className="eyebrow mt-10 text-brand">Devlet destekleri</h2>
                  <p className="mt-4 text-[15px] font-light text-stone-700">{pq.support_program_note}</p>
                </>
              ) : null}

              <p className="mt-10 border-l-2 border-gilt bg-stone-50 p-4 text-sm leading-relaxed text-stone-600">{pq.disclaimer}</p>
            </section>

            <PreQuoteResponse accessKey={key} initial={pq} />

            <p className="text-sm text-stone-600">
              Sorularınız için: {pq.company.name}
              {pq.company.phone ? <> · <a className="underline" href={`tel:${pq.company.phone}`}>{phoneLabel(pq.company.phone)}</a></> : null}
              {pq.company.email ? <> · <a className="underline" href={`mailto:${pq.company.email}`}>{pq.company.email}</a></> : null}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
