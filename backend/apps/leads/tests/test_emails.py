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
