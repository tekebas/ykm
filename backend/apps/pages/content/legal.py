"""KVKK aydınlatma metni, ticari ileti açık rızası, çerez ve gizlilik politikası (genel şablon).

DİKKAT: Bu metinler sitenin GERÇEKTE topladığı verilere göre yazıldı (apps.leads.models.QuoteRequest,
Attachment, ConsentRecord; Turnstile; sessionStorage taslağı). Sihirbaza alan eklenir/çıkarılırsa bu
metin de güncellenmeli; yayınlandığında yeni sürüm otomatik açılır. Hukukçu kontrolü yapıldı
(ufuk, 2026-12-10). Seed, sayfaları yine "Hukukçu kontrolü bekliyor" işaretiyle açar; kontrol edilen
metin `approve_reviewed_content` ile "Hukukçu kontrol etti" durumuna alınır. Metin değişirse yeniden
kontrol ettirilmelidir.

12/2026: imar durumu sorgusu (apps.zoning.models.ZoningQuery) eklendi, kısalan formda artık sorulmayan
alanlar çıkarıldı, bildirim e-postası cümlesi düzeltildi. Bu ek henüz hukukçu kontrolünden geçmedi.

Biçim: `{org_name}`, `{org_address}`, `{org_phone}` seed sırasında Kurum bilgilerinden doldurulur.
"""

AYDINLATMA_INTRO = (
    "Ücretsiz ön analiz ve teklif formu ile İstanbul imar durumu sorgusu aracılığıyla paylaştığınız kişisel "
    "verilerin hangi amaçla, hangi hukuki sebeple işlendiğini ve haklarınızı 6698 sayılı Kişisel Verilerin "
    "Korunması Kanunu'nun (KVKK) 10. maddesi uyarınca açıklıyoruz."
)

