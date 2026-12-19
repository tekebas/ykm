FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# CMS build sırasında erişilemezse CMS'e bağlı rotalar dinamik derlenir ve ilk istekte üretilir (lib/cms.ts)
# next.config.ts (CSP/HSTS, görsel host'ları, /media proxy hedefi) ve NEXT_PUBLIC_* derleme anında gömülür
ARG CMS_API_URL=http://backend:8000
# Yalnız derlemede kullanılan CMS adresi (boşsa CMS_API_URL). Sunucuda build network: host ile 127.0.0.1:8201
ARG CMS_BUILD_API_URL=
ARG NEXT_PUBLIC_SITE_URL=http://localhost:3000
ARG NEXT_PUBLIC_TURNSTILE_SITE_KEY=
ARG NEXT_PUBLIC_GA_ID=
ARG NEXT_PUBLIC_GTM_ID=
ARG NEXT_PUBLIC_BASE_PATH=
ARG SITE_ENV=development
ARG CMS_MEDIA_HOST=
ARG UPLOAD_ORIGIN=
ARG HSTS_MAX_AGE=2592000
# 1: arama motorlarına açık (robots + X-Robots-Tag). SITE_ENV=production zaten açar; staging iken alan adı yayına
# alındıysa (Turnstile henüz yokken) yalnız indekslemeyi açmak için
ARG SITE_INDEXABLE=
# 1: zorunlu CSP yerine yalnız raporla (acil geri dönüş; normalde boş)
ARG CSP_REPORT_ONLY=
ENV CMS_API_URL=$CMS_API_URL CMS_BUILD_API_URL=$CMS_BUILD_API_URL NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_TURNSTILE_SITE_KEY=$NEXT_PUBLIC_TURNSTILE_SITE_KEY NEXT_PUBLIC_GA_ID=$NEXT_PUBLIC_GA_ID NEXT_PUBLIC_GTM_ID=$NEXT_PUBLIC_GTM_ID NEXT_PUBLIC_BASE_PATH=$NEXT_PUBLIC_BASE_PATH SITE_ENV=$SITE_ENV \
    CMS_MEDIA_HOST=$CMS_MEDIA_HOST UPLOAD_ORIGIN=$UPLOAD_ORIGIN HSTS_MAX_AGE=$HSTS_MAX_AGE SITE_INDEXABLE=$SITE_INDEXABLE CSP_REPORT_ONLY=$CSP_REPORT_ONLY \
    NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:22-alpine AS run
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN addgroup -S app && adduser -S app -G app
COPY --from=build --chown=app:app /app/.next/standalone ./
COPY --from=build --chown=app:app /app/.next/static ./.next/static
COPY --from=build --chown=app:app /app/public ./public
# ISR/görsel önbelleği için yazılabilir (prod compose'da kalıcı volume bağlanır)
RUN mkdir -p .next/cache && chown -R app:app .next/cache
USER app
EXPOSE 3000
CMD ["node", "server.js"]
