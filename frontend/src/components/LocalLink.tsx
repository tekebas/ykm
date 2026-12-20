"use client";

import Link from "next/link";
import type { ComponentProps } from "react";

import { useLocalize } from "@/i18n/client";

/** Türkçe site içi yolu geçerli dile çeviren `Link` (istemci ve sunucu bileşenlerinin içinden kullanılabilir). */
export function LocalLink({ href, ...rest }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const L = useLocalize();
  return <Link href={L(href)} {...rest} />;
}
