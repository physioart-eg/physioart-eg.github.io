import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useQuery } from '../data/hooks';
import { Button, Card, EmptyState, ErrorState, Input, Loading, Textarea } from '../components/ui';
import Icon from '../components/Icon';
import type { Faq, Branch, Article } from '../lib/types';
import { Toolbar, useMutation, Status, Toggle, UploadButton } from './shared';
import { dateAr } from '../lib/format';

function useAdminList<T>(table: string, order: string, asc = true) {
  return useQuery(`admin:${table}`, async () => {
    const { data, error } = await supabase.from(table).select('*').order(order, { ascending: asc });
    if (error) throw error;
    return data as T[];
  });
}

// ---------------- FAQ ----------------
export function FaqAdmin() {
  const q = useAdminList<Faq>('faqs', 'sort');
  const [edit, setEdit] = useState<Partial<Faq> | null>(null);
  return (
    <>
      <Toolbar title="الأسئلة الشائعة"><Button onClick={() => setEdit({ question: '', answer: '', sort: ((q.data?.length ?? 0) + 1) * 10, visible: true })}><Icon name="plus" size={16} />سؤال جديد</Button></Toolbar>
      {edit && <FaqForm item={edit} onClose={(c) => { setEdit(null); if (c) q.reload(); }} />}
      {q.loading && <Loading />}
      {q.error && <ErrorState message={q.error} onRetry={q.reload} />}
      {q.data?.length === 0 && <EmptyState title="مفيش أسئلة" />}
      <div className="space-y-2">
        {q.data?.map((f) => (
          <Card key={f.id} className="flex items-start gap-3 p-4">
            <div className="flex-1"><p className="font-semibold">{f.question}{!f.visible && <span className="mr-2 rounded bg-navy/10 px-1.5 text-xs">مخفي</span>}</p><p className="mt-1 line-clamp-2 text-sm text-navy/60">{f.answer}</p></div>
            <Button variant="outline" className="px-3 py-2" onClick={() => setEdit(f)}><Icon name="edit" size={16} /></Button>
          </Card>
        ))}
      </div>
    </>
  );
}
function FaqForm({ item, onClose }: { item: Partial<Faq>; onClose: (changed: boolean) => void }) {
  const [f, setF] = useState(item);
  const m = useMutation();
  const save = async () => {
    if ((f.question ?? '').trim().length < 3 || (f.answer ?? '').trim().length < 3) return m.setError('اكتب السؤال والإجابة');
    const p = { question: f.question!.trim(), answer: f.answer!.trim(), sort: Number(f.sort) || 100, visible: !!f.visible };
    if (await m.run(() => (f.id ? supabase.from('faqs').update(p).eq('id', f.id) : supabase.from('faqs').insert(p)), { invalidate: ['faqs'] })) onClose(true);
  };
  const del = async () => { if (confirm('حذف السؤال؟') && await m.run(() => supabase.from('faqs').delete().eq('id', f.id!), { invalidate: ['faqs'] })) onClose(true); };
  return (
    <Card className="mb-5 space-y-4 border-gold/40 p-5">
      <Input label="السؤال" value={f.question ?? ''} onChange={(e) => setF({ ...f, question: e.target.value })} maxLength={300} />
      <Textarea label="الإجابة" value={f.answer ?? ''} onChange={(e) => setF({ ...f, answer: e.target.value })} maxLength={4000} />
      <div className="flex flex-wrap items-end gap-4">
        <div className="w-32"><Input label="الترتيب" type="number" value={String(f.sort ?? 100)} onChange={(e) => setF({ ...f, sort: Number(e.target.value) })} /></div>
        <Toggle checked={!!f.visible} onChange={(v) => setF({ ...f, visible: v })} label="ظاهر" />
      </div>
      <Status error={m.error} ok={m.ok} />
      <div className="flex gap-2"><Button loading={m.busy} onClick={save}>حفظ</Button><Button variant="ghost" onClick={() => onClose(false)}>إلغاء</Button>{f.id && <Button variant="danger" onClick={del}>حذف</Button>}</div>
    </Card>
  );
}

