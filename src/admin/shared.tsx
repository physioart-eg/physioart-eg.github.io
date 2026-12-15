import { useState } from 'react';
import { supabase, friendlyError } from '../lib/supabase';
import { invalidate } from '../data/hooks';
import Icon from '../components/Icon';
import { Spinner } from '../components/ui';

export async function uploadMedia(file: File, folder: string): Promise<string> {
  const okTypes = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm'];
  if (!okTypes.includes(file.type)) throw new Error('نوع الملف غير مدعوم (JPG, PNG, WEBP, MP4, WEBM)');
  if (file.size > 50 * 1024 * 1024) throw new Error('حجم الملف أكبر من 50 ميجا');
  const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin';
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from('media').upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return supabase.storage.from('media').getPublicUrl(path).data.publicUrl;
}

export function UploadButton({ folder, accept = 'image/*', onDone, label = 'رفع ملف' }: { folder: string; accept?: string; onDone: (url: string, type: 'image' | 'video') => void; label?: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-col gap-1">
      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-navy/15 bg-white px-4 py-2.5 text-sm font-semibold hover:border-gold">
        {busy ? <Spinner size={16} /> : <Icon name="upload" size={16} />}{label}
        <input type="file" accept={accept} className="hidden" disabled={busy} onChange={async (e) => {
          const f = e.target.files?.[0]; e.target.value = '';
          if (!f) return;
          setBusy(true); setErr(null);
          try { onDone(await uploadMedia(f, folder), f.type.startsWith('video') ? 'video' : 'image'); }
          catch (x) { setErr((x as Error).message?.includes('نوع') || (x as Error).message?.includes('حجم') ? (x as Error).message : friendlyError(x)); }
          finally { setBusy(false); }
        }} />
      </label>
      {err && <span className="text-xs text-red-600">{err}</span>}
    </span>
  );
}

/** Wrap a mutation with busy/error state and cache invalidation. */
export function useMutation() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  async function run(fn: () => PromiseLike<{ error: unknown }>, opts: { invalidate?: string[]; success?: string } = {}) {
    setBusy(true); setError(null); setOk(null);
    try {
      const { error } = await fn();
      if (error) throw error;
      opts.invalidate?.forEach(invalidate);
      if (opts.success) { setOk(opts.success); setTimeout(() => setOk(null), 2500); }
      return true;
    } catch (e) { setError(friendlyError(e)); return false; }
    finally { setBusy(false); }
  }
  return { busy, error, ok, run, setError };
}

export function Toolbar({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h1 className="font-display text-2xl font-bold">{title}</h1><div className="flex flex-wrap gap-2">{children}</div></div>;
}
export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={`relative h-6 w-11 rounded-full transition ${checked ? 'bg-gold' : 'bg-navy/20'}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'right-0.5' : 'right-[22px]'}`} />
      </button>{label}
    </label>
  );
}
export function Status({ error, ok }: { error: string | null; ok: string | null }) {
  if (error) return <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700" role="alert">{error}</p>;
  if (ok) return <p className="rounded-xl bg-emerald-50 px-4 py-2 text-sm text-emerald-700" role="status">{ok}</p>;
  return null;
}
export const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);
