// கைபேசி எண் OTP (MSG91 Widget) சோதனை — worker/src/otp.js
//   otpConfigured / otpClientConfig (secret கசியாதது), phoneUid (நிலையான uid),
//   verifyWidgetToken (போலி fetch verifyAccessToken) + custom token அமைப்பு + உண்மை RS256 கையொப்பச் சரிபார்ப்பு.
// node --no-warnings scripts/test-otp.mjs
import { webcrypto } from "node:crypto";
if (!globalThis.crypto) globalThis.crypto = webcrypto;

import { otpConfigured, otpClientConfig, phoneUid, verifyWidgetToken } from "../worker/src/otp.js";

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
const ENV = { MSG91_AUTHKEY: "authkey-x", MSG91_WIDGET_ID: "wid-123", MSG91_WIDGET_TOKEN: "tok-abc", FIREBASE_SA: SA };

// ── fetch போலி ──
let lastFetch = null, nextResp = { type: "success" };
globalThis.fetch = async (url, opts) => {
  lastFetch = { url: String(url), opts: opts || {} };
  return { json: async () => nextResp };
};

// ── otpConfigured / otpClientConfig ──
ok(otpConfigured(ENV), "otpConfigured true with all secrets");
ok(!otpConfigured({ MSG91_AUTHKEY: "x", MSG91_WIDGET_ID: "w", MSG91_WIDGET_TOKEN: "t" }), "otpConfigured false without SA");
ok(!otpConfigured({ MSG91_AUTHKEY: "x", FIREBASE_SA: SA }), "otpConfigured false without widget");
const cc = otpClientConfig(ENV);
eq(cc.widgetId, "wid-123", "otpClientConfig widgetId");
eq(cc.token, "tok-abc", "otpClientConfig token (widget tokenAuth)");
ok(!("authkey" in cc) && !JSON.stringify(cc).includes("authkey-x"), "otpClientConfig does NOT leak authkey");
eq(otpClientConfig({}), null, "otpClientConfig null when unconfigured");

// ── phoneUid நிலையானது ──
const u1 = await phoneUid("+919876543210");
const u1b = await phoneUid("+919876543210");
const u2 = await phoneUid("+919000000000");
eq(u1, u1b, "phoneUid deterministic");
ok(u1 !== u2, "phoneUid differs by number");
ok(/^ph_[a-f0-9]{29}$/.test(u1), `phoneUid shape (${u1})`);
eq(u1.length, 32, "phoneUid length 32");

// ── secrets இல்லாமல் / தவறான token → பிழை ──
eq((await verifyWidgetToken({}, "tok")).error, "otp_unavailable", "verifyWidgetToken gated");
eq((await verifyWidgetToken(ENV, "")).error, "badCode", "verifyWidgetToken empty token");

// ── verifyWidgetToken பிழை நிலைகள் ──
nextResp = { type: "error", message: "Token expired" };
eq((await verifyWidgetToken(ENV, "atok")).error, "expired", "verifyWidgetToken expired");
nextResp = { type: "error", message: "Maximum limit reached" };
eq((await verifyWidgetToken(ENV, "atok")).error, "tooMany", "verifyWidgetToken limit → tooMany");
nextResp = { type: "error", message: "Invalid access token" };
eq((await verifyWidgetToken(ENV, "atok")).error, "badCode", "verifyWidgetToken invalid → badCode");
nextResp = { type: "success", message: "notanumber" };
eq((await verifyWidgetToken(ENV, "atok")).error, "failed", "verifyWidgetToken success but bad mobile → failed");

// ── verifyWidgetToken வெற்றி → custom token ──
nextResp = { type: "success", message: "919876543210" };
const r = await verifyWidgetToken(ENV, "the-access-token");
ok(r.ok && r.token, "verifyWidgetToken success returns firebase token");
eq(lastFetch.url, "https://control.msg91.com/api/v5/widget/verifyAccessToken", "hits verifyAccessToken");
eq(lastFetch.opts.method, "POST", "POST");
const sentBody = JSON.parse(lastFetch.opts.body);
eq(sentBody.authkey, "authkey-x", "sends account authkey");
eq(sentBody["access-token"], "the-access-token", "sends access-token");

// token அமைப்பு
const dec = (b) => JSON.parse(Buffer.from(b.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString());
const [h64, p64, s64] = r.token.split(".");
const header = dec(h64), payload = dec(p64);
eq(header.alg, "RS256", "token alg RS256");
eq(payload.aud, "https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit", "token aud");
eq(payload.iss, "sa@jothidar-d1c8c.iam.gserviceaccount.com", "token iss = SA email");
eq(payload.sub, payload.iss, "token sub = iss");
eq(payload.uid, u1, "token uid = phoneUid(+91…) from MSG91-verified number");
eq(payload.claims.phone, "+919876543210", "token claims.phone = MSG91-verified number");
ok(payload.exp > payload.iat && payload.exp - payload.iat <= 3600, "token exp ≤ 1h");

// உண்மை கையொப்பச் சரிபார்ப்பு
const sigBytes = Uint8Array.from(Buffer.from(s64.replace(/-/g, "+").replace(/_/g, "/"), "base64"));
const signed = new TextEncoder().encode(`${h64}.${p64}`);
ok(await webcrypto.subtle.verify("RSASSA-PKCS1-v1_5", kp.publicKey, sigBytes, signed), "custom token signature verifies with SA public key");

console.log(fail === 0 ? `✓ ALL ${pass} OTP (MSG91 WIDGET) CHECKS PASSED` : `✗ ${fail} FAILED (${pass} passed)`);
process.exit(fail === 0 ? 0 : 1);
