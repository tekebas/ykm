import type { Lang } from "./config";
import ar from "./messages/ar";
import en from "./messages/en";

/**
 * Arayüz metinleri gettext biçiminde: anahtar Türkçe metnin kendisidir (`t("Projeler")`). Türkçe sitede
 * metin olduğu gibi görünür; İngilizce/Arapça sözlükte yoksa Türkçeye düşer (`npm run i18n:check` eksikleri listeler).
 * Değişken: `t("{n} daire", { n: 12 })`.
 * Çoğul: çeviride `{n#one:# apartment|other:# apartments}` yazılır; `#` sayının yerini alır, biçim
 * dilin çoğul kuralına göre seçilir (Arapça: zero/one/two/few/many/other). Bulunmayan biçim `other`a düşer.
 * Bağlam: aynı Türkçe sözcük başka dilde farklı çevrilecekse anahtara ` [bağlam]` eklenir
 * (`t("Proje [sayaç]")`); Türkçe sitede köşeli parantezli kısım gösterilmez.
 */
export type Messages = Record<string, string>;
export type TFunction = (text: string, vars?: Record<string, string | number | null | undefined>) => string;

export const MESSAGES: Record<Lang, Messages> = { tr: {}, en, ar };

const pluralRules = new Map<string, Intl.PluralRules>();

function pluralForm(lang: string, value: string | number, spec: string) {
  const forms = Object.fromEntries(
    spec.split("|").map((part) => {
      const i = part.indexOf(":");
      return [part.slice(0, i).trim(), part.slice(i + 1)];
    }),
  );
  const num = typeof value === "number" ? value : Number(String(value).replace(/[.\s]/g, "").replace(",", "."));
  let rules = pluralRules.get(lang);
  if (!rules) pluralRules.set(lang, (rules = new Intl.PluralRules(lang)));
  const category = Number.isFinite(num) ? rules.select(num) : "other";
  const form = forms[category] ?? forms.other ?? "#";
  return form.replace(/#/g, String(value));
}

export function interpolate(text: string, vars?: Record<string, string | number | null | undefined>, lang = "tr") {
  if (!vars) return text;
  return text.replace(/\{(\w+)(?:#([^{}]*))?\}/g, (m, k, spec) => {
    const v = vars[k];
    if (v === undefined || v === null) return m;
    return spec ? pluralForm(lang, v, spec) : String(v);
  });
}

export function makeT(lang: Lang, messages: Messages = MESSAGES[lang]): TFunction {
  return (text, vars) => interpolate(messages[text] ?? text.replace(/\s\[[^\]]+\]$/, ""), vars, lang);
}