AYDINLATMA = """
<h2>1. Veri sorumlusu</h2>
<p>Kişisel verileriniz, veri sorumlusu sıfatıyla <b>{org_name}</b> tarafından işlenmektedir.
Adres: {org_address}. Telefon: {org_phone}.</p>

<h2>2. Hangi kişisel verilerinizi işliyoruz?</h2>
<p>Yalnızca talebinizi değerlendirmek ve sorgunuzu yanıtlamak için gereken bilgileri istiyoruz:</p>
<ul>
<li><b>Kimlik ve iletişim (teklif ve ön analiz formu):</b> ad soyad, telefon numarası, e-posta adresi ve
mesajınız (isteğe bağlı).</li>
<li><b>Taşınmaz bilgileri:</b> ilçe, mahalle, ada ve parsel.</li>
<li><b>Talep bilgisi:</b> talep türü. Formun önceki sürümünü doldurduysanız o sırada verdiğiniz iletişim
tercihi, adres, yapı ve malik bilgileri de saklama süresi boyunca kayıtlıdır.</li>
<li><b>İmar durumu sorgusu:</b> ad, soyad, telefon numarası ve e-posta adresi; sorguladığınız ilçe, ada, parsel
ve seçtiyseniz tapu mahallesi; sorgunun sonucu ve zamanı.</li>
<li><b>Yüklediğiniz belgeler (isteğe bağlı):</b> tapu, riskli yapı raporu, ruhsat veya proje ve fotoğraflar.
Fotoğraflardaki konum (GPS) ve cihaz bilgileri yükleme sonrasında otomatik olarak silinir.</li>
<li><b>İşlem güvenliği:</b> IP adresinizin geri döndürülemeyecek biçimde özetlenmiş (hash) hâli (IP adresinin
kendisi saklanmaz), tarayıcı bilgisi, gönderim zamanı ve onay kayıtlarınız (onayladığınız metnin sürümü ve
dijital parmak izi). Otomatik (bot) gönderimleri engellemek için teklif formunda ve imar durumu sorgusunda
çalışan Cloudflare Turnstile doğrulaması cihaz ve tarayıcıya ilişkin teknik sinyaller işler.</li>
<li><b>Ziyaret kaynağı:</b> forma ulaştığınız sayfa, sizi yönlendiren sayfa ve bağlantıdaki kampanya
parametreleri (ör. utm etiketleri, reklam tıklama kimliği).</li>
</ul>
<p>Sağlık, din, ırk gibi <b>özel nitelikli kişisel veri talep etmiyoruz.</b> Mesaj alanına bu tür bilgiler
yazmamanızı rica ederiz. Tapu gibi belgeler diğer maliklerin bilgilerini de içerebilir; yalnızca talebiniz
için gerekli belgeleri yükleyin, gerekmeyen kimlik numaralarını karartabilirsiniz.</p>

<h2>3. Kişisel verilerinizi hangi amaçlarla işliyoruz?</h2>
<ul>
<li>Talebinizi kaydetmek, ön analizini yapmak ve size dönüş yapmak,</li>
<li>Teklif hazırlamak ve gerekirse saha ziyaretini planlamak,</li>
<li>İmar durumu sorgunuzu yapmak ve sonucunu size göstermek,</li>
<li>Sorguladığınız parselle ilgili sizinle iletişime geçmek,</li>
<li>Mükerrer ve kötüye kullanım amaçlı başvuruları tespit etmek, bilgi güvenliğini sağlamak,</li>
<li>Hangi iletişim kanallarının talep getirdiğini toplu olarak ölçmek,</li>
<li>Hukuki yükümlülüklerimizi yerine getirmek ve olası uyuşmazlıklarda ispat sağlamak,</li>
<li>Ayrıca açık rıza vermişseniz kampanya ve bilgilendirme amaçlı ticari elektronik ileti göndermek.</li>
</ul>

<h2>4. Hukuki sebepler</h2>
<p>Verileriniz KVKK'nın 5. maddesinin 2. fıkrasındaki şu sebeplere dayanılarak işlenir:</p>
<ul>
<li><b>(c) Bir sözleşmenin kurulması veya ifasıyla doğrudan ilgili olması:</b> talebinizin değerlendirilmesi,
size dönüş yapılması ve teklif hazırlanması; istediğiniz imar durumu sorgusunun yapılması ve sonucunun
sunulması,</li>
<li><b>(ç) Hukuki yükümlülüğün yerine getirilmesi:</b> mevzuattan doğan saklama ve bildirim yükümlülükleri,</li>
<li><b>(e) Bir hakkın tesisi, kullanılması veya korunması:</b> onay kayıtlarının ve talep geçmişinin
saklanması,</li>
<li><b>(f) Temel hak ve özgürlüklerinize zarar vermemek kaydıyla meşru menfaatimiz:</b> bilgi güvenliği, bot ve
mükerrer başvuru tespiti, ziyaret kaynağının toplu ölçümü, sorguladığınız parselle ilgili sizinle iletişime
geçilmesi.</li>
</ul>
<p>İmar sorgusundan sonra aranmak istemiyorsanız bize bildirmeniz yeterlidir; bu durumda sizi bu amaçla
aramayız.</p>
<p>Ticari elektronik ileti gönderimi yalnızca KVKK m. 5/1 uyarınca ayrıca vereceğiniz <b>açık rızaya</b>
dayanır. Açık rıza vermemeniz talebinizin değerlendirilmesini etkilemez.</p>

<h2>5. Toplama yöntemi</h2>
<p>Verileriniz internet sitemizdeki form, imar durumu sorgusu ve belge yükleme alanı aracılığıyla
elektronik ortamda, kısmen otomatik yollarla; bizimle telefonla görüşmeniz hâlinde sözlü olarak toplanır.</p>

<h2>6. Kişisel verilerinizi kimlere aktarıyoruz?</h2>
<ul>
<li><b>Hizmet sağlayıcılarımız:</b> sunucu barındırma, veri tabanı ve dosya depolama, e-posta ve bot koruması
hizmeti aldığımız tedarikçilere, yalnızca hizmetin gerektirdiği ölçüde. Yeni talep bildirimleri, formdaki
bilgilerle birlikte yalnızca yetkili ekibimizin e-posta adresine gönderilir; size de talebinizin özeti
e-postayla iletilir.</li>
<li><b>İmar bilgisinin alındığı sistemler:</b> sorgunuzu yanıtlamak için yalnızca ilçe, ada, parsel ve varsa tapu
mahallesi bilgisi İstanbul Büyükşehir Belediyesi'nin ve ilgili ilçe belediyesinin imar sorgulama sistemlerine
iletilir. Adınız, telefonunuz, e-posta adresiniz ve IP adresiniz bu sistemlere gönderilmez.</li>
<li><b>Harita:</b> sonuç haritasının görüntüleri tarayıcınız tarafından doğrudan OpenStreetMap sunucularından
yüklenir. Bu sırada IP adresiniz ve tarayıcı bilginiz ile haritada görüntülenen bölge OpenStreetMap tarafından
görülebilir; adınız ve iletişim bilgileriniz iletilmez.</li>
<li><b>Yetkili kamu kurum ve kuruluşları:</b> yalnızca mevzuattan doğan bir yükümlülük veya talep hâlinde.</li>
</ul>
<p>Kullandığımız bazı hizmet sağlayıcıların (örneğin bot koruması için Cloudflare) sunucuları yurt dışında
bulunabilir. Bu durumda aktarım, KVKK'nın 9. maddesinde öngörülen güvencelere (ör. standart sözleşme)
uygun olarak yapılır. Kişisel verileriniz satılmaz ve pazarlama amacıyla üçüncü kişilerle paylaşılmaz.</p>

<h2>7. Ne kadar süre saklıyoruz?</h2>
<p>Verileriniz işleme amacının gerektirdiği süre ve ilgili mevzuattaki zamanaşımı süreleri boyunca saklanır;
bu süreler dolduğunda silinir, yok edilir veya anonim hâle getirilir:</p>
<ul>
<li>Sözleşmeye dönüşmeyen teklif talepleri ve yüklediğiniz belgeler, talep üzerindeki son işlemden itibaren
<b>2 yıl</b> sonra otomatik olarak anonim hâle getirilir; belgeler depolama alanından silinir.</li>
<li>Spam veya mükerrer olarak işaretlenen kayıtlar <b>30 gün</b> sonra anonim hâle getirilir.</li>
<li>İmar durumu sorgularına ait kayıtlar, sorgu tarihinden itibaren <b>2 yıl</b> sonra otomatik olarak
silinir.</li>
<li>Sözleşmeye dönüşen taleplere ait veriler, sözleşme kayıtlarıyla birlikte ilgili mevzuatın öngördüğü süre
boyunca saklanır.</li>
<li>Anonimleştirilen kayıtlardan yalnızca kişiyi veya binayı belirlemeyen istatistiki bilgiler (ilçe, talep
türü gibi) kalır.</li>
</ul>
<p>Formdan sonra belge eklemek için
verilen bağlantı 24 saat geçerlidir; tamamlanmayan yüklemeler sistemden otomatik olarak silinir. Formu
doldururken girdiğiniz bilgiler gönderim yapılana kadar yalnızca tarayıcı sekmenizde tutulur ve sunucumuza
gönderilmez.</p>

<h2>8. Haklarınız (KVKK m. 11)</h2>
<p>Bize başvurarak kişisel verilerinizle ilgili olarak:</p>
<ul>
<li>işlenip işlenmediğini öğrenme ve işlenmişse buna ilişkin bilgi talep etme,</li>
<li>işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme,</li>
<li>yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme,</li>
<li>eksik veya yanlış işlenmişse düzeltilmesini isteme,</li>
<li>KVKK m. 7'de öngörülen şartlar çerçevesinde silinmesini veya yok edilmesini isteme,</li>
<li>düzeltme, silme veya yok etme işlemlerinin verilerin aktarıldığı üçüncü kişilere bildirilmesini isteme,</li>
<li>münhasıran otomatik sistemlerle analiz edilmesi nedeniyle aleyhinize bir sonucun ortaya çıkmasına itiraz
etme,</li>
<li>kanuna aykırı işlenmesi sebebiyle zarara uğramanız hâlinde zararın giderilmesini talep etme</li>
</ul>
<p>haklarına sahipsiniz. Verdiğiniz açık rızayı dilediğiniz zaman geri alabilirsiniz.</p>

<h2>9. Nasıl başvurabilirsiniz?</h2>
<p>Taleplerinizi, Veri Sorumlusuna Başvuru Usul ve Esasları Hakkında Tebliğ'e uygun olarak kimliğinizi
gösteren bilgilerle birlikte yazılı olarak yukarıdaki adresimize iletebilir ya da kayıtlı elektronik posta
(KEP), güvenli elektronik imza veya mobil imza ile gönderebilirsiniz. Başvurunuz en geç 30 gün içinde ve
kural olarak ücretsiz sonuçlandırılır. Başvurunuz hakkında bilgi almak için {org_phone} numaralı telefondan
bize ulaşabilirsiniz.</p>

<h2>10. Metindeki değişiklikler</h2>
<p>Bu metin güncellendiğinde yeni sürümü bu sayfada yayımlanır. Formu gönderdiğinizde veya imar sorgusu
yaptığınızda onayladığınız sürüm, tarih ve dijital parmak iziyle birlikte kayıt altına alınır.</p>
"""

