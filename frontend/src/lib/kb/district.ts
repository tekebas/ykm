import type { Lang } from "@/i18n/config";
import { MESSAGES } from "@/i18n/translate";

import { kbPath } from "./index";

export type DistrictQuestion = { q: string; a: string; more: { label: string; path: string } };

/**
 * İlçe rehberlerinde gösterilen, ilçe adıyla sorulan sorular. Mevzuat İstanbul'un her ilçesinde aynıdır;
 * ilçeye göre değişen yalnız başvurulacak belediye ve parselin imar durumudur. Bu yüzden cevaplar
 * rakam içermez (tutarlar tek yerde, ilgili bilgi bankası maddesinde durur) ve o maddeye bağlanır.
 */
export function districtQuestions(district: string, lang: Lang = "tr"): DistrictQuestion[] {
  if (lang === "en") return districtQuestionsEn(district);
  if (lang === "ar") return districtQuestionsAr(MESSAGES.ar[district] ?? district);
  const d = district;
  const b = `${d} Belediyesi`;
  return [
    {
      q: `${d} ilçesinde kentsel dönüşüm nasıl yapılır?`,
      a: `Süreç İstanbul'un her ilçesinde aynı sırayla ilerler: maliklerden biri Bakanlıkça lisanslı bir kuruluşa riskli yapı tespiti yaptırır, malikler hisseleri oranında salt çoğunlukla karar alır, müteahhitle sözleşme imzalanır, bina boşaltılıp yıkılır ve ${b}'nden alınan yapı ruhsatıyla yeni bina yapılır.`,
      more: { label: "Süreç adım adım", path: kbPath("kentsel-donusum-sureci-adim-adim") },
    },
    {
      q: `${d} ilçesinde kentsel dönüşüm için nereye başvurulur?`,
      a: `Riskli yapı tespiti için Bakanlıkça lisanslandırılmış bir kuruluşa; yıkım ruhsatı, yapı ruhsatı ve kira yardımı için ${b}'ne; tespite itiraz için Bakanlığın İstanbul'daki Kentsel Dönüşüm Müdürlüğü'ne başvurulur.`,
      more: { label: "Hangi işlem için hangi kurum", path: kbPath("kentsel-donusum-baskanligi-ve-il-mudurlugu-ne-yapar") },
    },
    {
      q: `${d} ilçesinde kira yardımı başvurusu nereye yapılır?`,
      a: `İstanbul'da kira yardımı işlemleri ilçe belediyelerine devredilmiştir. Binanız ${d} sınırlarındaysa başvuruyu, tahliye veya yıkımdan itibaren bir yıl içinde ${b}'ne yaparsınız.`,
      more: { label: "Başvuru adımları ve gerekli evraklar", path: kbPath("kira-yardimi-basvurusu-nasil-yapilir") },
    },
    {
      q: `${d} ilçesinde kaç metrekare daire alacağımı nasıl öğrenirim?`,
      a: `Yeni binada size düşecek alan, parselin imar durumuna ve müteahhitle yapılan paylaşıma bağlıdır; mevzuatta sabit bir oran yoktur. İmar durumu parsele özeldir: ada ve parsel numaranızla ${b}'nden imar durumunu öğrenebilirsiniz.`,
      more: { label: "Kaç metrekare daire alırım?", path: kbPath("kentsel-donusumde-kac-metrekare-daire-alirim") },
    },
    {
      q: `${d} ilçesinde kentsel dönüşüm firması nasıl seçilir?`,
      a: "Müteahhidi malikler hisseleri oranında salt çoğunlukla seçer. Firmanın müteahhitlik yetki belgesine, bitirdiği binalara, teklifin teslim süresine ve teminat hükümlerine bakın; teklifleri aynı kalemlerle karşılaştırın.",
      more: { label: "Müteahhit seçerken kontrol listesi", path: kbPath("kentsel-donusumde-muteahhit-nasil-secilir") },
    },
    {
      q: `${d} ilçesinde kiracılar kentsel dönüşümde ne hak alır?`,
      a: `Kiracı karara katılmaz ve tahliye süresine uyar; buna karşılık aylık kira yardımı tutarının iki katını tek seferde alabilir. Başvuru ${b}'ne yapılır.`,
      more: { label: "Kiracının hakları", path: kbPath("kentsel-donusumde-kiracinin-haklari") },
    },
    {
      q: `${b} kentsel dönüşüm müdürlüğünde hangi işlemler yapılır?`,
      a: `${d} sınırlarındaki riskli yapılar için yıkım ruhsatı, yapı ruhsatı ve kira yardımı başvuruları ${b}'nde yürütülür. İşlemlere bakan birimin adı ilçeye göre değişir (kentsel dönüşüm ya da imar ve şehircilik müdürlüğü); adres ve telefon için belediyenin resmî sitesine veya çağrı merkezine bakın. Riskli yapı tespitine itiraz ise Bakanlığın İstanbul'daki Kentsel Dönüşüm Müdürlüğü'ne yapılır.`,
      more: { label: "Hangi işlem için hangi kurum", path: kbPath("kentsel-donusum-baskanligi-ve-il-mudurlugu-ne-yapar") },
    },
    {
      q: `${d} ilçesinde imar durumu nasıl öğrenilir?`,
      a: `İmar durumu parsele özeldir ve ada, parsel numarasıyla sorgulanır. Ön bilgi için sitemizdeki imar durumu sorgusunu kullanabilirsiniz; resmî imar durumu belgesi için başvuru ${b}'ne yapılır.`,
      more: { label: "İmar durumu sorgusu", path: "/kentsel-donusum/imar-durumu/" },
    },
    {
      q: `${d} ilçesinde kentsel dönüşüm var mı, hangi alanları kapsıyor?`,
      a: `Riskli yapı tespiti ${d} ilçesinin her mahallesinde tek bina için yapılabilir; binanın riskli alan içinde olması gerekmez. Riskli alanlar ise Cumhurbaşkanı kararıyla ilan edilir; binanızın böyle bir alanda olup olmadığını ${b}'nden ve Bakanlığın İstanbul müdürlüğünden öğrenebilirsiniz.`,
      more: { label: "Riskli yapı ile riskli alan farkı", path: kbPath("riskli-yapi-riskli-alan-rezerv-yapi-alani-farki") },
    },
  ];
}

