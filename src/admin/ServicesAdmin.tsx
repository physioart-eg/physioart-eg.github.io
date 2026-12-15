import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useQuery } from '../data/hooks';
import { Button, Card, ErrorState, Input, Loading, Select, Textarea, EmptyState } from '../components/ui';
import Icon from '../components/Icon';
import { CATEGORY_LABELS, type Category, type Service, type ServiceSection, type FaqItem, type MediaItem } from '../lib/types';
import { Toolbar, useMutation, Status, Toggle, UploadButton, lines } from './shared';

const ICONS = ['apple', 'chart', 'snow', 'wave', 'pulse', 'beam', 'target', 'roller', 'vibrate', 'spark', 'drop', 'shield', 'dumbbell', 'heart', 'flame', 'scale'];
const blank = (): Partial<Service> => ({ slug: '', category: 'devices', title: '', subtitle: '', icon: 'spark', summary: '', sections: [], warnings: [], faq: [], price_note: '', media: [], content_status: 'published', sort: 200, visible: true });

export default function ServicesAdmin() {
  const { data, loading, error, reload } = useQuery('admin:services', async () => {
    const { data, error } = await supabase.from('services').select('*').order('sort');
    if (error) throw error;
    return data as Service[];
  });
  const [editing, setEditing] = useState<Partial<Service> | null>(null);
  if (editing) return <ServiceEditor initial={editing} onClose={(changed) => { setEditing(null); if (changed) reload(); }} />;
  return (
    <>
      <Toolbar title="إدارة الخدمات"><Button onClick={() => setEditing(blank())}><Icon name="plus" size={16} />خدمة جديدة</Button></Toolbar>
      {loading && <Loading />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && data.length === 0 && <EmptyState title="مفيش خدمات" />}
      <div className="grid gap-3 md:grid-cols-2">
        {data?.map((s) => (
          <Card key={s.id} className="flex items-center gap-4 p-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-navy text-gold"><Icon name={s.icon} /></span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{s.title}</p>
              <p className="text-xs text-navy/50">{CATEGORY_LABELS[s.category]} · ترتيب {s.sort}
                {!s.visible && <span className="mr-2 rounded bg-navy/10 px-1.5">مخفية</span>}
                {s.content_status === 'awaiting_content' && <span className="mr-2 rounded bg-gold-50 px-1.5 text-gold-dark">بانتظار المحتوى</span>}
              </p>
            </div>
            <Button variant="outline" className="px-3 py-2" onClick={() => setEditing(s)}><Icon name="edit" size={16} />تعديل</Button>
          </Card>
        ))}
      </div>
    </>
  );
}

