import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHero } from '../components/Layout';
import Icon from '../components/Icon';
import { Button, Card, ErrorState, Input, Loading, Notice, Select, Textarea } from '../components/ui';
import { useBranches, useServices, useSettings, DEFAULT_SITE } from '../data/hooks';
import { supabase, friendlyError } from '../lib/supabase';
import { local } from '../lib/local';
import { buildReport } from '../lib/calc';
import { summaryText } from './Report';
import { clean, toLatinDigits } from '../lib/format';
import { openWhatsApp } from '../lib/whatsapp';
import { Link } from 'react-router-dom';

export default function Booking() {
  const [params] = useSearchParams();
  const branches = useBranches();
  const services = useServices();
  const settings = useSettings();
  const site = settings.data?.site ?? DEFAULT_SITE;
  const assessment = local.getAssessment();
  const report = useMemo(() => (assessment ? buildReport(assessment) : null), [assessment]);

  const [f, setF] = useState({
    name: assessment?.personal.name ?? '', phone: '', service: params.get('service') ?? '', branch: '', time: '', message: '',
    privacy: false, health: params.get('share') === '1' && !!assessment,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  // Update fields and clear the error of any field the user just changed.
  const upd = (patch: Partial<typeof f>) => {
    setF((x) => ({ ...x, ...patch }));
    setErrors((e) => { const n = { ...e }; Object.keys(patch).forEach((k) => delete n[k]); return n; });
  };

  function validate() {
    const e: Record<string, string> = {};
    const name = clean(f.name, 80);
    const phone = toLatinDigits(f.phone).replace(/[\s-]/g, '');
    if (name.length < 2) e.name = 'اكتبي اسمك';
    if (!/^01[0125]\d{8}$/.test(phone)) e.phone = 'رقم موبايل مصري صحيح (11 رقم يبدأ بـ 010 أو 011 أو 012 أو 015)';
    if (!f.service) e.service = 'اختاري الخدمة';
    if (!f.branch) e.branch = 'اختاري الفرع';
    if (!f.privacy) e.privacy = 'لازم الموافقة على سياسة الخصوصية لإرسال الطلب';
    setErrors(e);
    return { ok: Object.keys(e).length === 0, name, phone };
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    setServerError(null);
    const v = validate();
    if (!v.ok) return;
    setSending(true);
    try {
      const health = f.health && assessment && report ? {
        age: assessment.personal.age, sex: assessment.personal.sex, weight_kg: assessment.personal.weightKg, height_cm: assessment.personal.heightCm,
        bmi: report.bmi, bmr: report.bmr, tdee: report.tdee, target_kg: report.target?.target ?? null,
        goals: assessment.goal.goals, interests: assessment.goal.interests, flags: report.flags.map((x) => x.label),
      } : null;
      const { data, error } = await supabase.rpc('create_booking', {
        p_name: v.name, p_phone: v.phone, p_service_slug: f.service, p_branch_id: f.branch, p_preferred_time: clean(f.time, 120),
        p_message: clean(f.message, 1000), p_consent_privacy: true, p_consent_health: f.health, p_health_summary: health, p_source: params.get('from') ?? 'booking',
      });
      if (error) throw error;
      const row = Array.isArray(data) ? data[0] : data;
      if (row?.id) local.addBooking(row.id, row.delete_token);
      setDone(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      setServerError(friendlyError(e));
    } finally { setSending(false); }
  }

  function viaWhatsApp() {
    const v = validate();
    if (!v.ok) return;
    const svc = services.data?.find((s) => s.slug === f.service)?.title ?? '';
    const br = branches.data?.find((b) => b.id === f.branch)?.name ?? '';
    let text = `أهلاً ${site.clinic_name}، عايزة أحجز.\nالاسم: ${v.name}\nالموبايل: ${v.phone}\nالخدمة: ${svc}\nالفرع: ${br}`;
    if (f.time) text += `\nالموعد المفضل: ${clean(f.time, 120)}`;
    if (f.message) text += `\nرسالة: ${clean(f.message, 500)}`;
    if (f.health && assessment && report) text += `\n\nملخص تحليلي (بموافقتي):\n${summaryText(assessment, report)}`;
    openWhatsApp(site.whatsapp_number, text);
  }

  return (
    <>
      <PageHero eyebrow="الحجز والتواصل" title="احجزي استشارتك" sub="ابعتي طلبك وهنكلمك نأكد الميعاد، أو ابعتيه مباشرة على واتساب." />
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 lg:grid-cols-[1fr_360px]">
        <Card className="p-5 sm:p-8">
          {done ? (
            <div className="py-6 text-center" role="status">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-50 text-emerald-600"><Icon name="check" size={32} strokeWidth={2.6} /></span>
              <h2 className="mt-4 font-display text-2xl font-bold">طلبك وصل</h2>
              <p className="mt-2 leading-8 text-navy/65">هنتواصل معاكي على الرقم اللي كتبتيه لتأكيد الميعاد. لو حابة تسرّعي، ابعتي على واتساب.</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Button variant="outline" onClick={viaWhatsApp}><Icon name="whatsapp" size={18} />تأكيد على واتساب</Button>
                <Link to="/my-data" className="self-center text-sm text-navy/50 underline">إدارة بياناتي وحذفها</Link>
              </div>
            </div>
          ) : (
            <form className="space-y-5" onSubmit={submit} noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="الاسم" value={f.name} onChange={(e) => upd({ name: e.target.value })} error={errors.name} maxLength={80} autoComplete="name" />
                <Input label="رقم الموبايل" dir="ltr" inputMode="tel" value={f.phone} onChange={(e) => upd({ phone: e.target.value })} error={errors.phone} placeholder="01xxxxxxxxx" autoComplete="tel" className="text-right" />
              </div>
              {(services.loading || branches.loading) && <Loading label="جاري تحميل الخدمات والفروع…" />}
              {services.error && <ErrorState message={services.error} onRetry={services.reload} />}
              {branches.error && <ErrorState message={branches.error} onRetry={branches.reload} />}
              <div className="grid gap-4 sm:grid-cols-2">
                <Select label="الخدمة المطلوبة" value={f.service} onChange={(e) => upd({ service: e.target.value })} error={errors.service}>
                  <option value="">اختاري…</option>
                  <option value="consultation">استشارة وتقييم عام</option>
                  {services.data?.map((s) => <option key={s.slug} value={s.slug}>{s.title}</option>)}
                </Select>
                <Select label="الفرع" value={f.branch} onChange={(e) => upd({ branch: e.target.value })} error={errors.branch}>
                  <option value="">اختاري…</option>
                  {branches.data?.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </Select>
              </div>
              <Input label="الموعد المفضل" value={f.time} onChange={(e) => upd({ time: e.target.value })} placeholder="مثلًا: السبت بعد العصر" maxLength={120} hint="هنأكد معاكي الميعاد حسب مواعيد الفرع." />
              <Textarea label="رسالة (اختياري)" value={f.message} onChange={(e) => upd({ message: e.target.value })} maxLength={1000} />

              {assessment && (
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-navy/10 p-4 text-sm leading-7">
                  <input type="checkbox" className="mt-1.5 h-4 w-4 accent-[#C8A45D]" checked={f.health} onChange={(e) => upd({ health: e.target.checked })} />
                  <span>أوافق صراحةً على إرفاق ملخص تحليلي (السن، الوزن، الطول، BMI، الاحتياج، الأهداف) مع الطلب، علشان المختص يراجعه قبل الاستشارة. <b>اختياري.</b></span>
                </label>
              )}
              <label className="flex cursor-pointer items-start gap-3 text-sm leading-7">
                <input type="checkbox" className="mt-1.5 h-4 w-4 accent-[#C8A45D]" checked={f.privacy} onChange={(e) => upd({ privacy: e.target.checked })} />
                <span>قرأت وأوافق على <Link to="/privacy" className="font-semibold text-gold-dark underline">سياسة الخصوصية</Link> واستخدام بياناتي للتواصل بخصوص الحجز.</span>
              </label>
              {errors.privacy && <p className="text-xs text-red-600">{errors.privacy}</p>}
              {serverError && <ErrorState message={serverError} />}
              <div className="flex flex-wrap gap-3">
                <Button type="submit" loading={sending} className="flex-1 sm:flex-none"><Icon name="calendar" size={18} />إرسال طلب الحجز</Button>
                <Button type="button" variant="outline" onClick={viaWhatsApp}><Icon name="whatsapp" size={18} />إرسال على واتساب</Button>
              </div>
            </form>
          )}
        </Card>

        <aside className="space-y-4">
          <p className="font-display text-lg font-bold">الفروع</p>
          {branches.data?.map((b) => (
            <Card key={b.id} className="p-5">
              <p className="font-display font-bold">{b.name}</p>
              <p className="mt-2 flex gap-2 text-sm leading-7 text-navy/70"><span className="mt-1 shrink-0 text-gold-dark"><Icon name="map" size={16} /></span>{b.address || 'العنوان بيتضاف قريبًا'}</p>
              <p className="mt-1 flex gap-2 text-sm leading-7 text-navy/70"><span className="mt-1 shrink-0 text-gold-dark"><Icon name="clock" size={16} /></span>
                {[b.days, b.hours].filter(Boolean).join(' — ') || 'المواعيد بتتأكد'}
              </p>
              {!b.schedule_confirmed && <p className="mt-2 rounded-lg bg-gold-50 px-3 py-1.5 text-xs font-semibold text-gold-dark">المواعيد غير نهائية — اتصلي للتأكيد قبل الحضور</p>}
              {b.map_url && <a href={b.map_url} target="_blank" rel="noopener" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-gold-dark"><Icon name="external" size={14} />الموقع على الخريطة</a>}
            </Card>
          ))}
          <Card className="p-5">
            <p className="font-semibold">رقم الحجز والواتساب</p>
            <a href={`tel:+${site.whatsapp_number}`} dir="ltr" className="mt-2 block font-display text-xl font-bold text-navy">{site.whatsapp_display}</a>
          </Card>
          <Notice tone="navy">بياناتك الصحية مش بتتبعت مع الطلب إلا لو وافقتي على ده بنفسك.</Notice>
        </aside>
      </div>
    </>
  );
}
