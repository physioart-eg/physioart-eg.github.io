import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PageHero } from '../components/Layout';
import Icon from '../components/Icon';
import { Button, Card, EmptyState, ErrorState, LinkButton, Loading, MedicalDisclaimer, Notice } from '../components/ui';
import { useArticle, useArticles, useFaqs, useSettings, DEFAULT_SITE } from '../data/hooks';
import { local } from '../lib/local';
import { supabase, friendlyError } from '../lib/supabase';
import { dateAr } from '../lib/format';

export function FaqPage() {
  const { data, loading, error, reload } = useFaqs();
  const [q, setQ] = useState('');
  const list = (data ?? []).filter((f) => !q || (f.question + f.answer).includes(q.trim()));
  return (
    <>
      <PageHero eyebrow="الأسئلة الشائعة" title="أسئلة بتتسأل كتير" sub="لو سؤالك مش هنا، ابعتيه على واتساب." />
      <div className="mx-auto max-w-3xl px-4 py-10">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="دوري في الأسئلة…" aria-label="بحث في الأسئلة"
          className="mb-6 w-full rounded-xl border border-navy/15 bg-white px-4 py-3 outline-none focus:border-gold focus:ring-4 focus:ring-gold/15" />
        {loading && <Loading />}
        {error && <ErrorState message={error} onRetry={reload} />}
        {data && list.length === 0 && <EmptyState title="مفيش نتايج" body="جربي كلمة تانية." />}
        <div className="space-y-3">
          {list.map((f) => (
            <details key={f.id} className="group rounded-2xl border border-navy/5 bg-white p-5 shadow-card">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">{f.question}<span className="text-gold-dark transition group-open:rotate-45"><Icon name="plus" /></span></summary>
              <p className="mt-3 whitespace-pre-line text-[15px] leading-8 text-navy/70">{f.answer}</p>
            </details>
          ))}
        </div>
        <div className="mt-8"><MedicalDisclaimer /></div>
      </div>
    </>
  );
}

