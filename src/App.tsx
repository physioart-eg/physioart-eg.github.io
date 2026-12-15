import { useEffect, useState } from 'react';
import Motion from './Motion';
import { SERVICES, BRANCHES, waLink, type Service } from './services';
import { bmi, classifyBmi, healthyWeightBand } from './lib/calc';

const asset = (p: string) => import.meta.env.BASE_URL + p;
const toNum = (s: string) => Number(s.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[٫,]/g, '.'));

function WaIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.2.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.4-.3Z" />
    </svg>
  );
}

function WaButton({ text, label, big = false }: { text: string; label: string; big?: boolean }) {
  return (
    <a href={waLink(text)} target="_blank" rel="noopener"
      className={`flex items-center justify-center gap-2 rounded-2xl bg-[#25D366] text-white font-display font-bold shadow-lg active:scale-95 transition ${big ? 'py-5 text-xl' : 'py-3.5 text-base'}`}>
      <WaIcon className={big ? 'w-8 h-8' : 'w-6 h-6'} /> {label}
    </a>
  );
}

const Step = ({ n, title }: { n: number; title: string }) => (
  <h2 className="flex items-center gap-3 font-display text-2xl font-bold text-navy mb-4">
    <span className="grid place-items-center w-10 h-10 rounded-full bg-gold text-navy-deep text-xl">{n}</span>{title}
  </h2>
);

/* ---------------- ① quick check ---------------- */
function Gauge({ value, color }: { value: number; color: string }) {
  // 15 → 45 BMI mapped onto a half circle
  const t = Math.min(1, Math.max(0, (value - 15) / 30));
  const [deg, setDeg] = useState(-90);
  useEffect(() => { const id = requestAnimationFrame(() => setDeg(-90 + t * 180)); return () => cancelAnimationFrame(id); }, [t]);
  const arc = (a0: number, a1: number, c: string) => {
    const p = (a: number) => [100 + 80 * Math.cos(Math.PI * (1 - a)), 100 - 80 * Math.sin(Math.PI * (1 - a))];
    const [x0, y0] = p(a0), [x1, y1] = p(a1);
    return <path d={`M${x0} ${y0} A80 80 0 0 1 ${x1} ${y1}`} stroke={c} strokeWidth="18" fill="none" />;
  };
  const f = (b: number) => (b - 15) / 30;
  return (
    <svg viewBox="0 0 200 112" className="w-full max-w-[260px] mx-auto" aria-hidden="true">
      {arc(0, f(18.5), '#5B8DEF')}{arc(f(18.5), f(25), '#2FA36B')}{arc(f(25), f(30), '#E0A43A')}{arc(f(30), f(35), '#E07B3A')}{arc(f(35), 1, '#D9534F')}
      <g style={{ transform: `rotate(${deg}deg)`, transformOrigin: '100px 100px', transition: 'transform 1.2s cubic-bezier(.3,1.4,.5,1)' }}>
        <line x1="100" y1="100" x2="100" y2="34" stroke="#101B35" strokeWidth="5" strokeLinecap="round" />
      </g>
      <circle cx="100" cy="100" r="9" fill={color} stroke="#101B35" strokeWidth="3" />
    </svg>
  );
}

