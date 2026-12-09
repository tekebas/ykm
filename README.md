# Bir İstanbul Yapı — Web Platformu

Kentsel dönüşüm ve inşaat firması için kurumsal site, bölgesel rehberler ve teklif/ön analiz sihirbazı.

| Katman | Teknoloji | Klasör |
|---|---|---|
| CMS + API | Django 5.2 LTS, Wagtail 7.4 LTS (headless, v2 API), DRF | `backend/` |
| Arka plan görevleri | Huey + Redis | `backend/` (`run_huey`) |
| Site | Next.js 16 (App Router, ISR), React 19, Tailwind 4, three.js | `frontend/` |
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
python manage.py bootstrap_site --dev   # sayfa ağacı, 39 ilçe, TASLAK hukuki metin
python manage.py createsuperuser
python manage.py runserver

# Frontend (ayrı terminal)
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

## Akış

```
Tarayıcı ──► Next.js (Server Components, ISR)
               │  GET  /api/v2/pages/find/?html_path=…   (Wagtail içerik, önbellekli)
               │  GET  /api/v1/site/ · /api/v1/pages/index/
               │  POST /api/quote/  ──(Turnstile + servis anahtarı)──► DRF /api/v1/quote-requests/
               ▼
           Django + Wagtail ──► PostgreSQL
               │  yayın sinyali ──► Huey ──► POST Next.js /api/revalidate/ (hedefli ISR yenileme)
               └─ yeni talep ──► Huey ──► e-posta bildirimi (kişisel veri içermez)
```

* Tarayıcı DRF'ye hiç doğrudan konuşmaz: Next.js Route Handler servis anahtarını ve Turnstile sırrını sunucuda tutar.
* Backend alan adındaki her yanıt `X-Robots-Tag: noindex` taşır; `robots.txt` her şeyi kapatır.

## Backend uygulamaları

| Uygulama | İçerik |
|---|---|
| `apps.core` | Kurum bilgileri (Wagtail ayarı → JSON-LD, footer, llms.txt), StreamField blokları, `/api/v1/site/`, `/api/v1/pages/index/`, `bootstrap_site` |
| `apps.locations` | `District` / `Neighbourhood` — rehberler, sihirbaz ve `areaServed` için **tek kaynak**; `seed_districts` |
| `apps.pages` | `HomePage`, `FlexPage` (Hakkımızda/Süreç/SSS/İletişim/KVKK), `ProjectIndexPage`/`ProjectPage`, `DistrictIndexPage`/`DistrictGuidePage`/`NeighbourhoodGuidePage`, `Testimonial` |
| `apps.leads` | `QuoteRequest`, `ConsentRecord`, `LegalTextVersion`, `UploadToken`, `Attachment`, `StatusEvent`, `Activity`; `services.transition()` durum makinesi; Wagtail panelinde **Talepler** menüsü |

**Blok yönetimi:** Her bloğun "Yayında" anahtarı var; editör bloğu silmeden pasife alabilir, API pasif blokları göndermez. Sıralama sürükle-bırak.

**Talep durum akışı:** `new → contacted → qualified → site_visit → proposal → won/lost`; `spam`/`duplicate` ayıklama; kapatmada neden zorunlu; kapalı talebi yeniden açmak `leads.reopen_quoterequest` yetkisi ister. Her geçiş `StatusEvent` yazar.

## Frontend

| Yol | Açıklama |
|---|---|
| `/` , `/[...slug]/` | Wagtail sayfaları, tipine göre render (`components/CmsPage.tsx`), breadcrumb + JSON-LD |
| `/teklif-al/` | Tek indekslenebilir URL; 5 adım istemci durumu (`?step=` yok), taslak yalnız `sessionStorage` |
| `/sitemap.xml`, `/robots.txt`, `/llms.txt` | CMS'ten otomatik; staging'de robots her şeyi kapatır (`SITE_ENV`) |
| `/api/quote/`, `/api/locations/[slug]/`, `/api/revalidate/` | Sunucu tarafı proxy ve ISR yenileme |

**Three.js:** `LazyHeroScene` → `dynamic(..., { ssr: false })` + IntersectionObserver + `requestIdleCallback`; mobil, `prefers-reduced-motion`, Save-Data, düşük bellek ve WebGL yokluğunda hiç yüklenmez. `dpr ≤ 1.5`, gölge yok. Teklif sayfasında 3D yok.

## Testler

```bash
cd backend && DJANGO_DEBUG=1 python manage.py test   # API, KVKK onayı, idempotency, durum geçişleri, sayfa API
cd frontend && npm run lint && npm run typecheck && npm run build
```

## Açık noktalar (VARSAYIM olarak işaretli)

- **Hizmet ilçeleri:** `bootstrap_site --dev` 8 ilçeyi varsayımsal olarak işaretler (Bakırköy, Bahçelievler, Kadıköy, Kartal, Küçükçekmece, Üsküdar, Maltepe, Avcılar). Gerçek liste panelde **Konumlar → İlçeler**'den güncellenir.
- **Veri ve dosyaların yurt içinde tutulması (KVKK):** Özel bucket S3 uyumlu herhangi bir sağlayıcıya bağlanabilir; konum kararı bekleniyor. `S3_BUCKET` boşken belge yükleme 503 döner.
- **CRM:** v1'de yok; talepler Wagtail panelinde. Entegrasyon gerekirse `notify_new_lead` görevinden webhook ile beslenir.
- **Hukuki metinler:** Panelde **Talepler → Hukuki metinler**'den sürümlü eklenir. Yayında aydınlatma metni yokken sihirbaz talep kabul etmez (503).
- **Mahalle listesi:** UAVT içe aktarma komutu henüz yok.

## Sıradaki işler

1. Belge yükleme arayüzü + ClamAV taraması + EXIF temizliği (`scan_attachment` görevi şimdilik yalnız sihirli bayt kontrolü yapıyor)
2. Turnstile widget'ı (sunucu doğrulaması hazır; `TURNSTILE_SECRET_KEY` canlıda zorunlu)
3. Wagtail headless önizleme (`wagtail-headless-preview`)
4. UAVT mahalle içe aktarma, SLA için iş saati takvimi
5. Üretim altyapısı (barındırma, CDN, yedekleme) — veri konumu kararından sonra
