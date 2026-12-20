import { lang as rootLang } from "next/root-params";

import { DEFAULT_LANG, isLang, type Lang } from "./config";
import { makeT } from "./translate";

/** Geçerli sayfanın dili (app/[lang] kök parametresi). Sunucu bileşenlerinde ve metadata'da. */
export async function getLang(): Promise<Lang> {
  const value = await rootLang();
  return isLang(value) ? value : DEFAULT_LANG;
}

/** Sunucu bileşeni için çeviri fonksiyonu: `const t = await getT(); t("Projeler")`. */
export async function getT() {
  return makeT(await getLang());
}