// ---------------- Branches ----------------
export function BranchesAdmin() {
  const q = useAdminList<Branch>('branches', 'sort');
  const [edit, setEdit] = useState<Partial<Branch> | null>(null);
  return (
    <>
      <Toolbar title="الفروع والمواعيد"><Button onClick={() => setEdit({ name: '', address: '', days: '', hours: '', schedule_confirmed: false, map_url: '', visible: true, sort: ((q.data?.length ?? 0) + 1) * 10 })}><Icon name="plus" size={16} />فرع جديد</Button></Toolbar>
      {edit && <BranchForm item={edit} onClose={(c) => { setEdit(null); if (c) q.reload(); }} />}
      {q.loading && <Loading />}
      {q.error && <ErrorState message={q.error} onRetry={q.reload} />}
      <div className="grid gap-3 md:grid-cols-2">
        {q.data?.map((b) => (
          <Card key={b.id} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-display font-bold">{b.name}{!b.visible && <span className="mr-2 rounded bg-navy/10 px-1.5 text-xs font-normal">مخفي</span>}</p>
                <p className="mt-1 text-sm text-navy/60">{b.address}</p>
                <p className="mt-1 text-sm">{[b.days, b.hours].filter(Boolean).join(' — ') || '—'}</p>
                <p className={`mt-1 text-xs font-bold ${b.schedule_confirmed ? 'text-emerald-600' : 'text-gold-dark'}`}>{b.schedule_confirmed ? 'المواعيد مؤكدة' : 'المواعيد غير مؤكدة (بتظهر بتنبيه)'}</p>
              </div>
              <Button variant="outline" className="px-3 py-2" onClick={() => setEdit(b)}><Icon name="edit" size={16} /></Button>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
function BranchForm({ item, onClose }: { item: Partial<Branch>; onClose: (changed: boolean) => void }) {
  const [f, setF] = useState(item);
  const m = useMutation();
  const save = async () => {
    if ((f.name ?? '').trim().length < 2) return m.setError('اكتب اسم الفرع');
    if (f.map_url && !/^https:\/\//.test(f.map_url)) return m.setError('رابط الخريطة لازم يبدأ بـ https://');
    const p = { name: f.name!.trim(), address: f.address ?? '', days: f.days ?? '', hours: f.hours ?? '', schedule_confirmed: !!f.schedule_confirmed, map_url: f.map_url || null, visible: !!f.visible, sort: Number(f.sort) || 100 };
    if (await m.run(() => (f.id ? supabase.from('branches').update(p).eq('id', f.id) : supabase.from('branches').insert(p)), { invalidate: ['branches'] })) onClose(true);
  };
  const del = async () => { if (confirm('حذف الفرع؟ الحجوزات القديمة هتفضل بدون فرع.') && await m.run(() => supabase.from('branches').delete().eq('id', f.id!), { invalidate: ['branches'] })) onClose(true); };
  return (
    <Card className="mb-5 space-y-4 border-gold/40 p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="اسم الفرع" value={f.name ?? ''} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <Input label="رابط الخريطة (اختياري)" dir="ltr" value={f.map_url ?? ''} onChange={(e) => setF({ ...f, map_url: e.target.value })} placeholder="https://maps.app.goo.gl/..." />
      </div>
      <Textarea label="العنوان" value={f.address ?? ''} onChange={(e) => setF({ ...f, address: e.target.value })} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="أيام العمل" value={f.days ?? ''} onChange={(e) => setF({ ...f, days: e.target.value })} placeholder="السبت والاثنين والأربعاء" />
        <Input label="الساعات" value={f.hours ?? ''} onChange={(e) => setF({ ...f, hours: e.target.value })} placeholder="من 3 إلى 10 مساءً" />
      </div>
      <div className="flex flex-wrap items-end gap-5">
        <div className="w-32"><Input label="الترتيب" type="number" value={String(f.sort ?? 100)} onChange={(e) => setF({ ...f, sort: Number(e.target.value) })} /></div>
        <Toggle checked={!!f.schedule_confirmed} onChange={(v) => setF({ ...f, schedule_confirmed: v })} label="المواعيد مؤكدة ونهائية" />
        <Toggle checked={!!f.visible} onChange={(v) => setF({ ...f, visible: v })} label="ظاهر للزوار" />
      </div>
      <Status error={m.error} ok={m.ok} />
      <div className="flex gap-2"><Button loading={m.busy} onClick={save}>حفظ</Button><Button variant="ghost" onClick={() => onClose(false)}>إلغاء</Button>{f.id && <Button variant="danger" onClick={del}>حذف</Button>}</div>
    </Card>
  );
}

// ---------------- Articles ----------------
export function ArticlesAdmin() {
  const q = useAdminList<Article>('articles', 'created_at', false);
  const [edit, setEdit] = useState<Partial<Article> | null>(null);
  return (
    <>
      <Toolbar title="المقالات والنصائح"><Button onClick={() => setEdit({ title: '', excerpt: '', body: '', cover_url: '', published: false })}><Icon name="plus" size={16} />مقال جديد</Button></Toolbar>
      {edit && <ArticleForm item={edit} onClose={(c) => { setEdit(null); if (c) q.reload(); }} />}
      {q.loading && <Loading />}
      {q.error && <ErrorState message={q.error} onRetry={q.reload} />}
      {q.data?.length === 0 && !edit && <EmptyState title="مفيش مقالات لسه" body="اكتب أول نصيحة لمرضاك." />}
      <div className="space-y-2">
        {q.data?.map((a) => (
          <Card key={a.id} className="flex items-center gap-3 p-4">
            <div className="flex-1"><p className="font-semibold">{a.title}</p><p className="text-xs text-navy/50">{dateAr(a.created_at)} · {a.published ? 'منشور' : 'مسودة'}</p></div>
            <Button variant="outline" className="px-3 py-2" onClick={() => setEdit(a)}><Icon name="edit" size={16} /></Button>
          </Card>
        ))}
      </div>
    </>
  );
}
function ArticleForm({ item, onClose }: { item: Partial<Article>; onClose: (changed: boolean) => void }) {
  const [f, setF] = useState(item);
  const m = useMutation();
  const save = async () => {
    if ((f.title ?? '').trim().length < 3) return m.setError('اكتب عنوان المقال');
    const p = { title: f.title!.trim(), excerpt: f.excerpt ?? '', body: f.body ?? '', cover_url: f.cover_url || null, published: !!f.published };
    if (await m.run(() => (f.id ? supabase.from('articles').update(p).eq('id', f.id) : supabase.from('articles').insert(p)), { invalidate: ['article'] })) onClose(true);
  };
  const del = async () => { if (confirm('حذف المقال؟') && await m.run(() => supabase.from('articles').delete().eq('id', f.id!), { invalidate: ['article'] })) onClose(true); };
  return (
    <Card className="mb-5 space-y-4 border-gold/40 p-5">
      <Input label="العنوان" value={f.title ?? ''} onChange={(e) => setF({ ...f, title: e.target.value })} maxLength={200} />
      <Textarea label="مقدمة قصيرة" value={f.excerpt ?? ''} onChange={(e) => setF({ ...f, excerpt: e.target.value })} />
      <Textarea label="نص المقال" value={f.body ?? ''} onChange={(e) => setF({ ...f, body: e.target.value })} />
      <div className="flex flex-wrap items-center gap-3">
        <UploadButton folder="articles" accept="image/jpeg,image/png,image/webp" label="صورة الغلاف" onDone={(url) => setF({ ...f, cover_url: url })} />
        {f.cover_url && <><img src={f.cover_url} alt="" className="h-14 rounded-lg" /><button className="text-sm text-red-600" onClick={() => setF({ ...f, cover_url: '' })}>إزالة</button></>}
      </div>
      <Toggle checked={!!f.published} onChange={(v) => setF({ ...f, published: v })} label="منشور للزوار" />
      <Status error={m.error} ok={m.ok} />
      <div className="flex gap-2"><Button loading={m.busy} onClick={save}>حفظ</Button><Button variant="ghost" onClick={() => onClose(false)}>إلغاء</Button>{f.id && <Button variant="danger" onClick={del}>حذف</Button>}</div>
    </Card>
  );
}