ACIK_RIZA_PAZARLAMA_INTRO = (
    "Teklif formundaki isteğe bağlı kutucuğu işaretlemeniz hâlinde verdiğiniz açık rızanın kapsamı. "
    "Bu onayı vermemeniz talebinizin değerlendirilmesini etkilemez."
)

ACIK_RIZA_PAZARLAMA = """
<p>{org_name} tarafından kentsel dönüşüm, inşaat, tadilat ve dekorasyon hizmetlerine ilişkin kampanya, duyuru
ve bilgilendirme amaçlı <b>ticari elektronik iletilerin</b>, formda paylaştığım telefon numarama (SMS, arama,
WhatsApp) ve e-posta adresime gönderilmesine ve bu amaçla ad soyad ile iletişim bilgilerimin işlenmesine
<b>açık rıza veriyorum.</b></p>
<ul>
<li>Bu onay isteğe bağlıdır; vermemeniz teklif talebinizin değerlendirilmesini etkilemez.</li>
<li>Onayınızı dilediğiniz zaman, iletilerdeki ret seçeneğiyle, İleti Yönetim Sistemi (İYS) üzerinden veya
{org_phone} numarasından bize ulaşarak ücretsiz geri alabilirsiniz.</li>
<li>Kişisel verilerinizin işlenmesine ilişkin ayrıntılar <a href="/kvkk/">KVKK Aydınlatma Metni</a>'nde yer
alır.</li>
</ul>
"""

