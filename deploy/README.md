# Yayına alma (deploy)

Kod sağlayıcıdan bağımsızdır: Docker çalışan tek bir Linux sunucu yeter. Tüm farklar `.env.prod`'dan gelir.

```
İnternet ──443──► Caddy (otomatik HTTPS)
                   ├─ ALANADI            → frontend:3000  (Next.js; /media/images/* → backend)
                   └─ panel.ALANADI      → backend:8000   (yalnız /cms, /static, /media/images, /documents)
frontend ──iç ağ──► backend:8000 (içerik + teklif API'si; teklif API'si internete açık değil)
backend/worker ──► PostgreSQL, Redis (Huey), [ClamAV], [özel S3 bucket]
```

## 1. Kurulum

Sunucu önerisi: 2 vCPU / 4 GB RAM / 40 GB SSD (belge yükleme + ClamAV açılacaksa 8 GB RAM).

```bash
# Sunucuda (Docker + compose eklentisi kurulu)
git clone git@github.com:tekebas/ykm.git /opt/ykm && cd /opt/ykm/deploy
cp .env.prod.example .env.prod && chmod 600 .env.prod
# .env.prod: alan adları, gizli değerler (openssl rand -base64 48), e-posta, Turnstile
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
docker compose -f docker-compose.prod.yml --env-file .env.prod exec backend python manage.py createsuperuser
```

