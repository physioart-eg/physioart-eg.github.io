// Smart calculation engine — pure functions, no UI. Covered by calc.test.ts.

export type Sex = 'female' | 'male';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type YesNo = 'yes' | 'no' | 'skip';

export interface PersonalData { name: string; age: number; sex: Sex; weightKg: number; heightCm: number }
export interface HealthData {
  pregnancyOrBreastfeeding: YesNo; chronicDisease: YesNo; chronicDetails?: string;
  medications: YesNo; bariatricSurgery: YesNo; allergiesOrIssues: YesNo; eatingDisorder: YesNo;
}
export interface LifestyleData {
  work: 'desk' | 'standing' | 'manual' | 'home' | 'student' | 'none';
  activity: ActivityLevel; sleepHours: number;
  diet: 'irregular' | 'fast_food' | 'home_cooked' | 'dieting' | 'mixed';
  mealsPerDay: number; dailySteps: 'low' | 'medium' | 'high';
}
export type Goal = 'lose_weight' | 'reduce_waist' | 'body_composition' | 'fitness' | 'organize_nutrition' | 'maintain';
export type Interest = 'local_fat' | 'inbody' | 'mesotherapy' | 'mounjaro' | 'gym';
export interface GoalData { goals: Goal[]; targetWeightKg?: number; desiredWeeks?: number; interests: Interest[] }
export interface Assessment { personal: PersonalData; health: HealthData; lifestyle: LifestyleData; goal: GoalData; createdAt: string }

export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, very_active: 1.9,
};
export const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  sedentary: 'خامل (شغل مكتبي ومفيش رياضة)',
  light: 'نشاط خفيف (رياضة 1–3 أيام)',
  moderate: 'نشاط متوسط (رياضة 3–5 أيام)',
  active: 'نشاط عالي (رياضة 6–7 أيام)',
  very_active: 'نشاط عالي جدًا (شغل بدني + تمرين)',
};

export const round1 = (n: number) => Math.round(n * 10) / 10;
const roundTo = (n: number, step: number) => Math.round(n / step) * step;

export function bmi(weightKg: number, heightCm: number): number {
  if (!(weightKg > 0) || !(heightCm > 0)) throw new Error('invalid_input');
  const m = heightCm / 100;
  return weightKg / (m * m);
}

export type BmiClass = 'underweight' | 'normal' | 'overweight' | 'obese1' | 'obese2' | 'obese3';
export const BMI_CLASSES: { key: BmiClass; min: number; max: number; label: string; tone: string; explain: string }[] = [
  { key: 'underweight', min: 0, max: 18.5, label: 'نقص في الوزن', tone: '#5B8DEF', explain: 'وزنك أقل من المعدل الطبيعي لطولك. الأولوية هنا مش التخسيس، الأولوية تغذية كويسة وتقييم من مختص.' },
  { key: 'normal', min: 18.5, max: 25, label: 'وزن طبيعي', tone: '#2FA36B', explain: 'وزنك في النطاق الطبيعي لطولك. ممكن يكون هدفك تحسين شكل الجسم أو اللياقة أو الحفاظ على وزنك.' },
  { key: 'overweight', min: 25, max: 30, label: 'زيادة في الوزن', tone: '#E0A43A', explain: 'في زيادة بسيطة عن الطبيعي. نزول تدريجي بنظام مناسب وحركة بيفرق جدًا في صحتك وشكلك.' },
  { key: 'obese1', min: 30, max: 35, label: 'سمنة درجة أولى', tone: '#E07B3A', explain: 'الزيادة هنا بتأثر على الصحة على المدى الطويل. خطة متابعة منظمة مع مختص هي البداية الصح.' },
  { key: 'obese2', min: 35, max: 40, label: 'سمنة درجة ثانية', tone: '#D9534F', explain: 'محتاجين خطة متكاملة ومتابعة قريبة، وغالبًا تقييم طبي للحالة الصحية العامة.' },
  { key: 'obese3', min: 40, max: Infinity, label: 'سمنة درجة ثالثة', tone: '#B23A48', explain: 'الحالة دي محتاجة تقييم طبي شامل قبل أي برنامج، والمتابعة مع فريق مختص ضرورية.' },
];
export function classifyBmi(value: number) {
  return BMI_CLASSES.find((c) => value >= c.min && value < c.max)!;
}

/** Mifflin-St Jeor resting energy expenditure (kcal/day). */
export function bmrMifflin(p: Pick<PersonalData, 'age' | 'sex' | 'weightKg' | 'heightCm'>): number {
  const base = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age;
  return p.sex === 'male' ? base + 5 : base - 161;
}
export function tdee(bmrValue: number, activity: ActivityLevel): number {
  return bmrValue * ACTIVITY_FACTORS[activity];
}