function QuickCheck() {
  const [w, setW] = useState(''); const [h, setH] = useState(''); const [a, setA] = useState('');
  const [risk, setRisk] = useState<null | boolean>(null);
  const W = toNum(w), H = toNum(h), A = toNum(a);
  const ok = W >= 30 && W <= 250 && H >= 120 && H <= 220 && A >= 10 && A <= 100;
  const filled = w && h && a;

  const field = (icon: string, label: string, unit: string, v: string, set: (s: string) => void) => (
    <label className="flex-1 bg-white rounded-2xl p-3 text-center shadow-card">
      <div className="text-3xl" aria-hidden="true">{icon}</div>
      <div className="text-sm text-navy/70 mt-1">{label}</div>
      <input value={v} onChange={(e) => set(e.target.value)} inputMode="decimal" placeholder="—" aria-label={label}
        className="w-full text-center font-display text-3xl font-bold text-navy bg-transparent outline-none py-1 placeholder:text-navy/20" />
      <div className="text-xs text-navy/50">{unit}</div>
    </label>
  );

  let result: React.ReactNode = null;
  if (filled && !ok) {
    result = <p className="text-center text-[#B23A48] font-bold">اتأكدي من الأرقام 🙏</p>;
  } else if (ok && risk === null) {
    result = <p className="text-center text-navy/70">جاوبي السؤال اللي فوق ☝️ وتظهر النتيجة</p>;
  } else if (ok && (risk || A < 18 || A > 65)) {
    result = (
      <div className="fade bg-white rounded-3xl p-5 text-center shadow-card">
        <div className="text-5xl">💛</div>
        <p className="font-display text-xl font-bold mt-2">سلامتك أهم</p>
        <p className="text-navy/80 mt-1 mb-4">حالتك محتاجة كشف الأول قبل أي أرقام أو خطة</p>
        <WaButton text="أهلاً د. يوسف، عايزة أحجز كشف" label="احجزي كشف" />
      </div>
    );
  } else if (ok) {
    const b = bmi(W, H); const c = classifyBmi(b); const [lo, hi] = healthyWeightBand(H);
    const extra = Math.round(W - hi), less = Math.round(lo - W);
    const line = c.key === 'underweight' ? `وزنك أقل من الطبيعي بحوالي ${less} كيلو — محتاجين نطمن عليكي`
      : c.key === 'normal' ? 'وزنك في الطبيعي 👏 لو عايزة تظبطي القوام، الـ InBody هيوريكي التفاصيل'
      : `عندك زيادة حوالي ${extra} كيلو — نقدر نبدأ صح مع بعض 💪`;
    result = (
      <div className="fade bg-white rounded-3xl p-5 text-center shadow-card">
        <Gauge value={b} color={c.tone} />
        <p className="font-display text-2xl font-bold mt-1" style={{ color: c.tone }}>{c.label}</p>
        <p className="text-lg text-navy mt-2 mb-4 leading-relaxed">{line}</p>
        <WaButton text="أهلاً د. يوسف، عايزة أحجز كشف وأبدأ" label="احجزي وابدئي" />
        <p className="text-xs text-navy/50 mt-3">حساب تقريبي (BMI) — الكشف بيحدد الحقيقة</p>
      </div>
    );
  }

  return (
    <section id="check" className="px-4 py-8 max-w-xl mx-auto">
      <Step n={1} title="احسبي في 10 ثواني" />
      <div className="flex gap-3">
        {field('⚖️', 'الوزن', 'كيلو', w, setW)}
        {field('📏', 'الطول', 'سم', h, setH)}
        {field('🎂', 'السن', 'سنة', a, setA)}
      </div>
      <div className="mt-4 bg-white rounded-2xl p-4 shadow-card">
        <p className="font-bold text-center mb-3">حامل أو مرضعة أو عندك مرض مزمن؟</p>
        <div className="flex gap-3">
          {([[false, 'لأ'], [true, 'آه']] as const).map(([v, t]) => (
            <button key={t} onClick={() => setRisk(v)} aria-pressed={risk === v}
              className={`flex-1 rounded-xl py-3 font-display text-lg font-bold border-2 transition ${risk === v ? 'bg-navy text-white border-navy' : 'border-navy/15 text-navy'}`}>{t}</button>
          ))}
        </div>
      </div>
      <div className="mt-5" aria-live="polite">{result}</div>
    </section>
  );
}

/* ---------------- ② services ---------------- */
function Sheet({ s, onClose }: { s: Service; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', k); document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="fade absolute inset-0 bg-navy-deep/70" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={s.name}
        className="sheet relative w-full sm:max-w-md bg-mist rounded-t-3xl sm:rounded-3xl overflow-hidden max-h-[92vh] overflow-y-auto">
        <div className="relative bg-gradient-to-b from-navy-deep to-navy aspect-[200/140]">
          <Motion id={s.id} />
          <button onClick={onClose} aria-label="إغلاق" className="absolute top-3 left-3 w-10 h-10 rounded-full bg-white/15 text-white text-2xl leading-none">×</button>
        </div>
        <div className="p-5">
          <h3 className="font-display text-2xl font-bold">{s.name} <span className="text-base text-gold-dark font-normal">{s.tag}</span></h3>
          <ul className="mt-4 space-y-3 text-lg">
            <li className="flex gap-3"><span className="text-2xl">✅</span><span>{s.does}</span></li>
            <li className="flex gap-3"><span className="text-2xl">👤</span><span>{s.forWho}</span></li>
            <li className="flex gap-3"><span className="text-2xl">⚠️</span><span className="font-bold">{s.caution}</span></li>
          </ul>
          {s.photo && (
            <figure className="mt-4 flex items-center gap-3 bg-white rounded-2xl p-2">
              <img src={asset(s.photo)} alt={`${s.name} في العيادة`} className="w-20 h-20 rounded-xl object-cover" loading="lazy" />
              <figcaption className="text-sm text-navy/70">📍 من عيادتنا</figcaption>
            </figure>
          )}
          <div className="mt-5"><WaButton text={`أهلاً د. يوسف، عايزة أسأل عن ${s.name}`} label="احجزي على واتساب" /></div>
        </div>
      </div>
    </div>
  );
}