export function ArticlesPage() {
  const { data, loading, error, reload } = useArticles();
  return (
    <>
      <PageHero eyebrow="نصائح ومقالات" title="اقري وافهمي أكتر" />
      <div className="mx-auto max-w-6xl px-4 py-10">
        {loading && <Loading />}
        {error && <ErrorState message={error} onRetry={reload} />}
        {data && data.length === 0 && <EmptyState title="لسه مفيش مقالات منشورة" body="بنجهز نصائح ومقالات قريبًا. لحد ما تتنشر، تقدري تبدئي بتحليل جسمك." action={<LinkButton to="/analyze" className="mt-3">ابدئي التحليل</LinkButton>} />}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data?.map((a) => (
            <Link key={a.id} to={`/articles/${a.id}`} className="group">
              <Card className="h-full overflow-hidden">
                {a.cover_url && <img src={a.cover_url} alt="" loading="lazy" className="aspect-video w-full object-cover" />}
                <div className="p-5">
                  <p className="text-xs text-navy/45">{dateAr(a.created_at)}</p>
                  <p className="mt-1 font-display text-lg font-semibold group-hover:text-gold-dark">{a.title}</p>
                  <p className="mt-2 line-clamp-3 text-sm leading-7 text-navy/60">{a.excerpt}</p>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}

export function ArticlePage() {
  const { id = '' } = useParams();
  const { data, loading, error, reload } = useArticle(id);
  if (loading) return <Loading />;
  if (error) return <div className="mx-auto max-w-xl px-4 py-16"><ErrorState message={error} onRetry={reload} /></div>;
  if (!data) return <div className="mx-auto max-w-xl px-4 py-16"><EmptyState title="المقال مش موجود" action={<LinkButton to="/articles" className="mt-3">كل المقالات</LinkButton>} /></div>;
  return (
    <>
      <PageHero eyebrow={dateAr(data.created_at)} title={data.title} sub={data.excerpt} />
      <article className="mx-auto max-w-3xl px-4 py-10">
        {data.cover_url && <img src={data.cover_url} alt="" className="mb-8 w-full rounded-2xl object-cover" />}
        <div className="whitespace-pre-line text-[16.5px] leading-9 text-navy/85">{data.body}</div>
        <div className="mt-10"><MedicalDisclaimer compact /></div>
      </article>
    </>
  );
}

function LegalShell({ title, children }: { title: string; children: React.ReactNode }) {
  const { data } = useSettings();
  const s = data?.site ?? DEFAULT_SITE;
  return (
    <>
      <PageHero eyebrow={s.clinic_name} title={title} />
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-10 text-[15.5px] leading-9 text-navy/80 [&_h2]:mt-6 [&_h2]:font-display [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-navy [&_li]:mr-5 [&_li]:list-disc">{children}</div>
    </>
  );
}

export function PrivacyPage() {
  return (
    <LegalShell title="سياسة الخصوصية">
      <p>بنحترم خصوصيتك، وبنجمع أقل قدر ممكن من البيانات اللازم لخدمتك.</p>
      <h2>بيانات تحليل الجسم</h2>
      <ul><li>كل اللي بتدخليه في تحليل الجسم (السن، الوزن، الطول، الحالة الصحية، نمط الحياة) بيتحسب ويتحفظ على جهازك أنتِ فقط (في المتصفح).</li>
        <li>مش بنبعت البيانات دي لخوادمنا، ومش بنحطها في رابط الصفحة.</li>
        <li>نتائج مقارنة InBody كمان بتتحفظ على جهازك فقط.</li></ul>
      <h2>طلبات الحجز</h2>
      <ul><li>لما تبعتي طلب حجز بنحفظ: الاسم، رقم الموبايل، الخدمة، الفرع، الموعد المفضل، ورسالتك.</li>
        <li>ملخص التحليل الصحي بيتبعت مع الطلب <b>فقط لو وافقتي صراحةً</b> على ده.</li>
        <li>البيانات دي بيشوفها فريق العيادة المسؤول عن الحجوزات فقط، ومحمية بتسجيل دخول وصلاحيات، ومش بتظهر لأي زائر تاني.</li>
        <li>بنستخدمها للتواصل معاكي بخصوص الحجز فقط، ومش بنبيعها أو نشاركها لأي جهة.</li></ul>
      <h2>واتساب</h2>
      <p>زر واتساب بيفتح محادثة برسالة جاهزة. مفيش بيانات صحية بتتضاف للرسالة إلا لو اخترتي ده.</p>
      <h2>إحصائيات الاستخدام</h2>
      <p>بنسجل إحصائيات مجهولة (زي عدد زيارات الصفحات ومصدر الزيارة) من غير اسم أو رقم أو أي بيانات صحية، عشان نحسن الخدمة.</p>
      <h2>حقك في حذف بياناتك</h2>
      <p>من صفحة <Link to="/my-data" className="font-semibold text-gold-dark underline">بياناتي</Link> تقدري تمسحي كل البيانات المحفوظة على جهازك، وتحذفي طلبات الحجز اللي بعتيها من الجهاز ده. ولو بعتي من جهاز تاني، تقدري تطلبي الحذف على واتساب.</p>
    </LegalShell>
  );
}
export function TermsPage() {
  return (
    <LegalShell title="شروط الاستخدام">
      <ul><li>المستشار الذكي أداة تثقيفية للمساعدة على فهم المؤشرات العامة للجسم والتعرف على خدمات العيادة.</li>
        <li>النتائج تقديرية ومبنية على معادلات عامة، ولا تمثل تشخيصًا أو خطة علاجية أو غذائية.</li>
        <li>عرض أي خدمة أو تقنية أو دواء لا يعني أنها مناسبة لحالتك؛ القرار بيكون بعد تقييم مباشر من مختص.</li>
        <li>لا يوجد ضمان لنتائج محددة لأي خدمة أو برنامج.</li>
        <li>الاستخدام مخصص للبالغين؛ الأطفال والمراهقين محتاجين تقييم مختص مع ولي الأمر.</li>
        <li>بإرسال طلب حجز، بتأكدي إن البيانات اللي كتبتيها صحيحة وتخصك.</li></ul>
    </LegalShell>
  );
}
export function DisclaimerPage() {
  return (
    <LegalShell title="التنبيه الطبي">
      <Notice tone="red" title="التطبيق ليس بديلًا عن الطبيب">
        المعلومات الواردة في التطبيق للتثقيف العام فقط ولا تغني عن الكشف الطبي. لا يقدم التطبيق تشخيصًا ولا يصف أدوية أو جرعات أو إجراءات.
      </Notice>
      <ul><li>لا تبدئي أو توقفي أو تغيري أي دواء (ومنها أدوية التخسيس مثل مونجارو) بدون طبيب.</li>
        <li>الحوامل والمرضعات وأصحاب الأمراض المزمنة ومن أجروا جراحات سمنة أو لديهم اضطرابات أكل يحتاجون تقييمًا طبيًا قبل أي نظام.</li>
        <li>في حالة أعراض طارئة (ألم صدر، ضيق تنفس، ألم شديد في البطن، إغماء) توجهي لأقرب طوارئ فورًا.</li></ul>
    </LegalShell>
  );
}

export function MyDataPage() {
  const [bookings, setBookings] = useState(local.getBookings());
  const [hasAssessment, setHasAssessment] = useState(!!local.getAssessment());
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function del(id: string, token: string) {
    setBusy(id); setErr(null); setMsg(null);
    try {
      const { error } = await supabase.rpc('delete_my_booking', { p_id: id, p_token: token });
      if (error) throw error;
      const next = bookings.filter((b) => b.id !== id);
      local.setBookings(next); setBookings(next); setMsg('تم حذف طلب الحجز من قاعدة بياناتنا.');
    } catch (e) { setErr(friendlyError(e)); } finally { setBusy(null); }
  }
  return (
    <>
      <PageHero eyebrow="الخصوصية" title="بياناتي" sub="تحكمي في البيانات المحفوظة على جهازك وفي طلبات الحجز اللي بعتيها." />
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-10">
        {msg && <Notice>{msg}</Notice>}
        {err && <ErrorState message={err} />}
        <Card className="p-6">
          <p className="font-display text-lg font-bold">بيانات التحليل على الجهاز</p>
          <p className="mt-1 text-sm text-navy/60">{hasAssessment ? 'في تحليل محفوظ على الجهاز ده.' : 'مفيش بيانات تحليل محفوظة.'}</p>
          <Button variant="outline" className="mt-4" disabled={!hasAssessment && !local.getInbody()} onClick={() => { local.clearAll(); setHasAssessment(false); setMsg('تم مسح بيانات التحليل وInBody من جهازك.'); }}><Icon name="trash" size={16} />امسحي بيانات الجهاز</Button>
        </Card>
        <Card className="p-6">
          <p className="font-display text-lg font-bold">طلبات الحجز من الجهاز ده</p>
          {bookings.length === 0 ? <p className="mt-2 text-sm text-navy/60">مفيش طلبات اتبعتت من الجهاز ده.</p> : (
            <ul className="mt-3 divide-y divide-navy/5">
              {bookings.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <span>طلب بتاريخ {dateAr(b.at)}</span>
                  <Button variant="danger" className="px-3 py-2 text-sm" loading={busy === b.id} onClick={() => del(b.id, b.token)}>احذفي الطلب</Button>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-xs leading-6 text-navy/50">لو بعتي طلب من جهاز تاني أو على واتساب، اطلبي الحذف على واتساب وهنحذفه.</p>
        </Card>
      </div>
    </>
  );
}

export function NotFound() {
  return <div className="mx-auto max-w-xl px-4 py-20"><EmptyState title="الصفحة مش موجودة" action={<LinkButton to="/" className="mt-3">الرئيسية</LinkButton>} /></div>;
}
