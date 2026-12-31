# Kanca İnşaat web sitesi: sabit kurallar

Canlı site: https://kancainsaat.com.tr. Monorepo: `backend/` (Django + Wagtail headless + DRF) ve `frontend/` (Next.js App Router, Tailwind 4).
Bu dosyadaki kurallar her oturumda geçerlidir. Bir kural değişecekse önce bu dosya güncellenir.

## 1. Tema: lacivert + fildişi, tek kaynaktan
- Renkler yalnız `frontend/src/app/globals.css` içindeki tokenlardan gelir. Bileşenlerde hex renk yazılmaz.
- Palet (`:root`): `--navy-950 #0a0f2e`, `--navy-900 #0f1640`, `--navy-800 #151d52` (lacivert zemin), `--navy-700 #1c2664`, `--navy-600 #243078`, `--navy-500 #33429a`; altın `--gold-400 #d6b57c`, `--gold-300 #e7cfa3`, `--gold-600 #a8854c`, `--gold-700 #7a5c28` (açık zeminde altın metin); fildişi `--ivory-50 #fffdf8`, `--ivory-100 #f7f2e8` (açık bölüm zemini), `--ivory-200 #eee7d8`.
- Sayfa lacivert ve fildişi bölümlerin dönüşümüyle akar (12/2026 "canlı" revizyon). Ton kapsayıcıya verilir: `tone-ivory` (açık), `tone-navy` / `bg-night` (koyu), `tone-gold` (altın bant). İçerideki anlamsal sınıflar tona göre kendiliğinden döner; bileşende tona özel renk yazılmaz.
- Anlamsal sınıflar: `bg-ground` (bölüm zemini), `bg-raised` (bir ton koyu), `bg-surface` (kart), `bg-night` (en koyu bant), `text-fg` (metin), `text-stone-*` (ikincil metin; sayı büyüdükçe zeminden uzaklaşır), `text-accent` / `text-gilt` (vurgu), `hairline` çizgiler.
- Kullanılmayacak eski sınıflar: `bg-paper`, `bg-sand`, `text-ink`, `text-brand`, `bg-white`, `btn-ink`, `btn-outline`. Düğmeler: `btn btn-gilt`, `btn btn-outline-light`.
- Fotoğrafın üstüne koyu katman yalnız yazının okunacağı kadar konur (alt/sol degrade); görsel `opacity` ile karartılmaz.
- Köşeler düz (radius 0). Yazı tipleri: Cormorant Garamond (başlık, büyük ve yarı kalın), Jost (metin).

## 2. Tipografi ve dokunma hedefleri (önce mobil, 390x844)
- Gövde metni en az 17px, satır aralığı 1.65. Menü ve düğme yazısı en az 14px büyük harf. 14px altı yalnız etiket/dipnot olabilir, 12px altı hiçbir yerde olmaz.
- Tıklanabilir her öğe en az 44x44px.
- Metin kontrastı her iki zeminde en az 4.5:1 (ikincil metin için `text-stone-600` ve üstü).

## 3. Logo: `K KANCA`
- Logo yalnız sade geometrik tek **K** monogramı + **KANCA** yazısıdır. K'nin altında kanca/vinç sembolü YOKTUR ve geri eklenmez.
- KANCA yazısı monogramın boyuna yakın büyüklüktedir; altındaki İNŞAAT yazısı K harfinin gövdesinden son A'nın sağ kenarına kadar yayılır (İ, K'nin gövdesiyle aynı hizada; harfler eşit aralıklı) ve 50 px yüksekliğindeki logoda okunur kalmalıdır (ölçekler `build_logo.py` içinde `KANCA_SCALE`, `INSAAT_SCALE`; küçültülmez).
- Kaynak: `frontend/scripts/build_logo.py` (çıktılar `frontend/public/brand/`, `src/app/icon.svg`, `apple-icon.png`). Logo dosyaları elle düzenlenmez; betik değiştirilip yeniden üretilir.
- Kodda logo yolu yalnız `BRAND_LOGO` (`frontend/src/lib/site.ts`) üzerinden kullanılır. `logo-header-on-dark` gibi eski dosya adlarına başvuru olmaz.