export interface SafetyFlag { key: string; label: string }
/** Factors that block automatic calorie advice and require a specialist review. */
export function safetyFlags(a: Pick<Assessment, 'personal' | 'health'>): SafetyFlag[] {
  const f: SafetyFlag[] = [];
  const { personal: p, health: h } = a;
  if (p.age < 18) f.push({ key: 'minor', label: 'السن أقل من 18 سنة — تصنيف BMI للبالغين لا ينطبق' });
  if (p.age > 65) f.push({ key: 'senior', label: 'السن أكبر من 65 — الاحتياجات محتاجة تقييم فردي' });
  if (h.pregnancyOrBreastfeeding === 'yes') f.push({ key: 'pregnancy', label: 'حمل أو رضاعة' });
  if (h.chronicDisease === 'yes') f.push({ key: 'chronic', label: 'وجود مرض مزمن' });
  if (h.bariatricSurgery === 'yes') f.push({ key: 'bariatric', label: 'جراحة سمنة سابقة' });
  if (h.eatingDisorder === 'yes') f.push({ key: 'eating', label: 'اضطرابات أكل أو تاريخ مرضي مؤثر' });
  const b = bmi(p.weightKg, p.heightCm);
  if (b < 18.5) f.push({ key: 'underweight', label: 'الوزن أقل من الطبيعي' });
  return f;
}
/** Things worth mentioning that do not block the calorie range. */
export function cautionNotes(h: HealthData): string[] {
  const n: string[] = [];
  if (h.medications === 'yes') n.push('بتاخدي أدوية حاليًا — لازم المختص يراجعها لأن بعض الأدوية بتأثر على الوزن والشهية.');
  if (h.allergiesOrIssues === 'yes') n.push('عندك حساسية أو مشكلة صحية مهمة — اذكريها في الاستشارة عشان الخطة تراعيها.');
  const skipped = (['pregnancyOrBreastfeeding', 'chronicDisease', 'medications', 'bariatricSurgery', 'allergiesOrIssues', 'eatingDisorder'] as const)
    .filter((k) => h[k] === 'skip').length;
  if (skipped > 0) n.push(`تخطيتي ${skipped} من أسئلة الحالة الصحية — النتايج تقديرية أكتر، والتقييم في العيادة بيكمّل الصورة.`);
  return n;
}

export interface CalorieRange { min: number; max: number; floor: number; note: string }
/**
 * Initial safe calorie range for gradual weight loss: 15–25% below TDEE,
 * never below BMR nor below 1200 (women) / 1500 (men). Returns null whenever
 * a safety flag exists or a deficit is not appropriate.
 */
export function calorieRange(a: Assessment, bmrValue: number, tdeeValue: number): CalorieRange | null {
  if (safetyFlags(a).length > 0) return null;
  const wantsLoss = a.goal.goals.some((g) => g === 'lose_weight' || g === 'reduce_waist' || g === 'body_composition');
  const b = bmi(a.personal.weightKg, a.personal.heightCm);
  if (!wantsLoss || b < 20) {
    const m = roundTo(tdeeValue, 50);
    return { min: m - 100, max: m + 100, floor: m - 100, note: 'نطاق للحفاظ على الوزن الحالي تقريبًا.' };
  }
  const floor = Math.max(bmrValue, a.personal.sex === 'female' ? 1200 : 1500);
  const min = Math.max(floor, tdeeValue * 0.75);
  const max = Math.max(min + 100, tdeeValue * 0.85);
  return { min: roundTo(min, 50), max: roundTo(max, 50), floor: roundTo(floor, 50), note: 'نطاق مبدئي لنزول تدريجي. الخطة الفعلية بيحددها المختص بعد التقييم.' };
}

export interface TargetAnalysis {
  current: number; target: number; diff: number; targetBmi: number;
  weeksAtSafePace: [number, number] | null; desiredWeeks?: number; desiredPaceKgWeek?: number;
  warnings: string[];
}
export function analyzeTarget(a: Assessment): TargetAnalysis | null {
  const t = a.goal.targetWeightKg;
  if (!t || !(t > 0)) return null;
  const cur = a.personal.weightKg;
  const diff = round1(cur - t);
  const targetBmi = bmi(t, a.personal.heightCm);
  const warnings: string[] = [];
  if (targetBmi < 18.5) warnings.push('الوزن المستهدف ده أقل من الطبيعي لطولك. نراجعه مع المختص.');
  let weeks: [number, number] | null = null;
  let pace: number | undefined;
  if (diff > 0) {
    weeks = [Math.ceil(diff / 1), Math.ceil(diff / 0.5)];
    if (a.goal.desiredWeeks && a.goal.desiredWeeks > 0) {
      pace = round1(diff / a.goal.desiredWeeks);
      if (pace > 1) warnings.push(`المدة اللي اخترتيها محتاجة نزول حوالي ${pace} كجم في الأسبوع، وده أسرع من المعدل الآمن المعتاد (½–1 كجم أسبوعيًا).`);
    }
  } else if (diff < 0) {
    warnings.push('الوزن المستهدف أعلى من وزنك الحالي — يبقى الهدف زيادة وزن صحية، وده محتاج تقييم مختلف.');
  }
  return { current: cur, target: t, diff, targetBmi: round1(targetBmi), weeksAtSafePace: weeks, desiredWeeks: a.goal.desiredWeeks, desiredPaceKgWeek: pace, warnings };
}

