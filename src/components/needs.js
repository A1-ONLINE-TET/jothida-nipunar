// ═══════════════════════════════════════════════════════════════════
// 17 தேவைகள் (தின/மாத/ஆண்டு பலன் ஓடு நீக்கம் 2026-12-01 — தினப்பலன் ஒரே இடத்தில்: கீழ்ப்பட்டை + முகப்பு "இன்று" அட்டையின் பொத்தான்) — முகப்பு ஓடுகள், பலன்கள் அட்டை பொத்தான், தேவைப் பலன் திரை (2026-12-01).
// இங்கே காட்சித் தரவு மட்டும் (பெயர் key, படம், எங்கே திறக்கும், சேவையகத்துக்கு அனுப்பும் கேள்வி).
// கணக்கு எதுவும் இல்லை — பலன் சேவையகத்தில் (`/api/ask-ai`: computeConsultation → எல்லா engine
// மதிப்புகளும் → மொழிநடை). `q` = அந்தத் தேவையின் தலைப்புச் சொல் கொண்ட தமிழ்க் கேள்வி — ask.js அதை
// சரியான பிரிவுக்கு வகைப்படுத்தும் (scripts/test-integrated.mjs சோதிக்கிறது).
// ═══════════════════════════════════════════════════════════════════
import { Heart, Briefcase, HeartPulse, Coins, GraduationCap, Baby, Users, Home, Store, Plane, User, Sparkles,
  CalendarClock, Star, ShieldAlert, HeartHandshake, Orbit } from "lucide-react";

// kind "life" = ஜாதகப் பலன் (அரட்டைத் திரையில் தானாகப் பதில்); kind "tool" = அந்தக் கருவி/பக்கம்
export const NEEDS = [
  { key: "marriage",     kind: "life", icon: Heart,         theme: "rose",   persona: "marriage",  q: "என் திருமண வாழ்க்கை எப்படி இருக்கும், திருமணம் எப்போது?" },
  { key: "career",       kind: "life", icon: Briefcase,     theme: "blue",   persona: "career",    q: "என் தொழில், வேலை எப்படி இருக்கும், முன்னேற்றம் எப்போது?" },
  { key: "health",       kind: "life", icon: HeartPulse,    theme: "green",  persona: "health",    q: "என் ஆரோக்கியம் எப்படி இருக்கும், எதில் கவனம் தேவை?" },
  { key: "wealth",       kind: "life", icon: Coins,         theme: "yellow", persona: "wealth",    q: "என் பணம், செல்வ நிலை எப்படி இருக்கும், செல்வம் எப்போது?" },
  { key: "education",    kind: "life", icon: GraduationCap, theme: "purple", persona: "education", q: "என் கல்வி, படிப்பு எப்படி இருக்கும்?" },
  { key: "children",     kind: "life", icon: Baby,          theme: "peach",  persona: "children",  q: "எனக்குக் குழந்தை பாக்கியம் எப்படி, எப்போது?" },
  { key: "family",       kind: "life", icon: Users,         theme: "purple", persona: "general",   q: "என் குடும்ப வாழ்க்கை, பெற்றோர் உறவு எப்படி இருக்கும்?" },
  { key: "property",     kind: "life", icon: Home,          theme: "green",  persona: "wealth",    q: "எனக்குச் சொத்து, வீடு, வாகனம் எப்போது அமையும்?" },
  { key: "business",     kind: "life", icon: Store,         theme: "peach",  persona: "career",    q: "நான் வணிகம், சுயதொழில் செய்யலாமா, எப்படி இருக்கும்?" },
  { key: "foreign",      kind: "life", icon: Plane,         theme: "blue",   persona: "travel",    q: "எனக்கு வெளிநாட்டு வாய்ப்பு உண்டா, எப்போது?" },
  { key: "self",         kind: "life", icon: User,          theme: "yellow", persona: "general",   q: "என் சுய வாழ்க்கை, குணம், ஆளுமை எப்படி?" },
  { key: "spirituality", kind: "life", icon: Sparkles,      theme: "rose",   persona: "general",   q: "என் ஆன்மீக நாட்டம், தர்ம வழி எப்படி?" },
  { key: "muhurtham",    kind: "tool", icon: CalendarClock, theme: "green",  go: "calendar" },
  { key: "yogas",        kind: "life", icon: Star,          theme: "yellow", persona: "general",   q: "என் ஜாதகத்தில் என்ன யோகம் உள்ளது?" },
  { key: "doshas",       kind: "life", icon: ShieldAlert,   theme: "rose",   persona: "general",   q: "என் ஜாதகத்தில் தோஷம் உள்ளதா?" },
  { key: "compatibility",kind: "tool", icon: HeartHandshake,theme: "peach",  go: "porutham" },
  { key: "advanced",     kind: "tool", icon: Orbit,         theme: "purple", go: "dasha" },
];
export const NEED_BY_KEY = Object.fromEntries(NEEDS.map((n) => [n.key, n]));
// சேவையகச் சோதனைக்கு (ask.js வகைப்படுத்தல்): தேவை key → எதிர்பார்க்கும் பிரிவு
export const NEED_CATEGORY = { marriage: "marriage", career: "career", health: "health", wealth: "wealth", education: "education", children: "children",
  family: "family", property: "property", business: "business", foreign: "travel", self: "general", spirituality: "spirituality", yogas: "yogas", doshas: "doshas" };
