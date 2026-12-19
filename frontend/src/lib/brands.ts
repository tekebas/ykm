/**
 * Marka mimarisi (ufuk, 12/2026): Kanca İnşaat çatı markadır; YKM ve Bir İstanbul Yapı onun kuruluşlarıdır.
 * Sabit ibare: "YKM, Kanca İnşaat'ın bir kuruluşudur." (CLAUDE.md). Eski "YKM Grup şirketi" ifadesi kullanılmaz.
 */
export const BRAND_STATEMENT = "YKM, Kanca İnşaat'ın bir kuruluşudur.";

/** Üst menüde logonun altında görünen satır (ufuk, 2026-12-19). Alt bilgide kullanılmaz. */
export const LOGO_TAGLINE = "YKM Yapı, Kanca İnşaat kuruluşudur";

export const FOUNDING = { year: 1992, founder: "Kemal Kanca", leader: "Yusuf Kanca", partner: "Mehmet Yıldız" } as const;

export type SubBrand = { key: string; name: string; role: string; description: string; url?: string };

export const SUB_BRANDS: SubBrand[] = [
  {
    key: "ykm",
    name: "YKM",
    role: "Kanca İnşaat kuruluşu",
    description: "Kentsel dönüşüm ve konut projelerinde Kanca İnşaat güvencesiyle çalışan grup markamız.",
  },
  {
    key: "bir-istanbul-yapi",
    name: "Bir İstanbul Yapı",
    role: "Kanca İnşaat kuruluşu",
    description: "Elmas İstanbul Konakları ve İstanbul Rezidans gibi konut projelerimizin satış ve tanıtım markası.",
    url: "https://biristanbulyapi.com",
  },
];