## 4. Marka hiyerarşisi
- Ana marka Kanca İnşaat (1992, kurucu Kemal Kanca; bugün 2. nesil Yusuf Kanca ile Mehmet Yıldız yürütür; ikisi için de unvan yazılmaz, site sahibi 2026-12-19).
- Alt markalar: **YKM** ve **Bir İstanbul Yapı**. Kalıp cümle aynen: `YKM, Kanca İnşaat'ın bir kuruluşudur.` (`frontend/src/lib/brands.ts` içindeki `BRAND_STATEMENT`).
- Bu cümle alt bilgide (footer) yer ALMAZ (site sahibi 12/2026); Hakkımızda'daki markalar bölümünde kalır. Alt bilgide yalnız "Markalarımız: YKM · Bir İstanbul Yapı" satırı vardır.
- Üst menüde logonun altında tek satır `YKM Yapı, Kanca İnşaat kuruluşudur` yazar (site sahibi 2026-12-19; `LOGO_TAGLINE`, logo dosyasına gömülmez, alt bilgide yer almaz).
- "Bir YKM Grup şirketidir" ifadesi ve logoda "YKM GRUP" alt yazısı kullanılmaz (hiyerarşi tersine döndü).

## 5. Alt bilgi
- En alt satırda `info@kancainsaat.com.tr` yer alır: `mailto:` bağlantısı + kopyalama düğmesi (`CopyEmail`, adres `CONTACT_EMAIL`).

## 6. Görseller
- Yeni eklenen her proje/dekor görseli `python3 scripts/grade_images.py` ile işlenir (renk dengesi, kontrast, lacivert tonlama, netlik; rapor `scripts/image-report.json`). Betiğin "düşük çözünürlük" uyarısı verdiği görsel kapak/hero olarak kullanılmaz; daha büyük özgün dosya istenir.
- Yapay zekâ ile üretilen görsel yalnız dekoratif kullanılır, gerçek proje gibi sunulmaz.
- Sitede foto sayısı, "Görselleştirme/3D" etiketi, "Temsili görsel" yazısı ve "Son güncelleme" tarihi gösterilmez.

## 7. Yasak / kaldırılmış modüller
- **Kat karşılığı paylaşım hesaplayıcısı yoktur** ve geri eklenmez: sayfası, hesaplama aracı, `#kat-karsiligi` çapası, menü/CTA bağlantısı olmaz.
  (Bir çalışma modeli ve talep türü olarak "kat karşılığı" sözcüğü rehber metinlerinde ve ön analiz formunda geçebilir; yasak olan hesaplama modülüdür.)
- Three.js / 3D sahne yoktur.
- Firma hakkında uydurma rakam, proje, müşteri yorumu yazılmaz. Bilinmeyen bilgi boş bırakılır.

## 8. Kentsel dönüşüm bilgi deposu
- İçerik repo içinde JSON: `frontend/content/kentsel-donusum/` (`bilgi-bankasi/*.json`, `kaynaklar/*.json`, `daire-yapilari.json`, `birim-fiyatlar.json`). Şema: `frontend/src/lib/kb/types.ts`.
- Her değişiklikten sonra `cd frontend && npm run kb`. Yalnız `review.status: "yayinda"` olan içerik sitede görünür; dışarıdan derlenen her şey `taslak` girer ve bir insan onaylar.
- Rakam içeren her madde resmi kaynağa (Bakanlık, Resmî Gazete) bağlanır ve `updated` tarihi taşır. Ham anlatımı bu şemaya çevirmek için `kentsel-donusum-ingest` skill'i kullanılır.
- 3 milyon TL'lik Bakanlık kredisinin sabitleri tek yerde: `frontend/src/lib/support-loan.ts`. Rakam değişirse orası, ilgili bilgi bankası maddesi, `backend/apps/pages/content/support.py` ve `frontend/src/lib/geo.ts` birlikte güncellenir.