CEREZ_INTRO = "Sitemizde hangi çerez ve benzeri tarayıcı teknolojilerinin, hangi amaçla kullanıldığını açıklıyoruz."

CEREZ = """
<h2>Kısaca</h2>
<p>Sitemizde iki tür teknoloji kullanılır: sitenin ve teklif formunun çalışması için <b>zorunlu</b> olanlar ve
yalnızca <b>açık rızanızla</b> çalışan <b>analiz (istatistik)</b> çerezleri. Siteyi ilk ziyaretinizde çıkan
bantta "Kabul et" demediğiniz sürece hiçbir analiz betiği yüklenmez. Reklam veya yeniden pazarlama çerezi
kullanılmamaktadır.</p>

<h2>Zorunlu teknolojiler</h2>
<ul>
<li><b>Tarayıcı oturum depolaması (sessionStorage):</b> Teklif formunu doldururken girdiğiniz bilgileri,
sayfayı yenilediğinizde kaybolmasın diye yalnızca o tarayıcı sekmesinde tutar. Sekmeyi kapattığınızda silinir;
gönderim yapana kadar sunucumuza iletilmez. Gönderimden sonra talep numaranız ve belge yükleme bağlantınız da
aynı şekilde, aynı sekmede tutulur.</li>
<li><b>Çerez tercihiniz (localStorage):</b> Analiz çerezlerini kabul veya reddettiğinizi hatırlamak için
tarayıcınızda tek bir kayıt tutulur; bu kayıt kişisel veri içermez.</li>
<li><b>Cloudflare Turnstile:</b> Otomatik (bot) başvuruları engellemek için teklif formunun son adımında ve
imar durumu sorgusu sayfasında yüklenir. Cloudflare bu doğrulama için kendi alan adında cihaz ve
tarayıcıya ilişkin teknik sinyaller işleyebilir. Bu araç olmadan form ve sorgu güvenli biçimde gönderilemez.</li>
</ul>

<h2>Analiz çerezleri (yalnızca onayınızla)</h2>
<p>Ziyaret istatistiği için <b>Google Consent Mode</b> kullanıyoruz. Çerez bandında bir seçim yapmadan önce
tarayıcınıza <b>hiçbir analiz çerezi yerleştirilmez</b>; Google'a yalnızca çerez ve kalıcı kimlik içermeyen,
sayfanın görüntülendiğini bildiren anonim sinyaller gönderilir. "Reddet" derseniz sonraki ziyaretlerinizde bu
sinyaller de gönderilmez.</p>
<p>"Kabul et" derseniz, sitenin hangi sayfalarının okunduğunu ve ziyaretçilerin bize nasıl ulaştığını anlamak için
<b>Google Tag Manager</b> ve <b>Google Analytics 4</b> (Google LLC / Google Ireland Ltd.) yüklenir. Bu araçlar
tarayıcınıza <code>_ga</code> ve <code>_ga_*</code> gibi çerezler yerleştirir (saklama süresi en çok 2 yıl) ve
ziyaret edilen sayfa, yaklaşık konum (şehir düzeyi), cihaz ve tarayıcı türü, siteye geliş kaynağı gibi bilgileri
toplu istatistik olarak işler. Teklif formunun gönderildiği, telefon veya WhatsApp bağlantısına tıklandığı gibi
olaylar da sayılır; bu olaylarla <b>adınız, telefonunuz, adresiniz veya ada/parsel bilginiz gönderilmez</b>.
Google'ın sunucuları yurt dışında bulunabilir; bu aktarım açık rızanıza dayanır.</p>

<h2>Tercihinizi nasıl değiştirirsiniz?</h2>
<p>Sayfanın en altındaki <b>"Çerez tercihleri"</b> bağlantısından onayınızı dilediğiniz zaman verebilir veya
geri alabilirsiniz. Ayrıca tarayıcınızın ayarlarından çerezleri ve site verilerini silebilir veya
engelleyebilirsiniz. Zorunlu teknolojileri engellemeniz hâlinde teklif formu çalışmayabilir; bu durumda bize
telefonla ulaşabilirsiniz.</p>

<p>Kişisel verilerinizin işlenmesine ilişkin ayrıntılar için <a href="/kvkk/">KVKK Aydınlatma Metni</a>'ni
inceleyebilirsiniz.</p>
"""

