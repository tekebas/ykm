from unittest import mock

from django.core.cache import cache
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from apps.leads import choices as lc
from apps.leads.legal import publish_legal_text
from apps.locations.models import District
from apps.zoning import istanbul
from apps.zoning.models import ZoningQuery

TOKEN = "test-service-token"
URL = "/api/v1/zoning/istanbul/"

KEOS_HTML = """
<div class="divTableCellLabel">Mer'i İmar Planı</div><div class="divTableContent">UYGULAMA İMAR PLANI</div>
<div class="divTableCellLabel">Fonksiyon</div>
<div class="divTableContent"><a data-ref='5116,40713'>Konut Alanı</a></div>
<div class="divTableCellLabel">Tasdik Tarihi</div><div class="divTableContent">15.09.2008 00:00:00</div>
<div class="divTableCellLabel">Hesap Alanı</div><div class="divTableContent">135,20 m²</div>
<div class="divTableCellLabel">Kat Adedi</div><div class="divTableContent">4</div>
<div class="divTableCellLabel">İnşaat Nizamı</div><div class="divTableContent">İKİZ</div>
<div class="divTableCellLabel">T.A.K.S</div><div class="divTableContent">-</div>
<div class="divTableCellLabel">K.A.K.S (Emsal)</div><div class="divTableContent">1,50 (1,50)</div>
"""


class HelpersTest(TestCase):
    def test_norm(self):
        self.assertEqual(istanbul.norm("Kavaklı (Beylikdüzü) Mahallesi"), "KAVAKLIBEYLIKDUZU")
        self.assertEqual(istanbul.norm("OSMANAĞA"), istanbul.norm("Osmanağa Mah."))

    def test_num(self):
        self.assertEqual(istanbul._num("1,50"), 1.5)
        self.assertEqual(istanbul._num("135,20 m²"), 135.2)
        self.assertEqual(istanbul._num("1.250,50 m²"), 1250.5)
        self.assertEqual(istanbul._num("1250.50"), 1250.5)
        self.assertIsNone(istanbul._num("-"))
        self.assertIsNone(istanbul._num("<Null>"))
        self.assertIsNone(istanbul._num(0))

    def test_keos_table(self):
        t = istanbul._keos_table(KEOS_HTML)
        self.assertEqual(t["Kat Adedi"], "4")
        self.assertEqual(t["İnşaat Nizamı"], "İKİZ")
        self.assertNotIn("T.A.K.S", t)


def _resp(status=200, json=None, text="", headers=None, content=b""):
    r = mock.Mock(status_code=status, text=text, headers=headers or {}, content=content)
    r.json.return_value = json
    return r


@override_settings(LEADS_SERVICE_TOKEN=TOKEN)
class KeosTest(TestCase):
    def test_keos_parses_and_sends_nonce(self):
        calls = []

        def fake_get(self, url, **kw):
            calls.append((url, dict(self.headers), self.cookies.get("svc_nonce")))
            if "planfonksiyonview" in str(kw.get("params")):
                return _resp(json=[{"fonksiyon": "Konut Alanı", "html": ""}])
            if url.endswith("imar.aspx"):
                return _resp(text=KEOS_HTML)
            return _resp(json=[{"ADAPARSEL": "185/21", "TAPU_MAH_ADI": "BAĞCILAR", "OBJECTID": 40713}])

        z = istanbul.Zoning(ada="185", parsel="21", ilce="Bağcılar")
        with mock.patch("requests.Session.get", fake_get):
            self.assertEqual(istanbul.keos("https://x.bel.tr/imardurumu", "185", "21", "BAĞCILAR", z), "ok")
        _, headers, cookie = calls[0]
        self.assertEqual(headers["X-Service-Nonce"], cookie)
        self.assertEqual((z.fonksiyon, z.kat_adedi, z.insaat_nizami, z.emsal), ("Konut Alanı", 4, "İKİZ", 1.5))
        self.assertIsNone(z.taks)
        self.assertEqual(z.alan_m2, 135.2)
        self.assertEqual(z.plan_tarihi, "15.09.2008")

    def test_keos_wrong_neighbourhood(self):
        z = istanbul.Zoning(ada="1", parsel="1", ilce="X")
        rows = [{"TAPU_MAH_ADI": "A", "OBJECTID": 1}, {"TAPU_MAH_ADI": "B", "OBJECTID": 2}]
        with mock.patch("requests.Session.get", return_value=_resp(json=rows)):
            self.assertEqual(istanbul.keos("https://x/imardurumu", "1", "1", "C", z), "bulunamadi")


