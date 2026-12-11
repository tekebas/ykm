#!/bin/sh
# Deploy sonrası görsel önbelleğini ısıtır: sitemap'teki sayfaların HTML'indeki tüm /_next/image
# boyutlarını (srcset) bir kez ister. Böylece ilk ziyaretçi (özellikle mobil) görsel dönüştürmesini
# beklemez. Kullanım: ./warm-image-cache.sh https://kancainsaat.com.tr
set -eu
BASE="${1:?site adresi gerekli, ör. https://kancainsaat.com.tr}"
TMP=$(mktemp)
trap 'rm -f "$TMP"' EXIT
pages=$(curl -fsS "$BASE/sitemap.xml" | grep -o '<loc>[^<]*</loc>' | sed 's/<[^>]*>//g' | head -200)
for p in $pages; do
  curl -fsS -A "Mozilla/5.0 (iPhone)" "$p" | grep -o '/_next/image/?url=[^" ,\]*' | sed 's/&amp;/\&/g' | grep '&w=' >> "$TMP" || true
done
sort -u "$TMP" | while read -r u; do
  curl -fsS -o /dev/null -H "Accept: image/webp,image/*" "$BASE$u" || echo "uyarı: $u"
done
echo "Isıtılan görsel: $(sort -u "$TMP" | wc -l)"