function ServicesGrid() {
  const [open, setOpen] = useState<Service | null>(null);
  return (
    <section id="services" className="px-4 py-8 max-w-3xl mx-auto">
      <Step n={2} title="دوسي على الخدمة تفهميها" />
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {SERVICES.map((s) => (
          <button key={s.id} onClick={() => setOpen(s)}
            className="text-right bg-white rounded-2xl overflow-hidden shadow-card active:scale-95 transition">
            <div className="bg-gradient-to-b from-navy-deep to-navy aspect-[200/140]"><Motion id={s.id} /></div>
            <div className="p-3">
              <div className="font-display font-bold text-lg leading-tight">{s.name}</div>
              <div className="text-sm text-navy/60">{s.tag}</div>
            </div>
          </button>
        ))}
      </div>
      {open && <Sheet s={open} onClose={() => setOpen(null)} />}
    </section>
  );
}

/* ---------------- ③ book ---------------- */
function Book() {
  return (
    <section id="book" className="px-4 py-8 max-w-xl mx-auto">
      <Step n={3} title="احجزي بضغطة" />
      <WaButton big text="أهلاً د. يوسف، عايزة أحجز كشف" label="احجزي على واتساب" />
      <div className="mt-5 space-y-3">
        {BRANCHES.map((b) => (
          <details key={b.name} className="bg-white rounded-2xl p-4 shadow-card">
            <summary className="cursor-pointer flex items-center justify-between gap-2">
              <span className="font-display font-bold text-lg">📍 {b.name}</span>
              <span className="text-sm text-navy/60">{b.when}</span>
            </summary>
            <p className="text-sm text-navy/80 mt-2 leading-relaxed">{b.address}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export default function App() {
  return (
    <div dir="rtl" className="min-h-screen pb-24">
      <header className="bg-gradient-to-b from-navy-deep to-navy text-white px-4 pt-5 pb-10 rounded-b-[2.5rem]">
        <div className="max-w-xl mx-auto">
          <div className="flex items-center gap-2">
            <img src={asset('brand/emblem.png')} alt="" className="w-10 h-10 object-contain" />
            <span className="font-display font-bold text-gold">Physio Art</span>
          </div>
          <div className="flex items-center gap-4 mt-6">
            <img src={asset('brand/dr-youssef.jpg')} alt="د. يوسف المصري" className="w-24 h-24 rounded-full object-cover border-4 border-gold shrink-0" />
            <div>
              <h1 className="font-display text-3xl font-bold leading-tight">اعرفي جسمك<br /><span className="text-gold">محتاج إيه</span></h1>
              <p className="text-white/70 mt-1">مع د. يوسف المصري — رسام الرشاقة</p>
            </div>
          </div>
          <nav className="grid grid-cols-3 gap-2 mt-7 text-center">
            {[['#check', '①', 'احسبي'], ['#services', '②', 'افهمي'], ['#book', '③', 'احجزي']].map(([href, n, t]) => (
              <a key={href} href={href} className="bg-white/10 rounded-2xl py-3 font-display font-bold">
                <span className="block text-gold text-xl">{n}</span>{t}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <QuickCheck />
      <ServicesGrid />
      <Book />

      <footer className="px-4 py-6 text-center text-xs text-navy/50 max-w-xl mx-auto leading-relaxed">
        المعلومات هنا للتوعية ومش بديل عن الكشف، والنتايج بتختلف من حد للتاني.<br />
        مش بنحفظ ولا بنبعت أي رقم بتكتبيه هنا.<br />© Physio Art
      </footer>

      <a href={waLink('أهلاً د. يوسف')} target="_blank" rel="noopener" aria-label="واتساب"
        className="fixed bottom-4 left-4 z-40 w-14 h-14 rounded-full bg-[#25D366] text-white grid place-items-center shadow-xl">
        <WaIcon className="w-8 h-8" />
      </a>
    </div>
  );
}