# Analitik açılmadan önceki metinlerde geçen ifadeler: sayfa hâlâ bunları içeriyorsa (editör değiştirmediyse)
# seed_core_pages --analytics yeni metni yazar.
ANALYTICS_STALE_MARKERS = (
    "analiz (istatistik) çerezi kullanılmamaktadır",
    "Reklam veya analiz çerezi kullanmıyoruz",
    # Consent Mode öncesi (12/2026) metinler
    "<p>Onay verirseniz, sitenin hangi sayfalarının",
    "yalnızca çerez bandında onay verirseniz çalışır;",
)

GIZLILIK_INTRO = (
    "Sitemizi ziyaret ettiğinizde ve bizimle iletişime geçtiğinizde bilgilerinizi nasıl koruduğumuzu özetliyoruz."
)

GIZLILIK = """
<h2>Siteyi ziyaret ettiğinizde</h2>
<p>Sitemizi gezmek için kişisel bilgi vermeniz gerekmez ve hesap açmanız istenmez. Sunucu ve barındırma
altyapısı, güvenlik ve hata ayıklama amacıyla erişim zamanı, istenen sayfa ve tarayıcı bilgisi gibi teknik
kayıtlar tutabilir. Ziyaret istatistiği (Google Analytics) çerezleri yalnızca çerez bandında onay verirseniz
yerleştirilir; onaydan önce yalnızca çerezsiz, anonim sayfa görüntüleme sinyalleri gönderilir. Reklam çerezi
kullanmıyoruz. Ayrıntılar <a href="/cerez-politikasi/">Çerez Politikası</a>'nda.</p>

<h2>Teklif formunu doldurduğunuzda</h2>
<p>Formda hangi bilgilerin istendiği, hangi amaçla ve ne kadar süre işlendiği
<a href="/kvkk/">KVKK Aydınlatma Metni</a>'nde ayrıntılı olarak açıklanmıştır. Kişisel bilgilerinizi yalnızca
formun son adımında ve aydınlatma metnini okuduğunuzu onaylamanızla alırız. Kampanya ve bilgilendirme iletileri
yalnızca ayrıca <a href="/ticari-ileti-onayi/">açık rıza</a> verirseniz gönderilir.</p>

<h2>İmar durumu sorguladığınızda</h2>
<p>İmar durumu sorgusunda ad, soyad, telefon ve e-posta bilgilerinizi, aydınlatma metnini okuduğunuzu
onaylamanızla alırız.</p>

<h2>Bizi telefonla aradığınızda</h2>
<p>Telefon görüşmesinde paylaştığınız bilgileri yalnızca talebinizi yanıtlamak ve size geri dönmek için
kullanırız.</p>

<h2>Bilgilerinizi nasıl koruyoruz?</h2>
<ul>
<li>Site ile tarayıcınız arasındaki bağlantı şifrelidir (HTTPS).</li>
<li>IP adresinizin kendisi saklanmaz; yalnızca geri döndürülemeyecek biçimde özetlenmiş hâli tutulur.</li>
<li>Yüklediğiniz belgeler herkese açık olmayan bir depoda tutulur, virüs taramasından geçirilir ve
fotoğraflardaki konum bilgisi silinir. Taranmamış dosyalar panelde açılamaz.</li>
<li>Talepler yalnızca yetkili çalışanlarımızın erişebildiği yönetim panelinde ve ekip
e-postasında izlenir.</li>
<li>Bilgileriniz satılmaz ve pazarlama amacıyla üçüncü kişilerle paylaşılmaz.</li>
</ul>

<h2>Haklarınız ve iletişim</h2>
<p>Kişisel verilerinize ilişkin haklarınızı ve başvuru yollarını <a href="/kvkk/">KVKK Aydınlatma Metni</a>'nde
bulabilirsiniz. Sorularınız için: {org_name}, {org_address}, telefon {org_phone}.</p>
"""

