import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const backendConfigured = Boolean(url && key);
export const supabase = createClient(url || 'https://invalid.local', key || 'missing', {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'pa-advisor-auth' },
});

export function friendlyError(e: unknown): string {
  const msg = (e as { message?: string })?.message || String(e);
  if (/Failed to fetch|NetworkError|network/i.test(msg)) return 'مفيش اتصال بالإنترنت أو الخادم مش متاح حاليًا. جربي تاني بعد شوية.';
  if (/too_many_requests/.test(msg)) return 'اتبعت طلبات كتير من الرقم ده النهارده. تواصلي معانا على واتساب.';
  if (/consent_required/.test(msg)) return 'لازم توافقي على سياسة الخصوصية الأول.';
  if (/Invalid login credentials/i.test(msg)) return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
  if (/violates check constraint|invalid input/i.test(msg)) return 'في بيانات غير صحيحة. راجعي الحقول وجربي تاني.';
  if (/forbidden|permission|row-level security/i.test(msg)) return 'مش مسموح بالعملية دي بالحساب الحالي.';
  return 'حصل خطأ غير متوقع. جربي تاني.';
}
