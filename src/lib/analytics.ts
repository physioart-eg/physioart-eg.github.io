import { supabase, backendConfigured } from './supabase';

type EventType = 'page_view' | 'analysis_completed' | 'service_view' | 'booking_submitted' | 'whatsapp_click' | 'recommendation_shown';

function visitorId(): string {
  try {
    let v = localStorage.getItem('pa-visitor');
    if (!v || !/^[a-z0-9]{8,40}$/.test(v)) {
      v = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => (b % 36).toString(36)).join('');
      localStorage.setItem('pa-visitor', v);
    }
    return v;
  } catch { return 'anonymous0'; }
}

function referrer(): string | null {
  try {
    const p = new URLSearchParams(window.location.search);
    const utm = p.get('utm_source') || p.get('src');
    if (utm) return utm.slice(0, 60);
    if (!document.referrer) return null;
    const h = new URL(document.referrer).hostname;
    return h === window.location.hostname ? null : h;
  } catch { return null; }
}
const firstRef = referrer();

/** Anonymous analytics: event type + path only. Never sends personal or health data. */
export function track(type: EventType, path?: string) {
  if (!backendConfigured) return;
  if (location.hash.startsWith('#/admin')) return; // don't count admin usage
  supabase.rpc('track_event', { p_type: type, p_path: path ?? null, p_ref: type === 'page_view' ? firstRef : null, p_visitor: visitorId() })
    .then(() => undefined, () => undefined);
}