@override_settings(LEADS_SERVICE_TOKEN=TOKEN)
class ZoningApiTest(TestCase):
    def setUp(self):
        cache.clear()
        District.objects.create(name="Bağcılar", slug="bagcilar", is_served=True)
        self.client = APIClient()
        self.client.credentials(HTTP_AUTHORIZATION=f"Service {TOKEN}")
        self.notice = publish_legal_text(lc.LegalTextKind.AYDINLATMA, "<p>Aydınlatma metni</p>")
        self.contact = {
            "first_name": "Ayşe",
            "last_name": "Yılmaz",
            "phone": "0532 111 22 33",
            "email": "ayse@example.com",
            "kvkk_notice_ack": True,
            "kvkk_notice_hash": self.notice.content_hash,
        }

    def q(self, **kw):
        return {**self.contact, **kw}

    def test_requires_service_token(self):
        res = APIClient().post(URL, {"district": "bagcilar", "block": "1", "parcel": "2"}, format="json")
        self.assertEqual(res.status_code, 403)

    def test_validation(self):
        res = self.client.post(URL, self.q(district="bagcilar", block="1a", parcel="2"), format="json")
        self.assertEqual(res.status_code, 400)
        res = self.client.post(URL, self.q(district="yok", block="1", parcel="2"), format="json")
        self.assertEqual(res.status_code, 404)

    def test_contact_and_consent_required(self):
        res = self.client.post(URL, {"district": "bagcilar", "block": "1", "parcel": "2"}, format="json")
        self.assertEqual(res.status_code, 400)
        for k in ("first_name", "last_name", "phone", "email", "kvkk_notice_hash"):
            self.assertIn(k, res.json())
        res = self.client.post(
            URL, self.q(district="bagcilar", block="1", parcel="2", kvkk_notice_ack=False), format="json"
        )
        self.assertEqual(res.status_code, 400)
        res = self.client.post(URL, self.q(district="bagcilar", block="1", parcel="2", phone="123"), format="json")
        self.assertEqual(res.status_code, 400)
        res = self.client.post(
            URL, self.q(district="bagcilar", block="1", parcel="2", kvkk_notice_hash="a" * 64), format="json"
        )
        self.assertEqual(res.status_code, 409)
        self.assertEqual(res.json()["code"], "legal_text_changed")
        self.assertFalse(ZoningQuery.objects.exists())

    def test_lookup_cached(self):
        data = istanbul.Zoning(ada="185", parsel="21", ilce="Bağcılar", belediye_durumu="ok").as_dict()
        with mock.patch.object(istanbul, "lookup", return_value={"status": "ok", "data": data}) as lk:
            for _ in range(2):
                res = self.client.post(URL, self.q(district="bagcilar", block="0185", parcel="21"), format="json")
                self.assertEqual(res.status_code, 200)
                self.assertEqual(res.json()["data"]["ada"], "185")
        lk.assert_called_once_with("bagcilar", "Bağcılar", "185", "21", None)
        # Önbellekten dönse de her sorgu kişi bilgisiyle kaydedilir
        self.assertEqual(ZoningQuery.objects.count(), 2)
        rec = ZoningQuery.objects.first()
        self.assertEqual(
            (rec.first_name, rec.phone, rec.block, rec.district), ("Ayşe", "+905321112233", "185", "Bağcılar")
        )
        self.assertEqual(rec.notice_version, self.notice)
        self.assertEqual(rec.result_status, "ok")

    def test_multiple_neighbourhoods(self):
        cands = [istanbul.Candidate(1, "BAĞCILAR"), istanbul.Candidate(2, "GÖZTEPE")]
        with mock.patch.object(istanbul, "ibb_candidates", return_value=cands):
            res = istanbul.lookup("bagcilar", "Bağcılar", "1", "1")
        self.assertEqual(res, {"status": "multiple", "options": ["BAĞCILAR", "GÖZTEPE"]})

    def test_unsupported_district_uses_ibb_only(self):
        def detail(session, oid, z):
            z.alan_m2 = 300.0
            z.nazim_fonksiyon = "KONUT"

        with (
            mock.patch.object(istanbul, "ibb_candidates", return_value=[istanbul.Candidate(1, "MECİDİYEKÖY")]),
            mock.patch.object(istanbul, "ibb_detail", side_effect=detail),
        ):
            res = istanbul.lookup("sisli", "Şişli", "1", "1")
        self.assertEqual(res["status"], "ok")
        self.assertEqual(res["data"]["belediye_durumu"], "desteklenmiyor")
        self.assertEqual(res["data"]["alan_m2"], 300.0)


