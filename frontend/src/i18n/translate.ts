import type { Lang } from "./config";
import ar from "./messages/ar";
import en from "./messages/en";

/**
 * Arayüz metinleri gettext biçiminde: anahtar Türkçe metnin kendisidir (`t("Projeler")`). Türkçe sitede
 * metin olduğu gibi görünür; İngilizce/Arapça sözlükte yoksa Türkçeye düşer (`npm run i18n:check` eksikleri listeler).
 * Değişken: `t("{n} daire", { n: 12 })`.
 */
export type Messages = Record<string, string>;
export type TFunction = (text: string, vars?: Record<string, string | number | null | undefined>) => string;

export const MESSAGES: Record<Lang, Messages> = { tr: {}, en, ar };

export function interpolate(text: string, vars?: Record<string, string | number | null | undefined>) {
  return vars ? text.replace(/\{(\w+)\}/g, (m, k) => (vars[k] === undefined || vars[k] === null ? m : String(vars[k]))) : text;
}

export function makeT(lang: Lang, messages: Messages = MESSAGES[lang]): TFunction {
  return (text, vars) => interpolate(messages[text] ?? text, vars);
}
