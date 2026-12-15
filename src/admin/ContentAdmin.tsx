import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useSettings, DEFAULT_SITE } from '../data/hooks';
import { Button, Card, ErrorState, Input, Loading, Textarea } from '../components/ui';
import { asset } from '../components/Layout';
import type { SiteSettings, HomeSettings } from '../lib/types';
import { Toolbar, useMutation, Status, UploadButton } from './shared';

export default function ContentAdmin() {
  const q = useSettings();
  const [site, setSite] = useState<SiteSettings>(DEFAULT_SITE);
  const [home, setHome] = useState<HomeSettings>({ hero_title: '', hero_subtitle: '', steps: [] });
  const m = useMutation();
  useEffect(() => { if (q.data) { setSite(q.data.site); if (q.data.home) setHome(q.data.home); } }, [q.data]);

  async function save() {
    if (!/^20\d{10}$/.test(site.whatsapp_number)) return m.setError('رقم الواتساب لازم يكون بالصيغة الدولية بدون + مثل 201113270387');
    if (site.gym_app_url && !/^https:\/\//.test(site.gym_app_url)) return m.setError('رابط تطبيق الجيم لازم يبدأ بـ https://');
    const ok = await m.run(() => supabase.from('settings').upsert([{ key: 'site', value: site }, { key: 'home', value: home }]), { invalidate: ['settings'], success: 'تم حفظ المحتوى' });
    if (ok) q.reload();
  }
  if (q.loading) return <Loading />;
  if (q.error) return <ErrorState message={q.error} onRetry={q.reload} />;
  const S = (k: keyof SiteSettings) => ({ value: site[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setSite({ ...site, [k]: e.target.value }) });

  return (
    <>
      <Toolbar title="المحتوى ومعلومات العيادة"><Button loading={m.busy} onClick={save}>حفظ التغييرات</Button></Toolbar>
      <Status error={m.error} ok={m.ok} />
      <div className="mt-4 grid gap-5 lg:grid-cols-2">
        <Card className="space-y-4 p-5">
          <p className="font-display text-lg font-bold">الدكتور والعيادة</p>
          <div className="flex items-center gap-4">
            <img src={site.doctor_photo_url || asset('brand/dr-youssef.jpg')} alt="" className="h-24 w-20 rounded-xl object-cover object-top" />
            <div className="space-y-2">
              <UploadButton folder="brand" accept="image/jpeg,image/png,image/webp" label="تغيير صورة الدكتور" onDone={(url) => setSite({ ...site, doctor_photo_url: url })} />
              {site.doctor_photo_url && <button className="block text-xs text-navy/50" onClick={() => setSite({ ...site, doctor_photo_url: '' })}>الرجوع للصورة الافتراضية</button>}
            </div>
          </div>
          <div className="flex items-center gap-4">
            <img src={site.logo_url || asset('brand/emblem.png')} alt="" className="h-16 w-16 rounded-full object-cover" />
            <div className="space-y-2">
              <UploadButton folder="brand" accept="image/jpeg,image/png,image/webp" label="تغيير الشعار" onDone={(url) => setSite({ ...site, logo_url: url })} />
              {site.logo_url && <button className="block text-xs text-navy/50" onClick={() => setSite({ ...site, logo_url: '' })}>الرجوع للشعار الافتراضي</button>}
            </div>
          </div>
          <Input label="اسم العيادة" {...S('clinic_name')} />
          <Input label="اسم الدكتور" {...S('doctor_name')} />
          <Input label="اللقب المهني" {...S('doctor_title')} />
          <Input label="التوقيع" {...S('doctor_signature')} />
          <Textarea label="نبذة قصيرة" {...S('doctor_bio')} />
        </Card>
        <div className="space-y-5">
          <Card className="space-y-4 p-5">
            <p className="font-display text-lg font-bold">التواصل والروابط</p>
            <Input label="رقم الواتساب (صيغة دولية)" dir="ltr" {...S('whatsapp_number')} hint="مثال: 201113270387" />
            <Input label="الرقم كما يظهر للزوار" dir="ltr" {...S('whatsapp_display')} />
            <Input label="رابط تطبيق Women Health Gym" dir="ltr" {...S('gym_app_url')} placeholder="https://..." />
            <Input label="اسم زر التطبيق" {...S('gym_app_label')} />
          </Card>
          <Card className="space-y-4 p-5">
            <p className="font-display text-lg font-bold">الصفحة الرئيسية</p>
            <Input label="العنوان الرئيسي" value={home.hero_title} onChange={(e) => setHome({ ...home, hero_title: e.target.value })} />
            <Textarea label="الوصف" value={home.hero_subtitle} onChange={(e) => setHome({ ...home, hero_subtitle: e.target.value })} />
            {home.steps.map((st, i) => (
              <div key={i} className="grid gap-2 rounded-xl border border-navy/10 p-3 sm:grid-cols-2">
                <Input label={`الخطوة ${i + 1}`} value={st.title} onChange={(e) => setHome({ ...home, steps: home.steps.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)) })} />
                <Input label="وصفها" value={st.body} onChange={(e) => setHome({ ...home, steps: home.steps.map((x, j) => (j === i ? { ...x, body: e.target.value } : x)) })} />
              </div>
            ))}
          </Card>
        </div>
      </div>
    </>
  );
}
