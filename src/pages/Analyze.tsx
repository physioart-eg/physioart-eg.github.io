import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHero } from '../components/Layout';
import Icon from '../components/Icon';
import { Button, Card, Choices, Input, Notice, Textarea } from '../components/ui';
import { validatePersonal, ACTIVITY_LABELS, type Assessment, type PersonalData, type HealthData, type LifestyleData, type GoalData, type YesNo, type Goal, type Interest, type ActivityLevel } from '../lib/calc';
import { local } from '../lib/local';
import { track } from '../lib/analytics';
import { toLatinDigits, clean } from '../lib/format';

const STEPS = ['بياناتك', 'الحالة الصحية', 'نمط الحياة', 'هدفك'];
const YN: { value: YesNo; label: string }[] = [{ value: 'no', label: 'لا' }, { value: 'yes', label: 'نعم' }, { value: 'skip', label: 'أفضل عدم الإجابة' }];

const num = (s: string) => { const n = parseFloat(toLatinDigits(s).replace(',', '.')); return Number.isFinite(n) ? n : undefined; };

export default function Analyze() {
  const nav = useNavigate();
  const prev = local.getAssessment();
  const [step, setStep] = useState(0);
  const [p, setP] = useState<Partial<PersonalData>>(prev?.personal ?? { sex: 'female' });
  const [raw, setRaw] = useState({ age: prev?.personal.age?.toString() ?? '', weight: prev?.personal.weightKg?.toString() ?? '', height: prev?.personal.heightCm?.toString() ?? '', target: prev?.goal.targetWeightKg?.toString() ?? '', weeks: prev?.goal.desiredWeeks?.toString() ?? '' });
  const [h, setH] = useState<HealthData>(prev?.health ?? { pregnancyOrBreastfeeding: 'no', chronicDisease: 'no', medications: 'no', bariatricSurgery: 'no', allergiesOrIssues: 'no', eatingDisorder: 'no' });
  const [l, setL] = useState<LifestyleData>(prev?.lifestyle ?? { work: 'desk', activity: 'sedentary', sleepHours: 7, diet: 'mixed', mealsPerDay: 3, dailySteps: 'low' });
  const [g, setG] = useState<GoalData>(prev?.goal ?? { goals: ['lose_weight'], interests: [] });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const personal = (): Partial<PersonalData> => ({ ...p, age: num(raw.age), weightKg: num(raw.weight), heightCm: num(raw.height) });

  function next() {
    if (step === 0) {
      const e = validatePersonal(personal());
      setErrors(e);
      if (Object.keys(e).length) return;
    }
    if (step === 3) {
      const e: Record<string, string> = {};
      if (g.goals.length === 0) e.goals = 'اختاري هدف واحد على الأقل';
      const t = num(raw.target), w = num(raw.weeks);
      if (raw.target && (!t || t < 30 || t > 300)) e.target = 'الوزن المستهدف لازم يكون بين 30 و 300 كجم';
      if (raw.weeks && (!w || w < 1 || w > 260)) e.weeks = 'المدة لازم تكون بين 1 و 260 أسبوع';
      setErrors(e);
      if (Object.keys(e).length) return;
      const a: Assessment = {
        personal: { ...(personal() as PersonalData), name: clean(p.name ?? '', 60) },
        health: { ...h, chronicDetails: h.chronicDetails ? clean(h.chronicDetails, 300) : undefined },
        lifestyle: l,
        goal: { ...g, targetWeightKg: t, desiredWeeks: w ? Math.round(w) : undefined },
        createdAt: new Date().toISOString(),
      };
      local.setAssessment(a);
      track('analysis_completed');
      nav('/report');
      return;
    }
    setErrors({});
    setStep((s) => s + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  const toggle = <T extends string>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  return (
    <>
      <PageHero eyebrow="تحليل الجسم" title="خلينا نفهم جسمك الأول" sub="4 خطوات بسيطة. الحسابات بتتعمل على جهازك، ومفيش بيانات صحية بتتبعت لأي حد إلا لو اخترتي ده بنفسك." />
      <div className="mx-auto -mt-8 max-w-2xl px-4">
        <Card className="p-5 sm:p-8">
          {/* progress */}
          <ol className="mb-8 grid grid-cols-4 gap-2" aria-label="خطوات التحليل">
            {STEPS.map((s, i) => (
              <li key={s} className="text-center">
                <div className={`h-1.5 rounded-full ${i <= step ? 'bg-gold' : 'bg-navy/10'}`} />
                <span className={`mt-2 block text-[11px] sm:text-xs ${i === step ? 'font-bold text-navy' : 'text-navy/45'}`}>{s}</span>
              </li>
            ))}
          </ol>

          {step === 0 && (
            <div className="space-y-5 animate-rise">
              <Input label="الاسم" value={p.name ?? ''} onChange={(e) => setP({ ...p, name: e.target.value })} error={errors.name} placeholder="اسمك الأول يكفي" maxLength={60} autoComplete="given-name" />
              <div>
                <p className="mb-1.5 text-sm font-semibold">النوع</p>
                <Choices value={p.sex} onChange={(v) => setP({ ...p, sex: v })} options={[{ value: 'female', label: 'أنثى' }, { value: 'male', label: 'ذكر' }]} />
                {errors.sex && <p className="mt-1 text-xs text-red-600">{errors.sex}</p>}
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Input label="السن" inputMode="numeric" value={raw.age} onChange={(e) => setRaw({ ...raw, age: e.target.value })} error={errors.age} placeholder="30" />
                <Input label="الوزن (كجم)" inputMode="decimal" value={raw.weight} onChange={(e) => setRaw({ ...raw, weight: e.target.value })} error={errors.weightKg} placeholder="80" />
                <Input label="الطول (سم)" inputMode="numeric" value={raw.height} onChange={(e) => setRaw({ ...raw, height: e.target.value })} error={errors.heightCm} placeholder="165" />
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-6 animate-rise">
              <Notice>الأسئلة دي اختيارية، لكن الإجابة الدقيقة مهمة جدًا: بعض الحالات بتخلي أي توصية غذائية آلية غير آمنة، وساعتها هننصحك بتقييم مباشر بدل الأرقام.</Notice>
              {([
                ['pregnancyOrBreastfeeding', 'هل يوجد حمل أو رضاعة؟'],
                ['chronicDisease', 'هل يوجد مرض مزمن؟ (سكر، ضغط، غدة، قلب، كلى…)'],
                ['medications', 'هل بتستخدمي أدوية حاليًا؟'],
                ['bariatricSurgery', 'هل سبق إجراء جراحة سمنة؟ (تكميم، تحويل مسار…)'],
                ['allergiesOrIssues', 'هل توجد حساسية أو مشكلات صحية مهمة؟'],
                ['eatingDisorder', 'هل توجد اضطرابات أكل أو تاريخ مرضي مؤثر؟'],
              ] as [keyof HealthData, string][]).map(([k, q]) => (
                <div key={k}>
                  <p className="mb-2 text-sm font-semibold">{q}</p>
                  <Choices columns={3} value={h[k] as YesNo} onChange={(v) => setH({ ...h, [k]: v })} options={YN} />
                  {k === 'chronicDisease' && h.chronicDisease === 'yes' && (
                    <div className="mt-3"><Textarea label="اذكريه باختصار (اختياري — بيفضل على جهازك)" value={h.chronicDetails ?? ''} onChange={(e) => setH({ ...h, chronicDetails: e.target.value })} maxLength={300} /></div>
                  )}
                </div>
              ))}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6 animate-rise">
              <div><p className="mb-2 text-sm font-semibold">طبيعة العمل</p>
                <Choices value={l.work} onChange={(v) => setL({ ...l, work: v })} options={[
                  { value: 'desk', label: 'مكتبي / قاعدة أغلب الوقت' }, { value: 'standing', label: 'واقفة أو بتحرك كتير' },
                  { value: 'manual', label: 'شغل بدني' }, { value: 'home', label: 'ربة منزل' }, { value: 'student', label: 'طالبة' }, { value: 'none', label: 'لا أعمل حاليًا' }]} />
              </div>
              <div><p className="mb-2 text-sm font-semibold">مستوى النشاط البدني (رياضة/تمرين)</p>
                <Choices columns={1} value={l.activity} onChange={(v) => setL({ ...l, activity: v })}
                  options={(Object.keys(ACTIVITY_LABELS) as ActivityLevel[]).map((k) => ({ value: k, label: ACTIVITY_LABELS[k] }))} />
              </div>
              <div><p className="mb-2 text-sm font-semibold">الحركة اليومية (مشي، مواصلات، شغل البيت)</p>
                <Choices columns={3} value={l.dailySteps} onChange={(v) => setL({ ...l, dailySteps: v })} options={[{ value: 'low', label: 'قليلة' }, { value: 'medium', label: 'متوسطة' }, { value: 'high', label: 'كتير' }]} />
              </div>
              <div><p className="mb-2 text-sm font-semibold">طبيعة الأكل</p>
                <Choices value={l.diet} onChange={(v) => setL({ ...l, diet: v })} options={[
                  { value: 'home_cooked', label: 'أكل بيت غالبًا' }, { value: 'fast_food', label: 'أكل جاهز كتير' }, { value: 'irregular', label: 'مواعيد مش منتظمة' },
                  { value: 'dieting', label: 'متبعة نظام حاليًا' }, { value: 'mixed', label: 'مختلط' }]} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><p className="mb-2 text-sm font-semibold">عدد الوجبات</p>
                  <div className="flex items-center gap-2"><Stepper value={l.mealsPerDay} min={1} max={8} onChange={(v) => setL({ ...l, mealsPerDay: v })} /><span className="text-sm text-navy/60">وجبات</span></div>
                </div>
                <div><p className="mb-2 text-sm font-semibold">ساعات النوم</p>
                  <div className="flex items-center gap-2"><Stepper value={l.sleepHours} min={3} max={12} onChange={(v) => setL({ ...l, sleepHours: v })} /><span className="text-sm text-navy/60">ساعات</span></div>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6 animate-rise">
              <div><p className="mb-2 text-sm font-semibold">هدفك إيه؟ (ممكن أكتر من اختيار)</p>
                <Choices multi value={g.goals} onChange={(v) => setG({ ...g, goals: toggle<Goal>(g.goals, v) })} options={[
                  { value: 'lose_weight', label: 'خسارة الوزن' }, { value: 'reduce_waist', label: 'تقليل محيط البطن' }, { value: 'body_composition', label: 'تحسين تكوين الجسم' },
                  { value: 'fitness', label: 'زيادة اللياقة' }, { value: 'organize_nutrition', label: 'تنظيم التغذية' }, { value: 'maintain', label: 'الحفاظ على الوزن' }]} />
                {errors.goals && <p className="mt-1 text-xs text-red-600">{errors.goals}</p>}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input label="الوزن المستهدف (اختياري)" inputMode="decimal" value={raw.target} onChange={(e) => setRaw({ ...raw, target: e.target.value })} error={errors.target} placeholder="كجم" />
                <Input label="المدة المرغوبة (اختياري)" inputMode="numeric" value={raw.weeks} onChange={(e) => setRaw({ ...raw, weeks: e.target.value })} error={errors.weeks} placeholder="بالأسابيع" />
              </div>
              <Notice>النتايج لا يمكن ضمانها بمدة محددة — هنقارن المدة اللي اخترتيها بالمعدل الآمن المعتاد بس عشان توقعاتك تبقى واقعية.</Notice>
              <div><p className="mb-2 text-sm font-semibold">حابة تعرفي أكتر عن… (اختياري)</p>
                <Choices multi value={g.interests} onChange={(v) => setG({ ...g, interests: toggle<Interest>(g.interests, v) })} options={[
                  { value: 'local_fat', label: 'الدهون الموضعية والأجهزة' }, { value: 'inbody', label: 'تحليل InBody' }, { value: 'mesotherapy', label: 'الميزوثيرابي' },
                  { value: 'mounjaro', label: 'مونجارو' }, { value: 'gym', label: 'برامج الجيم' }]} />
              </div>
            </div>
          )}

          <div className="mt-8 flex items-center justify-between gap-3 border-t border-navy/5 pt-6">
            {step > 0 ? <Button variant="ghost" onClick={() => { setErrors({}); setStep((s) => s - 1); }}><Icon name="arrowNext" size={18} />رجوع</Button> : <span />}
            <Button onClick={next} className="min-w-[160px]">{step === 3 ? 'اعرضي تقريري' : 'التالي'}<Icon name="arrow" size={18} /></Button>
          </div>
        </Card>
      </div>
    </>
  );
}

function Stepper({ value, min, max, onChange }: { value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="inline-flex items-center rounded-xl border border-navy/15 bg-white">
      <button type="button" className="grid h-11 w-11 place-items-center text-xl" onClick={() => onChange(Math.min(max, value + 1))} aria-label="زيادة">+</button>
      <span className="w-8 text-center font-bold tabular-nums" aria-live="polite">{value}</span>
      <button type="button" className="grid h-11 w-11 place-items-center text-xl" onClick={() => onChange(Math.max(min, value - 1))} aria-label="نقص">−</button>
    </div>
  );
}
