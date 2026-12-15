import { useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useQuery } from '../data/hooks';
import { Card, ErrorState, Loading } from '../components/ui';
import { DailyBars } from '../components/Charts';
import Icon from '../components/Icon';
import { nf } from '../lib/format';
import { STATUS_LABELS, type BookingStatus } from '../lib/types';
import { Toolbar } from './shared';

export interface Stats {
  visits: number; visitors: number; analyses: number; bookings: number; whatsapp: number;
  top_pages: { path: string; c: number }[]; top_services: { path: string; c: number }[]; top_refs: { ref: string; c: number }[];
  daily: { d: string; v: number; a: number; b: number }[]; booking_status: Partial<Record<BookingStatus, number>>;
}
export function useStats(days: number) {
  return useQuery(`admin:stats:${days}`, async () => {
    const { data, error } = await supabase.rpc('admin_stats', { p_days: days });
    if (error) throw error;
    return data as Stats;
  });
}
export function PeriodPicker({ value, onChange }: { value: number; onChange: (d: number) => void }) {
  return (
    <div className="inline-flex rounded-xl bg-white p-1 shadow-card">
      {[7, 30, 90].map((d) => (
        <button key={d} onClick={() => onChange(d)} className={`rounded-lg px-3 py-1.5 text-sm ${value === d ? 'bg-navy text-gold' : 'text-navy/60'}`}>آخر {d} يوم</button>
      ))}
    </div>
  );
}

export default function Overview() {
  const [days, setDays] = useState(30);
  const { data, loading, error, reload } = useStats(days);
  const conv = data && data.visitors ? (data.bookings / data.visitors) * 100 : 0;
  return (
    <>
      <Toolbar title="نظرة عامة"><PeriodPicker value={days} onChange={setDays} /></Toolbar>
      {loading && <Loading />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <Kpi icon="eye" label="الزيارات" v={nf(data.visits)} sub={`${nf(data.visitors)} زائر`} />
            <Kpi icon="scale" label="تحليلات الجسم" v={nf(data.analyses)} />
            <Kpi icon="calendar" label="طلبات الحجز" v={nf(data.bookings)} />
            <Kpi icon="whatsapp" label="نقرات واتساب" v={nf(data.whatsapp)} />
            <Kpi icon="target" label="معدل التحويل" v={`${nf(conv, 1)}٪`} sub="حجوزات ÷ زوار" />
          </div>
          <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
            <Card className="p-5">
              <p className="mb-3 font-semibold">الزيارات اليومية <span className="text-xs font-normal text-navy/50">(النقطة الذهبي = يوم فيه حجز)</span></p>
              <DailyBars data={data.daily} />
            </Card>
            <Card className="p-5">
              <div className="mb-3 flex items-center justify-between"><p className="font-semibold">حالة الحجوزات (الكل)</p><Link to="/admin/bookings" className="text-sm text-gold-dark">عرض</Link></div>
              <ul className="space-y-2 text-sm">
                {(Object.keys(STATUS_LABELS) as BookingStatus[]).map((k) => (
                  <li key={k} className="flex justify-between"><span>{STATUS_LABELS[k]}</span><b>{nf(data.booking_status[k] ?? 0)}</b></li>
                ))}
              </ul>
            </Card>
          </div>
          <Card className="p-5">
            <p className="mb-3 font-semibold">أكثر الخدمات مشاهدة</p>
            <RankList rows={data.top_services.map((r) => ({ k: r.path, c: r.c }))} />
          </Card>
        </div>
      )}
    </>
  );
}

export function Kpi({ icon, label, v, sub }: { icon: string; label: string; v: string; sub?: string }) {
  return (
    <Card className="p-4">
      <p className="flex items-center gap-1.5 text-xs text-navy/55"><span className="text-gold-dark"><Icon name={icon} size={16} /></span>{label}</p>
      <p className="mt-2 font-display text-2xl font-bold tabular-nums">{v}</p>
      {sub && <p className="text-xs text-navy/45">{sub}</p>}
    </Card>
  );
}
export function RankList({ rows }: { rows: { k: string; c: number }[] }) {
  if (!rows.length) return <p className="py-4 text-center text-sm text-navy/50">لا توجد بيانات بعد.</p>;
  const max = Math.max(...rows.map((r) => r.c));
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.k} className="text-sm">
          <div className="mb-1 flex justify-between gap-3"><span className="truncate" dir="auto">{r.k}</span><b>{nf(r.c)}</b></div>
          <div className="h-2 rounded-full bg-mist"><div className="h-2 rounded-full bg-gold" style={{ width: `${(r.c / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}
