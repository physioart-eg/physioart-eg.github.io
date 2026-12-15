import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHero } from '../components/Layout';
import Icon from '../components/Icon';
import { BmiScale, EnergyBars, WeightTrack } from '../components/Charts';
import { Button, Card, EmptyState, LinkButton, MedicalDisclaimer, Notice } from '../components/ui';
import { buildReport, ACTIVITY_LABELS, type Assessment, type Report as R } from '../lib/calc';
import { recommend } from '../lib/recommend';
import { local } from '../lib/local';
import { nf } from '../lib/format';
import { useServices, useSettings, DEFAULT_SITE } from '../data/hooks';
import { openWhatsApp } from '../lib/whatsapp';
import { track } from '../lib/analytics';

export function summaryText(a: Assessment, r: R) {
  const lines = [
    `السن: ${a.personal.age} — الوزن: ${a.personal.weightKg} كجم — الطول: ${a.personal.heightCm} سم`,
    `BMI: ${r.bmi} (${r.adultBmiApplies ? r.bmiClass.label : 'لا ينطبق تصنيف البالغين'})`,
    `BMR: ${r.bmr} — TDEE: ${r.tdee} سعر`,
  ];
  if (r.target) lines.push(`الوزن المستهدف: ${r.target.target} كجم (الفرق ${r.target.diff} كجم)`);
  if (r.flags.length) lines.push(`عوامل تحتاج تقييم: ${r.flags.map((f) => f.label).join('، ')}`);
  return lines.join('\n');
}

