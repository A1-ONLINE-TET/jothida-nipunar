// ═══════════════════════════════════════════════════════════════════
// கட்டணம் (Razorpay) — 2026-12-02: AI விரிவான பலன் மட்டும் கட்டணம்; engine பலன் எல்லாம் இலவசம்.
//   • விலை அட்டவணை சேவையகத்தில் மட்டும் (`PRICES`, பைசா) — client தொகை அனுப்புவதில்லை, `kind` மட்டும்.
//   • order-இல் notes.kind; பதில் தரும் முன் (1) HMAC கையொப்பம், (2) Razorpay-இடம் order நிலை/தொகை/kind, (3) ஒரே payment மீண்டும் பயன்படாமை
//     (KV `RL` இருந்தால் `pay:<id>` 2 நாள்; இல்லையேல் isolate நினைவகம் — best-effort).
//   • key_secret client-க்கு ஒருபோதும் போகாது. RAZORPAY_KEY_ID/SECRET இல்லையெனில் `payEnabled` false → client AI பொத்தான்களைக் காட்டாது.
// ═══════════════════════════════════════════════════════════════════
export const PRICES = { chat: 4900, predict: 4900, daily: 1200 }; // பைசா: அரட்டை விரிவான பதில் ₹49 · ஜாதக விரிவான பலன் ₹49 · இன்றைய விரிவான பலன் ₹12 (உரிமையாளர் 2026-12-02)
export const payEnabled = (env) => !!(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);
export const priceTable = () => Object.fromEntries(Object.entries(PRICES).map(([k, v]) => [k, v / 100]));

const auth = (env) => "Basic " + btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`);

export async function createOrder(env, kind) {
  if (!payEnabled(env)) throw new Error("razorpay not configured");
  const amount = PRICES[kind];
  if (!amount) throw new Error("unknown kind");
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { Authorization: auth(env), "Content-Type": "application/json" },
    body: JSON.stringify({ amount, currency: "INR", payment_capture: 1, notes: { kind } }),
  });
  if (!res.ok) throw new Error("razorpay order " + res.status);
  const o = await res.json();
  return { id: o.id, amount: o.amount, kind };
}

function toHex(buf) { return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join(""); }
function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// Razorpay-இன் HMAC-SHA256 கையொப்பம் "order_id|payment_id" மீது
export async function verifySignature(env, orderId, paymentId, signature) {
  if (!env.RAZORPAY_KEY_SECRET || !orderId || !paymentId || !signature) return false;
  try {
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.RAZORPAY_KEY_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${orderId}|${paymentId}`));
    return timingSafeEqual(toHex(sig), String(signature));
  } catch (_) { return false; }
}

// order-இன் kind + தொகை + நிலை Razorpay-இடமே சரிபார் (client கூறும் kind-ஐ நம்பாமல்)
async function orderMatches(env, orderId, kind) {
  try {
    const res = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}`, { headers: { Authorization: auth(env) } });
    if (!res.ok) return false;
    const o = await res.json();
    return o && o.status === "paid" && o.amount === PRICES[kind] && o.notes && o.notes.kind === kind;
  } catch (_) { return false; }
}

const usedMem = new Set();
async function markUsed(env, paymentId) {
  const k = `pay:${paymentId}`;
  if (env.RL) {
    if (await env.RL.get(k)) return false;
    await env.RL.put(k, "1", { expirationTtl: 2 * 86400 });
    return true;
  }
  if (usedMem.has(k)) return false;
  if (usedMem.size > 5000) usedMem.clear();
  usedMem.add(k);
  return true;
}

// முழுச் சரிபார்ப்பு — true எனில் அந்தப் பதிலைத் தரலாம். body: {razorpay_order_id, razorpay_payment_id, razorpay_signature}
export async function verifyPaid(env, body, kind) {
  if (!payEnabled(env) || !body) return false;
  const orderId = String(body.razorpay_order_id || "").slice(0, 64), paymentId = String(body.razorpay_payment_id || "").slice(0, 64), sig = String(body.razorpay_signature || "").slice(0, 128);
  if (!(await verifySignature(env, orderId, paymentId, sig))) return false;
  if (!(await orderMatches(env, orderId, kind))) return false;
  return markUsed(env, paymentId);
}

// பழைய பெயர் (சோதனைகள்/பிற இடங்கள்): கையொப்பம் மட்டும்
export const verifyPayment = verifySignature;
