export const WHATSAPP = '201113270387';

export function waLink(text: string) {
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
}

export interface Service {
  id: string;
  name: string;
  tag: string;      // one short line under the name on the card
  does: string;     // ✅ بتعمل إيه
  forWho: string;   // 👤 مناسبة لمين
  caution: string;  // ⚠️
  photo?: string;   // a real photo from the clinic
}

const AFTER_EXAM = 'بعد الكشف — مش لكل الناس';

export const SERVICES: Service[] = [
  { id: 'nutrition', name: 'التغذية العلاجية', tag: 'أكل على مقاسك',
    does: 'نظام أكل معمول على جسمك وحياتك، تقدري تكمّلي عليه',
    forWho: 'أي حد عايز ينزل وزن صح ويثبّت', caution: 'بيتعمل بعد كشف وقياسات' },
  { id: 'inbody', name: 'InBody', tag: 'اعرفي جسمك فيه إيه', photo: 'img/inbody.jpg',
    does: 'بيوريكي جسمك فيه كام دهون وكام عضل وكام مية',
    forWho: 'قبل أي برنامج وفي كل متابعة', caution: 'قراءة تقديرية بيشرحها لك الدكتور' },
  { id: 'cryo', name: 'تبريد الدهون', tag: 'Cryolipolysis', photo: 'img/cryo.jpg',
    does: 'تبريد منطقة دهون محددة عشان تصغر بالتدريج',
    forWho: 'دهون عنيدة في مكان معين', caution: AFTER_EXAM },
  { id: 'cavitation', name: 'كافيتيشن', tag: 'موجات صوتية',
    does: 'موجات صوتية بتشتغل على دهون منطقة محددة',
    forWho: 'دهون موضعية مع نظام أكل', caution: AFTER_EXAM },
  { id: 'rf', name: 'الترددات الحرارية', tag: 'Radio Frequency',
    does: 'حرارة لطيفة بتساعد في شد الجلد',
    forWho: 'ترهل خفيف بعد نزول الوزن', caution: AFTER_EXAM },
  { id: 'laser', name: 'الليزر البارد', tag: 'Cold Laser', photo: 'img/laser.jpg',
    does: 'ضوء ليزر هادي من غير حرارة، بيساعد في المقاسات',
    forWho: 'عامل مساعد مع البرنامج، مش لوحده', caution: AFTER_EXAM },
  { id: 'hifu', name: 'هايفو', tag: 'HIFU', photo: 'img/hifu.jpg',
    does: 'موجات مركّزة في نقطة واحدة تحت الجلد',
    forWho: 'شد الجلد ومناطق محددة حسب التقييم', caution: AFTER_EXAM },
  { id: 'cylinder', name: 'السلندر', tag: 'تدليك بالأسطوانات',
    does: 'أسطوانات دوّارة بتعمل تدليك ميكانيكي للجسم',
    forWho: 'عامل مساعد مع برنامج التخسيس', caution: AFTER_EXAM },
  { id: 'crazyfit', name: 'كريزي فيت', tag: 'منصة اهتزاز',
    does: 'منصة بتهز الجسم كله وتنشّط العضلات',
    forWho: 'تنشيط عضلي مساعد مع البرنامج', caution: AFTER_EXAM },
  { id: 'radium', name: 'Radium', tag: 'شد الترهلات',
    does: 'جهاز بيساعد في شد الترهلات وتحسين شكل الجلد',
    forWho: 'ترهلات بعد نزول الوزن أو في مناطق معينة', caution: AFTER_EXAM },
  { id: 'meso', name: 'الميزوثيرابي', tag: 'إجراء طبي',
    does: 'حقن موضعية بيعملها مختص مؤهل',
    forWho: 'بيتقرر بعد تقييم طبي بس', caution: 'إجراء طبي — مش بيتعمل غير بعد الكشف' },
  { id: 'mounjaro', name: 'مونجارو', tag: 'دواء بوصفة طبية',
    does: 'دواء بيتصرف بروشتة وتحت متابعة دكتور',
    forWho: 'الدكتور بس اللي يقرر إذا كان مناسب ليكي', caution: 'ممنوع تاخديه من غير دكتور' },
  { id: 'gym', name: 'الجيم', tag: 'Women Health Gym',
    does: 'تمارين بتحافظ على عضلك وتثبّت النتيجة',
    forWho: 'كل الناس، كل واحدة بمستواها', caution: 'بنحدد التمرين المناسب بعد التقييم' },
];

export const BRANCHES = [
  { name: 'حلوان', when: 'السبت والاتنين والأربع • 3 لـ 10 بالليل',
    address: 'كورنيش منشية جمال عبد الناصر – بجوار كشري العملاق – مدخل محل فلاش – برج حنين أعلى محل كريم البطل للدواجن' },
  { name: 'التبين', when: 'الحد والخميس • 7 لـ 10 بالليل',
    address: 'مدخل المساكن أمام مونجيني – أعلى موقف البدرشين' },
  { name: 'المعصرة', when: 'التلات والجمعة • 6 لـ 10 بالليل',
    address: 'كوبري 45 بجوار مسجد أبو بكر' },
];
