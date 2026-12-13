# Kanca İnşaat — Web Platformu

Kentsel dönüşüm ve inşaat firması için kurumsal site, bölgesel rehberler ve teklif/ön analiz sihirbazı.

| Katman | Teknoloji | Klasör |
|---|---|---|
| CMS + API | Django 5.2 LTS, Wagtail 7.4 LTS (headless, v2 API), DRF | `backend/` |
| Arka plan görevleri | Huey + Redis | `backend/` (`run_huey`) |
| Site | Next.js 16 (App Router, ISR), React 19, Tailwind 4 | `frontend/` |
| Veritabanı | PostgreSQL 17 (yerelde SQLite da çalışır) | — |

Mimari kararlar: [Backend/CMS karar dokümanı](https://claude.ai/artifact/KK18BrcotMfRdjqLB3Wreo) ·
[Teklif sihirbazı veri modeli](https://claude.ai/artifact/AvUcHQjfkvv7HcBSGw8T7o) ·
[İlçe rehberi SEO/GEO planı](https://claude.ai/artifact/J6k2q92Z9RnpbtaEdjGuTU)

## Hızlı başlangıç

### Docker ile

```bash
docker compose up --build
# Site:   http://localhost:3000
# Panel:  http://localhost:8000/cms/   (önce: docker compose exec backend python manage.py createsuperuser)
```

### Docker olmadan

```bash
# Backend
cd backend
python3.13 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
export DJANGO_DEBUG=1            # DATABASE_URL yoksa SQLite, REDIS_URL yoksa görevler senkron
python manage.py migrate
python manage.py bootstrap_site --dev   # sayfa ağacı, 39 ilçe, Hakkımızda/İletişim, hukuki metinler
python manage.py seed_demo_content      # ana sayfa + TEMSİLİ projeler (yalnız demo)
python manage.py seed_guide_content     # süreç, SSS ve 39 ilçe rehberi (taslak; yayın için --publish)
python manage.py approve_reviewed_content --reviewed-on 2026-12-10  # kontrol edilen metinleri onaylı/yayında yap
python manage.py createsuperuser
python manage.py runserver

# Frontend (ayrı terminal)
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

### Canlıya alma

Tek sunucu, Docker + Caddy (otomatik HTTPS): [deploy/README.md](deploy/README.md) — kurulum, yayın öncesi kontrol listesi, güvenlik başlıkları, KVKK saklama/imha, yedekleme ve barındırma seçenekleri.

## Akış

```
Tarayıcı ──► Next.js (Server Components, ISR)
               │  GET  /api/v2/pages/find/?html_path=…   (Wagtail içerik, önbellekli)
               │  GET  /api/v1/site/ · /api/v1/pages/index/
               │  POST /api/quote/  ──(Turnstile + servis anahtarı)──► DRF /api/v1/quote-requests/
               │  POST /api/quote/<ref>/attachments/presign|<id>/complete/ ──► DRF (yükleme belirteciyle)
Tarayıcı ──(imzalı POST, dosyanın kendisi)──► özel S3 bucket
               ▼
           Django + Wagtail ──► PostgreSQL
               │  yayın sinyali ──► Huey ──► POST Next.js /api/revalidate/ (hedefli ISR yenileme)
               ├─ yeni talep ──► Huey ──► e-posta bildirimi (kişisel veri içermez)
               └─ ek tamamlandı ──► Huey ──► sihirli bayt → ClamAV → EXIF/GPS temizliği → "temiz"
```

* Tarayıcı DRF'ye hiç doğrudan konuşmaz: Next.js Route Handler servis anahtarını ve Turnstile sırrını sunucuda tutar.
* Backend alan adındaki her yanıt `X-Robots-Tag: noindex` taşır; `robots.txt` her şeyi kapatır.
* CMS görsel URL'leri depolamanın verdiği gibidir: dosya sisteminde göreli `/media/images/...` (Next.js aynı origin'den sunar, `CMS_API_URL`'ye proxy'ler), S3/CDN'de mutlak adres (`CMS_MEDIA_HOST`). Django yalnız rendition'ları sunar (`SERVE_MEDIA`, S3 yokken açık).

## Backend uygulamaları

| Uygulama | İçerik |
|---|---|
| `apps.core` | Kurum bilgileri (Wagtail ayarı → JSON-LD, footer, llms.txt), StreamField blokları, `/api/v1/site/`, `/api/v1/pages/index/`, `/api/v1/pages/llms-full/`, `bootstrap_site` |
| `apps.locations` | `District` / `Neighbourhood` — rehberler, sihirbaz ve `areaServed` için **tek kaynak**; `seed_districts` (39 ilçe + `seed_neighbourhoods` ile 965 mahalle, kaynak İBB Açık Veri) |
| `apps.pages` | `HomePage`, `FlexPage` (Hakkımızda/Süreç/SSS/İletişim), `LegalPage` (KVKK aydınlatma, ticari ileti açık rızası, çerez, gizlilik), `ProjectIndexPage`/`ProjectPage`, `DistrictIndexPage`/`DistrictGuidePage`/`NeighbourhoodGuidePage`, `Testimonial` |
| `apps.leads` | `QuoteRequest`, `ConsentRecord`, `LegalTextVersion`, `UploadToken`, `Attachment`, `StatusEvent`, `Activity`; `services.transition()` durum makinesi; Wagtail panelinde **Talepler** menüsü |

**Blok yönetimi:** Her bloğun "Yayında" anahtarı var; editör bloğu silmeden pasife alabilir, API pasif blokları göndermez. Sıralama sürükle-bırak.

**Talep durum akışı:** `new → contacted → qualified → site_visit → proposal → won/lost`; `spam`/`duplicate` ayıklama; kapatmada neden zorunlu; kapalı talebi yeniden açmak `leads.reopen_quoterequest` yetkisi ister. Her geçiş `StatusEvent` yazar.

## Dosya yükleme ve spam koruması

* **Turnstile:** Betik yalnız sihirbazın 5. adımında yüklenir (`appearance: interaction-only`, çoğu kullanıcı kutu görmez). Sunucu `siteverify` ile doğrular; canlıda `action=quote_submit` ve alan adı eşleşmesi aranır, Cloudflare'e ulaşılamazsa istek reddedilir. Belirteç her denemeden sonra yenilenir. Honeypot alanı ve IP başına hız sınırı da devrede.
* **Belgeler:** Talep oluşunca 24 saat geçerli, en fazla 10 dosyalık yükleme belirteci döner. Teşekkür ekranında tür seçilip (tapu, rapor, ruhsat, fotoğraf, diğer) PDF/JPG/PNG/WEBP/HEIC, en fazla 15 MB yüklenir. Dosya Next.js'ten geçmez: tarayıcı imzalı POST ile özel bucket'a yükler.
* **Tarama:** `scan_attachment` içeriği sihirli baytlarla doğrular, ClamAV (`clamd`, `CLAMAV_HOST`) ile tarar, JPG/PNG/WEBP'yi yeniden kodlayıp EXIF/GPS'i siler. Zararlı veya türü tutmayan dosya depodan silinir. `CLAMAV_HOST` boşsa ya da clamd kapalıysa ek **bekliyor** kalır; her 30 dakikada yeniden denenir. Yarım kalan yüklemeler saatlik görevle temizlenir.
* **Panel:** Talep düzenleme ekranında **Belgeler** bölümü. Yalnız **temiz** ek, 5 dakikalık imzalı linkle indirilir; her indirme talebin aktivitesine yazılır.
* **Bucket CORS (zorunlu):** Özel bucket sitenin origin'inden `POST`'a izin vermeli, uç nokta tarayıcıdan erişilebilir olmalı. Örnek: `[{"AllowedOrigins":["https://ALANADI"],"AllowedMethods":["POST"],"AllowedHeaders":["*"],"MaxAgeSeconds":3600}]`
* **Yerelde ClamAV:** `docker compose --profile files up` (ilk açılışta imzaları indirir, ~2 GB RAM).

## Frontend

| Yol | Açıklama |
|---|---|
| `/` , `/[...slug]/` | Wagtail sayfaları, tipine göre render (`components/CmsPage.tsx`), breadcrumb + JSON-LD |
| `/teklif-al/` | Tek indekslenebilir URL; 5 adım istemci durumu (`?step=` yok), taslak yalnız `sessionStorage` |
| `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/llms-full.txt` | CMS'ten otomatik (yalnız yayında + indekslenebilir sayfalar); staging'de robots her şeyi kapatır (`SITE_ENV`, istek anında okunur) |
| `/og-default.png` | Kurum bilgilerinde paylaşım görseli yoksa kullanılan otomatik OG görseli |

**SEO/GEO kuralları (tek karar noktası `effective_noindex`):**

* Sayfanın noindex kararı backend'de verilir; sitemap, llms.txt, llms-full.txt ve `<meta robots>` aynı alanı okur. Temsili projeler hep noindex; **Projeler** listesi yayında gerçek (temsili olmayan) proje olana kadar noindex kalır ve ilk gerçek proje yayınlanınca kendiliğinden açılır.
* Başlık: editör SEO başlığına "… | Marka" yazdıysa şablon markayı ikinci kez eklemez.
* OG görseli sırası: sayfanın OG görseli → Kurum bilgileri › Varsayılan paylaşım görseli → `/og-default.png`. Twitter kartı `summary_large_image`; rehber/proje/hukuki sayfalar `og:type=article`.
* JSON-LD: her sayfada `Organization+GeneralContractor` ve `WebSite` (`@id` ile bağlı); sayfa tipine göre `BreadcrumbList`, `FAQPage` (yalnız görünen SSS), `Service`, `Article`, `AdministrativeArea` (ilçe), `AboutPage`/`ContactPage`, `ItemList`. Temsili projeye şema üretilmez. Logo: `frontend/public/brand/` (Kanca İnşaat "K-Vinç" vektör logosu, koyu/açık zemin SVG + JSON-LD/OG için PNG; favicon `src/app/icon.svg`), Kurum bilgileri › Görseller › Logo seçilirse o kullanılır.
* `/llms-full.txt`: backend `/api/v1/pages/llms-full/` her sayfanın görünen içeriğini Markdown'a çevirir (`apps/pages/llm_text.py`); pasif bloklar, temsili projeler, noindex sayfalar yazılmaz. Her bölüm kaynak URL ve tarih taşır. İki metin dosyası `X-Robots-Tag: noindex` döner (arama sonucunda sayfalarla yarışmasın).
* Sihirbaz: adımlar URL'ye yazılmaz, teşekkür ekranı aynı URL'de; `?ilce=`, `?talep=`, `utm_*` canonical ile `/teklif-al/`'a toplanır.
| `/api/quote/`, `/api/locations/[slug]/`, `/api/revalidate/` | Sunucu tarafı proxy ve ISR yenileme |

**Ana sayfa vitrini:** Hero bloğundaki "Vitrin projeleri" doluysa ana sayfa gerçek proje kapaklarından tam ekran, kendiliğinden geçen bir vitrinle açılır (`HeroSlider`; JS'siz ve `prefers-reduced-motion`'da ilk proje sabit). Three.js sahnesi kaldırıldı (2026-12-11). Mevcut kurulumu yeni düzene taşımak: `python manage.py upgrade_home_page`.

**Dekoratif görseller:** `python manage.py apply_decor_images` hizmet kartlarına Gemini ile üretilmiş
görselleri (backend/apps/pages/content/decor_images/) bağlar. Bunlar gerçek proje değildir:
"Dekoratif görseller (yapay zekâ)" koleksiyonunda durur (kartta "Temsili görsel" notu 2026-12-13'ten beri gösterilmiyor),
proje sayfalarına/JSON-LD'ye girmez. Editör paneldeki kartta görseli değiştirebilir.

## Testler

```bash
cd backend && pip install -r requirements-dev.txt && DJANGO_DEBUG=1 python manage.py test   # API, KVKK, idempotency, durum geçişleri, ek yükleme/tarama (moto + sahte clamd), sayfa API
cd frontend && npm run lint && npm run typecheck && npm run build
```

## Açık noktalar (VARSAYIM olarak işaretli)

- **Hizmet bölgesi:** Firma kararıyla İstanbul'un tamamı; `seed_districts` 39 ilçeyi hizmet bölgesi olarak yükler. Tümü açıkken JSON-LD `areaServed` = İstanbul (City), llms.txt "İstanbul'un tüm ilçeleri" der. Bir ilçe panelde (**Konumlar → İlçeler**) kapatılırsa ilçe listesine geri dönülür.
- **Veri ve dosyaların yurt içinde tutulması (KVKK):** Özel bucket S3 uyumlu herhangi bir sağlayıcıya bağlanabilir; konum kararı bekleniyor (seçenekler: [deploy/README.md §6](deploy/README.md)). `S3_BUCKET` boşken belge yükleme 503 döner.
- **Saklama süreleri:** Sonuçlanmayan talep 2 yıl, spam/mükerrer 30 gün sonra her gece otomatik anonimleştirilir (`purge_expired_leads`); silme talebi için `anonymize_lead`. Süreler hukukçu teyidi bekliyor.
- **CRM:** v1'de yok; talepler Wagtail panelinde. Entegrasyon gerekirse `notify_new_lead` görevinden webhook ile beslenir.
- **Hukuki metinler:** Kaynak, paneldeki **Hukuki metin** sayfalarıdır (`/kvkk/`, `/ticari-ileti-onayi/`, `/cerez-politikasi/`, `/gizlilik-politikasi/`; başlangıç metni `seed_core_pages`, `apps/pages/content/legal.py`). Aydınlatma veya açık rıza sayfası yayınlanınca metin değiştiyse yeni, değiştirilemez bir sürüm (SHA-256 parmak izli) açılır; **Talepler → Hukuki metin sürümleri** salt okunur arşivdir. Sihirbaz gösterdiği sürümün parmak izini gönderir, onay kaydı bu izi saklar; kullanıcı formdayken metin değişirse sunucu 409 döner ve form güncel sürümü onaylatır. Yayında aydınlatma metni yokken sihirbaz talep kabul etmez (503). **Metinler genel şablondur, hukukçu kontrolü yapılmadı** (panelde "Hukukçu kontrolü bekliyor"). Sihirbaza alan eklenirse `test_notice_mentions_every_field_the_wizard_collects` testi aydınlatma metnini güncellemenizi ister.
- **Mahalle listesi:** UAVT içe aktarma komutu henüz yok.
- **Süreç / SSS / ilçe rehberi metinleri:** `seed_guide_content` içeriği `apps/pages/content/guides.py`'dedir ve 6306 sayılı Kanun'un 7471 sayılı Kanunla (RG 9.11.2023) değişmiş hâline göre yazıldı. Hukukçu kontrolü 2026-12-10'da yapıldı (süreç, SSS, ilk 8 rehber ve hukuki metinler). Varsayılan çalıştırma yalnız taslak revizyon kaydeder; `approve_reviewed_content` yayınlar ve "Son içerik kontrolü" tarihini girer. 39 ilçenin tamamının rehberi vardır (ilk 8: `guides.py`, kalan 31: `districts_wave2.py`); komşu ilçe bağlantıları `NEIGHBOURS`'tan gelir ve API'de `nearby_guides` olarak yalnız yayındaki rehberlere verilir.

## Sıradaki işler

1. HEIC dosyalarında konum temizliği (`pillow-heif`), PDF meta verisi temizliği
2. Wagtail headless önizleme (`wagtail-headless-preview`)
3. UAVT mahalle içe aktarma, SLA için iş saati takvimi
4. Barındırma sağlayıcısı seçimi ve ilk kurulum (kod hazır: `deploy/`); hata izleme (Sentry vb.) ve uptime izleme
