// கைபேசி எண் OTP (MSG91) சோதனை — worker/src/otp.js
//   normalizeMobile, phoneUid (நிலையான uid), sendOtp/verifyOtp/resendOtp (போலி fetch),
//   custom token அமைப்பு + உண்மையான RS256 கையொப்பச் சரிபார்ப்பு (உருவாக்கிய RSA சாவி).
// node --no-warnings scripts/test-otp.mjs
import { webcrypto } from "node:crypto";
if (!globalThis.crypto) globalThis.crypto = webcrypto;

import {
  otpConfigured, normalizeMobile, phoneUid, sendOtp, resendOtp, verifyOtp,
} from "../worker/src/otp.js";

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.error("✗", m); } };
const eq = (a, b, m) => ok(a === b, `${m} — got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`);

// ── ஒரு RSA சாவி ஜோடி (service account போல) ──
function abToB64(ab) { return Buffer.from(new Uint8Array(ab)).toString("base64"); }
function pem(b64, label) { return `-----BEGIN ${label}-----\n${b64.match(/.{1,64}/g).join("\n")}\n-----END ${label}-----\n`; }

const kp = await webcrypto.subtle.generateKey(
  { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
  true, ["sign", "verify"],
);
const pkcs8 = pem(abToB64(await webcrypto.subtle.exportKey("pkcs8", kp.privateKey)), "PRIVATE KEY");
const SA = JSON.stringify({ client_email: "sa@jothidar-d1c8c.iam.gserviceaccount.com", private_key: pkcs8 });
const ENV = { MSG91_AUTHKEY: "authkey-x", MSG91_TEMPLATE_ID: "tmpl-1", FIREBASE_SA: SA };

// ── fetch போலி: கடைசி அழைப்பைப் பதிந்து, வரையறுத்த பதிலைத் தரும் ──
let lastFetch = null, nextResp = { type: "success" };
globalThis.fetch = async (url, opts) => {
  lastFetch = { url: String(url), opts: opts || {} };
  return { json: async () => nextResp };
};

// ── normalizeMobile ──
eq(normalizeMobile("+919876543210"), "919876543210", "normalizeMobile strips +");
eq(normalizeMobile("919876543210"), "", "normalizeMobile needs leading +");
eq(normalizeMobile("+1 650 555"), "", "normalizeMobile rejects spaces");
eq(normalizeMobile(""), "", "normalizeMobile empty");

// ── phoneUid நிலையானது ──
const u1 = await phoneUid("+919876543210");
const u1b = await phoneUid("+919876543210");
const u2 = await phoneUid("+919000000000");
eq(u1, u1b, "phoneUid deterministic");
ok(u1 !== u2, "phoneUid differs by number");
ok(/^ph_[a-f0-9]{29}$/.test(u1), `phoneUid shape (${u1})`);
eq(u1.length, 32, "phoneUid length 32");

// ── otpConfigured ──
ok(otpConfigured(ENV), "otpConfigured true with all secrets");
ok(!otpConfigured({ MSG91_AUTHKEY: "x", MSG91_TEMPLATE_ID: "t" }), "otpConfigured false without SA");
ok(!otpConfigured({}), "otpConfigured false empty");

// ── secrets இல்லாமல் → otp_unavailable ──
eq((await sendOtp({}, "+919876543210")).error, "otp_unavailable", "sendOtp gated");
eq((await verifyOtp({}, "+919876543210", "123456")).error, "otp_unavailable", "verifyOtp gated");

// ── sendOtp ──
nextResp = { type: "success", request_id: "r1" };
let r = await sendOtp(ENV, "+919876543210");
ok(r.ok, "sendOtp success");
ok(/\/api\/v5\/otp\?/.test(lastFetch.url), "sendOtp hits /api/v5/otp");
ok(lastFetch.url.includes("template_id=tmpl-1"), "sendOtp passes template_id");
ok(lastFetch.url.includes("mobile=919876543210"), "sendOtp passes mobile (no +)");
ok(lastFetch.url.includes("otp_length=6"), "sendOtp default otp_length 6");
eq(lastFetch.opts.method, "POST", "sendOtp POST");
eq((lastFetch.opts.headers || {}).authkey, "authkey-x", "sendOtp authkey header");
eq((await sendOtp(ENV, "98765")).error, "badNumber", "sendOtp bad number");

nextResp = { type: "error", message: "Invalid mobile number" };
eq((await sendOtp(ENV, "+919876543210")).error, "badNumber", "sendOtp MSG91 error → badNumber");
nextResp = { type: "error", message: "Max limit reached" };
eq((await sendOtp(ENV, "+919876543210")).error, "tooMany", "sendOtp limit → tooMany");

// ── resendOtp ──
nextResp = { type: "success" };
r = await resendOtp(ENV, "+919876543210");
ok(r.ok, "resendOtp success");
ok(lastFetch.url.includes("/api/v5/otp/retry"), "resendOtp hits /retry");
ok(lastFetch.url.includes("retrytype=text"), "resendOtp retrytype=text");

// ── verifyOtp பிழை நிலைகள் ──
eq((await verifyOtp(ENV, "+919876543210", "12")).error, "badCode", "verifyOtp bad code format");
nextResp = { type: "error", message: "OTP not match" };
eq((await verifyOtp(ENV, "+919876543210", "123456")).error, "badCode", "verifyOtp not match → badCode");
nextResp = { type: "error", message: "OTP expired" };
eq((await verifyOtp(ENV, "+919876543210", "123456")).error, "expired", "verifyOtp expired");
nextResp = { type: "error", message: "Mobile no. already verified" };
eq((await verifyOtp(ENV, "+919876543210", "123456")).error, "expired", "verifyOtp already → expired (replay guard)");

// ── verifyOtp வெற்றி → custom token ──
nextResp = { type: "success", message: "OTP verified success" };
r = await verifyOtp(ENV, "+919876543210", "123456");
ok(r.ok && r.token, "verifyOtp success returns token");
ok(lastFetch.url.includes("/api/v5/otp/verify"), "verifyOtp hits /verify");
ok(lastFetch.url.includes("otp=123456"), "verifyOtp passes otp");

// token அமைப்பு
const [h64, p64, s64] = r.token.split(".");
const dec = (b) => JSON.parse(Buffer.from(b.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString());
const header = dec(h64), payload = dec(p64);
eq(header.alg, "RS256", "token alg RS256");
eq(payload.aud, "https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit", "token aud");
eq(payload.iss, "sa@jothidar-d1c8c.iam.gserviceaccount.com", "token iss = SA email");
eq(payload.sub, payload.iss, "token sub = iss");
eq(payload.uid, u1, "token uid = phoneUid");
eq(payload.claims.phone, "+919876543210", "token claims.phone");
ok(payload.exp > payload.iat && payload.exp - payload.iat <= 3600, "token exp ≤ 1h");

// உண்மையான கையொப்பச் சரிபார்ப்பு (public key)
const sigBytes = Uint8Array.from(Buffer.from(s64.replace(/-/g, "+").replace(/_/g, "/"), "base64"));
const signed = new TextEncoder().encode(`${h64}.${p64}`);
const verified = await webcrypto.subtle.verify("RSASSA-PKCS1-v1_5", kp.publicKey, sigBytes, signed);
ok(verified, "custom token signature verifies with SA public key");

console.log(fail === 0 ? `✓ ALL ${pass} OTP (MSG91) CHECKS PASSED` : `✗ ${fail} FAILED (${pass} passed)`);
process.exit(fail === 0 ? 0 : 1);
