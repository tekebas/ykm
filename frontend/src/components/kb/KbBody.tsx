import { Fragment } from "react";

import { LocalLink } from "@/components/LocalLink";

import type { KbBlock } from "@/lib/kb";

/** `**kalın**` ve `[metin](yol)` satır içi biçimleri. Başka HTML/Markdown işlenmez (içerik güvenli kalır). */
export function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g);
  return (
    <>
      {parts.map((p, i) => {
        const bold = p.match(/^\*\*([^*]+)\*\*$/);
        if (bold) return <strong key={i} className="font-medium text-fg">{bold[1]}</strong>;
        const link = p.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
        if (link) {
          const cls = "text-accent underline decoration-gilt/50 underline-offset-4 hover:text-accent-strong";
          return link[2].startsWith("/") ? (
            <LocalLink key={i} href={link[2]} className={cls}>{link[1]}</LocalLink>
          ) : (
            <a key={i} href={link[2]} rel="noopener" className={cls}>{link[1]}</a>
          );
        }
        return <Fragment key={i}>{p}</Fragment>;
      })}
    </>
  );
}

/** Tablo: masaüstünde klasik tablo; mobilde her satır etiketli bir karta dönüşür (yatay kaydırma yok). */
export function KbTable({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="my-7">
      <table className="hidden w-full border-collapse text-start text-[17px] md:table">
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col" className="border-b border-gilt/50 py-3 pe-6 text-[15px] font-medium uppercase tracking-[0.12em] text-gilt">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={ri} className="border-b hairline">
              {r.map((c, ci) =>
                ci === 0 ? (
                  <th key={ci} scope="row" className="py-3.5 pe-6 align-top font-medium text-fg"><Inline text={c} /></th>
                ) : (
                  <td key={ci} className="py-3.5 pe-6 align-top text-stone-700"><Inline text={c} /></td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {head.length === 2 ? (
        // İki sütunlu tablo: mobilde tek kutuda etiket/değer satırları
        <dl className="border border-white/15 bg-raised px-5 md:hidden">
          {rows.map((r, ri) => (
            <div key={ri} className="border-b hairline py-3.5 last:border-b-0">
              <dt className="text-[15px] font-medium text-gilt"><Inline text={r[0]} /></dt>
              <dd className="mt-0.5 text-[17px] leading-snug text-fg"><Inline text={r[1]} /></dd>
            </div>
          ))}
        </dl>
      ) : (
        <div className="grid gap-3 md:hidden">
          {rows.map((r, ri) => (
            <dl key={ri} className="border border-white/15 bg-raised p-5">
              <dt className="text-lg font-medium text-fg"><Inline text={r[0]} /></dt>
              {r.slice(1).map((c, ci) => (
                <div key={ci} className="mt-2 flex items-baseline justify-between gap-x-4">
                  <dt className="shrink-0 text-[15px] text-stone-500">{head[ci + 1]}</dt>
                  <dd className="text-end text-[17px] text-stone-700"><Inline text={c} /></dd>
                </div>
              ))}
            </dl>
          ))}
        </div>
      )}
    </div>
  );
}

export function KbBody({ blocks }: { blocks: KbBlock[] }) {
  return (
    <div className="text-lg leading-[1.75] text-stone-700">
      {blocks.map((b, i) => {
        switch (b.type) {
          case "p":
            return <p key={i} className="my-5"><Inline text={b.text} /></p>;
          case "h":
            return <h2 key={i} className="display mb-3 mt-12 text-[1.9rem] leading-tight text-fg md:text-[2.4rem]">{b.text}</h2>;
          case "note":
            return (
              <p key={i} role="note" className="my-7 border-s-2 border-gilt bg-raised px-5 py-4 text-[17px] text-fg">
                <Inline text={b.text} />
              </p>
            );
          case "list":
            return b.ordered ? (
              <ol key={i} className="my-6 grid gap-3">
                {b.items.map((it, n) => (
                  <li key={n} className="flex gap-4">
                    <span className="phone mt-0.5 flex size-8 shrink-0 items-center justify-center border border-gilt/60 text-[15px] text-gilt" aria-hidden="true">{n + 1}</span>
                    <span><Inline text={it} /></span>
                  </li>
                ))}
              </ol>
            ) : (
              <ul key={i} className="my-6 grid gap-2.5">
                {b.items.map((it, n) => (
                  <li key={n} className="relative ps-6">
                    <span className="absolute start-0 top-[0.85em] h-px w-3.5 bg-gilt" aria-hidden="true" />
                    <Inline text={it} />
                  </li>
                ))}
              </ul>
            );
          case "table":
            return <KbTable key={i} head={b.head} rows={b.rows} />;
        }
      })}
    </div>
  );
}