function districtQuestionsEn(d: string): DistrictQuestion[] {
  const b = `${d} Municipality`;
  return [
    {
      q: `How does urban transformation work in ${d}?`,
      a: `The process follows the same order in every district of Istanbul: one of the owners has a Ministry-licensed firm carry out a risky building assessment, the owners decide by a simple majority of their shares, a contract is signed with the contractor, the building is vacated and demolished, and the new building is built under a building permit issued by ${b}.`,
      more: { label: "The process step by step", path: kbPath("kentsel-donusum-sureci-adim-adim") },
    },
    {
      q: `Where do you apply for urban transformation in ${d}?`,
      a: `For the risky building assessment, apply to a firm licensed by the Ministry; for the demolition permit, building permit and rent assistance, apply to ${b}; to object to the assessment, apply to the Ministry's Urban Transformation Directorate in Istanbul.`,
      more: { label: "Which office handles what", path: kbPath("kentsel-donusum-baskanligi-ve-il-mudurlugu-ne-yapar") },
    },
    {
      q: `Where do you apply for rent assistance in ${d}?`,
      a: `In Istanbul, rent assistance has been handed over to the district municipalities. If your building is within ${d}, you apply to ${b} within one year of the eviction or demolition.`,
      more: { label: "Application steps and required documents", path: kbPath("kira-yardimi-basvurusu-nasil-yapilir") },
    },
    {
      q: `How do I find out how many square metres I will get in ${d}?`,
      a: `The area you receive in the new building depends on the zoning status of the parcel and the sharing agreed with the contractor; the law sets no fixed ratio. Zoning status is specific to each parcel: you can obtain it from ${b} with your block (ada) and parcel numbers.`,
      more: { label: "How many square metres will I get?", path: kbPath("kentsel-donusumde-kac-metrekare-daire-alirim") },
    },
    {
      q: `How do you choose an urban transformation company in ${d}?`,
      a: "The owners choose the contractor by a simple majority of their shares. Check the company's contractor licence, the buildings it has completed, the delivery period in the offer and the guarantee clauses; compare offers item by item.",
      more: { label: "Checklist for choosing a contractor", path: kbPath("kentsel-donusumde-muteahhit-nasil-secilir") },
    },
    {
      q: `What rights do tenants have in urban transformation in ${d}?`,
      a: `Tenants do not take part in the decision and must comply with the eviction period; in return, they can receive a one-off payment equal to twice the monthly rent assistance. The application is made to ${b}.`,
      more: { label: "Tenants' rights", path: kbPath("kentsel-donusumde-kiracinin-haklari") },
    },
    {
      q: `What does the urban transformation office of ${b} handle?`,
      a: `For risky buildings within ${d}, applications for the demolition permit, building permit and rent assistance are handled by ${b}. The name of the unit in charge varies by district (urban transformation directorate or zoning and urban planning directorate); see the municipality's official website or call centre for the address and phone number. Objections to a risky building assessment go to the Ministry's Urban Transformation Directorate in Istanbul.`,
      more: { label: "Which office handles what", path: kbPath("kentsel-donusum-baskanligi-ve-il-mudurlugu-ne-yapar") },
    },
    {
      q: `How do you find out the zoning status in ${d}?`,
      a: `Zoning status is specific to each parcel and is looked up with the block (ada) and parcel numbers. For a first look you can use the zoning status lookup on our site; for the official zoning status document you apply to ${b}.`,
      more: { label: "Look up the zoning status", path: "/kentsel-donusum/imar-durumu/" },
    },
    {
      q: `Is there urban transformation in ${d}, and which areas does it cover?`,
      a: `A risky building assessment can be made for a single building in any neighbourhood of ${d}; the building does not have to be inside a risky area. Risky areas are declared by Presidential decision; you can find out whether your building is in such an area from ${b} and from the Ministry's Istanbul directorate.`,
      more: { label: "The difference between a risky building and a risky area", path: kbPath("riskli-yapi-riskli-alan-rezerv-yapi-alani-farki") },
    },
  ];
}

