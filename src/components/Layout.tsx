import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import Icon from './Icon';
import { useSettings, DEFAULT_SITE } from '../data/hooks';
import { track } from '../lib/analytics';
import { openWhatsApp } from '../lib/whatsapp';

export const asset = (p: string) => `${import.meta.env.BASE_URL}${p}`;

export function Brand({ light }: { light?: boolean }) {
  const { data } = useSettings();
  const s = data?.site ?? DEFAULT_SITE;
  return (
    <Link to="/" className="flex items-center gap-3" aria-label="الرئيسية">
      <img src={s.logo_url || asset('brand/emblem.png')} alt="شعار Physio Art" className="h-11 w-11 rounded-full object-cover ring-2 ring-gold/70" />
      <span className="leading-tight">
        <span className={`block font-display text-[17px] font-bold tracking-wide ${light ? 'text-white' : 'text-navy'}`}>{s.clinic_name}</span>
        <span className={`block text-[11.5px] ${light ? 'text-gold-light' : 'text-gold-dark'}`}>{s.doctor_name} · {s.doctor_signature}</span>
      </span>
    </Link>
  );
}

const NAV = [
  { to: '/', label: 'الرئيسية', end: true },
  { to: '/analyze', label: 'تحليل الجسم' },
  { to: '/services', label: 'الخدمات' },
  { to: '/faq', label: 'الأسئلة الشائعة' },
  { to: '/articles', label: 'نصائح' },
];

export default function Layout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const { data } = useSettings();
  const s = data?.site ?? DEFAULT_SITE;

  useEffect(() => { setOpen(false); window.scrollTo({ top: 0 }); track('page_view', loc.pathname); }, [loc.pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-mist font-body text-navy">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:right-2 focus:z-50 focus:rounded-lg focus:bg-gold focus:px-3 focus:py-2">تخطي للمحتوى</a>
      <header className="sticky top-0 z-40 border-b border-white/5 bg-navy-deep/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Brand light />
          <nav className="hidden items-center gap-1 md:flex" aria-label="القائمة الرئيسية">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end}
                className={({ isActive }) => `rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'text-gold' : 'text-white/80 hover:text-white'}`}>{n.label}</NavLink>
            ))}
            <Link to="/booking" className="mr-2 rounded-xl bg-gold px-4 py-2 text-sm font-bold text-navy-deep hover:bg-gold-light">احجزي استشارة</Link>
          </nav>
          <button className="grid h-11 w-11 place-items-center rounded-xl text-white md:hidden" onClick={() => setOpen((o) => !o)} aria-label={open ? 'إغلاق القائمة' : 'فتح القائمة'} aria-expanded={open}>
            <Icon name={open ? 'x' : 'menu'} size={24} />
          </button>
        </div>
        {open && (
          <nav className="border-t border-white/10 px-4 pb-4 md:hidden" aria-label="القائمة">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `block rounded-lg px-3 py-3 text-[15px] ${isActive ? 'bg-white/5 text-gold' : 'text-white/85'}`}>{n.label}</NavLink>
            ))}
            <Link to="/booking" className="mt-2 block rounded-xl bg-gold px-4 py-3 text-center font-bold text-navy-deep">احجزي استشارة</Link>
          </nav>
        )}
      </header>

      <main id="main" className="flex-1">{children}</main>

      <footer className="mt-16 bg-navy-deep text-white/70">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-3">
          <div className="space-y-3">
            <Brand light />
            <p className="text-sm leading-7">{s.doctor_title}</p>
          </div>
          <div>
            <p className="mb-3 font-display font-semibold text-white">روابط</p>
            <ul className="space-y-2 text-sm">
              <li><Link className="hover:text-gold" to="/analyze">ابدئي تحليل جسمك</Link></li>
              <li><Link className="hover:text-gold" to="/services">موسوعة الخدمات</Link></li>
              <li><Link className="hover:text-gold" to="/booking">الحجز والفروع</Link></li>
              <li><Link className="hover:text-gold" to="/my-data">بياناتي وحذفها</Link></li>
            </ul>
          </div>
          <div>
            <p className="mb-3 font-display font-semibold text-white">قانوني</p>
            <ul className="space-y-2 text-sm">
              <li><Link className="hover:text-gold" to="/privacy">سياسة الخصوصية</Link></li>
              <li><Link className="hover:text-gold" to="/terms">شروط الاستخدام</Link></li>
              <li><Link className="hover:text-gold" to="/disclaimer">التنبيه الطبي</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-white/40">© {new Date().getFullYear()} {s.clinic_name} — المحتوى تثقيفي ولا يغني عن الاستشارة الطبية.</div>
      </footer>

      <button onClick={() => openWhatsApp(s.whatsapp_number, `أهلاً ${s.clinic_name}، عايزة أستفسر عن خدمات التخسيس.`)}
        className="fixed bottom-5 left-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-105" aria-label="تواصل عبر واتساب">
        <Icon name="whatsapp" size={28} />
      </button>
    </div>
  );
}

export function PageHero({ eyebrow, title, sub, children }: { eyebrow?: string; title: string; sub?: string; children?: ReactNode }) {
  return (
    <section className="relative overflow-hidden bg-navy text-white">
      <div className="pointer-events-none absolute inset-0 opacity-40" style={{ background: 'radial-gradient(600px 300px at 15% 0%, rgba(200,164,93,.35), transparent 60%)' }} />
      <div className="relative mx-auto max-w-6xl px-4 py-12 sm:py-16">
        {eyebrow && <p className="mb-3 text-xs font-bold tracking-[.2em] text-gold">{eyebrow}</p>}
        <h1 className="font-display text-3xl font-bold leading-tight sm:text-4xl">{title}</h1>
        {sub && <p className="mt-4 max-w-2xl text-[15px] leading-8 text-white/75">{sub}</p>}
        {children}
      </div>
    </section>
  );
}
