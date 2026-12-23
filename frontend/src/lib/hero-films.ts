/**
 * Ana sayfa vitrininde kapak fotoğrafının yerine oynayan kısa, sessiz ve yazısız proje filmleri.
 * Anahtar: proje sayfasının son adres parçası (Türkçe ve çeviri adresleri). Dosyalar public/video altında;
 * kurgu `scripts/build_hero_film.sh` ile özgün tanıtım filminden yeniden üretilir.
 */
export type HeroFilm = { src: string; srcMobile: string; seconds: number };

const BAHCELIEVLER: HeroFilm = {
  src: "/video/bahcelievler-vitrin.mp4",
  srcMobile: "/video/bahcelievler-vitrin-mobil.mp4",
  seconds: 15.4,
};

const FILMS: Record<string, HeroFilm> = {
  "bahcelievler-konut-projesi": BAHCELIEVLER,
  "bahcelievler-residential-project": BAHCELIEVLER,
};

export function heroFilm(path: string): HeroFilm | undefined {
  return FILMS[path.split("/").filter(Boolean).at(-1) ?? ""];
}
