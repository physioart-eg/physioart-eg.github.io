import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useQuery, useBranches, useServices } from '../data/hooks';
import { Button, Card, EmptyState, ErrorState, Loading } from '../components/ui';
import Icon from '../components/Icon';
import { STATUS_LABELS, type Booking, type BookingStatus } from '../lib/types';
import { dateAr } from '../lib/format';
import { waLink } from '../lib/whatsapp';
import { Toolbar, useMutation, Status } from './shared';

const STATUS_TONE: Record<BookingStatus, string> = {
  new: 'bg-gold text-navy-deep', contacted: 'bg-sky-100 text-sky-800', booked: 'bg-emerald-100 text-emerald-800',
  no_answer: 'bg-amber-100 text-amber-800', cancelled: 'bg-red-100 text-red-700', done: 'bg-navy text-white',
};

export default function BookingsAdmin() {
  const [filter, setFilter] = useState<BookingStatus | 'all'>('all');
  const [q, setQ] = useState('');
  const { data, loading, error, reload } = useQuery('admin:bookings', async () => {
    const { data, error } = await supabase.from('bookings').select('*').order('created_at', { ascending: false }).limit(1000);
    if (error) throw error;
    return data as Booking[];
  });
  const branches = useBranches();
  const services = useServices();
  const list = (data ?? []).filter((b) => (filter === 'all' || b.status === filter) && (!q || b.name.includes(q) || b.phone.includes(q)));

  function exportCsv() {
    const head = ['التاريخ', 'الاسم', 'الموبايل', 'الخدمة', 'الفرع', 'الموعد المفضل', 'الحالة', 'تاريخ التواصل', 'ملاحظات'];
    const rows = list.map((b) => [dateAr(b.created_at), b.name, b.phone, svcName(b.service_slug), brName(b.branch_id), b.preferred_time ?? '', STATUS_LABELS[b.status], b.contacted_at ? dateAr(b.contacted_at) : '', b.admin_notes ?? '']);
    const csv = '﻿' + [head, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `bookings-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
  }
  const svcName = (s: string | null) => (s === 'consultation' ? 'استشارة وتقييم عام' : services.data?.find((x) => x.slug === s)?.title ?? s ?? '—');
  const brName = (id: string | null) => branches.data?.find((x) => x.id === id)?.name ?? '—';

  return (
    <>
      <Toolbar title="الحجوزات">
        <Button variant="outline" onClick={reload}><Icon name="refresh" size={16} />تحديث</Button>
        <Button variant="outline" onClick={exportCsv} disabled={!list.length}><Icon name="file" size={16} />تصدير CSV</Button>
      </Toolbar>
      <div className="mb-4 flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="بحث بالاسم أو الرقم" className="rounded-xl border border-navy/15 bg-white px-3 py-2 text-sm outline-none focus:border-gold" />
        {(['all', ...Object.keys(STATUS_LABELS)] as (BookingStatus | 'all')[]).map((s) => (
          <button key={s} onClick={() => setFilter(s)} className={`rounded-full px-3 py-1.5 text-sm ${filter === s ? 'bg-navy text-gold' : 'bg-white text-navy/70'}`}>
            {s === 'all' ? 'الكل' : STATUS_LABELS[s]} ({(data ?? []).filter((b) => s === 'all' || b.status === s).length})
          </button>
        ))}
      </div>
      {loading && <Loading />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && list.length === 0 && <EmptyState title="مفيش حجوزات" body={data.length ? 'جرب فلتر تاني.' : 'أول ما حد يبعت طلب حجز هيظهر هنا.'} />}
      <div className="space-y-3">{list.map((b) => <BookingRow key={b.id} b={b} svc={svcName(b.service_slug)} br={brName(b.branch_id)} onChanged={reload} />)}</div>
    </>
  );
}

function BookingRow({ b, svc, br, onChanged }: { b: Booking; svc: string; br: string; onChanged: () => void }) {
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState(b.admin_notes ?? '');
  const m = useMutation();
  const update = (patch: Partial<Booking>) => m.run(() => supabase.from('bookings').update(patch).eq('id', b.id), { success: 'تم الحفظ' }).then((ok) => ok && onChanged());
  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button className="flex-1 text-right" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <p className="font-semibold">{b.name} <span className="mr-2 text-sm font-normal text-navy/50" dir="ltr">{b.phone}</span></p>
          <p className="text-sm text-navy/60">{svc} · {br} · {dateAr(b.created_at)}</p>
        </button>
        <div className="flex items-center gap-2">
          {b.health_summary && <span className="rounded-full bg-sky-50 px-2 py-0.5 text-xs font-bold text-sky-700">ملخص صحي مرفق</span>}
          <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${STATUS_TONE[b.status]}`}>{STATUS_LABELS[b.status]}</span>
        </div>
      </div>
      {open && (
        <div className="mt-4 grid gap-4 border-t border-navy/5 pt-4 lg:grid-cols-2">
          <div className="space-y-2 text-sm">
            {b.preferred_time && <p><b>الموعد المفضل:</b> {b.preferred_time}</p>}
            {b.message && <p className="whitespace-pre-line"><b>الرسالة:</b> {b.message}</p>}
            <p><b>المصدر:</b> {b.source ?? '—'}</p>
            <p><b>تاريخ التواصل:</b> {b.contacted_at ? dateAr(b.contacted_at) : 'لم يتم'}</p>
            {b.health_summary && (
              <div className="rounded-xl bg-mist p-3">
                <p className="mb-1 font-bold">الملخص الصحي (بموافقة المريضة)</p>
                <ul className="space-y-0.5 text-xs leading-6">
                  {Object.entries(b.health_summary).map(([k, v]) => <li key={k}><span className="text-navy/50">{k}:</span> {Array.isArray(v) ? v.join('، ') : String(v ?? '—')}</li>)}
                </ul>
              </div>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              <a href={`tel:${b.phone}`} className="inline-flex items-center gap-1 rounded-lg border border-navy/15 px-3 py-1.5"><Icon name="phone" size={14} />اتصال</a>
              <a href={waLink('2' + b.phone, `أهلاً ${b.name}، معاكي Physio Art بخصوص طلب الحجز.`)} target="_blank" rel="noopener" className="inline-flex items-center gap-1 rounded-lg border border-navy/15 px-3 py-1.5"><Icon name="whatsapp" size={14} />واتساب</a>
            </div>
          </div>
          <div className="space-y-3">
            <label className="block text-sm font-semibold">الحالة
              <select className="mt-1 w-full rounded-xl border border-navy/15 bg-white px-3 py-2" value={b.status}
                onChange={(e) => { const s = e.target.value as BookingStatus; update({ status: s, ...(s !== 'new' && !b.contacted_at ? { contacted_at: new Date().toISOString() } : {}) }); }}>
                {(Object.keys(STATUS_LABELS) as BookingStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
              </select>
            </label>
            <label className="block text-sm font-semibold">ملاحظات الإدارة
              <textarea className="mt-1 min-h-[90px] w-full rounded-xl border border-navy/15 p-3 font-normal" value={notes} maxLength={2000} onChange={(e) => setNotes(e.target.value)} />
            </label>
            <div className="flex flex-wrap gap-2">
              <Button className="py-2" loading={m.busy} onClick={() => update({ admin_notes: notes })}>حفظ الملاحظات</Button>
              <Button variant="outline" className="py-2" onClick={() => update({ contacted_at: new Date().toISOString() })}>تسجيل تواصل الآن</Button>
              <Button variant="danger" className="py-2" onClick={() => { if (confirm('حذف الطلب نهائيًا؟')) m.run(() => supabase.from('bookings').delete().eq('id', b.id)).then((ok) => ok && onChanged()); }}><Icon name="trash" size={14} />حذف</Button>
            </div>
            <Status error={m.error} ok={m.ok} />
          </div>
        </div>
      )}
    </Card>
  );
}
