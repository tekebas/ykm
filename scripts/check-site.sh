#!/usr/bin/env bash
# Site kuralları denetimi (CLAUDE.md). Düzenleme/commit sonrası ve CI'da çalışır.
#   bash scripts/check-site.sh
set -u
cd "$(dirname "$0")/.."
fail=0
EX=(--exclude-dir=node_modules --exclude-dir=.next --exclude-dir=.venv --exclude-dir=.git --exclude-dir=media --exclude-dir=staticfiles)

report() { # başlık, bulgular
  if [ -n "$2" ]; then printf '\n✗ %s\n%s\n' "$1" "$2"; fail=1; else printf '✓ %s\n' "$1"; fi
}

# 1) Eski kancalı logo: dosya ve başvuru kalmamalı
old_logo=$(grep -rnIE "logo-header-on-dark|logo-header\.svg|kanca-logo|K-Vinç|k-vinc" "${EX[@]}" frontend/src frontend/public backend/apps deploy 2>/dev/null)
old_file=$(find frontend/public -name 'logo-header*' -o -name 'kanca-logo*' 2>/dev/null)
report "Eski kancalı logo başvurusu yok" "$old_logo$old_file"

# 2) Kat karşılığı paylaşım hesaplayıcısı: araç, çapa, bağlantı kalmamalı
#    (çalışma modeli/talep türü olarak sözcük rehber metinlerinde ve formda serbesttir)
kk=$(grep -rnIiE "#kat-karsiligi|id=\"kat-karsiligi|kat karşılığı paylaşım hesa|kat karşılığı (payı|oranı) hesa|paylaşım hesaplayıcı|kat-karsiligi-hesap" "${EX[@]}" frontend/src frontend/content backend/apps 2>/dev/null | grep -v "apply_site_revision.py")
kk_calc=$(grep -niE "kat karşılığı|landShare|ownerShare" frontend/src/components/calculators/*.tsx 2>/dev/null)
report "Kat karşılığı hesaplayıcısından kalıntı yok" "$kk$kk_calc"

# 3) Tema tek kaynaktan: bileşenlerde sabit renk ve eski sınıf olmamalı
hex=$(grep -rnIE "#[0-9a-fA-F]{6}\b" frontend/src --include=*.tsx --include=*.ts "${EX[@]}" | grep -vE "og-default|layout\.tsx|ElevationArt|icon\.|manifest" )
old_cls=$(grep -rnIE "\b(bg|text|border|from|to|via)-(paper|sand|ink|brand|brand-dark)\b|btn-ink\b|btn-outline\b[^-]|[^:]bg-white[^/]" frontend/src --include=*.tsx "${EX[@]}")
report "Bileşenlerde sabit renk / eski tema sınıfı yok" "$hex$old_cls"

# 4) Marka cümlesi ve alt bilgi e-postası
brand=""
grep -q "YKM, Kanca İnşaat'ın bir kuruluşudur\." frontend/src/lib/brands.ts || brand="brands.ts içinde marka cümlesi yok"
grep -rq "CopyEmail" frontend/src/components/layout/SiteFooter.tsx || brand="$brand
alt bilgide CopyEmail yok"
grep -q 'info@kancainsaat.com.tr' frontend/src/lib/site.ts || brand="$brand
site.ts içinde CONTACT_EMAIL yok"
stale=$(grep -rnI "Bir YKM Grup şirketidir" "${EX[@]}" frontend/src backend/apps 2>/dev/null | grep -v "apply_site_revision.py\|/tests/")
report "Marka hiyerarşisi ve alt bilgi e-postası yerinde" "$brand$stale"

# 5) Çok küçük yazı
tiny=$(grep -rnIE "text-\[(8|9|10|11)px\]" frontend/src --include=*.tsx "${EX[@]}")
report "12px altı yazı yok" "$tiny"

# 6) Bilgi deposu geçerli ve kayıt dosyası güncel
if command -v node >/dev/null; then
  kb=$(cd frontend && node scripts/kb-build.mjs --check 2>&1) || { report "Bilgi deposu geçerli" "$kb"; kb=""; }
  [ -n "$kb" ] && printf '✓ %s\n' "$kb"
fi

[ $fail -eq 0 ] && echo "Tüm site kuralları sağlanıyor." || { echo; echo "Site kuralı ihlali var (CLAUDE.md)."; }
exit $fail