/** Healthy-BMI weight band for the height (informational, not "ideal weight"). */
export function healthyWeightBand(heightCm: number): [number, number] {
  const m = heightCm / 100;
  return [round1(18.5 * m * m), round1(24.9 * m * m)];
}

export interface Report {
  bmi: number; bmiClass: ReturnType<typeof classifyBmi>; adultBmiApplies: boolean;
  bmr: number; tdee: number; activityFactor: number;
  calories: CalorieRange | null; target: TargetAnalysis | null; healthyBand: [number, number];
  flags: SafetyFlag[]; cautions: string[]; summary: string; tips: string[];
}

export function buildReport(a: Assessment): Report {
  const p = a.personal;
  const b = bmi(p.weightKg, p.heightCm);
  const cls = classifyBmi(b);
  const bmrV = bmrMifflin(p);
  const tdeeV = tdee(bmrV, a.lifestyle.activity);
  const flags = safetyFlags(a);
  const cautions = cautionNotes(a.health);
  const calories = calorieRange(a, bmrV, tdeeV);
  const target = analyzeTarget(a);
  const adult = p.age >= 18;
  const tips: string[] = [];
  if (a.lifestyle.sleepHours < 7) tips.push('نومك أقل من 7 ساعات. قلة النوم بتزود الجوع والرغبة في السكريات — حاولي تزوديه تدريجيًا.');
  if (a.lifestyle.mealsPerDay <= 1) tips.push('وجبة واحدة في اليوم غالبًا بتخلي الجوع يهجم آخر اليوم. تنظيم الوجبات بيساعد.');
  if (a.lifestyle.diet === 'fast_food') tips.push('الأكل الجاهز بيبقى عالي في السعرات والملح. استبدال جزء منه بأكل البيت بيفرق.');
  if (a.lifestyle.diet === 'irregular') tips.push('مواعيد أكل منتظمة بتساعدك تتحكمي في الجوع والكميات.');
  if (a.lifestyle.dailySteps === 'low' || a.lifestyle.activity === 'sedentary') tips.push('ابدئي بمشي خفيف يومي وزوّدي المدة تدريجيًا — الحركة بتحافظ على عضلاتك.');
  tips.push('اشربي مياه كفاية على مدار اليوم.');
  tips.push('ركزي على البروتين والخضار في كل وجبة.');
  let summary = '';
  if (!adult) summary = 'لأن السن أقل من 18 سنة، تصنيف كتلة الجسم بتاع البالغين لا ينطبق، ومحتاجين تقييم مختص قبل أي نظام.';
  else summary = `مؤشر كتلة جسمك ${round1(b)} — ${cls.label}. احتياجك اليومي التقديري حوالي ${Math.round(tdeeV)} سعر حراري حسب نشاطك.`;
  if (flags.length) summary += ' في عوامل صحية بتخلي التوصيات الغذائية الآلية غير مناسبة، والأفضل تقييم مباشر مع المختص.';
  return {
    bmi: round1(b), bmiClass: cls, adultBmiApplies: adult,
    bmr: Math.round(bmrV), tdee: Math.round(tdeeV), activityFactor: ACTIVITY_FACTORS[a.lifestyle.activity],
    calories, target, healthyBand: healthyWeightBand(p.heightCm), flags, cautions, summary, tips,
  };
}

/** Validation for wizard step 1. Returns Arabic error messages keyed by field. */
export function validatePersonal(p: Partial<PersonalData>): Record<string, string> {
  const e: Record<string, string> = {};
  if (!p.name || p.name.trim().length < 2) e.name = 'اكتبي اسمك (حرفين على الأقل)';
  else if (p.name.trim().length > 60) e.name = 'الاسم طويل جدًا';
  if (!p.age || !Number.isFinite(p.age) || p.age < 12 || p.age > 100) e.age = 'السن لازم يكون بين 12 و 100 سنة';
  if (!p.sex) e.sex = 'اختاري النوع';
  if (!p.weightKg || p.weightKg < 30 || p.weightKg > 300) e.weightKg = 'الوزن لازم يكون بين 30 و 300 كجم';
  if (!p.heightCm || p.heightCm < 120 || p.heightCm > 230) e.heightCm = 'الطول لازم يكون بين 120 و 230 سم';
  return e;
}