function districtQuestionsAr(d: string): DistrictQuestion[] {
  const b = `بلدية ${d}`;
  return [
    {
      q: `كيف يتم التحول الحضاري في ${d}؟`,
      a: `تسير العملية بالترتيب نفسه في كل مناطق إسطنبول: يكلّف أحد الملاك مؤسسة مرخّصة من الوزارة بإجراء تقييم المبنى الخطر، ثم يتخذ الملاك القرار بالأغلبية المطلقة حسب حصصهم، ويُوقَّع العقد مع المقاول، ثم يُخلى المبنى ويُهدم، ويُشيَّد المبنى الجديد بموجب رخصة بناء صادرة عن ${b}.`,
      more: { label: "العملية خطوة بخطوة", path: kbPath("kentsel-donusum-sureci-adim-adim") },
    },
    {
      q: `أين يُقدَّم طلب التحول الحضاري في ${d}؟`,
      a: `لتقييم المبنى الخطر يُتوجَّه إلى مؤسسة مرخّصة من الوزارة؛ ولرخصة الهدم ورخصة البناء ومساعدة الإيجار إلى ${b}؛ وللاعتراض على التقييم إلى مديرية التحول الحضاري التابعة للوزارة في إسطنبول.`,
      more: { label: "أي جهة لأي إجراء", path: kbPath("kentsel-donusum-baskanligi-ve-il-mudurlugu-ne-yapar") },
    },
    {
      q: `أين يُقدَّم طلب مساعدة الإيجار في ${d}؟`,
      a: `في إسطنبول نُقلت إجراءات مساعدة الإيجار إلى بلديات المناطق. إذا كان مبناك ضمن حدود ${d} فتقدّم بالطلب إلى ${b} خلال سنة من تاريخ الإخلاء أو الهدم.`,
      more: { label: "خطوات التقديم والوثائق المطلوبة", path: kbPath("kira-yardimi-basvurusu-nasil-yapilir") },
    },
    {
      q: `كيف أعرف مساحة الشقة التي سأحصل عليها في ${d}؟`,
      a: `تتوقف المساحة التي ستحصل عليها في المبنى الجديد على الوضع التنظيمي (imar) للقطعة وعلى نسبة التقاسم المتفق عليها مع المقاول؛ ولا يحدد القانون نسبة ثابتة. الوضع التنظيمي خاص بكل قطعة، ويمكنك معرفته من ${b} برقمي البلوك (ada) والقطعة (parsel).`,
      more: { label: "كم مترًا مربعًا سأحصل عليه؟", path: kbPath("kentsel-donusumde-kac-metrekare-daire-alirim") },
    },
    {
      q: `كيف تُختار شركة التحول الحضاري في ${d}؟`,
      a: "يختار الملاك المقاول بالأغلبية المطلقة حسب حصصهم. تحقّق من رخصة المقاولة لدى الشركة، والمباني التي أنجزتها، ومدة التسليم في العرض، وبنود الضمان؛ وقارن العروض بندًا بندًا.",
      more: { label: "قائمة التحقق عند اختيار المقاول", path: kbPath("kentsel-donusumde-muteahhit-nasil-secilir") },
    },
    {
      q: `ما حقوق المستأجرين في التحول الحضاري في ${d}؟`,
      a: `لا يشارك المستأجر في القرار ويلتزم بمدة الإخلاء؛ وفي المقابل يمكنه الحصول دفعة واحدة على ضعف مبلغ مساعدة الإيجار الشهرية. ويُقدَّم الطلب إلى ${b}.`,
      more: { label: "حقوق المستأجر", path: kbPath("kentsel-donusumde-kiracinin-haklari") },
    },
    {
      q: `ما الإجراءات التي تُنجَز في مديرية التحول الحضاري لدى ${b}؟`,
      a: `للمباني الخطرة الواقعة ضمن حدود ${d} تُنجَز طلبات رخصة الهدم ورخصة البناء ومساعدة الإيجار لدى ${b}. ويختلف اسم الوحدة المختصة من منطقة إلى أخرى (مديرية التحول الحضاري أو مديرية التنظيم والتخطيط العمراني)؛ وللعنوان ورقم الهاتف راجع الموقع الرسمي للبلدية أو مركز الاتصال. أما الاعتراض على تقييم المبنى الخطر فيُقدَّم إلى مديرية التحول الحضاري التابعة للوزارة في إسطنبول.`,
      more: { label: "أي جهة لأي إجراء", path: kbPath("kentsel-donusum-baskanligi-ve-il-mudurlugu-ne-yapar") },
    },
    {
      q: `كيف يُعرَف الوضع التنظيمي (imar) في ${d}؟`,
      a: `الوضع التنظيمي خاص بكل قطعة ويُستعلَم عنه برقمي البلوك (ada) والقطعة (parsel). للاطلاع الأولي يمكنك استخدام استعلام الوضع التنظيمي في موقعنا؛ أما وثيقة الوضع التنظيمي الرسمية فيُقدَّم طلبها إلى ${b}.`,
      more: { label: "استعلام الوضع التنظيمي", path: "/kentsel-donusum/imar-durumu/" },
    },
    {
      q: `هل يوجد تحول حضاري في ${d}، وأي المناطق يشمل؟`,
      a: `يمكن إجراء تقييم المبنى الخطر لمبنى واحد في أي حي من أحياء ${d}؛ ولا يُشترط أن يكون المبنى داخل منطقة خطرة. أما المناطق الخطرة فتُعلَن بقرار رئاسي؛ ويمكنك معرفة ما إذا كان مبناك في منطقة كهذه من ${b} ومن مديرية الوزارة في إسطنبول.`,
      more: { label: "الفرق بين المبنى الخطر والمنطقة الخطرة", path: kbPath("riskli-yapi-riskli-alan-rezerv-yapi-alani-farki") },
    },
  ];
}

