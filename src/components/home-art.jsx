// முகப்பு தலைப்பு அலங்காரம்: சுற்றும் ராசி வளையம் மட்டும் (inline SVG). சின்னம் = உரிமையாளர் தந்த லோகோ `public/logo/s-astro.webp` (முழு) / `sathya-astro.webp` (அகலம்), 2026-12-03.
// சேவை ஓடுகளின் படங்கள் `public/home/<key>.webp`, தேவை ஓடுகள் `public/needs/<key>.webp` (realistic render).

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
