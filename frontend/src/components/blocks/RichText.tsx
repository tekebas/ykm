/** Wagtail'den gelen HTML (editör içeriği; backend expand_db_html ile üretir). */
export function RichText({ html, className = "" }: { html: string; className?: string }) {
  return <div className={`prose-ykm ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}
