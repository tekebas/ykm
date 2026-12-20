"""Tek ayar dosyası; tüm ortam farkları ortam değişkenlerinden gelir (12-factor)."""

import os
from pathlib import Path

import dj_database_url

BASE_DIR = Path(__file__).resolve().parent.parent


def env(name: str, default: str = "") -> str:
    return os.environ.get(name, default)


def env_bool(name: str, default: bool = False) -> bool:
    return env(name, "1" if default else "0").lower() in {"1", "true", "yes", "on"}


def env_list(name: str, default: str = "") -> list[str]:
    return [v.strip() for v in env(name, default).split(",") if v.strip()]


DEBUG = env_bool("DJANGO_DEBUG", False)
SECRET_KEY = env("DJANGO_SECRET_KEY", "dev-only-insecure-key" if DEBUG else "")
if not SECRET_KEY:
    raise RuntimeError("DJANGO_SECRET_KEY üretimde zorunlu")

ALLOWED_HOSTS = env_list("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1")
CSRF_TRUSTED_ORIGINS = env_list("DJANGO_CSRF_TRUSTED_ORIGINS")

INSTALLED_APPS = [
    # Proje uygulamaları
    "apps.core",
    "apps.locations",
    "apps.pages",
    "apps.leads",
    "apps.zoning",
    # Wagtail
    "wagtail.api.v2",
    "wagtail.contrib.forms",
    "wagtail.contrib.redirects",
    "wagtail.contrib.settings",
    "wagtail.contrib.simple_translation",
    "wagtail.locales",
    "wagtail.embeds",
    "wagtail.sites",
    "wagtail.users",
    "wagtail.snippets",
    "wagtail.documents",
    "wagtail.images",
    "wagtail.search",
    "wagtail.admin",
    "wagtail",
    "modelcluster",
    "taggit",
    # Üçüncü parti
    "rest_framework",
    "corsheaders",
    "huey.contrib.djhuey",
    # Django
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "django.contrib.sitemaps",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
    "apps.core.middleware.NoIndexBackendMiddleware",
    "wagtail.contrib.redirects.middleware.RedirectMiddleware",
]

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [BASE_DIR / "templates"],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
                "wagtail.contrib.settings.context_processors.settings",
            ]
        },
    }
]

DATABASES = {
    "default": dj_database_url.config(
        default=f"sqlite:///{BASE_DIR / 'db.sqlite3'}", conn_max_age=600, conn_health_checks=True
    )
}
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator", "OPTIONS": {"min_length": 12}},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "tr"
# Site dilleri (12/2026): Türkçe ana dil (önek yok), İngilizce /en/, Arapça /ar/ (RTL). Panel dili ayrı
# (WAGTAILADMIN_PERMITTED_LANGUAGES); bu liste yalnız içerik ve sayfa adresleri içindir.
LANGUAGES = [("tr", "Türkçe"), ("en", "English"), ("ar", "العربية")]
TIME_ZONE = "Europe/Istanbul"
USE_I18N = True
USE_TZ = True

STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
MEDIA_URL = "/media/"
MEDIA_ROOT = Path(env("MEDIA_ROOT", str(BASE_DIR / "media")))

# --- Depolama ---------------------------------------------------------------
# CMS görselleri: herkese açık depo (yerelde dosya sistemi).
# Teklif ekleri: ayrı, ÖZEL bucket (apps.leads.storage). Konum KVKK kararı bekliyor [VARSAYIM V4].
S3_BUCKET = env("S3_BUCKET")
S3_PRIVATE_BUCKET = env("S3_PRIVATE_BUCKET", S3_BUCKET and f"{S3_BUCKET}-private")
STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    "staticfiles": {"BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage"},
}
if S3_BUCKET:
    _s3 = {
        "endpoint_url": env("S3_ENDPOINT_URL") or None,
        "region_name": env("S3_REGION") or None,
        "access_key": env("S3_ACCESS_KEY_ID"),
        "secret_key": env("S3_SECRET_ACCESS_KEY"),
    }
    STORAGES["default"] = {
        "BACKEND": "storages.backends.s3.S3Storage",
        "OPTIONS": {**_s3, "bucket_name": S3_BUCKET, "querystring_auth": False, "file_overwrite": False},
    }
    STORAGES["leads_private"] = {
        "BACKEND": "storages.backends.s3.S3Storage",
        "OPTIONS": {
            **_s3,
            "bucket_name": S3_PRIVATE_BUCKET,
            "default_acl": "private",
            "querystring_auth": True,
            "querystring_expire": 300,
            "file_overwrite": False,
        },
    }

