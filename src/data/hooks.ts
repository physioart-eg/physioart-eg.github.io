import { useCallback, useEffect, useState } from 'react';
import { supabase, friendlyError } from '../lib/supabase';
import type { Service, Faq, Branch, Article, SiteSettings, HomeSettings } from '../lib/types';

export interface Query<T> { data: T | null; loading: boolean; error: string | null; reload: () => void }

const cache = new Map<string, unknown>();

export function useQuery<T>(key: string, fn: () => Promise<T>): Query<T> {
  const [data, setData] = useState<T | null>((cache.get(key) as T) ?? null);
  const [loading, setLoading] = useState(!cache.has(key));
  const [error, setError] = useState<string | null>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    let alive = true;
    if (!cache.has(key)) setLoading(true);
    setError(null);
    fn().then((d) => { if (alive) { cache.set(key, d); setData(d); } })
      .catch((e) => { if (alive) setError(friendlyError(e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, n]);
  const reload = useCallback(() => { cache.delete(key); setN((x) => x + 1); }, [key]);
  return { data, loading, error, reload };
}
export const invalidate = (prefix: string) => { for (const k of [...cache.keys()]) if (k.startsWith(prefix)) cache.delete(k); };

async function unwrap<T>(p: PromiseLike<{ data: T | null; error: unknown }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw error;
  return data as T;
}

export const DEFAULT_SITE: SiteSettings = {
  clinic_name: 'Physio Art', doctor_name: 'د. يوسف المصري', doctor_title: 'أخصائي العلاج الطبيعي والتغذية العلاجية',
  doctor_signature: 'رسام الرشاقة', doctor_bio: '', doctor_photo_url: '', logo_url: '',
  whatsapp_number: '201113270387', whatsapp_display: '01113270387', gym_app_url: '', gym_app_label: 'تطبيق Women Health Gym',
};

export function useSettings() {
  return useQuery('settings', async () => {
    const rows = await unwrap(supabase.from('settings').select('key,value'));
    const map = Object.fromEntries((rows as { key: string; value: unknown }[]).map((r) => [r.key, r.value]));
    return { site: { ...DEFAULT_SITE, ...(map.site as Partial<SiteSettings>) }, home: map.home as HomeSettings | undefined };
  });
}
export const useServices = () => useQuery('services', async () =>
  unwrap(supabase.from('services').select('*').eq('visible', true).order('sort')) as Promise<Service[]>);
export const useService = (slug: string) => useQuery('service:' + slug, async () =>
  unwrap(supabase.from('services').select('*').eq('slug', slug).eq('visible', true).maybeSingle()) as Promise<Service | null>);
export const useFaqs = () => useQuery('faqs', async () =>
  unwrap(supabase.from('faqs').select('*').eq('visible', true).order('sort')) as Promise<Faq[]>);
export const useBranches = () => useQuery('branches', async () =>
  unwrap(supabase.from('branches').select('*').eq('visible', true).order('sort')) as Promise<Branch[]>);
export const useArticles = () => useQuery('articles', async () =>
  unwrap(supabase.from('articles').select('id,title,excerpt,cover_url,created_at,published,body').eq('published', true).order('created_at', { ascending: false })) as Promise<Article[]>);
export const useArticle = (id: string) => useQuery('article:' + id, async () =>
  unwrap(supabase.from('articles').select('*').eq('id', id).eq('published', true).maybeSingle()) as Promise<Article | null>);

export { unwrap };
