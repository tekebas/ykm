import Link from "next/link";

import type { SiteInfo } from "@/lib/types";

/** +902323263535 → 0232 326 35 35 (TR sabit/mobil); diğerleri olduğu gibi. */
export function displayPhone(e164: string) {
  const m = e164.replace(/\s/g, "").match(/^\+90(\d{3})(\d{3})(\d{2})(\d{2})$/);
  return m ? `0${m[1]} ${m[2]} ${m[3]} ${m[4]}` : e164;
}

export function SiteFooter({ site }: { site: SiteInfo }) {
  const o = site.organization;
  return (
    <footer className="mt-16 border-t border-stone-200 bg-stone-50">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm text-stone-700 md:grid-cols-3">
        <div>
          <p className="font-semibold text-stone-900">{o.legal_name}</p>
          {o.address.street_address ? (
            <address className="mt-2 not-italic">
              {o.address.street_address}, {o.address.district}/{o.address.city}
            </address>
          ) : null}
          {o.phone ? <p className="mt-1"><a href={`tel:${o.phone}`}>{displayPhone(o.phone)}</a></p> : null}
          {o.email ? <p><a href={`mailto:${o.email}`}>{o.email}</a></p> : null}
        </div>
        {site.served_districts.length ? (
          <div>
            <p className="font-semibold text-stone-900">
              {site.serves_all_istanbul ? "İstanbul'un tüm ilçeleri" : "Hizmet bölgeleri"}
            </p>
            {site.serves_all_istanbul ? (
              <p className="mt-2">
                <Link href="/kentsel-donusum/istanbul/">İlçe rehberleri</Link>
              </p>
            ) : null}
            <ul className="mt-2 grid grid-cols-2 gap-1">
              {/* Hepsi hizmet bölgesindeyse yalnız yayında rehberi olan ilçeler listelenir */}
              {site.served_districts.filter((d) => !site.serves_all_istanbul || d.guide_path).map((d) => (
                <li key={d.slug}>
                  {d.guide_path ? <Link href={d.guide_path}>{d.name}</Link> : d.name}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <div>
          <p className="font-semibold text-stone-900">Kurumsal</p>
          <ul className="mt-2 space-y-1">
            <li><Link href="/hakkimizda/">Hakkımızda</Link></li>
            <li><Link href="/iletisim/">İletişim</Link></li>
            <li><Link href="/kvkk/">KVKK Aydınlatma Metni</Link></li>
            <li><Link href="/gizlilik-politikasi/">Gizlilik Politikası</Link></li>
            <li><Link href="/cerez-politikasi/">Çerez Politikası</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