class IbbDetailTest(TestCase):
    def test_polygon_in_wgs84(self):
        ring = [[3231343.43, 5010866.14], [3231360.57, 5010864.85], [3231359.76, 5010860.96], [3231343.43, 5010866.14]]
        data = {
            "parcel": [{"attributes": {"TAPUALAN": 178.5, "TAPUMAHADI": "OSMANAĞA"}, "geometry": {"rings": [ring]}}],
            "functions": [],
        }
        session = mock.Mock()
        session.post.return_value = _resp(json=data)
        cache.set("zoning:ibb:token", "t")
        z = istanbul.Zoning(ada="47", parsel="35", ilce="Kadıköy")
        istanbul.ibb_detail(session, 1, z)
        lat, lon = z.polygon[0][0]
        self.assertAlmostEqual(lat, 40.99, places=2)
        self.assertAlmostEqual(lon, 29.03, places=2)
        self.assertEqual(len(z.polygon[0]), 4)
        self.assertEqual(z.alan_m2, 178.5)


@override_settings(
    STORAGES={
        "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
        "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
    }
)
class ZoningAdminTest(TestCase):
    def test_admin_list_and_inspect(self):
        from django.contrib.auth import get_user_model

        notice = publish_legal_text(lc.LegalTextKind.AYDINLATMA, "<p>Aydınlatma metni</p>")
        z = ZoningQuery.objects.create(
            first_name="Ayşe", last_name="Yılmaz", phone="+905321112233", email="a@example.com",
            district="Bağcılar", block="185", parcel="21", notice_version=notice, notice_hash=notice.content_hash,
        )  # fmt: skip
        admin = get_user_model().objects.create_superuser("admin", "admin@example.com", "x")
        self.client.force_login(admin)
        res = self.client.get("/cms/zoning/queries/")
        self.assertContains(res, "Ayşe Yılmaz")
        self.assertContains(res, "+905321112233")
        self.assertEqual(self.client.get(f"/cms/zoning/queries/inspect/{z.pk}/").status_code, 200)
        self.assertEqual(self.client.get("/cms/zoning/queries/?export=csv").status_code, 200)
        self.assertNotEqual(self.client.get("/cms/zoning/queries/add/").status_code, 200)

    def test_csv_export_neutralises_formulas(self):
        from django.contrib.auth import get_user_model

        notice = publish_legal_text(lc.LegalTextKind.AYDINLATMA, "<p>Aydınlatma metni</p>")
        ZoningQuery.objects.create(
            first_name='=HYPERLINK("http://x.co","a")', last_name="@SUM(1)", phone="+905321112233",
            email="a@example.com", district="Bağcılar", block="185", parcel="21",
            notice_version=notice, notice_hash=notice.content_hash,
        )  # fmt: skip
        admin = get_user_model().objects.create_superuser("admin", "admin@example.com", "x")
        self.client.force_login(admin)
        body = b"".join(self.client.get("/cms/zoning/queries/?export=csv").streaming_content).decode()
        self.assertIn("'=HYPERLINK", body)
        self.assertIn("'@SUM(1)", body)
        self.assertIn(",+905321112233,", body)  # doğrulanmış telefon olduğu gibi kalır
