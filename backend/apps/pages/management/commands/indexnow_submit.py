"""Sitemap'teki tüm adresleri IndexNow'a bildirir.

Kod içindeki içerik (bilgi bankası maddeleri, hesaplama, imar sorgusu) Wagtail yayın sinyali üretmez;
yeni sürüm canlıya alındıktan sonra bir kez çalıştırılır:
    docker compose ... exec backend python manage.py indexnow_submit
"""

import re
import urllib.request

from django.conf import settings
from django.core.management.base import BaseCommand

from apps.pages import indexnow


class Command(BaseCommand):
    help = "Sitemap adreslerini IndexNow'a (Bing, Yandex…) bildirir."

    def add_arguments(self, parser):
        parser.add_argument("--dry-run", action="store_true", help="Göndermeden adresleri say")

    def handle(self, *args, **opts):
        with urllib.request.urlopen(f"{settings.FRONTEND_INTERNAL_URL}/sitemap.xml", timeout=30) as resp:  # noqa: S310
            xml = resp.read().decode()
        urls = re.findall(r"<loc>([^<]+)</loc>", xml)
        body = indexnow.payload(urls)
        self.stdout.write(f"Sitemap: {len(urls)} adres, gönderilecek: {len(body['urlList'])} ({body['host']})")
        if opts["dry_run"]:
            return
        if not indexnow.enabled():
            self.stdout.write(self.style.WARNING("IndexNow kapalı: site indekslenebilir değil ya da https değil."))
            return
        status = indexnow.send(urls)
        self.stdout.write(self.style.SUCCESS(f"IndexNow yanıtı: {status}"))
