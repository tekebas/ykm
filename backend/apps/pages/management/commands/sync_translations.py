"""Çeviri sayfalarını sözlükten oluşturur/günceller: `manage.py sync_translations [--locale en] [--dry-run]`.

Türkçe içerik değiştiğinde (yeni proje, metin düzeltmesi) yeniden çalıştırılır. Sözlükte karşılığı
olmayan metinler `--export-missing dosya.json` ile dışarı alınır, çevrilip `content/i18n/<dil>.json`
içine eklenir. Panelde çeviri sayfasında yapılan elle düzeltmeler bir sonraki çalıştırmada sözlükteki
metinle değişir; kalıcı düzeltme sözlüğe yazılmalıdır.
"""

import json
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand
from django.db import transaction
from wagtail.models import Site

from apps.pages.i18n_sync import segment_id, sync_locale


class Command(BaseCommand):
    help = "Türkçe sayfaların İngilizce/Arapça çevirilerini content/i18n sözlüklerinden üretir."

    def add_arguments(self, parser):
        langs = [c for c, _ in settings.WAGTAIL_CONTENT_LANGUAGES if c != settings.LANGUAGE_CODE]
        parser.add_argument("--locale", action="append", choices=langs, help="Dil (tekrarlanabilir); boşsa hepsi")
        parser.add_argument("--dry-run", action="store_true", help="Yazmadan raporla")
        parser.add_argument("--no-publish", action="store_true", help="Çevirileri taslak bırak")
        parser.add_argument("--export-missing", type=Path, help="Eksik metinleri JSON'a yaz (dil → metin → sayfalar)")

    def handle(self, *args, **opts):
        langs = opts["locale"] or [c for c, _ in settings.WAGTAIL_CONTENT_LANGUAGES if c != settings.LANGUAGE_CODE]
        site = Site.objects.filter(is_default_site=True).select_related("root_page").first()
        if site is None:
            self.stderr.write("Varsayılan site yok.")
            return
        missing_out = {}
        for lang in langs:
            with transaction.atomic():
                result, tr = sync_locale(
                    lang, site_root=site.root_page, publish=not opts["no_publish"], dry_run=opts["dry_run"]
                )
            self.stdout.write(
                f"[{lang}] yeni {len(result.created)}, güncellenen {len(result.updated)}, "
                f"eksik metin yüzünden yayınlanmayan {len(result.drafts)}, yayından kalkan {len(result.unpublished)}; "
                f"sözlükte olmayan {len(tr.missing)} metin"
            )
            for path in result.drafts[:30]:
                self.stdout.write(f"  taslak: {path}")
            missing_out[lang] = {
                segment_id(text): {"tr": text, "pages": sorted(pages)} for text, pages in tr.missing.items()
            }
        if opts["export_missing"]:
            opts["export_missing"].write_text(json.dumps(missing_out, ensure_ascii=False, indent=1), encoding="utf-8")
            self.stdout.write(f"Eksik metinler: {opts['export_missing']}")