## 8b. Çok dilli site (İngilizce + Arapça)
- Türkçe varsayılan dildir ve adresleri değişmez. İngilizce `/en/`, Arapça `/ar/` (sağdan sola). Adres parçaları iki dilde de İngilizcedir; Arapça harfli adres yoktur.
- Arayüz metinleri `t("Türkçe metin")` ile yazılır; karşılıkları `frontend/src/i18n/messages/{en,ar}.ts`. Yeni metin eklenince `cd frontend && npm run i18n:check` 0 eksik vermelidir (CI'da da çalışır).
- Sabit kod sayfalarının adresleri `frontend/src/i18n/config.ts` içindeki `STATIC_SEGMENTS`. Site içi bağlantılar Türkçe yolla yazılır, dile çevirme `getLocalizer` / `localizeHtml` ile yapılır.
- CMS sayfa çevirileri sözlükten üretilir: `backend/apps/pages/content/i18n/{en,ar}/*.json`, adresler `slugs.json`, ilçe rehberleri `content/i18n/districts.py`. Uygulama: `manage.py sync_translations` (eksik metni olan sayfa taslak kalır).
- Bilgi bankası çevirileri `frontend/content/kentsel-donusum/i18n/{en,ar}/<türkçe-slug>.json`; blok sayısı ve türleri Türkçeyle aynı olmalıdır (`npm run kb` denetler). Türkçe madde değişince çevirisi de güncellenir.
- Çevirilerde rakam, tarih, proje ve kişi bilgisi Türkçe metinle birebir aynıdır; yeni bilgi eklenmez. Marka, proje ve ilçe adları Latin harfle kalır. Hukuki metin çevirilerinde "bağlayıcı olan Türkçe metindir" notu bulunur.

## 8c. Sayfaların Markdown sürümü (deneme, 12/2026)
- Her içerik sayfası `.md` adresinde de yayınlanır; metin HTML ile aynı kaynaktan üretilir (`frontend/src/lib/page-md.ts`), elle kopya tutulmaz. Yeni kod sayfası eklenince oraya da eklenir ya da `md-path.ts` içindeki `NO_MARKDOWN` listesine yazılır.
- Bota özel içerik sunulmaz (User-Agent ayrımı yok); yalnız `Accept: text/markdown` ile istenince Markdown döner. `.md` adresleri `noindex`tir, sitemap'e girmez.

## 8d. Olmayan adresler (404)
- Olmayan adres proxy'de yakalanır ve 404 koduyla `app/[lang]/sayfa-yok` sayfasına yazılır (`frontend/src/lib/page-exists.ts`); böylece "Sayfa bulunamadı" metni sunucudan gelen HTML'de olur. Sayfa içindeki `notFound()` yalnız yedektir: Next.js onun gövdesini boş gönderir, botlar okuyamaz.
- Yeni kod sayfası `STATIC_SEGMENTS`'e eklenmezse 404 döner.

## 9. Her değişiklikten sonra kontrol
```
bash scripts/check-site.sh          # eski logo, kat karşılığı hesaplayıcısı, sabit renk, bilgi deposu
cd frontend && npm run lint && npm run typecheck
cd backend && python manage.py test
```
`.claude/settings.json` içindeki hook, her dosya düzenlemesinden sonra `scripts/check-site.sh` çalıştırır; CI da aynı betiği koşar.
Görsel denetim: `qa-mobile-ui` alt ajanı (Playwright varsa ekran görüntüsüyle, yoksa metin/HTML dökümüyle).

## 10. Yayın
- Canlı içerik Wagtail veritabanındadır; metin değişiklikleri tekrar çalıştırılabilir yönetim komutlarıyla taşınır (bu revizyon: `apply_site_revision`, görseller: `import_portfolio`). Adımlar `deploy/README.md` içinde.
- Sunucu başka bir canlı mağazayla ortaktır: yalnız `/opt/ykm` ve `ykm` compose projesine dokunulur. Canlıya alma her seferinde site sahibinin onayıyla yapılır.

## Bekleyen işler (arayüzü hazır, veri bekliyor)
- İmar durumu sorgusu (yalnız İstanbul) yayında (19.12.2026, site sahibi onayı): `/kentsel-donusum/imar-durumu/`; ana menü, KD şeridi, alt bilgi, ana sayfa bandı (`ZoningTeaser`) ve ilçe rehberlerinden bağlı. Parsel sınırı Leaflet + OpenStreetMap karolarıyla çizilir (CSP img-src'de `tile.openstreetmap.org`). Veri: `backend/apps/zoning/istanbul.py` (İBB e-Plan + ilçe belediyesi e-İmar). Her sorguda ad, soyad, telefon, e-posta ve KVKK aydınlatma onayı zorunlu (site sahibi, 19.12.2026); kayıtlar `apps.zoning.ZoningQuery`, panelde "İmar sorguları" (salt okunur, CSV/Excel dışa aktarım), teklif talepleriyle aynı saklama süresinde silinir.
- `TODO(birim-fiyat)`: m² birim fiyat tablosu. `frontend/content/kentsel-donusum/birim-fiyatlar.json` + `frontend/src/lib/unit-prices.ts`.
