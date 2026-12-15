import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import { asset } from '../components/Layout';
import { Card, LinkButton, Loading, ErrorState, SectionTitle, MedicalDisclaimer } from '../components/ui';
import { useServices, useSettings, useFaqs, DEFAULT_SITE } from '../data/hooks';
import { CATEGORY_LABELS } from '../lib/types';

export default function Home() {
  const settings = useSettings();
  const services = useServices();
  const faqs = useFaqs();
  const s = settings.data?.site ?? DEFAULT_SITE;
  const h = settings.data?.home;
  const photo = s.doctor_photo_url || asset('brand/dr-youssef.jpg');

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden bg-navy-deep text-white">
        <div className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(700px 420px at 85% 10%, rgba(200,164,93,.22), transparent 60%), radial-gradient(600px 400px at 0% 100%, rgba(36,52,92,.9), transparent 70%)' }} />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:py-20 md:grid-cols-[1.25fr_1fr]">
          <div className="animate-rise">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-xs font-semibold text-gold-light">
              <Icon name="spark" size={14} /> Smart Weight Loss Advisor
            </p>
            <h1 className="font-display text-[30px] font-bold leading-[1.35] sm:text-5xl sm:leading-[1.3]">
              {h?.hero_title ?? 'ابدأ رحلتك لفهم جسمك واختيار طريقة التخسيس المناسبة'}
            </h1>
            <p className="mt-5 max-w-xl text-[15.5px] leading-8 text-white/75">{h?.hero_subtitle}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton to="/analyze" className="px-7 py-4 text-base"><Icon name="scale" size={20} />ابدئي تحليل جسمك</LinkButton>
              <LinkButton to="/services" variant="outline" className="!border-white/20 !bg-white/5 px-7 py-4 text-base !text-white hover:!border-gold">اكتشفي خدماتنا</LinkButton>
            </div>
            <p className="mt-5 flex items-center gap-2 text-xs text-white/50"><Icon name="lock" size={14} />بياناتك بتتحسب على جهازك ومش بتتبعت لحد إلا بموافقتك.</p>
          </div>
          <div className="relative mx-auto w-full max-w-sm animate-rise [animation-delay:.15s]">
            <div className="absolute -inset-3 rounded-[2rem] bg-gradient-to-b from-gold/40 to-transparent blur-2xl" />
            <div className="relative overflow-hidden rounded-[1.75rem] border border-gold/30 bg-navy shadow-2xl">
              <img src={photo} alt={s.doctor_name} className="aspect-[4/5] w-full object-cover object-top" />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy-deep via-navy-deep/85 to-transparent p-5 pt-16">
                <p className="font-display text-xl font-bold">{s.doctor_name}</p>
                <p className="text-sm text-gold-light">{s.doctor_title}</p>
                <p className="mt-1 text-xs text-white/60">{s.doctor_signature}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STEPS */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <SectionTitle eyebrow="رحلتك" title="أربع خطوات لبداية صح" sub="مش هنقولك نظام جاهز — هنساعدك تفهمي جسمك الأول، وبعدها تختاري خطوتك بثقة." center />
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(h?.steps ?? []).map((st, i) => (
            <li key={i}>
              <Card className="h-full p-6">
                <span className="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-navy font-display text-lg font-bold text-gold">{i + 1}</span>
                <p className="font-display text-lg font-semibold">{st.title}</p>
                <p className="mt-2 text-sm leading-7 text-navy/60">{st.body}</p>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      {/* SERVICES */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-6xl px-4">
          <SectionTitle eyebrow="موسوعة الخدمات" title="كل خيار، بوضوح وأمانة" sub="شرح لكل خدمة: بتعمل إيه، مناسبة لمين، وحدودها إيه — من غير وعود مبالغ فيها." />
          {services.loading && <Loading />}
          {services.error && <ErrorState message={services.error} onRetry={services.reload} />}
          {services.data && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {services.data.slice(0, 6).map((sv) => (
                <Link key={sv.id} to={`/services/${sv.slug}`} className="group">
                  <Card className="h-full p-6 transition group-hover:-translate-y-0.5 group-hover:border-gold/50">
                    <div className="flex items-start gap-4">
                      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gold-50 text-gold-dark"><Icon name={sv.icon} size={24} /></span>
                      <div>
                        <p className="text-[11px] font-semibold text-gold-dark">{CATEGORY_LABELS[sv.category]}</p>
                        <p className="font-display text-lg font-semibold leading-snug">{sv.title}</p>
                        <p className="mt-2 line-clamp-2 text-sm leading-7 text-navy/60">{sv.summary || sv.subtitle}</p>
                      </div>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          )}
          <div className="mt-8 text-center"><LinkButton to="/services" variant="navy">كل الخدمات ({services.data?.length ?? '…'})<Icon name="arrow" size={18} /></LinkButton></div>
        </div>
      </section>

      {/* DOCTOR / TRUST */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <Card className="grid items-center gap-8 overflow-hidden p-0 md:grid-cols-[280px_1fr]">
          <img src={photo} alt="" className="h-full max-h-80 w-full object-cover object-top md:max-h-none" />
          <div className="p-6 sm:p-8">
            <p className="text-xs font-bold tracking-[.2em] text-gold-dark">مين هيتابع معاكي؟</p>
            <h2 className="mt-2 font-display text-2xl font-bold">{s.doctor_name}</h2>
            <p className="text-sm text-navy/60">{s.doctor_title} — {s.doctor_signature}</p>
            {s.doctor_bio && <p className="mt-4 text-[15px] leading-8 text-navy/80">{s.doctor_bio}</p>}
            <ul className="mt-5 grid gap-2 text-sm sm:grid-cols-2">
              {['تقييم فردي قبل أي خطة', 'شرح صريح للنتايج المتوقعة', 'متابعة الوزن والمقاسات', 'من غير وعود أو ضمانات وهمية'].map((t) => (
                <li key={t} className="flex items-center gap-2"><span className="text-gold-dark"><Icon name="check" size={16} strokeWidth={2.6} /></span>{t}</li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-3"><LinkButton to="/booking">احجزي استشارتك</LinkButton><LinkButton to="/analyze" variant="outline">ابدئي بالتحليل</LinkButton></div>
          </div>
        </Card>
      </section>

      {/* FAQ preview */}
      <section className="mx-auto max-w-3xl px-4">
        <SectionTitle eyebrow="أسئلة بتتسأل كتير" title="الأسئلة الشائعة" center />
        {faqs.loading && <Loading />}
        {faqs.error && <ErrorState message={faqs.error} onRetry={faqs.reload} />}
        <div className="space-y-3">
          {faqs.data?.slice(0, 4).map((f) => (
            <details key={f.id} className="group rounded-2xl border border-navy/5 bg-white p-5 shadow-card">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">{f.question}<span className="text-gold-dark transition group-open:rotate-45"><Icon name="plus" /></span></summary>
              <p className="mt-3 text-[15px] leading-8 text-navy/70">{f.answer}</p>
            </details>
          ))}
        </div>
        <div className="mt-6 text-center"><Link to="/faq" className="font-semibold text-gold-dark hover:underline">كل الأسئلة ←</Link></div>
        <div className="mt-10"><MedicalDisclaimer /></div>
      </section>
    </>
  );
}