export default function Report() {
  const a = local.getAssessment();
  const report = useMemo(() => (a ? buildReport(a) : null), [a]);
  const services = useServices();
  const settings = useSettings();
  const site = settings.data?.site ?? DEFAULT_SITE;
  const [shareHealth, setShareHealth] = useState(false);

  const recs = useMemo(() => (a && report ? recommend(a, report) : []), [a, report]);
  useEffect(() => { if (recs.length) track('recommendation_shown', recs.map((r) => r.slug).join(',').slice(0, 200)); }, [recs]);

  if (!a || !report) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20">
        <EmptyState title="لسه معملتيش التحليل" body="ابدئي تحليل جسمك الأول عشان نطلعلك التقرير." action={<LinkButton to="/analyze" className="mt-3">ابدئي التحليل</LinkButton>} />
      </div>
    );
  }
  const r = report;
  const firstName = a.personal.name.split(' ')[0];

  function sendWhatsApp() {
    let text = `أهلاً ${site.clinic_name}، أنا ${firstName} وعايزة أحجز استشارة تخسيس.`;
    if (shareHealth) text += `\n\nملخص تحليلي من المستشار الذكي:\n${summaryText(a!, r)}`;
    openWhatsApp(site.whatsapp_number, text);
  }

  return (
    <>
      <PageHero eyebrow="تقريرك الشخصي" title={`أهلاً ${firstName}، ده ملخص جسمك`} sub={r.summary}>
        <div className="mt-6 flex flex-wrap gap-3 print:hidden">
          <Button variant="outline" className="!border-white/20 !bg-white/5 !text-white" onClick={() => window.print()}><Icon name="print" size={18} />اطبعي / احفظي PDF</Button>
          <LinkButton to="/analyze" variant="ghost" className="!text-white/80">عدّلي البيانات</LinkButton>
        </div>
      </PageHero>

      <div className="mx-auto max-w-5xl space-y-6 px-4 py-10">
        {r.flags.length > 0 && (
          <Notice tone="red" title="محتاجين تقييم مختص قبل أي توصية غذائية">
            <ul className="mt-1 list-inside list-disc">{r.flags.map((f) => <li key={f.key}>{f.label}</li>)}</ul>
            <p className="mt-2">علشان سلامتك، مش هنعرض نطاق سعرات أو توصيات غذائية آلية في الحالة دي. الأرقام اللي تحت للمعرفة فقط.</p>
          </Notice>
        )}
        {r.cautions.map((c) => <Notice key={c}>{c}</Notice>)}

        {/* Metrics */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Metric icon="scale" label="مؤشر كتلة الجسم BMI" value={nf(r.bmi, 1)} tag={r.adultBmiApplies ? r.bmiClass.label : 'غير منطبق'} tone={r.adultBmiApplies ? r.bmiClass.tone : '#888'} />
          <Metric icon="flame" label="الحرق الأساسي BMR" value={nf(r.bmr)} unit="سعر/يوم" />
          <Metric icon="pulse" label="الاحتياج اليومي TDEE" value={nf(r.tdee)} unit="سعر/يوم" />
          <Metric icon="target" label="الفرق عن المستهدف" value={r.target ? nf(Math.abs(r.target.diff), 1) : '—'} unit={r.target ? 'كجم' : 'لم يُحدد'} />
        </div>

        <Card className="p-6">
          <h2 className="font-display text-xl font-bold">مؤشر كتلة الجسم (BMI)</h2>
          <div className="mt-4"><BmiScale value={r.bmi} /></div>
          <Explain>
            {r.adultBmiApplies ? r.bmiClass.explain : 'تحت 18 سنة بنستخدم منحنيات نمو حسب السن والنوع، مش تصنيف البالغين. محتاجين تقييم مختص.'}
            <br /><span className="text-navy/50">BMI = الوزن ÷ (الطول بالمتر)². التصنيف ده للبالغين، وبيختلف للأطفال والمراهقين والحوامل والرياضيين ذوي الكتلة العضلية العالية وكبار السن.</span>
          </Explain>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-6">
            <h2 className="font-display text-xl font-bold">الطاقة والسعرات</h2>
            <div className="mt-5"><EnergyBars bmr={r.bmr} tdee={r.tdee} range={r.calories} /></div>
            <Explain>
              <b>BMR</b> هو اللي جسمك بيحرقه وهو مرتاح خالص عشان يشغّل القلب والتنفس والمخ (معادلة Mifflin-St Jeor).
              <br /><b>TDEE</b> هو الـ BMR مضروب في معامل نشاطك ({r.activityFactor}) — يعني تقريبًا اللي بتحرقيه في يومك العادي.
              <br />مستوى نشاطك: {ACTIVITY_LABELS[a.lifestyle.activity]}.
            </Explain>
            {r.calories ? (
              <Notice>{r.calories.note} النطاق مش بينزل أبدًا تحت الحرق الأساسي ولا تحت الحد الأدنى الآمن ({nf(r.calories.floor)} سعر).</Notice>
            ) : (
              <Notice tone="navy">مش بنعرض نطاق سعرات هنا لأن حالتك محتاجة تقييم مختص الأول.</Notice>
            )}
          </Card>

          <Card className="p-6">
            <h2 className="font-display text-xl font-bold">الوزن الحالي والمستهدف</h2>
            <div className="mt-4"><WeightTrack current={a.personal.weightKg} target={r.target?.target} band={r.healthyBand} /></div>
            <Explain>
              نطاق الوزن اللي بيدي BMI طبيعي لطولك تقريبًا من {nf(r.healthyBand[0], 1)} لـ {nf(r.healthyBand[1], 1)} كجم — ده نطاق إرشادي مش "وزن مثالي" طبي، والمختص بيحدد الهدف المناسب لجسمك.
              {r.target?.weeksAtSafePace && <><br />بالمعدل الآمن المعتاد (½–1 كجم أسبوعيًا) الفرق ده محتاج تقريبًا من {r.target.weeksAtSafePace[0]} لـ {r.target.weeksAtSafePace[1]} أسبوع — وده تقدير مش ضمان.</>}
            </Explain>
            {r.target?.warnings.map((w) => <div key={w} className="mt-3"><Notice tone="red">{w}</Notice></div>)}
          </Card>
        </div>

        <Card className="p-6">
          <h2 className="font-display text-xl font-bold">توصيات تثقيفية أولية</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {r.tips.map((t) => <li key={t} className="flex gap-3 rounded-xl bg-mist p-4 text-[15px] leading-7"><span className="mt-1 text-gold-dark"><Icon name="check" size={18} strokeWidth={2.6} /></span>{t}</li>)}
          </ul>
        </Card>

        {/* Recommendations */}
        <Card className="p-6">
          <p className="text-xs font-bold tracking-[.2em] text-gold-dark">مستشار الخدمات</p>
          <h2 className="mt-1 font-display text-xl font-bold">خيارات ممكن تناسب هدفك — مبدئيًا</h2>
          <p className="mt-1 text-sm text-navy/60">دي مش وصفة ولا تشخيص. القرار النهائي بيكون بعد التقييم في العيادة.</p>
          <div className="mt-5 grid gap-3">
            {recs.map((rec) => {
              const sv = services.data?.find((x) => x.slug === rec.slug);
              return (
                <Link key={rec.slug} to={`/services/${rec.slug}`} className="group flex items-start gap-4 rounded-2xl border border-navy/10 p-4 transition hover:border-gold">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-navy text-gold"><Icon name={sv?.icon ?? 'spark'} /></span>
                  <span className="flex-1">
                    <span className="flex flex-wrap items-center gap-2 font-display font-semibold">{sv?.title ?? rec.slug}
                      {rec.requiresAssessment && <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-700">يحتاج تقييم</span>}
                    </span>
                    <span className="mt-1 block text-sm leading-7 text-navy/65">{rec.reason}</span>
                  </span>
                  <span className="mt-3 text-navy/30 group-hover:text-gold-dark"><Icon name="arrow" size={18} /></span>
                </Link>
              );
            })}
          </div>
        </Card>

        {/* CTA */}
        <Card className="overflow-hidden bg-navy p-6 text-white sm:p-8 print:hidden">
          <h2 className="font-display text-2xl font-bold">احصلي على استشارتك من {site.clinic_name}</h2>
          <p className="mt-2 text-white/70">تقييم حقيقي مع {site.doctor_name} يحوّل الأرقام دي لخطة مناسبة ليكي.</p>
          <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl bg-white/5 p-4 text-sm leading-7">
            <input type="checkbox" className="mt-1.5 h-4 w-4 accent-[#C8A45D]" checked={shareHealth} onChange={(e) => setShareHealth(e.target.checked)} />
            <span>أوافق على إرفاق ملخص تحليلي (السن والوزن والطول والمؤشرات) مع رسالتي أو طلب الحجز. لو مش موافقة، هيتبعت اسمك وطلبك بس.</span>
          </label>
          <div className="mt-5 flex flex-wrap gap-3">
            <LinkButton to={`/booking?from=report${shareHealth ? '&share=1' : ''}`}><Icon name="calendar" size={18} />احجزي استشارتك</LinkButton>
            <Button variant="outline" className="!border-white/20 !bg-transparent !text-white" onClick={sendWhatsApp}><Icon name="whatsapp" size={18} />راسلينا على واتساب</Button>
          </div>
        </Card>

        <MedicalDisclaimer />
      </div>
    </>
  );
}

function Metric({ icon, label, value, unit, tag, tone }: { icon: string; label: string; value: string; unit?: string; tag?: string; tone?: string }) {
  return (
    <Card className="p-5">
      <div className="flex items-center gap-2 text-sm text-navy/60"><span className="text-gold-dark"><Icon name={icon} size={18} /></span>{label}</div>
      <p className="mt-3 font-display text-3xl font-bold tabular-nums">{value}{unit && <span className="mr-1 text-sm font-medium text-navy/50">{unit}</span>}</p>
      {tag && <span className="mt-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-bold text-white" style={{ background: tone }}>{tag}</span>}
    </Card>
  );
}
function Explain({ children }: { children: React.ReactNode }) {
  return <p className="mt-4 rounded-xl bg-mist p-4 text-[14.5px] leading-8 text-navy/80"><span className="ml-1 font-bold text-gold-dark">بالمصري:</span>{children}</p>;
}
