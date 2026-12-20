import type { Lang } from "@/i18n/config";

import tr from "../../../content/kentsel-donusum/daire-yapilari.json";
import ar from "../../../content/kentsel-donusum/daire-yapilari.ar.json";
import en from "../../../content/kentsel-donusum/daire-yapilari.en.json";

export type ApartmentGroup = { key: string; title: string; summary: string; rows: string[][]; note?: string };
export type ApartmentSpec = { title: string; updated: string; source: string; intro: string; highlights: { value: string; label: string }[]; groups: ApartmentGroup[] };

/** Daire Yapılarımız içeriği. Çeviriler aynı yapıda ayrı dosyalarda (daire-yapilari.<dil>.json); Türkçe metin esastır. */
const SPECS: Record<Lang, ApartmentSpec> = { tr: tr as ApartmentSpec, en: en as ApartmentSpec, ar: ar as ApartmentSpec };

export const apartmentSpec = (lang: Lang = "tr"): ApartmentSpec => SPECS[lang];
