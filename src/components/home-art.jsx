// முகப்பு தலைப்பு அலங்காரங்கள் (விளக்கு, ராசி வளையம், சின்னம்) — inline SVG. சேவை ஓடுகளின் படங்கள் `public/home/<key>.webp` (realistic render, 2026-12-03).

const Defs = ({ id }) => (
  <defs>
    <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#ffe08a" /><stop offset="0.5" stopColor="#f2b331" /><stop offset="1" stopColor="#c7820a" />
    </linearGradient>
    <radialGradient id={`${id}-sun`} cx="40%" cy="35%" r="70%">
      <stop offset="0" stopColor="#ffe9a8" /><stop offset="0.45" stopColor="#f9b53a" /><stop offset="1" stopColor="#e06c12" />
    </radialGradient>
    <linearGradient id={`${id}-leaf`} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#8fd17a" /><stop offset="1" stopColor="#2e8b3d" />
    </linearGradient>
    <linearGradient id={`${id}-skin`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#ffe3c9" /><stop offset="1" stopColor="#f4c39a" />
    </linearGradient>
    <linearGradient id={`${id}-cloth`} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#ffd9b3" /><stop offset="1" stopColor="#f0a35a" />
    </linearGradient>
    <linearGradient id={`${id}-flame`} x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stopColor="#ff8a1f" /><stop offset="0.6" stopColor="#ffc43d" /><stop offset="1" stopColor="#fff2b0" />
    </linearGradient>
  </defs>
);

// இலைக் கொத்து (இரு பக்கங்களிலும் பயன்படும்)
const Leaves = ({ id, x, y, flip = false }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`} fill={`url(#${id}-leaf)`}>
    <path d="M0 0 C -14 -4, -22 -16, -20 -30 C -8 -26, 0 -14, 0 0 Z" />
    <path d="M0 0 C -16 2, -28 -4, -34 -16 C -20 -16, -8 -10, 0 0 Z" opacity="0.9" />
    <path d="M0 0 C -4 -14, -2 -26, 6 -36 C 10 -24, 8 -12, 0 0 Z" opacity="0.85" />
  </g>
);

// 1) 12 ராசி பலன் — ராசிச் சக்கரம், நடுவில் சூரியன்
export function LampDeco(props) {
  const id = "lp";
  return (
    <svg viewBox="0 0 120 150" aria-hidden="true" {...props}>
      <Defs id={id} />
      <Leaves id={id} x={28} y={118} /><Leaves id={id} x={48} y={126} />
      {/* விளக்கு */}
      <ellipse cx="78" cy="128" rx="22" ry="6" fill={`url(#${id}-gold)`} stroke="#b7700a" strokeWidth="1" />
      <rect x="74" y="92" width="8" height="36" rx="3" fill={`url(#${id}-gold)`} stroke="#b7700a" strokeWidth="0.8" />
      <ellipse cx="78" cy="92" rx="8" ry="3" fill="#f2b331" />
      <path d="M52 78 h52 l-6 12 h-40 z" fill={`url(#${id}-gold)`} stroke="#b7700a" strokeWidth="1" />
      <ellipse cx="78" cy="78" rx="26" ry="5" fill="#ffe08a" stroke="#b7700a" strokeWidth="1" />
      <rect x="75" y="54" width="6" height="20" rx="3" fill={`url(#${id}-gold)`} />
      <path d="M62 54 h32 l-4 8 h-24 z" fill={`url(#${id}-gold)`} stroke="#b7700a" strokeWidth="0.8" />
      {[[56, 74], [78, 72], [100, 74], [66, 50], [90, 50], [78, 36]].map(([x, y], i) => (
        <path key={i} d={`M${x} ${y} c -5 -6, -4 -12, 0 -17 c 4 5, 5 11, 0 17 z`} fill={`url(#${id}-flame)`} />
      ))}
      <path d="M78 36 v-10" stroke="#f2b331" strokeWidth="3" strokeLinecap="round" />
      {/* மல்லிகை */}
      {[[20, 138], [38, 144], [104, 140]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          {Array.from({ length: 5 }, (_, k) => <ellipse key={k} cx="0" cy="-5" rx="2.6" ry="5" fill="#ffffff" stroke="#f0e2c0" strokeWidth="0.6" transform={`rotate(${k * 72})`} />)}
          <circle r="2" fill="#ffd56b" />
        </g>
      ))}
    </svg>
  );
}

// தலைப்பு இடது மறைந்த ராசி வளையம்
export function ZodiacRingDeco(props) {
  const glyphs = ["♈","♉","♊","♋","♌","♍","♎","♏","♐","♑","♒","♓"];
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" {...props}>
      <circle cx="100" cy="100" r="92" fill="none" stroke="#f2a42a" strokeWidth="2" />
      <circle cx="100" cy="100" r="64" fill="none" stroke="#f2a42a" strokeWidth="1.5" />
      {glyphs.map((g, i) => {
        const a = (i * 30 - 90) * Math.PI / 180, r = 78;
        return <text key={i} x={100 + r * Math.cos(a)} y={100 + r * Math.sin(a) + 6} textAnchor="middle" fontSize="16" fontWeight="700" fill="#e07a12">{g}</text>;
      })}
      {Array.from({ length: 12 }, (_, i) => { const a = (i * 30 - 75) * Math.PI / 180; return <line key={i} x1={100 + 64 * Math.cos(a)} y1={100 + 64 * Math.sin(a)} x2={100 + 92 * Math.cos(a)} y2={100 + 92 * Math.sin(a)} stroke="#f2a42a" strokeWidth="1" />; })}
    </svg>
  );
}

// Sathya Astro சின்னம் — ஆரஞ்சு வட்டத்தில் வெள்ளை நாற்கோண நட்சத்திரம்
export function BrandMark(props) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" {...props}>
      <defs>
        <radialGradient id="bm-g" cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#ff9a3c" /><stop offset="0.6" stopColor="#f07a1f" /><stop offset="1" stopColor="#d9610e" /></radialGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill="url(#bm-g)" />
      <circle cx="32" cy="32" r="26" fill="none" stroke="#ffffff" strokeWidth="2" opacity="0.9" />
      <path d="M32 12 C 34 26, 38 30, 52 32 C 38 34, 34 38, 32 52 C 30 38, 26 34, 12 32 C 26 30, 30 26, 32 12 Z" fill="#ffffff" />
      <path d="M44 16 l1.4 3 3 .4 -2.2 2.1 .6 3 -2.8 -1.5 -2.8 1.5 .6 -3 -2.2 -2.1 3 -.4z" fill="#ffffff" opacity="0.9" />
    </svg>
  );
}
