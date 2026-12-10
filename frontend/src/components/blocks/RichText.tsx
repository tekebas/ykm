import { BASE_PATH } from "@/lib/site";

/** Kök-göreli href/src'lere basePath ekler (CMS iç linkleri `/hakkimizda/` gibi gelir). */
const withBaseHtml = (html: string) =>
  BASE_PATH ? html.replace(/\b(href|src)="\/(?!\/)/g, `$1="${BASE_PATH}/`) : html;

/** Wagtail'den gelen HTML (editör içeriği; backend expand_db_html ile üretir). */
export function RichText({ html, className = "" }: { html: string; className?: string }) {
  return <div className={`prose-ykm ${className}`} dangerouslySetInnerHTML={{ __html: withBaseHtml(html) }} />;
}
