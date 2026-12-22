from django.core import mail
from django.test import TestCase, override_settings

from apps.leads.tasks import notify_new_lead
from apps.leads.tests.test_transitions import make_request


@override_settings(
    EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
    LEADS_NOTIFY_EMAILS=["info@kancainsaat.com.tr"],
    DEFAULT_FROM_EMAIL="Kanca İnşaat <info@kancainsaat.com.tr>",
)
class LeadEmailTests(TestCase):
    def test_team_and_applicant_letters(self):
        qr = make_request(
            full_name="Ayşe Yılmaz",
            email="ayse@example.com",
            ada="123",
            parsel="45",
            unit_count=12,
            message="Bina 1985 yapımı <b>acil</b>",
            preferred_channel="whatsapp",
        )
        notify_new_lead.call_local(str(qr.pk))
        self.assertEqual(len(mail.outbox), 2)
        team, applicant = mail.outbox
        self.assertEqual(team.to, ["info@kancainsaat.com.tr"])
        self.assertEqual(team.reply_to, ["ayse@example.com"])
        html = team.alternatives[0][0]
        for text in ("Ayşe Yılmaz", "0532 123 45 67", "Ada 123 / Parsel 45", "WhatsApp", "PANELDE AÇ", qr.public_ref):
            self.assertIn(text, html)
        self.assertIn("&lt;b&gt;acil&lt;/b&gt;", html)  # serbest metin kaçışlı
        self.assertIn("Mesaj: Bina 1985", team.body)

        self.assertEqual(applicant.to, ["ayse@example.com"])
        self.assertEqual(applicant.reply_to, ["info@kancainsaat.com.tr"])
        ahtml = applicant.alternatives[0][0]
        self.assertIn("Sayın Ayşe Yılmaz", ahtml)
        self.assertNotIn("acil", ahtml)  # başvuru sahibi nüshasında serbest metin yok
        self.assertNotIn("PANELDE", ahtml)
        self.assertNotIn("/cms/", applicant.body)

    def test_applicant_letter_in_form_language(self):
        cases = {
            "en": ("/en/get-a-quote/", "Dear Ayşe Yılmaz", "Risky building assessment", "Block 123 / Parcel 45", "ltr"),
            "ar": ("/ar/get-a-quote/", "مرحبًا Ayşe Yılmaz", "تحديد المبنى الخطر", "البلوك 123 / القطعة 45", "rtl"),
        }
        for lang, (path, greeting, kind, parcel, direction) in cases.items():
            with self.subTest(lang=lang):
                mail.outbox.clear()
                qr = make_request(
                    full_name="Ayşe Yılmaz",
                    email="ayse@example.com",
                    primary_type="riskli_yapi_tespiti",
                    ada="123",
                    parsel="45",
                    unit_count=12,
                    preferred_channel="phone",
                    preferred_time="morning",
                    landing_path=path,
                    idempotency_key=f"lang-{lang}",
                )
                notify_new_lead.call_local(str(qr.pk))
                team, applicant = mail.outbox
                html = applicant.alternatives[0][0]
                for text in (greeting, kind, parcel, f'dir="{direction}"', f"/{lang}/privacy-notice/"):
                    self.assertIn(text, html)
                for body in (html, applicant.body):
                    # Türkçe kalıntı yok (adlar ve marka hariç)
                    for tr in ("Sayın", "Talep", "Mahalle", "İlçe", "Telefon", "Sabah", "Bağımsız", "e-posta"):
                        self.assertNotIn(tr, body)
                self.assertNotIn("Ön analiz", applicant.subject)
                self.assertIn("Yeni ön analiz talebi", team.subject)  # ekip iletisi Türkçe kalır
                self.assertIn("Form dili", team.alternatives[0][0])

    def test_every_choice_label_is_translated(self):
        from apps.leads import choices as c
        from apps.leads import emails_i18n as i18n

        labels = {str(x) for e in (c.RequestType, c.Channel, c.TimeSlot) for x in e.labels}
        for lang in ("en", "ar"):
            self.assertEqual(labels - set(i18n.CHOICES[lang]), set(), lang)
            self.assertEqual(set(i18n.TEXTS[lang]), set(i18n.TEXTS["tr"]), lang)

    def test_no_applicant_email_only_team(self):
        qr = make_request(email="")
        notify_new_lead.call_local(str(qr.pk))
        self.assertEqual(len(mail.outbox), 1)
        self.assertIsNone(mail.outbox[0].reply_to or None)
        self.assertIn("telefonla dönüş", mail.outbox[0].alternatives[0][0])

    @override_settings(LEADS_NOTIFY_EMAILS=[])
    def test_nothing_configured_nothing_sent(self):
        notify_new_lead.call_local(str(make_request(email="").pk))
        self.assertEqual(len(mail.outbox), 0)