* İlk açılışta `migrate` servisi veritabanını kurar ve `bootstrap_site` sayfa ağacını, ilçeleri, hukuki metinleri oluşturur (her deploy'da güvenle tekrar çalışır, editörün içeriğine dokunmaz).
* Rehber/süreç/SSS içerikleri (39 ilçe): `exec backend python manage.py seed_guide_content` (taslak) → kontrol sonrası `exec backend python manage.py approve_reviewed_content --reviewed-on YYYY-AA-GG` (hukuki metinleri "Hukukçu kontrol etti" yapar, rehberleri tarihle yayınlar; KVKK metin sürümü değişmez). Ardından sayfa önbelleğini yenileyin.
* Gerçek projeler (`backend/apps/pages/content/portfolio.py`): `exec backend python manage.py import_portfolio` — eksik projeleri yayınlar, var olanlarda boş künye alanlarını doldurur (özet/galeriyi yalnız editör değiştirmemişse yeniler), temsili projeleri yayından kaldırır (silmez), ana sayfadaki öne çıkan projeleri günceller. Gerçek proje varken `seed_demo_content` artık temsili proje basmaz. Ardından sayfa önbelleğini yenileyin.
* **`seed_demo_content` canlıda çalıştırmayın** (temsili projeler). Çalıştırıldıysa temsili projeler zaten noindex'tir; panelden silin.
* Güncelleme: `git pull && docker compose ... up -d --build`. Migration'lar otomatik uygulanır.
* Belge yükleme açılacaksa: `.env.prod`'da S3 değerleri + `CLAMAV_HOST=clamav`, `--profile files` ile başlatın. Bucket CORS'u: ana README "Dosya yükleme" bölümü.

## 2. Yayın öncesi kontrol listesi

| # | Kontrol | Nasıl |
|---|---|---|
| 1 | DNS: `ALANADI`, `www.ALANADI`, `panel.ALANADI` sunucuyu gösteriyor | Caddy sertifikayı ilk istekte alır |
| 2 | İlk deneme `SITE_ENV=staging` ile (robots her şeyi kapatır), sonra `production` + yeniden build | `curl https://ALANADI/robots.txt` |
| 2b | Alan adı yayında ama Turnstile henüz yoksa: `SITE_ENV=staging` + `SITE_INDEXABLE=1` (yalnız indeksleme açılır; CSP raporlar, form Turnstile'sız çalışır) + yeniden build | `curl -sI https://ALANADI/ \| grep -i x-robots` boş olmalı |
| 3 | Panelde **Kurum bilgileri**: ticari unvan, telefon, adres, e-posta, logo, paylaşım görseli | JSON-LD ve footer buradan beslenir |
| 4 | Hukuki metinler yayında; KVKK m.10 aydınlatma metni hukukçu kontrolü | Yayında aydınlatma metni yoksa form talep almaz (503) |
| 5 | Turnstile anahtarları, alan adı Cloudflare panelinde tanımlı | Formu gerçek tarayıcıdan gönderin |
| 6 | `LEADS_NOTIFY_EMAILS` + SMTP çalışıyor | Test talebi → e-posta gelmeli |
| 7 | Yedek: `backup.sh` cron'da, en az bir kez **geri yükleme** denendi | Aşağıda |
| 8 | Google Search Console + Bing Webmaster: alan adı doğrulandı, `sitemap.xml` gönderildi | |
| 9 | HTTPS birkaç hafta sorunsuz → `HSTS_MAX_AGE` ve `SECURE_HSTS_SECONDS` = 31536000 | Frontend yeniden build |
| 10 | VERBİS kayıt yükümlülüğü ve İYS (ticari ileti onayı alınıyorsa) | Hukuki |

## 3. Güvenlik ve önbellek (kodda hazır)

* **Frontend:** CSP (üçüncü taraf yalnız Turnstile ve yükleme bucket'ı), HSTS, `X-Frame-Options`, `Permissions-Policy`, COOP. CSP ve HSTS, site alan adında yayındaysa (`SITE_ENV=production` ya da `SITE_INDEXABLE=1`) zorunludur; önizlemede yalnız raporlar. Bir üçüncü taraf betik (ör. GTM'e eklenen yeni etiket) engellenirse acil geri dönüş: `.env.prod`'a `CSP_REPORT_ONLY=1` + frontend `--build`. Değerler derleme anında gömülür: `.env.prod` değişince `--build` gerekir.
* **Backend:** `DEBUG=0` iken HTTPS yönlendirme, güvenli çerezler, HSTS; PostgreSQL, Redis ve tüm sırlar zorunlu (eksikse açılmaz). Hız sınırı sayaçları Redis'te (tüm işçiler ortak).
* **Hız sınırı (nginx, `nginx-domain.conf`):** panel girişi/parola sıfırlama IP başına dakikada 5, form/sorgu API'leri saniyede 2 (patlama 10); aşılınca 429. Wagtail'in kendi giriş deneme sınırı yoktur, bu yüzden nginx katmanı şarttır. `/healthz` dışarı açık değildir.
* **İstemci IP'si:** `X-Forwarded-For`'un sağdan `TRUSTED_PROXY_COUNT`'uncu değeri (ilk değer sahte olabilir). Önüne Cloudflare proxy konursa 2 yapın ve Caddyfile'a `trusted_proxies` ekleyin.
* **Önbellek:** Sayfalar ISR (Wagtail yayınlayınca hedefli yenileme), görseller `immutable` + Next görsel önbelleği (30 gün, kalıcı volume), `/brand/*` 7 gün.
* **Medya:** S3 yoksa CMS görselleri `media` volume'unda; Django yalnız rendition'ları (`/media/images/`) sunar, orijinaller (EXIF) sunulmaz.

## 4. KVKK saklama ve imha

Worker her gece 03:20'de `purge_expired_leads` görevini çalıştırır:

| Kayıt | Süre (son işlemden) | Ayar |
|---|---|---|
| Sözleşmeye dönüşmeyen talep (açık kalmış olanlar dahil) | 730 gün | `LEADS_RETENTION_DAYS` |
| Spam / mükerrer | 30 gün | `LEADS_SPAM_RETENTION_DAYS` |
| Kazanılan (`won`) | otomatik silinmez | sözleşme süresi bitince `anonymize_lead` |

Anonimleştirme: ad/telefon/e-posta/adres/ada-parsel/mesaj/IP özeti/tarayıcı/notlar silinir, ekler bucket'tan silinir; ilçe, talep türü, yapı bilgisi ve kampanya kaynağı istatistik için kalır. Geri alınamaz.

```bash
docker compose ... exec backend python manage.py purge_expired_leads --dry-run   # neler gidecek
docker compose ... exec -it backend python manage.py anonymize_lead YKM-2026-00012  # KVKK m.11 silme talebi
```

Süreler değişirse aydınlatma metninin 7. bölümü de güncellenmelidir. **VARSAYIM:** 2 yıl / 30 gün hukukçu teyidi bekliyor.

## 5. Yedekleme ve geri yükleme

`backup.sh` günlük PostgreSQL dökümü + medya arşivi alır, `BACKUP_KEEP_DAYS` (14) gün tutar. Yedekler kişisel veri içerir; sunucu dışına **şifreli** kopyalayın (restic/rclone). Teklif ekleri S3'te ise bucket'ta sürümleme/yaşam döngüsü kuralını ayrıca açın (silinen sürümler 30 gün içinde temizlensin, yoksa imha yedekte yaşar).

```bash
# Geri yükleme
docker compose ... exec -T db sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists' < db-YYYYMMDD-HHMMSS.dump
docker compose ... exec -T backend tar -C /app/media -xzf - < media-YYYYMMDD-HHMMSS.tar.gz
```

## 6. Barındırma seçenekleri (karar bekliyor)

KVKK m.9 (7499 sayılı Kanunla 1.6.2024'ten beri): yurt dışına aktarım yeterlilik kararı yoksa **standart sözleşme** ile yapılabilir; sözleşme imzadan sonra 5 iş günü içinde Kurul'a bildirilir. Yani yurt dışı yasak değil, ama sözleşme + bildirim + aydınlatma metninde açıklama gerekir.

| Seçenek | Artı | Eksi |
|---|---|---|
| **A. Türkiye'de VPS + yurt içi S3 uyumlu depo** (yerli bulut/VPS sağlayıcıları) | Yurt dışı aktarım yok (Turnstile hariç); en basit KVKK anlatımı | Sağlayıcı kalitesi ve S3 API uyumu tek tek doğrulanmalı; yedek de yurt içinde tutulmalı |
| **B. AB'de VPS + AB'de S3** (ör. Frankfurt) | Olgun altyapı, düşük maliyet, iyi S3 | Standart sözleşme + 5 iş günü bildirim; aydınlatma metni güncellenmeli |
| **C. Karma:** site ve CMS AB'de, teklif verisi + ekler Türkiye'de | Kişisel veri yurt içinde | İki ortam, daha fazla bakım; v1 için gereksiz karmaşık |

**Öneri:** v1 için **A** (her şey tek sunucuda, yurt içinde). Kodda değişiklik gerektirmez; ileride B'ye geçiş yalnız `.env.prod` ve DNS işi. Turnstile (Cloudflare) her durumda yurt dışı aktarımdır; aydınlatma metninde zaten yazıyor.

## 7. Alan adı yokken: IP + `/ykm` önizlemesi (sunucuda başka siteler varsa)

Sunucuda 80/443'ü zaten bir nginx kullanıyorsa Caddy kapatılır ve YKM yalnız `127.0.0.1:8200` (site) ile `127.0.0.1:8201` (panel) adreslerinde yayın yapar:

```bash
cd /opt/ykm/deploy   # .env.prod: SERVER_IP, BASE_PATH=/ykm, SITE_DOMAIN=CMS_DOMAIN=SERVER_IP, SITE_ENV=staging
C="docker compose -p ykm -f docker-compose.prod.yml -f docker-compose.ip.yml -f docker-compose.hostnginx.yml --env-file .env.prod"
$C up -d --build
sudo cp nginx-ip.conf /etc/nginx/sites-available/ykm-ip   # IP'yi düzenleyin
sudo ln -s /etc/nginx/sites-available/ykm-ip /etc/nginx/sites-enabled/ && sudo nginx -t && sudo systemctl reload nginx
```

* Site `http://IP/ykm/` (staging: robots.txt ve `X-Robots-Tag` ile noindex).
* Panel (önerilen, port açmadan): `ssh -N -L 8201:127.0.0.1:8201 root@IP` → `http://localhost:8201/cms/`. Alternatif `http://IP:8080/cms/` güvenlik duvarında 8080 ister ve HTTPS'sizdir.
* Geri alma: `rm /etc/nginx/sites-enabled/ykm-ip && nginx -t && systemctl reload nginx` ve `$C down`.
* Alan adına geçiş: `.env.prod`'da alan adları + `SITE_ENV=production`, `BASE_PATH`'i boşaltın, `docker-compose.ip.yml`'i bırakın; nginx'te alan adı için server bloğu + certbot (ya da Caddy).

## 8. Alan adına geçiş: kancainsaat.com.tr (sistem nginx'i olan sunucu)

Site kökten (`/`), panel aynı alan adında `/cms/` altında yayınlanır. Caddy kullanılmaz; sertifikayı
sunucudaki certbot alır. Aynı sunucudaki diğer sitelere dokunulmaz (yalnız bu alan adının server_name'i).

1. DNS: `dig +short kancainsaat.com.tr A` ve `dig +short www.kancainsaat.com.tr A` sunucu IP'sini göstermeli.
2. `.env.prod`: `SITE_DOMAIN=kancainsaat.com.tr`, `CMS_DOMAIN=kancainsaat.com.tr`, `ACME_EMAIL` dolu (Caddy
   kapalı olsa da zorunlu alan), `SITE_ENV=staging` (Google'a açılana kadar noindex; açarken `production`
   ve Turnstile anahtarları gerekir: canlıda anahtarsız teklif formu reddedilir). `SECURE_COOKIES` ve
   `SECURE_HSTS_SECONDS` satırları varsa silin. `SECURE_SSL_REDIRECT=0` EKLEYİN: http→https'yi nginx yapar;
   Django yönlendirirse sitenin iç ağdan (http://backend:8000) yaptığı API çağrıları da yönlenir ve
   tüm sayfalar 500 verir.
3. Sertifika: `mkdir -p /var/www/certbot`; `nginx-domain.conf`'un yalnız 80 bloğunu
   `/etc/nginx/sites-available/ykm-domain` olarak koyup bağlayın, `nginx -t && systemctl reload nginx`;
   `certbot certonly --webroot -w /var/www/certbot -d kancainsaat.com.tr -d www.kancainsaat.com.tr`.
4. Dosyanın tamamını yerleştirin, `nginx -t && systemctl reload nginx`. (nginx 1.24 `http2 on;` tanımıyor;
   `listen 443 ssl http2` yazımı ise 443'ü paylaşan diğer sitelerde de HTTP/2'yi açar, o yüzden eklenmedi.)
5. Uygulama (IP katmanı OLMADAN, frontend `/ykm` öneki olmadan yeniden derlenir):
   `docker compose -p ykm -f docker-compose.prod.yml -f docker-compose.hostnginx.yml --env-file .env.prod up -d --build`
6. Eski IP adresleri: `/etc/nginx/sites-available/ykm-ip` yerine `nginx-ip-to-domain.conf` (eski /ykm/ bağlantıları
   alan adına yönlenir, :8080 paneli /cms/'e). Panel artık HTTPS'te olduğundan 8080'i kapatın: `ufw delete allow 8080/tcp`.
7. Sayfaları yenileyin: `POST https://kancainsaat.com.tr/api/revalidate/` (FRONTEND_REVALIDATE_SECRET).

**Her deploy'dan sonra:** revalidate, ardından `./warm-image-cache.sh https://kancainsaat.com.tr`, en sonda derleme önbelleğini budayın: `docker builder prune -f --filter until=48h && docker image prune -f` (etiketsiz imajlar; `-a` kullanmayın, rollback etiketleri ve sunucudaki diğer sitenin imajları kalır). Budanmazsa önbellek her derlemede birikir (12/2026: 53 GB'a ulaştı).
(görsel dönüştürmeleri önceden yapılır; ilk mobil ziyaret beklemez).

## Aralık 2026 revizyonu (lacivert tema, K KANCA logosu, bilgi deposu)

Kod güncellemesinden sonra, sırasıyla:

```
exec backend python manage.py migrate --noinput
exec backend python manage.py apply_site_revision     # Tarihçe, kuruluş yılı, 3 milyon TL kredi bölümü, hesaplama girişi
exec backend python manage.py import_portfolio         # iyileştirilen görsellerin dosyalarını yeniler
```

Ardından sayfa önbelleğini yenileyin (`/api/revalidate/`) ve `sh deploy/warm-image-cache.sh https://kancainsaat.com.tr` çalıştırın.
`apply_site_revision` tekrar çalıştırılabilir; editörün panelden değiştirdiği metne dokunmaz ve yaptığı her değişikliği satır satır yazar.
Bilgi bankası, Daire Yapılarımız ve imar durumu sayfaları CMS'te değil repodadır (`frontend/content/kentsel-donusum/`); derlemeyle yayına girer.

## Çok dilli site (İngilizce `/en/`, Arapça `/ar/`)

Türkçe adresler değişmez. Çeviri sayfaları Wagtail'de her dilin kendi ağacındadır (`home-en`, `home-ar`) ve
`content/i18n/` sözlüklerinden üretilir. Sıra önemlidir: frontend derlemesi sayfaları CMS'ten okuduğu için
çeviriler **frontend derlemesinden önce** oluşturulur.

```
exec backend python manage.py migrate --noinput            # en/ar dilleri (core 0005) ve çevrilebilir sayfalar (pages 0012)
exec backend python manage.py sync_translations --dry-run  # kaç sayfa oluşacak, sözlükte eksik metin var mı
exec backend python manage.py sync_translations --export-missing /tmp/i18n-missing.json
# ardından frontend derlemesi, /api/revalidate/, warm-image-cache, indexnow_submit
```

- Sözlükte karşılığı olmayan metni olan sayfa **taslak** kalır (yarım çeviri yayına girmez); eksikler
  `--export-missing` dosyasındadır, çevrilip `backend/apps/pages/content/i18n/<dil>/*.json` içine eklenir.
- Komut tekrar çalıştırılabilir. Türkçe sayfada metin değişince yeniden çalıştırılır; panelde çeviri sayfasında
  yapılan elle düzeltme sözlükteki metinle değişir, kalıcı düzeltme sözlüğe yazılır.
- İngilizce/Arapça adres parçaları `backend/apps/pages/content/i18n/slugs.json` içindedir (iki dilde aynı, İngilizce).
- Bilgi bankası çevirileri repodadır: `frontend/content/kentsel-donusum/i18n/<dil>/`.
- Geri dönüş: çeviri sayfaları panelde yayından kaldırılabilir; Türkçe site bundan etkilenmez.

## IndexNow (Bing, Yandex: ChatGPT arama ve Copilot'un dizini)

Panelden yayınlanan her sayfa kendiliğinden bildirilir (worker kuyruğu). Koddaki içerik (bilgi bankası, imar sorgusu,
hesaplama) değişip canlıya alındıktan sonra bir kez:

```
exec backend python manage.py indexnow_submit          # sitemap'teki tüm adresler; --dry-run yalnız sayar
```

Anahtar dosyası `frontend/public/6d1c78035d1d77242605044b94775145.txt` (gizli değildir). Yalnız indekslenebilir
canlı sitede çalışır (`SITE_ENV=production` ya da `SITE_INDEXABLE=1`, https). Bing Webmaster Tools'a site eklenirse
gönderimler orada "IndexNow" altında görünür.

## Sayfaların Markdown sürümü (deneme, 12/2026)

Her içerik sayfasının `.md` sürümü vardır (`/kentsel-donusum/` → `/kentsel-donusum.md`, `/en/` → `/en/index.md`).
Metin HTML ile aynı kaynaktan üretilir (`frontend/src/lib/page-md.ts`), ayrı bakım istemez; panelde yayınlayınca tazelenir.
`Accept: text/markdown` yazan araçlar aynı adresten Markdown alır. User-Agent'a göre ayrım bilerek yapılmaz: Googlebot
dahil botlar HTML görür. `.md` adresleri `noindex`tir ve sitemap'e girmez. Teklif formu ve hesaplama sayfasının sürümü yoktur.

Ölçüm için bir kez: `mkdir -p /var/log/ykm`, güncel `nginx-domain.conf` → `nginx -t && systemctl reload nginx`. Rapor:

```
sh deploy/ai-bot-report.sh                 # tüm kayıt
sh deploy/ai-bot-report.sh 2027-01-01      # bu tarihten sonrası
```

Denemeyi kapatmak: `frontend/src/proxy.ts` içindeki iki Markdown koşulunu ve `seo.ts` içindeki `markdownType`ı kaldırın.

## Site asistanı ("Soru sorun" düğmesi ve sayfa sonu bandı)

İki modu var, varsayılan **ücretsiz** olanı:

* **search (varsayılan, ücretsiz):** yapay zekâ ve dış servis yok. Soru, sitedeki hazır yanıtlarla (bilgi bankası maddeleri ve SSS'leri, kısa yanıtlar, projeler, ilçe rehberleri, iletişim) Türkçe arama ile eşleştirilir; yanıt sitedeki metnin aynısıdır. Kod: `frontend/src/lib/assistant/search.ts`. Bilgi bankasına madde eklendikçe kendiliğinden öğrenir.
* **ai (isteğe bağlı, ücretli):** `.env.prod`'a `ANTHROPIC_API_KEY` girilirse Claude ile serbest sohbet. Bilgi kaynağı `/llms-full.txt` metni. Ziyaretçiye KVKK açık rıza kutusu çıkar. Kod: `frontend/src/lib/assistant/server.ts`.

Mod değişince yalnız frontend yeniden başlar: `$C up -d frontend`. Tamamen kapatmak: `ASSISTANT_ENABLED=0`. Anahtar varken aramaya dönmek: `ASSISTANT_MODE=search`.
