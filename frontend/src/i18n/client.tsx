"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";

import { DEFAULT_LANG, LANG_META, type Lang } from "./config";
import { localizeWith } from "./localize";
import { makeT, type Messages, type TFunction } from "./translate";

type Ctx = { lang: Lang; t: TFunction; links: Record<string, string> };

const LangContext = createContext<Ctx>({ lang: DEFAULT_LANG, t: makeT(DEFAULT_LANG, {}), links: {} });

/**
 * İstemci bileşenleri için dil bağlamı. `messages` yalnız geçerli dilin sözlüğü (Türkçede boş),
 * `links` istemci bileşenlerinin verdiği CMS sayfa yollarının çevirisi (Türkçe yol → bu dildeki yol).
 */
export function LangProvider({ lang, messages, links, children }: { lang: Lang; messages: Messages; links: Record<string, string>; children: ReactNode }) {
  const value = useMemo(() => ({ lang, t: makeT(lang, messages), links }), [lang, messages, links]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext).lang;
export const useT = () => useContext(LangContext).t;
export const useIntlLocale = () => LANG_META[useContext(LangContext).lang].intl;

/** Türkçe site içi yol → geçerli dildeki yol (kod sayfaları + layout'un verdiği CMS sayfaları). */
export function useLocalize() {
  const { lang, links } = useContext(LangContext);
  return useMemo(() => (href: string) => localizeWith(href, lang, links), [lang, links]);
}