# CMS görselleri dosya sistemindeyse Django `/media/images/...` sunar (Next.js bu yolu proxy'ler).
# S3/CDN kullanılıyorsa kapalı: görseller doğrudan bucket/CDN adresinden gelir.
SERVE_MEDIA = env_bool("SERVE_MEDIA", not S3_BUCKET)

# --- Wagtail ----------------------------------------------------------------
WAGTAIL_SITE_NAME = "Kanca İnşaat"
FRONTEND_URL = env("FRONTEND_URL", "http://localhost:3000").rstrip("/")
# ISR yenileme çağrısı için iç ağ adresi (docker: http://frontend:3000); boşsa genel adres kullanılır
FRONTEND_INTERNAL_URL = env("FRONTEND_INTERNAL_URL", FRONTEND_URL).rstrip("/")
WAGTAILADMIN_BASE_URL = env("WAGTAILADMIN_BASE_URL", "http://localhost:8000")
# Çok dilli içerik: her dilin kendi sayfa ağacı (Türkçe ağacın çevirileri). Çeviriler panelden
# "Çevir" ile ya da `sync_translations` komutuyla (content/i18n/) oluşturulur.
WAGTAIL_I18N_ENABLED = True
WAGTAIL_CONTENT_LANGUAGES = LANGUAGES
WAGTAILADMIN_PERMITTED_LANGUAGES = [("tr", "Türkçe"), ("en", "English")]
WAGTAILSIMPLETRANSLATION_SYNC_PAGE_TREE = False
WAGTAILSEARCH_BACKENDS = {"default": {"BACKEND": "wagtail.search.backends.database"}}
WAGTAILIMAGES_FORMAT_CONVERSIONS = {"bmp": "jpeg", "webp": "webp", "avif": "avif"}
WAGTAILDOCS_EXTENSIONS = ["pdf", "docx", "xlsx"]
WAGTAILAPI_LIMIT_MAX = 100
WAGTAILAPI_BASE_URL = env("WAGTAILAPI_BASE_URL", WAGTAILADMIN_BASE_URL)
FRONTEND_REVALIDATE_SECRET = env("FRONTEND_REVALIDATE_SECRET")

# --- DRF ----------------------------------------------------------------------
REST_FRAMEWORK = {
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
    "DEFAULT_PARSER_CLASSES": ["rest_framework.parsers.JSONParser"],
    "DEFAULT_AUTHENTICATION_CLASSES": [],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.AllowAny"],
    "DEFAULT_THROTTLE_RATES": {
        "quote_create": "10/hour",
        "quote_upload": "60/hour",
        "prequote": "120/hour",
        "zoning": "60/hour",
    },
    "NUM_PROXIES": int(env("NUM_PROXIES", "1")),
}

# Tarayıcı DRF'ye doğrudan konuşmaz (Next.js Route Handler proxy'si). CORS yalnız
# Wagtail v2 içerik API'si için okuma amaçlı açılır.
CORS_ALLOWED_ORIGINS = env_list("CORS_ALLOWED_ORIGINS", FRONTEND_URL)
CORS_URLS_REGEX = r"^/api/v2/.*$"
CORS_ALLOW_METHODS = ["GET", "OPTIONS"]

LEADS_SERVICE_TOKEN = env("LEADS_SERVICE_TOKEN", "dev-service-token" if DEBUG else "")
IP_HASH_SALT = env("IP_HASH_SALT", "dev-salt" if DEBUG else "")
LEADS_NOTIFY_EMAILS = env_list("LEADS_NOTIFY_EMAILS")  # VARSAYIM: bildirim kanalı e-posta
LEADS_SLA_HOURS = int(env("LEADS_SLA_HOURS", "2"))

# Ek taraması (clamd). Boşsa ekler "bekliyor" kalır ve panelde indirilemez (güvenli varsayılan).
CLAMAV_HOST = env("CLAMAV_HOST")
CLAMAV_PORT = int(env("CLAMAV_PORT", "3310"))
CLAMAV_TIMEOUT = int(env("CLAMAV_TIMEOUT", "60"))

# KVKK saklama/imha (apps.leads.retention). Süreler aydınlatma metninin 7. bölümüyle aynı olmalı.
# VARSAYIM: hukukçu kontrolü yapılana kadar muhafazakâr varsayılanlar.
LEADS_RETENTION_DAYS = int(env("LEADS_RETENTION_DAYS", "730"))  # sonuçlanmayan talep: son işlemden itibaren
LEADS_SPAM_RETENTION_DAYS = int(env("LEADS_SPAM_RETENTION_DAYS", "30"))  # spam / mükerrer

