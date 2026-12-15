import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PageHero } from '../components/Layout';
import Icon from '../components/Icon';
import { Card, EmptyState, ErrorState, LinkButton, Loading, MedicalDisclaimer, Notice, Input, Button } from '../components/ui';
import { useService, useServices, useSettings, DEFAULT_SITE } from '../data/hooks';
import { CATEGORY_LABELS, type Category, type Service } from '../lib/types';
import { track } from '../lib/analytics';
import { local } from '../lib/local';
import { nf, toLatinDigits } from '../lib/format';

export function ServicesPage() {
  const { data, loading, error, reload } = useServices();
  const [cat, setCat] = useState<Category | 'all'>('all');
  const cats = useMemo(() => [...new Set((data ?? []).map((s) => s.category))], [data]);
  const list = (data ?? []).filter((s) => cat === 'all' || s.category === cat);
  return (
    <>
      <PageHero eyebrow="موسوعة الخدمات" title="خدمات Physio Art للتخسيس" sub="اختاري أي خدمة واقري عنها بالتفصيل: بتشتغل إزاي، الفرق بينها وبين نزول الوزن، حدود الأدلة العلمية، والموانع." />
      <div className="mx-auto max-w-6xl px-4 py-10">
        {loading && <Loading />}
        {error && <ErrorState message={error} onRetry={reload} />}
        {data && data.length === 0 && <EmptyState title="مفيش خدمات منشورة حاليًا" />}
        {data && data.length > 0 && (
          <>
            <div className="mb-6 flex gap-2 overflow-x-auto pb-2" role="tablist">
              {(['all', ...cats] as (Category | 'all')[]).map((c) => (
                <button key={c} role="tab" aria-selected={cat === c} onClick={() => setCat(c)}
                  className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${cat === c ? 'bg-navy text-gold' : 'bg-white text-navy/70 hover:text-navy'}`}>
                  {c === 'all' ? 'الكل' : CATEGORY_LABELS[c]}
                </button>
              ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((s) => <ServiceCard key={s.id} s={s} />)}
            </div>
          </>
        )}
      </div>
    </>
  );
}

function ServiceCard({ s }: { s: Service }) {
  return (
    <Link to={`/services/${s.slug}`} className="group">
      <Card className="flex h-full flex-col p-6 transition group-hover:-translate-y-0.5 group-hover:border-gold/50">
        <span className="grid h-12 w-12 place-items-center rounded-xl bg-navy text-gold"><Icon name={s.icon} size={24} /></span>
        <p className="mt-4 text-[11px] font-semibold text-gold-dark">{CATEGORY_LABELS[s.category]}</p>
        <p className="font-display text-lg font-semibold leading-snug">{s.title}</p>
        <p className="mt-2 flex-1 text-sm leading-7 text-navy/60">{s.content_status === 'awaiting_content' ? 'التفاصيل بتتضاف قريبًا — اسألي عنها في العيادة.' : s.summary}</p>
        <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-gold-dark">اقري التفاصيل<Icon name="arrow" size={16} /></span>
      </Card>
    </Link>
  );
}

export function ServiceDetail() {
  const { slug = '' } = useParams();
  const { data: s, loading, error, reload } = useService(slug);
  const all = useServices();
  const settings = useSettings();
  const site = settings.data?.site ?? DEFAULT_SITE;
  useEffect(() => { track('service_view', slug); }, [slug]);

  if (loading) return <Loading />;
  if (error) return <div className="mx-auto max-w-xl px-4 py-16"><ErrorState message={error} onRetry={reload} /></div>;
  if (!s) return <div className="mx-auto max-w-xl px-4 py-16"><EmptyState title="الخدمة دي مش موجودة" action={<LinkButton to="/services" className="mt-3">كل الخدمات</LinkButton>} /></div>;

  const related = (all.data ?? []).filter((x) => x.category === s.category && x.slug !== s.slug).slice(0, 3);
  return (
    <>
      <PageHero eyebrow={CATEGORY_LABELS[s.category]} title={s.title} sub={s.subtitle ?? undefined}>
        <div className="mt-4"><Link to="/services" className="text-sm text-white/60 hover:text-gold">→ كل الخدمات</Link></div>
      </PageHero>
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 lg:grid-cols-[1fr_320px]">
        <article className="space-y-6">
          {s.content_status === 'awaiting_content' ? (
            <EmptyState title="تفاصيل الخدمة دي بتتجهز" body="لسه بنضيف الشرح الكامل للخدمة دي. تقدري تسألي عنها مباشرة في العيادة أو على واتساب." />
          ) : (
            <>
              {s.summary && <p className="text-[17px] leading-9 text-navy/85">{s.summary}</p>}
              {s.media?.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {s.media.map((m, i) => m.type === 'video'
                    ? <video key={i} src={m.url} controls preload="metadata" className="w-full rounded-2xl bg-black" />
                    : <figure key={i}><img src={m.url} alt={m.caption ?? s.title} loading="lazy" className="w-full rounded-2xl object-cover" />{m.caption && <figcaption className="mt-1 text-xs text-navy/50">{m.caption}</figcaption>}</figure>)}
                </div>
              )}
              {s.sections.map((sec, i) => (
                <Card key={i} className="p-6">
                  <h2 className="font-display text-lg font-bold">{sec.title}</h2>
                  {sec.body && <p className="mt-3 text-[15px] leading-8 text-navy/80">{sec.body}</p>}
                  {sec.items && sec.items.length > 0 && (
                    <ul className="mt-3 space-y-2">
                      {sec.items.map((it, j) => <li key={j} className="flex gap-3 text-[15px] leading-7 text-navy/80"><span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />{it}</li>)}
                    </ul>
                  )}
                </Card>
              ))}
            </>
          )}
          {s.warnings.length > 0 && (
            <Notice tone="red" title="تحذيرات وموانع مهمة">
              <ul className="mt-1 space-y-1">{s.warnings.map((w, i) => <li key={i}>• {w}</li>)}</ul>
            </Notice>
          )}
          {s.slug === 'inbody' && <InBodyCompare />}
          {s.slug === 'gym-activity' && (
            <Card className="p-6">
              <h2 className="font-display text-lg font-bold">{site.gym_app_label}</h2>
              {site.gym_app_url
                ? <a href={site.gym_app_url} target="_blank" rel="noopener" className="mt-3 inline-flex items-center gap-2 rounded-xl bg-navy px-5 py-3 font-semibold text-gold"><Icon name="external" size={18} />افتحي التطبيق</a>
                : <p className="mt-2 text-sm text-navy/60">رابط التطبيق بيتضاف قريبًا.</p>}
            </Card>
          )}
          {s.faq.length > 0 && (
            <div>
              <h2 className="mb-3 font-display text-lg font-bold">أسئلة عن {s.title}</h2>
              <div className="space-y-3">
                {s.faq.map((f, i) => (
                  <details key={i} className="group rounded-2xl border border-navy/5 bg-white p-5 shadow-card">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold">{f.q}<span className="text-gold-dark transition group-open:rotate-45"><Icon name="plus" /></span></summary>
                    <p className="mt-3 text-[15px] leading-8 text-navy/70">{f.a}</p>
                  </details>
                ))}
              </div>
            </div>
          )}
          <MedicalDisclaimer compact />
        </article>
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Card className="p-6">
            <p className="font-display text-lg font-bold">مهتمة بالخدمة دي؟</p>
            <p className="mt-2 text-sm leading-7 text-navy/60">أول خطوة تقييم في العيادة يحدد إذا كانت مناسبة ليكي.</p>
            {s.price_note && <p className="mt-3 rounded-xl bg-gold-50 p-3 text-sm font-semibold">{s.price_note}</p>}
            <div className="mt-4 grid gap-2">
              <LinkButton to={`/booking?service=${s.slug}`}>احجزي تقييم</LinkButton>
              <LinkButton to="/analyze" variant="outline">احسبي مؤشراتك الأول</LinkButton>
            </div>
          </Card>
          {related.length > 0 && (
            <Card className="p-6">
              <p className="mb-3 font-semibold">خدمات قريبة</p>
              <ul className="space-y-2">{related.map((r) => <li key={r.id}><Link className="text-sm text-navy/70 hover:text-gold-dark" to={`/services/${r.slug}`}>{r.title}</Link></li>)}</ul>
            </Card>
          )}
        </aside>
      </div>
    </>
  );
}

// ---------- InBody comparison (local only) ----------
type Reading = { date: string; weight: string; fat: string; muscle: string; visceral: string; water: string };
const FIELDS: { k: keyof Reading; label: string; unit: string; goodDown?: boolean }[] = [
  { k: 'weight', label: 'الوزن', unit: 'كجم', goodDown: true },
  { k: 'fat', label: 'نسبة الدهون', unit: '%', goodDown: true },
  { k: 'muscle', label: 'كتلة العضلات', unit: 'كجم' },
  { k: 'visceral', label: 'الدهون الحشوية', unit: 'مستوى', goodDown: true },
  { k: 'water', label: 'مياه الجسم', unit: 'لتر' },
];
const empty: Reading = { date: '', weight: '', fat: '', muscle: '', visceral: '', water: '' };

function InBodyCompare() {
  const saved = local.getInbody<{ a: Reading; b: Reading }>();
  const [a, setA] = useState<Reading>(saved?.a ?? empty);
  const [b, setB] = useState<Reading>(saved?.b ?? empty);
  const [shown, setShown] = useState(!!saved);
  const n = (s: string) => { const v = parseFloat(toLatinDigits(s)); return Number.isFinite(v) ? v : null; };
  const rows = FIELDS.map((f) => {
    const x = n(a[f.k]), y = n(b[f.k]);
    const d = x != null && y != null ? Math.round((y - x) * 10) / 10 : null;
    const pct = d != null && x ? Math.round((d / x) * 1000) / 10 : null;
    const good = d == null || d === 0 ? null : f.goodDown ? d < 0 : d > 0;
    return { ...f, x, y, d, pct, good };
  });
  const any = rows.some((r) => r.d != null);
  return (
    <Card className="p-6">
      <h2 className="font-display text-lg font-bold">قارني نتيجتين InBody</h2>
      <p className="mt-1 text-sm leading-7 text-navy/60">دخّلي قراءة سابقة وقراءة جديدة. الأرقام بتتحفظ على جهازك بس.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {[{ r: a, set: setA, t: 'القياس السابق' }, { r: b, set: setB, t: 'القياس الجديد' }].map(({ r, set, t }) => (
          <div key={t} className="space-y-3 rounded-2xl bg-mist p-4">
            <p className="font-semibold">{t}</p>
            <Input label="التاريخ" type="date" value={r.date} onChange={(e) => set({ ...r, date: e.target.value })} />
            {FIELDS.map((f) => <Input key={f.k} label={`${f.label} (${f.unit})`} inputMode="decimal" value={r[f.k]} onChange={(e) => set({ ...r, [f.k]: e.target.value })} />)}
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={() => { local.setInbody({ a, b }); setShown(true); }}>قارني</Button>
        <Button variant="ghost" onClick={() => { setA(empty); setB(empty); local.setInbody(null); setShown(false); }}>مسح</Button>
      </div>
      {shown && any && (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[420px] text-sm">
            <thead><tr className="text-right text-navy/50"><th className="py-2">القراءة</th><th>السابق</th><th>الجديد</th><th>التغير</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.k} className="border-t border-navy/5">
                  <td className="py-2.5 font-semibold">{r.label}</td>
                  <td>{r.x != null ? nf(r.x, 1) : '—'}</td>
                  <td>{r.y != null ? nf(r.y, 1) : '—'}</td>
                  <td className={r.good == null ? 'text-navy/50' : r.good ? 'font-bold text-emerald-600' : 'font-bold text-amber-600'}>
                    {r.d != null ? `${r.d > 0 ? '+' : ''}${nf(r.d, 1)} ${r.unit}${r.pct != null ? ` (${r.pct > 0 ? '+' : ''}${nf(r.pct, 1)}٪)` : ''}` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs leading-6 text-navy/50">الألوان استرشادية فقط. فرق بسيط ممكن يكون بسبب الترطيب أو توقيت القياس — قارني دايمًا في نفس الظروف، والتفسير الصح بيكون مع المختص.</p>
        </div>
      )}
    </Card>
  );
}
