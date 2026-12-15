import { useEffect, useState } from 'react';
import { NavLink, Route, Routes, Navigate, Link } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { supabase, friendlyError, backendConfigured } from '../lib/supabase';
import Icon from '../components/Icon';
import { Brand } from '../components/Layout';
import { Button, Card, ErrorState, Input, Loading } from '../components/ui';
import Overview from './Overview';
import BookingsAdmin from './BookingsAdmin';
import ServicesAdmin from './ServicesAdmin';
import { FaqAdmin, BranchesAdmin, ArticlesAdmin } from './SimpleAdmins';
import ContentAdmin from './ContentAdmin';
import AnalyticsAdmin from './AnalyticsAdmin';

// Set by main.tsx when Supabase reports a password-recovery link was opened.
export const recoveryState = { active: false };

export default function AdminApp() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [recovery, setRecovery] = useState(recoveryState.active);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((e, s) => { setSession(s); if (e === 'PASSWORD_RECOVERY') setRecovery(true); });
    return () => sub.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!session) { setIsAdmin(null); return; }
    supabase.rpc('is_admin').then(({ data, error }) => setIsAdmin(!error && data === true));
  }, [session]);

  if (!backendConfigured) return <Shell><ErrorState message="الخادم غير مُعد. راجع ملف README لإعداد متغيرات Supabase." /></Shell>;
  if (session === undefined) return <Shell><Loading /></Shell>;
  if (!session) return <Shell><Login /></Shell>;
  if (recovery) return <Shell><NewPassword onDone={() => { recoveryState.active = false; setRecovery(false); }} /></Shell>;
  if (isAdmin === null) return <Shell><Loading label="جاري التحقق من الصلاحيات…" /></Shell>;
  if (!isAdmin) return (
    <Shell>
      <Card className="mx-auto max-w-md p-6 text-center">
        <p className="font-display text-lg font-bold">الحساب ده مش عنده صلاحية إدارة</p>
        <p className="mt-2 text-sm text-navy/60">{session.user.email}</p>
        <Button className="mt-4" variant="outline" onClick={() => supabase.auth.signOut()}>تسجيل خروج</Button>
      </Card>
    </Shell>
  );

  const tabs = [
    { to: '', label: 'نظرة عامة', icon: 'home', end: true },
    { to: 'bookings', label: 'الحجوزات', icon: 'calendar' },
    { to: 'services', label: 'الخدمات', icon: 'list' },
    { to: 'faq', label: 'الأسئلة', icon: 'help' },
    { to: 'branches', label: 'الفروع', icon: 'building' },
    { to: 'content', label: 'المحتوى', icon: 'edit' },
    { to: 'articles', label: 'المقالات', icon: 'file' },
    { to: 'analytics', label: 'التحليلات', icon: 'chart' },
  ];
  return (
    <div className="min-h-screen bg-mist font-body text-navy">
      <header className="sticky top-0 z-30 bg-navy-deep">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <Brand light />
          <div className="flex items-center gap-3 text-sm text-white/70">
            <Link to="/" className="hidden hover:text-gold sm:inline">عرض الموقع</Link>
            <button onClick={() => supabase.auth.signOut()} className="flex items-center gap-1 hover:text-gold"><Icon name="logout" size={18} />خروج</button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-3 pb-2" aria-label="أقسام لوحة التحكم">
          {tabs.map((t) => (
            <NavLink key={t.to} to={`/admin/${t.to}`} end={t.end}
              className={({ isActive }) => `flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-sm ${isActive ? 'bg-gold text-navy-deep font-bold' : 'text-white/75 hover:bg-white/5'}`}>
              <Icon name={t.icon} size={16} />{t.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">
        <Routes>
          <Route index element={<Overview />} />
          <Route path="bookings" element={<BookingsAdmin />} />
          <Route path="services" element={<ServicesAdmin />} />
          <Route path="faq" element={<FaqAdmin />} />
          <Route path="branches" element={<BranchesAdmin />} />
          <Route path="content" element={<ContentAdmin />} />
          <Route path="articles" element={<ArticlesAdmin />} />
          <Route path="analytics" element={<AnalyticsAdmin />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </main>
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-navy-deep px-4 py-10 font-body">
      <div className="mx-auto mb-8 flex max-w-md justify-center"><Brand light /></div>
      {children}
    </div>
  );
}

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(null); setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) setErr(friendlyError(error));
    setBusy(false);
  }
  async function reset() {
    setErr(null); setInfo(null);
    if (!email.includes('@')) { setErr('اكتب البريد الإلكتروني الأول'); return; }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin + window.location.pathname });
    if (error) setErr(friendlyError(error)); else setInfo('لو البريد مسجل، هيوصلك رابط إعادة تعيين كلمة المرور.');
  }
  return (
    <Card className="mx-auto max-w-md p-6 sm:p-8">
      <h1 className="font-display text-xl font-bold">دخول لوحة التحكم</h1>
      <p className="mt-1 text-sm text-navy/60">للإدارة فقط.</p>
      <form className="mt-6 space-y-4" onSubmit={submit}>
        <Input label="البريد الإلكتروني" type="email" dir="ltr" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Input label="كلمة المرور" type="password" dir="ltr" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {err && <p className="text-sm text-red-600" role="alert">{err}</p>}
        {info && <p className="text-sm text-emerald-700">{info}</p>}
        <Button type="submit" loading={busy} className="w-full"><Icon name="lock" size={18} />دخول</Button>
        <button type="button" onClick={reset} className="w-full text-center text-sm text-navy/50 hover:text-gold-dark">نسيت كلمة المرور؟</button>
      </form>
    </Card>
  );
}

function NewPassword({ onDone }: { onDone: () => void }) {
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(null);
    if (pw.length < 10) { setErr('كلمة المرور لازم تكون 10 حروف على الأقل'); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) setErr(friendlyError(error)); else onDone();
  }
  return (
    <Card className="mx-auto max-w-md p-6 sm:p-8">
      <h1 className="font-display text-xl font-bold">تعيين كلمة مرور جديدة</h1>
      <form className="mt-6 space-y-4" onSubmit={submit}>
        <Input label="كلمة المرور الجديدة" type="password" dir="ltr" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
        {err && <p className="text-sm text-red-600">{err}</p>}
        <Button type="submit" loading={busy} className="w-full">حفظ</Button>
      </form>
    </Card>
  );
}
