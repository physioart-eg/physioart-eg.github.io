// Everything the visitor types in the analysis stays on their own device (localStorage)
// unless they explicitly choose to send a summary with a booking.
import type { Assessment } from './calc';

const K_ASSESS = 'pa-assessment';
const K_BOOKINGS = 'pa-my-bookings';
const K_INBODY = 'pa-inbody';

export const local = {
  getAssessment(): Assessment | null {
    try { const v = localStorage.getItem(K_ASSESS); return v ? JSON.parse(v) : null; } catch { return null; }
  },
  setAssessment(a: Assessment) { try { localStorage.setItem(K_ASSESS, JSON.stringify(a)); } catch { /* storage full or blocked */ } },
  getBookings(): { id: string; token: string; at: string }[] {
    try { return JSON.parse(localStorage.getItem(K_BOOKINGS) || '[]'); } catch { return []; }
  },
  addBooking(id: string, token: string) {
    const list = local.getBookings(); list.push({ id, token, at: new Date().toISOString() });
    try { localStorage.setItem(K_BOOKINGS, JSON.stringify(list)); } catch { /* ignore */ }
  },
  setBookings(list: { id: string; token: string; at: string }[]) { localStorage.setItem(K_BOOKINGS, JSON.stringify(list)); },
  getInbody<T>(): T | null { try { const v = localStorage.getItem(K_INBODY); return v ? JSON.parse(v) : null; } catch { return null; } },
  setInbody(v: unknown) { try { localStorage.setItem(K_INBODY, JSON.stringify(v)); } catch { /* ignore */ } },
  clearAll() { [K_ASSESS, K_INBODY, 'pa-visitor'].forEach((k) => localStorage.removeItem(k)); },
};
