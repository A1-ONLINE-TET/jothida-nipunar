// முகப்பு விளக்கப்படங்கள் — பயனர் கொடுத்த Sathya Astro மாதிரிப் படத்தின் (2026-12-02) அட்டை ஓவியங்கள்.
// எல்லாம் inline SVG (படக் கோப்பு இல்லை — எந்த அளவிலும் தெளிவு, தீம் நிறங்களுடன் ஒத்திசைவு).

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
export function ZodiacWheelArt(props) {
  const id = "zw";
  const glyphs = ["♈","♉","♊","♋","♌","♍","♎","♏","♐","♑","♒","♓"];
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" {...props}>
      <Defs id={id} />
      <circle cx="60" cy="60" r="56" fill="#fff3df" stroke="#f2b331" strokeWidth="2.5" />
      <circle cx="60" cy="60" r="48" fill="none" stroke="#e9962f" strokeWidth="1" />
      <circle cx="60" cy="60" r="31" fill="none" stroke="#e9962f" strokeWidth="1" />
      {glyphs.map((g, i) => {
        const a = (i * 30 - 90) * Math.PI / 180, r = 40;
        return <text key={i} x={60 + r * Math.cos(a)} y={60 + r * Math.sin(a) + 4} textAnchor="middle" fontSize="10" fontWeight="700" fill="#c7620c">{g}</text>;
      })}
      {Array.from({ length: 12 }, (_, i) => { const a = (i * 30 - 75) * Math.PI / 180; return <line key={i} x1={60 + 31 * Math.cos(a)} y1={60 + 31 * Math.sin(a)} x2={60 + 48 * Math.cos(a)} y2={60 + 48 * Math.sin(a)} stroke="#e9962f" strokeWidth="0.8" />; })}
      {Array.from({ length: 16 }, (_, i) => { const a = (i * 22.5) * Math.PI / 180; return <line key={i} x1={60 + 22 * Math.cos(a)} y1={60 + 22 * Math.sin(a)} x2={60 + 28 * Math.cos(a)} y2={60 + 28 * Math.sin(a)} stroke="#f2a42a" strokeWidth={i % 2 ? 1.2 : 2.2} strokeLinecap="round" />; })}
      <circle cx="60" cy="60" r="19" fill={`url(#${id}-sun)`} stroke="#d9610e" strokeWidth="1.2" />
      <circle cx="54" cy="57" r="1.8" fill="#8a3a06" /><circle cx="66" cy="57" r="1.8" fill="#8a3a06" />
      <path d="M53 64 Q60 69 67 64" fill="none" stroke="#8a3a06" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

// 2) திருமண பொருத்தம் — இரு தங்க மோதிரங்கள், வைரம், இலைகள்
export function RingsArt(props) {
  const id = "rg";
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" {...props}>
      <Defs id={id} />
      <Leaves id={id} x={30} y={70} /><Leaves id={id} x={90} y={70} flip />
      <circle cx="48" cy="68" r="22" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="9" />
      <circle cx="48" cy="68" r="22" fill="none" stroke="#fff6cc" strokeWidth="1.2" opacity="0.8" />
      <circle cx="72" cy="60" r="22" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="9" />
      <circle cx="72" cy="60" r="22" fill="none" stroke="#fff6cc" strokeWidth="1.2" opacity="0.8" />
      <path d="M58 56 A22 22 0 0 1 66 46" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="9" />
      <path d="M72 30 l8 6 -8 11 -8 -11 z" fill="#bfe6ff" stroke="#6cb8e8" strokeWidth="1" />
      <path d="M64 36 h16 l-8 11 z" fill="#e8f6ff" opacity="0.9" />
      <path d="M72 30 l8 6 h-16 z" fill="#ffffff" opacity="0.9" />
      <circle cx="40" cy="52" r="2.2" fill="#fff" opacity="0.9" />
    </svg>
  );
}

