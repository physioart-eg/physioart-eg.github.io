// Lightweight SVG charts (no chart library) tuned for the brand palette.
import { BMI_CLASSES } from '../lib/calc';
import { nf } from '../lib/format';

/** Horizontal BMI scale (15 → 45) with the WHO bands and a marker. */
export function BmiScale({ value }: { value: number }) {
  const min = 15, max = 45, W = 600;
  const x = (v: number) => ((Math.min(Math.max(v, min), max) - min) / (max - min)) * W;
  return (
    <figure aria-label={`مؤشر كتلة الجسم ${value}`}>
      <svg viewBox={`0 0 ${W} 74`} className="w-full" role="img">
        {BMI_CLASSES.map((c) => (
          <rect key={c.key} x={W - x(Math.min(c.max, max))} y={22} width={x(Math.min(c.max, max)) - x(Math.max(c.min, min))} height={16} fill={c.tone} opacity={0.85} />
        ))}
        {[18.5, 25, 30, 35, 40].map((t) => (
          <text key={t} x={W - x(t)} y={56} textAnchor="middle" fontSize="12" fill="#101B35" opacity=".6">{t}</text>
        ))}
        <g transform={`translate(${W - x(value)},0)`}>
          <line y1={14} y2={44} stroke="#091326" strokeWidth="3" />
          <circle cy={12} r={9} fill="#C8A45D" stroke="#091326" strokeWidth="2" />
        </g>
      </svg>
      <figcaption className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-navy/60">
        {BMI_CLASSES.map((c) => <span key={c.key} className="inline-flex items-center gap-1.5"><i className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: c.tone }} />{c.label}</span>)}
      </figcaption>
    </figure>
  );
}

/** Energy bars: BMR, TDEE and the suggested range. */
export function EnergyBars({ bmr, tdee, range }: { bmr: number; tdee: number; range: { min: number; max: number } | null }) {
  const top = Math.max(tdee, range?.max ?? 0) * 1.1;
  const rows = [
    { label: 'الحرق الأساسي BMR', v: bmr, color: '#24345C' },
    { label: 'الاحتياج اليومي TDEE', v: tdee, color: '#101B35' },
  ];
  return (
    <div className="space-y-4" role="img" aria-label="مقارنة الطاقة">
      {rows.map((r) => (
        <div key={r.label}>
          <div className="mb-1 flex justify-between text-sm"><span className="text-navy/70">{r.label}</span><span className="font-bold">{nf(r.v)} سعر</span></div>
          <div className="h-3 rounded-full bg-mist"><div className="h-3 rounded-full transition-all duration-700" style={{ width: `${(r.v / top) * 100}%`, background: r.color }} /></div>
        </div>
      ))}
      {range && (
        <div>
          <div className="mb-1 flex justify-between text-sm"><span className="text-navy/70">النطاق المبدئي</span><span className="font-bold text-gold-dark">{nf(range.min)} – {nf(range.max)} سعر</span></div>
          <div className="relative h-3 rounded-full bg-mist">
            <div className="absolute h-3 rounded-full bg-gold" style={{ right: `${(range.min / top) * 100}%`, width: `${((range.max - range.min) / top) * 100}%` }} />
          </div>
        </div>
      )}
    </div>
  );
}

/** Current → target weight with healthy band. */
export function WeightTrack({ current, target, band }: { current: number; target?: number; band: [number, number] }) {
  const vals = [current, target ?? current, band[0], band[1]];
  const lo = Math.min(...vals) - 5, hi = Math.max(...vals) + 5, W = 600;
  const x = (v: number) => W - ((v - lo) / (hi - lo)) * W;
  return (
    <svg viewBox={`0 0 ${W} 90`} className="w-full" role="img" aria-label="الوزن الحالي والمستهدف">
      <rect x={0} y={38} width={W} height={10} rx={5} fill="#F4F6FA" />
      <rect x={x(band[1])} y={38} width={x(band[0]) - x(band[1])} height={10} rx={5} fill="#2FA36B" opacity=".35" />
      <text x={(x(band[0]) + x(band[1])) / 2} y={70} textAnchor="middle" fontSize="12" fill="#2FA36B">نطاق BMI الطبيعي</text>
      {target != null && target !== current && (
        <line x1={x(current)} x2={x(target)} y1={43} y2={43} stroke="#C8A45D" strokeWidth="4" strokeDasharray="6 5" />
      )}
      <g><circle cx={x(current)} cy={43} r={9} fill="#101B35" /><text x={x(current)} y={24} textAnchor="middle" fontSize="13" fontWeight="700" fill="#101B35">الحالي {nf(current, 1)}</text></g>
      {target != null && <g><circle cx={x(target)} cy={43} r={9} fill="#C8A45D" stroke="#101B35" strokeWidth="2" /><text x={x(target)} y={88} textAnchor="middle" fontSize="13" fontWeight="700" fill="#A8853F">المستهدف {nf(target, 1)}</text></g>}
    </svg>
  );
}

/** Small sparkline/bars for the admin dashboard. */
export function DailyBars({ data }: { data: { d: string; v: number; a: number; b: number }[] }) {
  if (!data.length) return <p className="py-6 text-center text-sm text-navy/50">لا توجد بيانات في الفترة دي.</p>;
  const W = 600, H = 140, max = Math.max(1, ...data.map((r) => r.v));
  const bw = W / data.length;
  return (
    <svg viewBox={`0 0 ${W} ${H + 20}`} className="w-full" role="img" aria-label="الزيارات اليومية">
      {data.map((r, i) => {
        const h = (r.v / max) * H;
        return (
          <g key={r.d} transform={`translate(${W - (i + 1) * bw},0)`}>
            <rect x={bw * 0.15} y={H - h} width={bw * 0.7} height={h} rx={3} fill="#101B35" opacity=".85"><title>{`${r.d}: ${r.v} زيارة، ${r.a} تحليل، ${r.b} حجز`}</title></rect>
            {r.b > 0 && <circle cx={bw / 2} cy={H - h - 6} r={3.5} fill="#C8A45D" />}
          </g>
        );
      })}
      <line x1={0} x2={W} y1={H} y2={H} stroke="#101B35" opacity=".15" />
    </svg>
  );
}
