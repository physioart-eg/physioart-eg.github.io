import { type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes, useId } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon';

type Variant = 'gold' | 'navy' | 'ghost' | 'outline' | 'danger';
const V: Record<Variant, string> = {
  gold: 'bg-gold text-navy-deep hover:bg-gold-light shadow-gold',
  navy: 'bg-navy text-white hover:bg-navy-700',
  ghost: 'bg-transparent text-navy hover:bg-navy/5',
  outline: 'border border-navy/15 text-navy bg-white hover:border-gold hover:text-gold-dark',
  danger: 'bg-red-600 text-white hover:bg-red-700',
};
const base = 'inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 font-semibold text-[15px] transition-all duration-200 active:scale-[.98] disabled:opacity-50 disabled:pointer-events-none focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2';

export function Button({ variant = 'gold', className = '', loading, children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean }) {
  return (
    <button className={`${base} ${V[variant]} ${className}`} disabled={loading || p.disabled} {...p}>
      {loading && <Spinner size={16} />}{children}
    </button>
  );
}
export function LinkButton({ to, variant = 'gold', className = '', children }: { to: string; variant?: Variant; className?: string; children: ReactNode }) {
  return <Link to={to} className={`${base} ${V[variant]} ${className}`}>{children}</Link>;
}

export function Card({ className = '', children }: { className?: string; children: ReactNode }) {
  return <div className={`bg-white rounded-2xl shadow-card border border-navy/5 ${className}`}>{children}</div>;
}

export function Spinner({ size = 22 }: { size?: number }) {
  return <span className="inline-block animate-spin rounded-full border-2 border-current border-t-transparent" style={{ width: size, height: size }} role="status" aria-label="جاري التحميل" />;
}
export function Loading({ label = 'جاري التحميل…' }: { label?: string }) {
  return <div className="flex flex-col items-center justify-center gap-3 py-16 text-navy/60"><span className="text-gold"><Spinner size={28} /></span><span className="text-sm">{label}</span></div>;
}
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-red-800" role="alert">
      <Icon name="alert" size={28} />
      <p className="text-sm leading-7">{message}</p>
      {onRetry && <Button variant="outline" onClick={onRetry}><Icon name="refresh" size={16} />حاولي تاني</Button>}
    </div>
  );
}
export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-navy/15 bg-white/60 p-8 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-gold-50 text-gold-dark"><Icon name="info" /></span>
      <p className="font-display font-semibold text-navy">{title}</p>
      {body && <p className="max-w-md text-sm leading-7 text-navy/60">{body}</p>}
      {action}
    </div>
  );
}

export function Field({ label, error, hint, children, id }: { label: string; error?: string; hint?: string; children: ReactNode; id?: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-navy">{label}</label>
      {children}
      {hint && !error && <p className="text-xs leading-6 text-navy/50">{hint}</p>}
      {error && <p className="text-xs font-medium text-red-600" role="alert">{error}</p>}
    </div>
  );
}
const inputCls = 'w-full rounded-xl border bg-white px-4 py-3 text-[15px] text-navy placeholder:text-navy/30 outline-none transition focus:border-gold focus:ring-4 focus:ring-gold/15';
export function Input({ label, error, hint, className = '', ...p }: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; hint?: string }) {
  const id = useId();
  return <Field label={label} error={error} hint={hint} id={id}><input id={id} aria-invalid={!!error} className={`${inputCls} ${error ? 'border-red-400' : 'border-navy/15'} ${className}`} {...p} /></Field>;
}
export function Textarea({ label, error, hint, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; error?: string; hint?: string }) {
  const id = useId();
  return <Field label={label} error={error} hint={hint} id={id}><textarea id={id} className={`${inputCls} min-h-[110px] ${error ? 'border-red-400' : 'border-navy/15'}`} {...p} /></Field>;
}
export function Select({ label, error, hint, children, ...p }: SelectHTMLAttributes<HTMLSelectElement> & { label: string; error?: string; hint?: string }) {
  const id = useId();
  return <Field label={label} error={error} hint={hint} id={id}><select id={id} className={`${inputCls} ${error ? 'border-red-400' : 'border-navy/15'}`} {...p}>{children}</select></Field>;
}

/** Big tappable choice chips (radio or multi-select). */
export function Choices<T extends string>({ options, value, onChange, multi, columns = 2 }: {
  options: { value: T; label: string; hint?: string; icon?: string }[]; value: T | T[] | undefined; onChange: (v: T) => void; multi?: boolean; columns?: number;
}) {
  const isOn = (v: T) => (multi ? (value as T[] | undefined)?.includes(v) : value === v);
  return (
    <div className={`grid gap-2.5 ${columns === 3 ? 'grid-cols-2 sm:grid-cols-3' : columns === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`} role={multi ? 'group' : 'radiogroup'}>
      {options.map((o) => (
        <button type="button" key={o.value} onClick={() => onChange(o.value)} role={multi ? 'checkbox' : 'radio'} aria-checked={!!isOn(o.value)}
          className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-right transition ${isOn(o.value) ? 'border-gold bg-gold-50 ring-2 ring-gold/30' : 'border-navy/10 bg-white hover:border-gold/60'}`}>
          <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center ${multi ? 'rounded-md' : 'rounded-full'} border ${isOn(o.value) ? 'border-gold bg-gold text-navy-deep' : 'border-navy/25'}`}>
            {isOn(o.value) && <Icon name="check" size={13} strokeWidth={3} />}
          </span>
          <span>
            <span className="block text-[15px] font-semibold text-navy">{o.label}</span>
            {o.hint && <span className="mt-0.5 block text-xs leading-6 text-navy/55">{o.hint}</span>}
          </span>
        </button>
      ))}
    </div>
  );
}

export function Notice({ tone = 'gold', title, children }: { tone?: 'gold' | 'red' | 'navy'; title?: string; children: ReactNode }) {
  const t = { gold: 'border-gold/40 bg-gold-50 text-navy', red: 'border-red-200 bg-red-50 text-red-900', navy: 'border-navy/10 bg-mist text-navy' }[tone];
  return (
    <div className={`flex gap-3 rounded-2xl border p-4 text-sm leading-7 ${t}`}>
      <span className="mt-1 shrink-0 text-gold-dark"><Icon name={tone === 'red' ? 'alert' : 'info'} size={18} /></span>
      <div>{title && <p className="font-semibold">{title}</p>}{children}</div>
    </div>
  );
}

export function SectionTitle({ eyebrow, title, sub, center }: { eyebrow?: string; title: string; sub?: string; center?: boolean }) {
  return (
    <div className={`mb-8 ${center ? 'text-center mx-auto max-w-2xl' : ''}`}>
      {eyebrow && <p className="mb-2 text-xs font-bold tracking-[.2em] text-gold-dark">{eyebrow}</p>}
      <h2 className="font-display text-2xl font-bold leading-snug text-navy sm:text-3xl">{title}</h2>
      {sub && <p className="mt-3 text-[15px] leading-8 text-navy/60">{sub}</p>}
    </div>
  );
}

export function MedicalDisclaimer({ compact }: { compact?: boolean }) {
  return (
    <Notice tone="navy" title={compact ? undefined : 'تنبيه طبي'}>
      المعلومات والحسابات هنا تثقيفية وتقديرية، ولا تُعد تشخيصًا أو وصفة علاجية، ولا تغني عن الكشف والتقييم المباشر مع المختص أو الطبيب.
    </Notice>
  );
}
