"""Hukukçu/içerik kontrolünden geçen metinleri onaylı ve yayında duruma getirir.

python manage.py approve_reviewed_content                       # bugünün tarihiyle
python manage.py approve_reviewed_content --reviewed-on 2026-12-10

- Hukuki metin sayfaları (KVKK, ticari ileti, çerez, gizlilik): "Hukukçu kontrol etti" işaretlenir,
  `last_reviewed` girilir ve yayınlanır. Metin aynı kaldığı için yeni LegalTextVersion AÇILMAZ (parmak izi
  değişmez; sihirbazdaki onaylar geçerli kalır). Panelde yayınlanmamış taslağı olan hukuki sayfa atlanır:
  kontrol edilen metin yayındaki metindir, bekleyen taslak onaylanmış sayılamaz.
- Kentsel Dönüşüm Süreci, SSS, ilçe rehberleri listesi ve ilçe rehberleri: son revizyon `last_reviewed`
  tarihiyle yayınlanır (seed taslakları da böylece yayına çıkar).
"""

import datetime

from django.core.management.base import BaseCommand
from django.db import transaction

from apps.core.i18n import default_locale_id
from apps.pages.models import DistrictGuidePage, DistrictIndexPage, FlexPage, LegalPage

GUIDE_FLEX_SLUGS = ("kentsel-donusum", "sss")


class Command(BaseCommand):
    help = "Kontrol edilen hukuki metinleri ve rehber içeriklerini onaylı/yayında yapar."

    def add_arguments(self, parser):
        parser.add_argument(
            "--reviewed-on",
            type=datetime.date.fromisoformat,
            default=None,
            help="Kontrol tarihi (YYYY-AA-GG), varsayılan bugün",
        )

    @transaction.atomic
    def handle(self, *args, reviewed_on=None, **opts):
        day = reviewed_on or datetime.date.today()
        legal = self._legal(day)
        guides = self._guides(day)
        self.stdout.write(
            self.style.SUCCESS(f"{legal} hukuki metin ve {guides} rehber sayfası {day:%d.%m.%Y} kontrolüyle yayında.")
        )

    def _legal(self, day):
        done = 0
        for page in LegalPage.objects.filter(locale_id=default_locale_id()).all().order_by("path"):
            if page.has_unpublished_changes and page.live:
                self.stderr.write(f"  {page.url_path}: yayınlanmamış taslak var, atlandı (önce taslağı kontrol edin).")
                continue
            page.review_status = "reviewed"
            page.review_note = f"Hukukçu kontrol etti ({day:%d.%m.%Y})."
            page.last_reviewed = day
            page.save_revision().publish()
            done += 1
        return done

    def _guides(self, day):
        pages = [
            *FlexPage.objects.filter(locale_id=default_locale_id()).filter(slug__in=GUIDE_FLEX_SLUGS, depth=3),
            *DistrictIndexPage.objects.filter(locale_id=default_locale_id()).all(),
            *DistrictGuidePage.objects.filter(locale_id=default_locale_id()).all().order_by("path"),
        ]
        done = 0
        for page in pages:
            latest = page.get_latest_revision_as_object()
            if not self._has_content(latest):
                continue  # boş iskelet sayfa yayına çıkarılmaz
            latest.last_reviewed = day
            latest.save_revision().publish()
            done += 1
        return done

    @staticmethod
    def _has_content(page):
        if isinstance(page, DistrictGuidePage):
            return not page.answer_summary.startswith("TASLAK") and page.answer_summary != "-"
        if isinstance(page, DistrictIndexPage):
            return bool(page.intro)
        return bool(len(page.body))