# --- Huey (arka plan görevleri) -----------------------------------------------
REDIS_URL = env("REDIS_URL")
HUEY = {
    "name": "ykm",
    "immediate": not REDIS_URL,  # Redis yoksa görevler senkron çalışır (yerel/test)
    "connection": {"url": REDIS_URL} if REDIS_URL else {},
    "huey_class": "huey.RedisHuey" if REDIS_URL else "huey.MemoryHuey",
    "consumer": {"workers": 2, "worker_type": "thread"},
}

# Önbellek: DRF hız sınırı sayaçları tüm gunicorn işçileri arasında ortak olmalı (locmem işçi başınadır).
CACHES = {
    "default": (
        {"BACKEND": "django.core.cache.backends.redis.RedisCache", "LOCATION": REDIS_URL, "KEY_PREFIX": "ykm"}
        if REDIS_URL
        else {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}
    )
}

# --- E-posta ------------------------------------------------------------------
EMAIL_BACKEND = env("EMAIL_BACKEND", "django.core.mail.backends.console.EmailBackend")
DEFAULT_FROM_EMAIL = env("DEFAULT_FROM_EMAIL", "noreply@example.com")
SERVER_EMAIL = env("SERVER_EMAIL", DEFAULT_FROM_EMAIL)
EMAIL_HOST = env("EMAIL_HOST", "localhost")
EMAIL_PORT = int(env("EMAIL_PORT", "587"))
EMAIL_HOST_USER = env("EMAIL_HOST_USER")
EMAIL_HOST_PASSWORD = env("EMAIL_HOST_PASSWORD")
EMAIL_USE_TLS = env_bool("EMAIL_USE_TLS", True)
EMAIL_TIMEOUT = 15

# --- Güvenlik (üretim) --------------------------------------------------------
if not DEBUG:
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    SECURE_SSL_REDIRECT = env_bool("SECURE_SSL_REDIRECT", True)
    # HTTPS'siz geçici yayın (ör. alan adı yokken IP:8080 panel) için SECURE_COOKIES=0; alan adına geçince kaldırın
    SESSION_COOKIE_SECURE = CSRF_COOKIE_SECURE = env_bool("SECURE_COOKIES", True)
    # İlk yayında 30 gün; alan adı ve alt alan adları HTTPS'te oturunca 1 yıla (31536000) çıkarın.
    SECURE_HSTS_SECONDS = int(env("SECURE_HSTS_SECONDS", str(60 * 60 * 24 * 30)))
    SECURE_HSTS_INCLUDE_SUBDOMAINS = env_bool("SECURE_HSTS_INCLUDE_SUBDOMAINS", False)
    SECURE_CONTENT_TYPE_NOSNIFF = True
    SECURE_REFERRER_POLICY = "strict-origin-when-cross-origin"
    # Sağlık kontrolü (konteyner/yük dengeleyici) iç ağdan düz HTTP ile gelir
    SECURE_REDIRECT_EXEMPT = [r"^healthz$"]
    X_FRAME_OPTIONS = "SAMEORIGIN"  # Wagtail önizleme kendi çerçevesini kullanır
    if not LEADS_SERVICE_TOKEN or not IP_HASH_SALT:
        raise RuntimeError("LEADS_SERVICE_TOKEN ve IP_HASH_SALT üretimde zorunlu")
    if not env_bool("ALLOW_SQLITE") and DATABASES["default"]["ENGINE"].endswith("sqlite3"):
        raise RuntimeError("Üretimde DATABASE_URL (PostgreSQL) zorunlu")
    if not REDIS_URL and not env_bool("ALLOW_NO_REDIS"):
        # Redis yoksa Huey senkron çalışır ve periyodik görevler (KVKK imha, tarama, SLA) HİÇ çalışmaz
        raise RuntimeError("Üretimde REDIS_URL zorunlu (periyodik görevler için)")

DATA_UPLOAD_MAX_MEMORY_SIZE = 2 * 1024 * 1024  # dosyalar API'den değil, imzalı S3 ile gelir

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {"plain": {"format": "%(asctime)s %(levelname)s %(name)s %(message)s"}},
    "handlers": {"console": {"class": "logging.StreamHandler", "formatter": "plain"}},
    "root": {"handlers": ["console"], "level": env("LOG_LEVEL", "INFO")},
    # Geçersiz Host başlıklı tarama botları log'u doldurmasın
    "loggers": {"django.security.DisallowedHost": {"handlers": [], "propagate": False}},
}