// 3) எண் கணிதம் — 1 · 8 · 5 தங்க ஓடுகள்
export function NumbersArt(props) {
  const id = "nm";
  const tile = (x, y, rot, n, z) => (
    <g key={n} transform={`translate(${x} ${y}) rotate(${rot})`} style={{ zIndex: z }}>
      <rect x="-15" y="-19" width="30" height="38" rx="6" fill={`url(#${id}-gold)`} stroke="#b7700a" strokeWidth="1.2" />
      <rect x="-12" y="-16" width="24" height="32" rx="4" fill="none" stroke="#fff3c4" strokeWidth="1.2" opacity="0.9" />
      <text x="0" y="9" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="800" fontSize="24" fill="#ffffff" stroke="#9a5a08" strokeWidth="0.6">{n}</text>
    </g>
  );
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" {...props}>
      <Defs id={id} />
      <ellipse cx="60" cy="96" rx="40" ry="6" fill="#f2b331" opacity="0.25" />
      {tile(36, 64, -12, "1")}
      {tile(84, 66, 12, "5")}
      {tile(60, 54, 0, "8")}
      <circle cx="26" cy="36" r="2" fill="#f2b331" /><circle cx="96" cy="40" r="1.6" fill="#f2b331" /><circle cx="60" cy="24" r="1.4" fill="#f2b331" />
    </svg>
  );
}

// 4) குழந்தை பெயர் — துணியில் சுற்றிய தூங்கும் குழந்தை
export function BabyArt(props) {
  const id = "bb";
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" {...props}>
      <Defs id={id} />
      <Leaves id={id} x={26} y={66} /><Leaves id={id} x={94} y={66} flip />
      <ellipse cx="60" cy="100" rx="34" ry="6" fill="#f0a35a" opacity="0.25" />
      {/* துணி */}
      <path d="M34 62 C 28 84, 42 102, 60 102 C 78 102, 92 84, 86 62 Z" fill={`url(#${id}-cloth)`} stroke="#e0893a" strokeWidth="1.2" />
      <path d="M42 70 C 52 80, 68 80, 78 70" fill="none" stroke="#e0893a" strokeWidth="1.2" opacity="0.7" />
      <path d="M46 84 C 54 90, 66 90, 74 84" fill="none" stroke="#e0893a" strokeWidth="1.2" opacity="0.5" />
      {/* தலை */}
      <circle cx="60" cy="52" r="24" fill={`url(#${id}-skin)`} stroke="#e6a978" strokeWidth="1.2" />
      {/* முடி */}
      <path d="M44 40 C 48 26, 70 24, 76 38 C 70 32, 58 32, 52 40 Z" fill="#5a3a22" />
      <path d="M62 30 c 4 -6, 10 -6, 10 0 c -4 -2, -7 -1, -10 0 z" fill="#5a3a22" />
      {/* மூடிய கண்கள், கன்னம், வாய் */}
      <path d="M49 54 q 5 4 10 0" fill="none" stroke="#6b4a2e" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M63 54 q 5 4 10 0" fill="none" stroke="#6b4a2e" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="47" cy="61" r="3.5" fill="#ffb0a0" opacity="0.55" /><circle cx="73" cy="61" r="3.5" fill="#ffb0a0" opacity="0.55" />
      <path d="M57 65 q 3 3 6 0" fill="none" stroke="#c0604a" strokeWidth="1.4" strokeLinecap="round" />
      {/* பெயர் நட்சத்திரம் */}
      <path d="M94 26 l2.4 5 5.4.6 -4 3.7 1.1 5.4 -4.9 -2.7 -4.9 2.7 1.1 -5.4 -4 -3.7 5.4 -.6z" fill="#f2b331" />
    </svg>
  );
}

