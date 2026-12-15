// Short looping motion graphics (SVG + CSS) that show what each service does.
const G = '#C8A45D', GL = '#E4CC94', FAT = '#F2D27A', ICE = '#7CC6F0', HEAT = '#F08A5D', W = '#FFFFFF';

const Skin = ({ y = 70 }: { y?: number }) => (
  <>
    <rect x="10" y={y} width="180" height="8" rx="4" fill="#F3C9A8" />
    <rect x="10" y={y + 8} width="180" height="54" rx="6" fill="#FFFFFF10" />
  </>
);
const Cells = ({ cls, fill = FAT }: { cls: string; fill?: string }) => (
  <g>
    {[[40, 100], [70, 110], [100, 98], [130, 110], [160, 100]].map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r="11" fill={fill} className={cls} style={{ animationDelay: `${i * 0.15}s` }} />
    ))}
  </g>
);
const Label = ({ x, y, t, c = W }: { x: number; y: number; t: string; c?: string }) => (
  <text x={x} y={y} fill={c} fontSize="11" fontWeight="700" textAnchor="middle" fontFamily="Alexandria, sans-serif">{t}</text>
);

const SCENES: Record<string, React.ReactNode> = {
  nutrition: (
    <>
      <circle cx="100" cy="72" r="52" fill={W} opacity=".95" />
      <circle cx="100" cy="72" r="40" fill="none" stroke="#E6E9F0" strokeWidth="2" />
      <path d="M100 72 L100 32 A40 40 0 0 1 140 72 Z" fill="#6FCF97" className="mg-pop" />
      <path d="M100 72 L140 72 A40 40 0 0 1 100 112 Z" fill={HEAT} className="mg-pop d1" />
      <path d="M100 72 L100 112 A40 40 0 0 1 60 72 Z" fill={FAT} className="mg-pop d2" />
      <path d="M100 72 L60 72 A40 40 0 0 1 100 32 Z" fill={ICE} className="mg-pop d3" />
      <Label x={150} y={30} t="خضار" c="#6FCF97" /><Label x={160} y={120} t="بروتين" c={HEAT} />
      <Label x={40} y={120} t="نشويات" c={FAT} /><Label x={40} y={30} t="مية" c={ICE} />
    </>
  ),
  inbody: (
    <>
      <circle cx="60" cy="28" r="12" fill={GL} />
      <rect x="44" y="44" width="32" height="56" rx="14" fill={GL} />
      <rect x="47" y="100" width="10" height="32" rx="5" fill={GL} /><rect x="63" y="100" width="10" height="32" rx="5" fill={GL} />
      <rect x="30" y="20" width="60" height="3" rx="1.5" fill={ICE} className="mg-scan" />
      {[['دهون', FAT, 0], ['عضل', HEAT, 1], ['مية', ICE, 2]].map(([t, c, i]) => (
        <g key={t as string} transform={`translate(110 ${34 + (i as number) * 32})`}>
          <rect width="70" height="12" rx="6" fill="#FFFFFF20" />
          <rect width="70" height="12" rx="6" fill={c as string} className={`mg-grow d${i}`} />
          <text x="70" y="-4" fill={W} fontSize="10" fontWeight="700" textAnchor="end" fontFamily="Alexandria">{t}</text>
        </g>
      ))}
    </>
  ),
  cryo: (
    <>
      <rect x="62" y="10" width="76" height="30" rx="10" fill={ICE} />
      <Label x={100} y={30} t="تبريد" c="#0B2A44" />
      {[75, 100, 125].map((x, i) => <text key={x} x={x} y="58" fill={W} fontSize="14" textAnchor="middle" className="mg-fall" style={{ animationDelay: `${i * 0.4}s` }}>❄</text>)}
      <Skin />
      <Cells cls="mg-freeze" />
    </>
  ),
  cavitation: (
    <>
      <rect x="80" y="8" width="40" height="22" rx="8" fill={G} />
      {[0, 1, 2].map((i) => <path key={i} d="M70 40 Q100 56 130 40" stroke={GL} strokeWidth="3" fill="none" className="mg-ripple" style={{ animationDelay: `${i * 0.5}s` }} />)}
      <Skin />
      <Cells cls="mg-jiggle" />
    </>
  ),
  rf: (
    <>
      <circle cx="100" cy="60" r="40" fill={HEAT} opacity=".5" className="mg-glow" />
      <path d="M20 70 Q45 40 70 70 T120 70 T170 70 T190 70" stroke="#F3C9A8" strokeWidth="9" fill="none" strokeLinecap="round" className="mg-tighten" />
      <Label x={100} y={120} t="شد الجلد" c={GL} />
    </>
  ),
  laser: (
    <>
      <rect x="70" y="8" width="60" height="20" rx="8" fill={G} />
      {[80, 100, 120].map((x, i) => <line key={x} x1={x} y1="28" x2={x} y2="80" stroke="#FF6B8B" strokeWidth="4" strokeLinecap="round" className="mg-beam" style={{ animationDelay: `${i * 0.25}s` }} />)}
      <Skin y={80} />
      {[[70, 112], [100, 118], [130, 112]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="9" fill={FAT} className="mg-shrink" style={{ animationDelay: `${i * 0.2}s` }} />)}
    </>
  ),
  hifu: (
    <>
      <rect x="60" y="8" width="80" height="18" rx="8" fill={G} />
      {[64, 82, 100, 118, 136].map((x) => <line key={x} x1={x} y1="26" x2="100" y2="100" stroke={GL} strokeWidth="2" className="mg-dash" />)}
      <Skin y={70} />
      <circle cx="100" cy="100" r="7" fill={HEAT} className="mg-pulse" />
      <circle cx="100" cy="100" r="7" fill="none" stroke={HEAT} strokeWidth="2" className="mg-ring" />
    </>
  ),
  cylinder: (
    <>
      <g className="mg-roll">
        {[70, 120].map((x) => (
          <g key={x} transform={`translate(${x} 60)`}>
            <g className="mg-spin">
              <circle r="20" fill={G} /><circle r="7" fill="#091326" />{[0, 120, 240].map((a) => <circle key={a} r="3.5" cx={13 * Math.cos(a * Math.PI / 180)} cy={13 * Math.sin(a * Math.PI / 180)} fill="#091326" />)}
            </g>
          </g>
        ))}
      </g>
      <path d="M10 92 Q55 80 100 92 T190 92 V130 H10 Z" fill="#F3C9A8" opacity=".85" />
    </>
  ),
  crazyfit: (
    <>
      <g className="mg-shake">
        <circle cx="100" cy="26" r="10" fill={GL} />
        <line x1="100" y1="36" x2="100" y2="78" stroke={GL} strokeWidth="7" strokeLinecap="round" />
        <line x1="100" y1="48" x2="78" y2="66" stroke={GL} strokeWidth="6" strokeLinecap="round" /><line x1="100" y1="48" x2="122" y2="66" stroke={GL} strokeWidth="6" strokeLinecap="round" />
        <line x1="100" y1="78" x2="88" y2="104" stroke={GL} strokeWidth="6" strokeLinecap="round" /><line x1="100" y1="78" x2="112" y2="104" stroke={GL} strokeWidth="6" strokeLinecap="round" />
        <rect x="56" y="104" width="88" height="12" rx="6" fill={G} />
      </g>
      {[[44, 110], [156, 110]].map(([x, y], i) => <text key={i} x={x} y={y} fill={GL} fontSize="16" textAnchor="middle" className="mg-blink" style={{ animationDelay: `${i * 0.2}s` }}>≋</text>)}
    </>
  ),
  radium: (
    <>
      <path d="M100 12 L106 32 L126 38 L106 44 L100 64 L94 44 L74 38 L94 32 Z" fill={G} className="mg-pulse" />
      <path d="M20 92 Q45 62 70 92 T120 92 T170 92 T190 92" stroke="#F3C9A8" strokeWidth="9" fill="none" strokeLinecap="round" className="mg-tighten" />
      <Label x={100} y={132} t="شد الترهلات" c={GL} />
    </>
  ),
  meso: (
    <>
      {[80, 100, 120].map((x, i) => <circle key={x} cx={x} cy="30" r="6" fill={ICE} className="mg-drop" style={{ animationDelay: `${i * 0.35}s` }} />)}
      <Skin />
      <Label x={100} y={110} t="بعد الكشف بس" c={GL} />
    </>
  ),
  mounjaro: (
    <>
      <path d="M100 10 L140 24 V56 C140 82 122 100 100 110 C78 100 60 82 60 56 V24 Z" fill={G} className="mg-pulse" />
      <path d="M82 58 L96 72 L120 46" stroke="#091326" strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round" className="mg-draw" />
      <Label x={100} y={136} t="بروشتة دكتور بس" c={GL} />
    </>
  ),
  gym: (
    <>
      <circle cx="100" cy="30" r="11" fill={GL} />
      <line x1="100" y1="42" x2="100" y2="92" stroke={GL} strokeWidth="8" strokeLinecap="round" />
      <line x1="100" y1="92" x2="86" y2="128" stroke={GL} strokeWidth="7" strokeLinecap="round" /><line x1="100" y1="92" x2="114" y2="128" stroke={GL} strokeWidth="7" strokeLinecap="round" />
      <g className="mg-lift">
        <line x1="100" y1="54" x2="62" y2="44" stroke={GL} strokeWidth="6" strokeLinecap="round" /><line x1="100" y1="54" x2="138" y2="44" stroke={GL} strokeWidth="6" strokeLinecap="round" />
        <rect x="48" y="32" width="10" height="24" rx="3" fill={G} /><rect x="142" y="32" width="10" height="24" rx="3" fill={G} />
      </g>
      <text x="160" y="110" fontSize="18" className="mg-pulse">❤️</text>
    </>
  ),
};

export default function Motion({ id, className = '' }: { id: string; className?: string }) {
  return (
    <svg viewBox="0 0 200 140" className={`mg ${className}`} role="img" aria-hidden="true">
      {SCENES[id]}
    </svg>
  );
}
