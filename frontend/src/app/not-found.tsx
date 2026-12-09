import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center">
      <h1 className="text-3xl font-bold">Sayfa bulunamadı</h1>
      <p className="mt-4 text-stone-700">Aradığınız sayfa taşınmış veya kaldırılmış olabilir.</p>
      <Link href="/" className="mt-8 inline-block text-brand underline">Ana sayfaya dön</Link>
    </div>
  );
}
