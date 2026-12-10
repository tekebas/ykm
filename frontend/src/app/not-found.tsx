import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-x py-32 md:py-44">
      <p className="eyebrow text-brand">404</p>
      <h1 className="display mt-6 text-6xl md:text-8xl">Sayfa bulunamadı</h1>
      <p className="mt-6 max-w-lg text-lg font-light text-stone-600">Aradığınız sayfa taşınmış veya kaldırılmış olabilir.</p>
      <Link href="/" className="link-line mt-12 text-ink">Ana sayfaya dön</Link>
    </div>
  );
}
