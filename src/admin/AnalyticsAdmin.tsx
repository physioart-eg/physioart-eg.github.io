import { useState } from 'react';
import { Card, ErrorState, Loading, Notice } from '../components/ui';
import { DailyBars } from '../components/Charts';
import { useStats, PeriodPicker, RankList, Kpi } from './Overview';
import { Toolbar } from './shared';
import { nf } from '../lib/format';

const PAGE_NAMES: Record<string, string> = {
  '/': 'الرئيسية', '/analyze': 'تحليل الجسم', '/report': 'التقرير', '/services': 'الخدمات', '/booking': 'الحجز',
  '/faq': 'الأسئلة الشائعة', '/articles': 'المقالات', '/privacy': 'الخصوصية', '/terms': 'الشروط', '/disclaimer': 'التنبيه الطبي', '/my-data': 'بياناتي',
};
const pageName = (p: string) => PAGE_NAMES[p] ?? (p.startsWith('/services/') ? `خدمة: ${p.slice(10)}` : p);

export default function AnalyticsAdmin() {
  const [days, setDays] = useState(30);
  const { data, loading, error, reload } = useStats(days);
  return (
    <>
      <Toolbar title="التحليلات"><PeriodPicker value={days} onChange={setDays} /></Toolbar>
      <div className="mb-4"><Notice tone="navy">الإحصائيات مجهولة الهوية بالكامل (نوع الحدث والصفحة ومصدر الزيارة فقط). مفيش أسماء أو أرقام أو بيانات صحية في التحليلات. أضف <code dir="ltr">?src=facebook</code> لأي رابط بتنشره عشان تعرف مصدره.</Notice></div>
      {loading && <Loading />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi icon="user" label="عملاء محتملين (حجز + واتساب)" v={nf(data.bookings + data.whatsapp)} />
            <Kpi icon="eye" label="زوار فريدين" v={nf(data.visitors)} />
            <Kpi icon="scale" label="أكملوا التحليل" v={nf(data.analyses)} sub={data.visitors ? `${nf((data.analyses / data.visitors) * 100, 1)}٪ من الزوار` : undefined} />
            <Kpi icon="calendar" label="حجوزات" v={nf(data.bookings)} sub={data.analyses ? `${nf((data.bookings / data.analyses) * 100, 1)}٪ من التحليلات` : undefined} />
          </div>
          <Card className="p-5"><p className="mb-3 font-semibold">الحركة اليومية</p><DailyBars data={data.daily} /></Card>
          <div className="grid gap-5 lg:grid-cols-3">
            <Card className="p-5"><p className="mb-3 font-semibold">أكثر الصفحات زيارة</p><RankList rows={data.top_pages.map((r) => ({ k: pageName(r.path), c: r.c }))} /></Card>
            <Card className="p-5"><p className="mb-3 font-semibold">أكثر الخدمات اهتمامًا</p><RankList rows={data.top_services.map((r) => ({ k: r.path, c: r.c }))} /></Card>
            <Card className="p-5"><p className="mb-3 font-semibold">مصادر الزيارات</p><RankList rows={data.top_refs.map((r) => ({ k: r.ref, c: r.c }))} /></Card>
          </div>
        </div>
      )}
    </>
  );
}
