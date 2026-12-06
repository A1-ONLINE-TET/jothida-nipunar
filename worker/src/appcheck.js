// ═══════════════════════════════════════════════════════════════════
// Firebase App Check — token verification (RS256, WebCrypto, no SDK). 2026-12-06.
// ───────────────────────────────────────────────────────────────────
// The browser (src/firebase.js) gets an App Check token from reCAPTCHA Enterprise and sends it as
// `X-Firebase-AppCheck` on every API call. A valid token proves the request came from OUR web app
// on a real browser — not a script replaying a stolen ID token.
//
// Mode (wrangler.toml var APP_CHECK):
//   "off"      — not checked at all
//   "monitor"  — checked and reported (`/api/auth/status` → appCheck), never blocks   ← default
//   "enforce"  — a missing / invalid token → 401 {error:"app_check"}
// Turn on "enforce" only after the console's App Check metrics show (almost) all requests verified.
//
// Rules (firebase.google.com/docs/app-check/custom-resource-backend): JWKS at
// https://firebaseappcheck.googleapis.com/v1/jwks (cache ≤ 6 h) · header alg RS256, typ JWT ·
// iss = https://firebaseappcheck.googleapis.com/<PROJECT_NUMBER> · aud contains projects/<PROJECT_NUMBER>
// · not expired · (sub = the web app's App ID, checked when FIREBASE_APP_ID is set).
// ═══════════════════════════════════════════════════════════════════

const JWKS_URL = "https://firebaseappcheck.googleapis.com/v1/jwks";
const JWKS_TTL_MS = 6 * 3600 * 1000;

function b64urlToBytes(s) {
  s = String(s).replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
const decodeJson = (part) => JSON.parse(new TextDecoder().decode(b64urlToBytes(part)));

let memKeys = null, memExp = 0;
// tests replace the network
let fetchJwks = async () => {
  const res = await fetch(JWKS_URL);
  if (!res.ok) throw new Error("app check jwks fetch failed");
  return (await res.json()).keys || [];
};
export function _setJwksFetcher(fn) { fetchJwks = fn; memKeys = null; memExp = 0; }

async function getKeys() {
  if (memKeys && memExp > Date.now()) return memKeys;
  const keys = await fetchJwks();
  const byKid = {};
  for (const k of keys) if (k && k.kid) byKid[k.kid] = k;
  memKeys = byKid; memExp = Date.now() + JWKS_TTL_MS;
  return byKid;
}

export function appCheckMode(env) {
  const m = String((env && env.APP_CHECK) || "monitor").toLowerCase();
  return m === "off" || m === "enforce" ? m : "monitor";
}

// Verified payload, or throws.
export async function verifyAppCheckToken(token, env) {
  const num = String((env && env.FIREBASE_PROJECT_NUMBER) || "");
  if (!num) throw new Error("FIREBASE_PROJECT_NUMBER not set");
  const parts = String(token || "").split(".");
  if (parts.length !== 3) throw new Error("malformed");
  const header = decodeJson(parts[0]);
  const payload = decodeJson(parts[1]);
  if (header.alg !== "RS256") throw new Error("bad alg");
  if (header.typ !== "JWT") throw new Error("bad typ");
  if (payload.iss !== `https://firebaseappcheck.googleapis.com/${num}`) throw new Error("bad iss");
  const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!aud.includes(`projects/${num}`)) throw new Error("bad aud");
  const now = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== "number" || payload.exp < now - 60) throw new Error("expired");
  if (env.FIREBASE_APP_ID && payload.sub !== env.FIREBASE_APP_ID) throw new Error("bad sub");

  let keys = await getKeys();
  if (!keys[header.kid]) { memExp = 0; keys = await getKeys(); }   // rotated key → refetch once
  const jwk = keys[header.kid];
  if (!jwk) throw new Error("unknown kid");
  const key = await crypto.subtle.importKey("jwk", { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: "RS256", ext: true },
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64urlToBytes(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
  if (!ok) throw new Error("bad signature");
  return payload;
}

// → { state: "off" | "valid" | "missing" | "invalid", block: boolean }
export async function appCheckGate(env, request) {
  const mode = appCheckMode(env);
  if (mode === "off") return { state: "off", block: false };
  const token = request.headers.get("X-Firebase-AppCheck") || "";
  let state = "missing";
  if (token) {
    try { await verifyAppCheckToken(token, env); state = "valid"; }
    catch (_) { state = "invalid"; }
  }
  return { state, block: mode === "enforce" && state !== "valid" };
}