LEGAL_PAGES = [
    # slug, başlık, tür, giriş, gövde, seo açıklaması
    (
        "kvkk",
        "KVKK Aydınlatma Metni",
        "aydinlatma",
        AYDINLATMA_INTRO,
        AYDINLATMA,
        "Teklif formunda ve imar durumu sorgusunda işlenen kişisel veriler, amaçlar, hukuki sebepler, aktarım, saklama "
        "ve KVKK kapsamındaki haklarınız.",
    ),
    (
        "ticari-ileti-onayi",
        "Ticari Elektronik İleti Açık Rıza Metni",
        "acik_riza_pazarlama",
        ACIK_RIZA_PAZARLAMA_INTRO,
        ACIK_RIZA_PAZARLAMA,
        "Kampanya ve bilgilendirme iletileri için isteğe bağlı açık rızanın kapsamı ve nasıl geri alınacağı.",
    ),
    (
        "cerez-politikasi",
        "Çerez Politikası",
        "cerez",
        CEREZ_INTRO,
        CEREZ,
        "Sitede kullanılan zorunlu tarayıcı teknolojileri, Google Consent Mode ve yalnız açık rızayla "
        "yerleştirilen Google Analytics çerezleri; tercih nasıl değiştirilir.",
    ),
    (
        "gizlilik-politikasi",
        "Gizlilik Politikası",
        "gizlilik",
        GIZLILIK_INTRO,
        GIZLILIK,
        "Site ziyareti, teklif formu, imar sorgusu ve telefon görüşmelerinde bilgilerinizin nasıl korunduğu.",
    ),
]

REVIEW_NOTE = (
    "Genel şablon; hukukçu kontrolü yapılmadı. Eklenecekler: ticari unvan, MERSİS/VERBİS durumu, KEP/e-posta "
    "başvuru adresi, barındırma ve dosya deposunun konumu (yurt dışı aktarım); "
    "saklama süreleri (2 yıl / 30 gün) kanuni süre açısından teyit edilmeli."
)
