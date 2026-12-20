"use client";

import { useState } from "react";

import { useT } from "@/i18n/client";

/**
 * Tıklanabilir e-posta (mailto:) + "Kopyala" düğmesi. JS yoksa bağlantı yine çalışır; kopyalama
 * desteklenmiyorsa düğme adresi seçili bırakır.
 */
export function CopyEmail({ email, className = "" }: { email: string; className?: string }) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      const el = document.getElementById("footer-email");
      if (el) window.getSelection()?.selectAllChildren(el);
    }
  };
  return (
    <span className={`inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1 ${className}`}>
      <a id="footer-email" href={`mailto:${email}`} className="py-2 text-lg text-fg underline decoration-gilt/60 underline-offset-4 hover:text-gilt">
        {email}
      </a>
      <button
        type="button"
        onClick={copy}
        className="min-h-11 border border-white/20 px-3.5 text-[13px] font-medium uppercase tracking-[0.14em] text-stone-700 transition-colors hover:border-gilt hover:text-gilt"
        aria-label={t("{email} adresini kopyala", { email })}
      >
        {copied ? t("Kopyalandı") : t("Kopyala")}
      </button>
      <span role="status" className="sr-only">
        {copied ? t("E-posta adresi panoya kopyalandı") : ""}
      </span>
    </span>
  );
}