// 5) பண்டிகைகள் — கோயில் கோபுரம், தீபம், இலைகள்
export function TempleArt(props) {
  const id = "tp";
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" {...props}>
      <Defs id={id} />
      <Leaves id={id} x={24} y={72} /><Leaves id={id} x={96} y={72} flip />
      <ellipse cx="60" cy="104" rx="36" ry="5" fill="#f2b331" opacity="0.25" />
      {/* கோபுர அடுக்குகள் */}
      {[[26, 76, 68], [31, 62, 58], [36, 50, 48], [41, 40, 38], [46, 31, 28]].map(([x, y, w], i) => (
        <g key={i}>
          <rect x={x} y={y} width={w} height={i === 0 ? 14 : 12} fill={i % 2 ? "#f5a742" : "#ef8a1c"} stroke="#c7620c" strokeWidth="0.8" />
          {Array.from({ length: Math.floor(w / 9) }, (_, k) => <rect key={k} x={x + 3 + k * 9} y={y + 3} width="4" height={i === 0 ? 8 : 6} rx="2" fill="#ffe08a" />)}
        </g>
      ))}
      <path d="M46 31 l14 -14 14 14 z" fill="#f2b331" stroke="#c7620c" strokeWidth="0.8" />
      {["52", "60", "68"].map((x) => <rect key={x} x={+x - 1.5} y="9" width="3" height="8" rx="1.5" fill="#f2b331" />)}
      <rect x="26" y="90" width="68" height="6" fill="#c7620c" />
      {/* நுழைவாயில் */}
      <path d="M53 90 v-12 a7 7 0 0 1 14 0 v12 z" fill="#7a3a0a" />
      {/* தீபம் */}
      <path d="M48 100 h24 l-3 -6 h-18 z" fill={`url(#${id}-gold)`} stroke="#b7700a" strokeWidth="0.8" />
      <path d="M60 94 c -5 -5, -4 -10, 0 -14 c 4 4, 5 9, 0 14 z" fill={`url(#${id}-flame)`} />
    </svg>
  );
}

// 6) நவகிரக வழிபாடு — நடுவில் சூரியன், சுற்றிலும் எட்டு கிரகங்கள்
export function NavagrahaArt(props) {
  const id = "ng";
  const planets = [
    ["#e55a3c", "#ffb199"], ["#f5f5f5", "#9aa5b1"], ["#c0392b", "#ff8c7a"], ["#43a047", "#b9f0bb"],
    ["#f2b331", "#fff0b0"], ["#f8f8ff", "#c9d6ff"], ["#2f4f8f", "#9db7ff"], ["#5d6d7e", "#cfd8e3"],
  ];
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" {...props}>
      <Defs id={id} />
      <ellipse cx="60" cy="62" rx="50" ry="36" fill="none" stroke="#1b3a6b" strokeWidth="1" opacity="0.35" strokeDasharray="3 3" />
      <ellipse cx="60" cy="62" rx="50" ry="36" fill="none" stroke="#f2b331" strokeWidth="0.8" opacity="0.6" />
      <circle cx="60" cy="62" r="24" fill="#ffd56b" opacity="0.25" />
      <circle cx="60" cy="62" r="19" fill={`url(#${id}-sun)`} stroke="#d9610e" strokeWidth="1.2" />
      {Array.from({ length: 12 }, (_, i) => { const a = i * 30 * Math.PI / 180; return <line key={i} x1={60 + 21 * Math.cos(a)} y1={62 + 21 * Math.sin(a)} x2={60 + 26 * Math.cos(a)} y2={62 + 26 * Math.sin(a)} stroke="#f2a42a" strokeWidth="2" strokeLinecap="round" />; })}
      <circle cx="54" cy="59" r="1.8" fill="#8a3a06" /><circle cx="66" cy="59" r="1.8" fill="#8a3a06" />
      <path d="M53 66 Q60 71 67 66" fill="none" stroke="#8a3a06" strokeWidth="1.6" strokeLinecap="round" />
      {planets.map(([c, hi], i) => {
        const a = (i * 45 - 90) * Math.PI / 180, x = 60 + 50 * Math.cos(a), y = 62 + 36 * Math.sin(a);
        return (
          <g key={i}>
            <circle cx={x} cy={y} r="7" fill={c} stroke="#ffffff" strokeWidth="1.5" />
            <circle cx={x - 2.2} cy={y - 2.2} r="2.2" fill={hi} opacity="0.85" />
          </g>
        );
      })}
    </svg>
  );
}

// தலைப்பு அலங்காரம் — குத்துவிளக்கு, இலைகள், மல்லிகை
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