function ServiceEditor({ initial, onClose }: { initial: Partial<Service>; onClose: (changed: boolean) => void }) {
  const [s, setS] = useState<Partial<Service>>(structuredClone(initial));
  const m = useMutation();
  const isNew = !s.id;
  const set = <K extends keyof Service>(k: K, v: Service[K]) => setS((x) => ({ ...x, [k]: v }));

  async function save() {
    if (!s.title || s.title.trim().length < 2) return m.setError('اكتب اسم الخدمة');
    if (!/^[a-z0-9-]{2,60}$/.test(s.slug ?? '')) return m.setError('الرابط المختصر (slug) لازم يكون حروف إنجليزي صغيرة وأرقام وشرطة فقط، مثل: body-contouring');
    const payload = {
      slug: s.slug, category: s.category, title: s.title!.trim(), subtitle: s.subtitle || null, icon: s.icon, summary: s.summary ?? '',
      sections: (s.sections ?? []).filter((x) => x.title?.trim()), warnings: (s.warnings ?? []).filter(Boolean), faq: (s.faq ?? []).filter((x) => x.q?.trim() && x.a?.trim()),
      price_note: s.price_note || null, media: s.media ?? [], content_status: s.content_status, sort: Number(s.sort) || 100, visible: s.visible,
    };
    const ok = await m.run(() => (isNew ? supabase.from('services').insert(payload) : supabase.from('services').update(payload).eq('id', s.id!)), { invalidate: ['service', 'admin:services'], success: 'تم الحفظ' });
    if (ok) onClose(true);
  }
  async function remove() {
    if (!confirm('حذف الخدمة نهائيًا؟ (ممكن بدل كده تخفيها)')) return;
    const ok = await m.run(() => supabase.from('services').delete().eq('id', s.id!), { invalidate: ['service', 'admin:services'] });
    if (ok) onClose(true);
  }
  const sections = s.sections ?? [];
  const setSection = (i: number, patch: Partial<ServiceSection>) => set('sections', sections.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const faq = s.faq ?? [];
  const setFaq = (i: number, patch: Partial<FaqItem>) => set('faq', faq.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const media = s.media ?? [];

  return (
    <>
      <Toolbar title={isNew ? 'خدمة جديدة' : `تعديل: ${initial.title}`}>
        <Button variant="ghost" onClick={() => onClose(false)}>إلغاء</Button>
        {!isNew && <Button variant="danger" onClick={remove}><Icon name="trash" size={16} />حذف</Button>}
        <Button loading={m.busy} onClick={save}>حفظ</Button>
      </Toolbar>
      <Status error={m.error} ok={m.ok} />
      <div className="mt-4 grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <Card className="space-y-4 p-5">
            <Input label="اسم الخدمة" value={s.title ?? ''} onChange={(e) => set('title', e.target.value)} maxLength={120} />
            <Input label="عنوان فرعي" value={s.subtitle ?? ''} onChange={(e) => set('subtitle', e.target.value)} />
            <Textarea label="ملخص" value={s.summary ?? ''} onChange={(e) => set('summary', e.target.value)} />
            <Input label="ملاحظة السعر (اختياري — تظهر للزائر)" value={s.price_note ?? ''} onChange={(e) => set('price_note', e.target.value)} hint="مثال: سعر الجلسة يحدد بعد التقييم. اتركه فاضي لو مش عايز تعرض أسعار." />
          </Card>

          <Card className="space-y-4 p-5">
            <div className="flex items-center justify-between"><p className="font-semibold">أقسام الشرح</p><Button variant="outline" className="py-2" onClick={() => set('sections', [...sections, { title: '', body: '', items: [] }])}><Icon name="plus" size={14} />قسم</Button></div>
            {sections.length === 0 && <p className="text-sm text-navy/50">مفيش أقسام. أضف قسم مثل: "إزاي بتشتغل؟" أو "موانع الاستخدام".</p>}
            {sections.map((sec, i) => (
              <div key={i} className="space-y-3 rounded-xl border border-navy/10 p-4">
                <div className="flex gap-2">
                  <div className="flex-1"><Input label={`عنوان القسم ${i + 1}`} value={sec.title} onChange={(e) => setSection(i, { title: e.target.value })} /></div>
                  <div className="flex items-end gap-1">
                    <button className="rounded-lg p-2 hover:bg-mist" title="لأعلى" disabled={i === 0} onClick={() => { const a = [...sections]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; set('sections', a); }}>↑</button>
                    <button className="rounded-lg p-2 text-red-600 hover:bg-red-50" title="حذف" onClick={() => set('sections', sections.filter((_, j) => j !== i))}><Icon name="trash" size={16} /></button>
                  </div>
                </div>
                <Textarea label="فقرة (اختياري)" value={sec.body ?? ''} onChange={(e) => setSection(i, { body: e.target.value })} />
                <Textarea label="نقاط (كل سطر نقطة — اختياري)" value={(sec.items ?? []).join('\n')} onChange={(e) => setSection(i, { items: e.target.value.split('\n') })} onBlur={(e) => setSection(i, { items: lines(e.target.value) })} />
              </div>
            ))}
          </Card>

          <Card className="space-y-3 p-5">
            <Textarea label="التحذيرات والموانع (كل سطر تحذير)" value={(s.warnings ?? []).join('\n')} onChange={(e) => set('warnings', e.target.value.split('\n'))} onBlur={(e) => set('warnings', lines(e.target.value))} />
          </Card>

          <Card className="space-y-4 p-5">
            <div className="flex items-center justify-between"><p className="font-semibold">أسئلة خاصة بالخدمة</p><Button variant="outline" className="py-2" onClick={() => set('faq', [...faq, { q: '', a: '' }])}><Icon name="plus" size={14} />سؤال</Button></div>
            {faq.map((f, i) => (
              <div key={i} className="space-y-2 rounded-xl border border-navy/10 p-4">
                <Input label="السؤال" value={f.q} onChange={(e) => setFaq(i, { q: e.target.value })} />
                <Textarea label="الإجابة" value={f.a} onChange={(e) => setFaq(i, { a: e.target.value })} />
                <button className="text-sm text-red-600" onClick={() => set('faq', faq.filter((_, j) => j !== i))}>حذف السؤال</button>
              </div>
            ))}
          </Card>
        </div>

        <div className="space-y-5">
          <Card className="space-y-4 p-5">
            <Input label="الرابط المختصر (slug)" dir="ltr" value={s.slug ?? ''} onChange={(e) => set('slug', e.target.value.toLowerCase())} hint="بيظهر في الرابط: /services/slug" />
            <Select label="التصنيف" value={s.category} onChange={(e) => set('category', e.target.value as Category)}>
              {(Object.keys(CATEGORY_LABELS) as Category[]).map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
            </Select>
            <Input label="الترتيب" type="number" value={String(s.sort ?? 100)} onChange={(e) => set('sort', Number(e.target.value))} />
            <div>
              <p className="mb-2 text-sm font-semibold">الأيقونة</p>
              <div className="grid grid-cols-8 gap-1.5">
                {ICONS.map((ic) => <button key={ic} type="button" onClick={() => set('icon', ic)} className={`grid aspect-square place-items-center rounded-lg ${s.icon === ic ? 'bg-navy text-gold' : 'bg-mist'}`} aria-label={ic}><Icon name={ic} size={18} /></button>)}
              </div>
            </div>
            <Toggle checked={!!s.visible} onChange={(v) => set('visible', v)} label="ظاهرة للزوار" />
            <Toggle checked={s.content_status === 'awaiting_content'} onChange={(v) => set('content_status', v ? 'awaiting_content' : 'published')} label="المحتوى لسه بيتجهز" />
          </Card>
          <Card className="space-y-3 p-5">
            <p className="font-semibold">صور وفيديوهات</p>
            <UploadButton folder={`services/${s.slug || 'new'}`} accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" label="رفع صورة أو فيديو"
              onDone={(url, type) => set('media', [...media, { url, type } as MediaItem])} />
            {media.map((mi, i) => (
              <div key={i} className="space-y-2 rounded-xl border border-navy/10 p-2">
                {mi.type === 'video' ? <video src={mi.url} className="w-full rounded-lg" controls preload="metadata" /> : <img src={mi.url} alt="" className="w-full rounded-lg" />}
                <input placeholder="تعليق (اختياري)" className="w-full rounded-lg border border-navy/10 px-2 py-1 text-sm" value={mi.caption ?? ''} onChange={(e) => set('media', media.map((x, j) => (j === i ? { ...x, caption: e.target.value } : x)))} />
                <button className="text-sm text-red-600" onClick={() => set('media', media.filter((_, j) => j !== i))}>إزالة</button>
              </div>
            ))}
          </Card>
        </div>
      </div>
    </>
  );
}
