// கைபேசி எண் OTP + ஒரு எண் = ஒரு சாதனம் + Firebase App Check (2026-12-06) — சேவையகப் பக்கச் சோதனை.
//   1. App Check token சரிபார்ப்பு (சொந்த RSA சாவி; JWKS போலி): சரி / iss / aud / காலாவதி / கையொப்பம் / alg / typ / sub; off·monitor·enforce
//   2. சாதனப் பூட்டு (BridgeHub, உண்மை SQLite): முதல் சாதனம் பதிவு · அதே சாதனம் · வேறு சாதனம் பூட்டு · கோரிக்கை · நிர்வாகி ஒப்புதல்/மறுப்பு · தரவு நீக்கம்
//   3. Worker முழு வழி (index.js fetch; போலி Google JWKS + DO): phone_required 401 · முதல் சாதனம் · வேறு சாதனம் 423 · திறந்த பாதைகள் · CORS · PHONE_LOGIN off
import { verifyAppCheckToken, appCheckGate, _setJwksFetcher } from "../worker/src/appcheck.js";
import { checkDevice, deviceGate, deviceIdOf, phoneOf, maskPhone, precheckDevice, _clearDeviceCache, OPEN_PATHS } from "../worker/src/device-lock.js";
import { BridgeHub } from "../worker/src/bridge.js";
import { fakeState } from "./lib/fake-do.mjs";

let pass = 0, fails = 0;
const ok = (c, label) => { if (c) pass++; else { fails++; console.log("  FAIL:", label); } };

// ── RSA சாவி + JWT கையொப்பம் ──
const b64u = (buf) => Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const enc = (o) => b64u(Buffer.from(JSON.stringify(o)));
async function keyPair(kid) {
  const kp = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
  const jwk = await crypto.subtle.exportKey("jwk", kp.publicKey);
  return { kid, priv: kp.privateKey, jwk: { kty: jwk.kty, n: jwk.n, e: jwk.e, kid, alg: "RS256", use: "sig" } };
}
async function sign(k, header, payload) {
  const h = enc({ alg: "RS256", typ: "JWT", kid: k.kid, ...header }), p = enc(payload);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", k.priv, new TextEncoder().encode(`${h}.${p}`));
  return `${h}.${p}.${b64u(sig)}`;
}
const NUM = "120041380116", APPID = "1:120041380116:web:31d9f926683fd37bd40a01", PID = "jothidar-d1c8c";
const now = () => Math.floor(Date.now() / 1000);

const AC = await keyPair("ac1"), OTHER = await keyPair("ac1");
_setJwksFetcher(async () => [AC.jwk]);
const envAC = { FIREBASE_PROJECT_NUMBER: NUM, FIREBASE_APP_ID: APPID };
const acPayload = (o = {}) => ({ iss: `https://firebaseappcheck.googleapis.com/${NUM}`, aud: [`projects/${NUM}`, `projects/${PID}`], sub: APPID, iat: now(), exp: now() + 3600, ...o });
const rejects = async (tok, env = envAC) => { try { await verifyAppCheckToken(tok, env); return false; } catch (_) { return true; } };

// ── 1. App Check ──
const good = await sign(AC, {}, acPayload());
ok((await verifyAppCheckToken(good, envAC)).sub === APPID, "valid app check token accepted");
ok(await rejects(await sign(AC, {}, acPayload({ iss: "https://firebaseappcheck.googleapis.com/999" }))), "wrong issuer rejected");
ok(await rejects(await sign(AC, {}, acPayload({ aud: ["projects/999"] }))), "wrong audience rejected");
ok(await rejects(await sign(AC, {}, acPayload({ exp: now() - 600 }))), "expired rejected");
ok(await rejects(await sign(AC, {}, acPayload({ sub: "1:1:web:other" }))), "other app id rejected");
ok(await rejects(await sign(OTHER, {}, acPayload())), "signature from another key rejected");
ok(await rejects(await sign(AC, { typ: "AT" }, acPayload())), "non-JWT typ rejected");
ok(await rejects(good.split(".").slice(0, 2).join(".") + "."), "missing signature rejected");
ok(await rejects(enc({ alg: "none", typ: "JWT" }) + "." + enc(acPayload()) + "."), "alg none rejected");
ok(await rejects(good, {}), "no project number configured → rejected");
ok(await rejects(await sign({ ...AC, kid: "unknown" }, {}, acPayload())), "unknown kid rejected");
const req = (h = {}) => new Request("https://w/api/x", { method: "POST", headers: h });
ok((await appCheckGate({ ...envAC, APP_CHECK: "off" }, req())).state === "off", "mode off → not checked");
let g = await appCheckGate({ ...envAC }, req());
ok(g.state === "missing" && !g.block, "default monitor: missing token not blocked");
g = await appCheckGate({ ...envAC, APP_CHECK: "monitor" }, req({ "X-Firebase-AppCheck": "x.y.z" }));
ok(g.state === "invalid" && !g.block, "monitor: invalid token reported, not blocked");
g = await appCheckGate({ ...envAC, APP_CHECK: "enforce" }, req());
ok(g.block, "enforce: missing token blocked");
g = await appCheckGate({ ...envAC, APP_CHECK: "enforce" }, req({ "X-Firebase-AppCheck": good }));
ok(g.state === "valid" && !g.block, "enforce: valid token passes");

// ── 2. சாதனப் பூட்டு ──
let T = Date.UTC(2026, 11, 6, 6, 0, 0);
const st = fakeState();
const hub = new BridgeHub(st, {}, { now: () => T });
const hubCall = async (action, id, body) => {
  try { return { status: 200, j: { ok: true, r: await hub.rpc(action, id, body) } }; }
  catch (e) { return { status: e.status || 400, j: { ok: false, error: e.code } }; }
};
const DEV_A = "a".repeat(32), DEV_B = "b".repeat(32), DEV_C = "c".repeat(32), PH = "+919876543210";
const U = (o = {}) => ({ sub: "uid1", phone_number: PH, ...o });

ok(phoneOf(U()) === PH && phoneOf({ sub: "x" }) === "" && phoneOf({ phone_number: "9876543210" }) === "", "phoneOf: E.164 only");
ok(deviceIdOf(new Request("https://w", { headers: { "X-Device-Id": DEV_A.toUpperCase() } })) === DEV_A, "device id read (case-insensitive)");
ok(deviceIdOf(new Request("https://w", { headers: { "X-Device-Id": "short" } })) === "", "bad device id ignored");
ok(maskPhone(PH) === "+91••••••3210" && !maskPhone(PH).includes("987654"), "phone masked");
ok((await checkDevice({ sub: "anon" }, DEV_A, hubCall)).state === "phone_required", "no verified phone → phone_required");
ok((await checkDevice(U(), "", hubCall)).state === "device_required", "no device id → device_required");
ok((await checkDevice(U(), DEV_A, hubCall)).state === "new", "first device registers");
ok((await checkDevice(U(), DEV_A, hubCall)).state === "ok", "same device ok (cached)");
_clearDeviceCache();
ok((await checkDevice(U(), DEV_A, hubCall)).state === "ok", "same device ok (from store)");
let r = await checkDevice(U(), DEV_B, hubCall);
ok(r.state === "locked" && r.at === T && !r.requested, "second device locked");
ok((await checkDevice(U({ sub: "uid-other" }), DEV_B, hubCall)).state === "locked", "same number via another account still locked on another device");
ok((await checkDevice(U(), DEV_A, hubCall)).state === "ok", "first device still works after another tried");
ok(st.db.prepare("SELECT COUNT(*) n FROM devlock").get().n === 1, "one lock row per number");
// ── கடுமையான 1:1 (2026-12-06): சாதனத்துக்கும் ஒரே எண் · OTP-க்கு முன் `pre` பதிவு செய்யாது ──
const PRE = (phone, device) => hub.rpc("_dev", { uid: "pre", internal: true }, { op: "pre", phone, device });
ok((await PRE(PH, DEV_A)).state === "ok", "pre: bound pair → ok");
let pr = await PRE(PH, DEV_B);
ok(pr.state === "phoneOther" && pr.at === T && !pr.requested, "pre: number on another device → phoneOther (no SMS)");
pr = await PRE("+919000000002", DEV_A);
ok(pr.state === "deviceOther" && pr.phone === PH, "pre: device already has a number → deviceOther (no SMS)");
ok((await PRE("+919000000002", DEV_C)).state === "ok", "pre: fresh number + fresh device → ok");
ok(st.db.prepare("SELECT COUNT(*) n FROM devlock").get().n === 1, "pre never registers");
r = await checkDevice({ sub: "uid9", phone_number: "+919000000002" }, DEV_A, hubCall);
ok(r.state === "locked" && !r.requested, "check: second number on a bound device → locked, not registered");
ok(st.db.prepare("SELECT COUNT(*) n FROM devlock").get().n === 1, "still one row");
ok((await precheckDevice("9876", DEV_A, hubCall)).state === "badPhone", "precheckDevice: malformed number");
ok((await precheckDevice(PH, "", hubCall)).state === "device_required", "precheckDevice: no device id");
ok((await precheckDevice(PH, DEV_B, hubCall)).state === "phoneOther", "precheckDevice: phoneOther passthrough");
ok((await precheckDevice(PH, DEV_A, async () => { throw new Error("down"); })).state === "unchecked", "precheckDevice: store down → unchecked (not blocked)");
// இரண்டாவது எண் — தனிச் சாதனம்
ok((await checkDevice({ sub: "uid2", phone_number: "+919000000001" }, DEV_C, hubCall)).state === "new", "another number can register another device");
// internal மட்டும்
let threw = false; try { await hub.rpc("_dev", { uid: "uid1" }, { op: "check", phone: PH, device: DEV_B }); } catch (e) { threw = e.code === "forbidden"; }
ok(threw, "_dev not callable without internal flag");
threw = false; try { await hub.rpc("_dev", { uid: "uid1", internal: true }, { op: "check", phone: "9876", device: DEV_B }); } catch (e) { threw = e.code === "bad device"; }
ok(threw, "_dev rejects malformed phone");
// கோரிக்கை
T += 60000;
let q = await hub.rpc("_dev", { uid: "uid1", internal: true }, { op: "request", phone: PH, device: DEV_B, note: "புதிய கைபேசி" });
ok(q.requested, "change request stored");
ok((await hub.rpc("_dev", { uid: "uid1", internal: true }, { op: "request", phone: PH, device: DEV_A })).requested === false, "bound device cannot file a request");
r = await checkDevice(U(), DEV_B, hubCall);
ok(r.state === "locked" && r.requested, "locked device sees its request pending");
const ADMIN = { uid: "owner", admin: true };
let ov = await hub.rpc("admin", ADMIN, { op: "overview" });
ok(ov.devReqs.length === 1 && ov.devReqs[0].phone === PH && ov.devReqs[0].since === Date.UTC(2026, 11, 6, 6, 0, 0), "admin sees the request");
threw = false; try { await hub.rpc("admin", { uid: "uid1" }, { op: "devReset", phone: PH }); } catch (e) { threw = e.code === "forbidden"; }
ok(threw, "non-admin cannot reset");
// மறுப்பு
await hub.rpc("admin", ADMIN, { op: "devReset", phone: PH, approve: false });
ok((await hub.rpc("admin", ADMIN, { op: "overview" })).devReqs.length === 0, "rejected request removed");
ok((await checkDevice(U(), DEV_B, hubCall)).state === "locked", "after rejection still locked");
// ஒப்புதல்
await hub.rpc("_dev", { uid: "uid1", internal: true }, { op: "request", phone: PH, device: DEV_B });
await hub.rpc("admin", ADMIN, { op: "devReset", phone: PH, approve: true });
_clearDeviceCache();
ok((await checkDevice(U(), DEV_B, hubCall)).state === "new", "after approval the new device registers");
ok((await checkDevice(U(), DEV_A, hubCall)).state === "locked", "old device now locked");
// "என் தரவை நீக்கு" — பதிவு நீக்கம்
await hub.rpc("forget", { uid: "uid1" }, {});
_clearDeviceCache();
ok(st.db.prepare("SELECT COUNT(*) n FROM devlock WHERE phone=?").get(PH).n === 0, "forget removes the lock");
// DO அடைய முடியவில்லை → தடுக்காது
ok((await checkDevice(U(), DEV_A, async () => { throw new Error("down"); })).state === "unchecked", "store down → unchecked (not blocked)");
// வாயில்
const R = (h) => new Request("https://w/api/compute", { method: "POST", headers: h });
ok((await deviceGate({ PHONE_LOGIN: "off" }, { sub: "anon" }, R({}), "/api/compute", hubCall)) === null, "PHONE_LOGIN off → no gate");
for (const p of OPEN_PATHS) ok((await deviceGate({ PHONE_LOGIN: "on" }, { sub: "anon" }, R({}), p, hubCall)) === null, "open path: " + p);
let gt = await deviceGate({ PHONE_LOGIN: "on" }, { sub: "anon" }, R({ "X-Device-Id": DEV_A }), "/api/compute", hubCall);
ok(gt && gt.status === 401 && gt.json.error === "phone_required", "gate: phone required → 401");
_clearDeviceCache();
ok((await deviceGate({ PHONE_LOGIN: "on" }, U(), R({ "X-Device-Id": DEV_A }), "/api/compute", hubCall)) === null, "gate: registers & passes");
gt = await deviceGate({ PHONE_LOGIN: "on" }, U({ sub: "uid9" }), R({ "X-Device-Id": DEV_B }), "/api/compute", hubCall);
ok(gt && gt.status === 423, "gate: other device → 423");

// ── 3. Worker முழு வழி ──
const ID = await keyPair("fb1");
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  const u = String(url && url.url ? url.url : url);
  if (u.includes("securetoken@system.gserviceaccount.com")) return new Response(JSON.stringify({ keys: [ID.jwk] }), { headers: { "cache-control": "max-age=3600" } });
  if (u.includes("callmebot")) return new Response("ok");
  return realFetch(url, init);
};
const worker = (await import("../worker/src/index.js")).default;
const st2 = fakeState();
const hub2 = new BridgeHub(st2, {}, { now: () => Date.now() });
const BRIDGE = { idFromName: () => "hub", get: () => ({ fetch: (u, init) => hub2.fetch(u instanceof Request ? u : new Request(u, init)) }) };
const ORIGIN = "https://www.sathyaastro.com";
const env = (o = {}) => ({ FIREBASE_PROJECT_ID: PID, FIREBASE_PROJECT_NUMBER: NUM, FIREBASE_APP_ID: APPID, ALLOWED_ORIGINS: ORIGIN, BRIDGE, PHONE_LOGIN: "on", APP_CHECK: "monitor", ...o });
const idTok = (o = {}) => sign(ID, {}, { iss: `https://securetoken.google.com/${PID}`, aud: PID, sub: "w-uid1", iat: now(), exp: now() + 3600, auth_time: now(), phone_number: PH, firebase: { sign_in_provider: "phone", identities: { phone: [PH] } }, ...o });
async function call(path, { token, device, body = {}, e = env(), method = "POST", headers = {} } = {}) {
  const h = { Origin: ORIGIN, "Content-Type": "application/json", ...headers };
  if (token) h.Authorization = "Bearer " + token;
  if (device) h["X-Device-Id"] = device;
  const res = await worker.fetch(new Request("https://w" + path, { method, headers: h, body: method === "POST" ? JSON.stringify(body) : undefined }), e, {});
  let j = null; try { j = await res.json(); } catch (_) { j = null; }
  return { status: res.status, j, res };
}
_clearDeviceCache();
const anonTok = await idTok({ sub: "w-anon", phone_number: undefined, firebase: { sign_in_provider: "anonymous" } });
let w = await call("/api/auth/status", { token: anonTok, device: DEV_A });
ok(w.status === 200 && w.j.phoneLogin === true && w.j.device === "phone_required", "status: anonymous → phone_required");
ok(w.j.appCheck === "missing" && w.j.appCheckMode === "monitor", "status reports app check state");
w = await call("/api/compute", { token: anonTok, device: DEV_A, body: {} });
ok(w.status === 401 && w.j.error === "phone_required", "API without verified phone → 401 phone_required");
const phTok = await idTok();
w = await call("/api/auth/status", { token: phTok, device: DEV_A });
ok(w.status === 200 && w.j.device === "new" && w.j.phone === "+91••••••3210", "status: first verified device registers (masked phone)");
w = await call("/api/auth/status", { token: phTok, device: DEV_A });
ok(w.j.device === "ok", "status: same device ok");
w = await call("/api/rasi-palan", { token: phTok, device: DEV_A, body: { rashi: 0 } });
ok(w.status !== 401 && w.status !== 423, "bound device reaches the API (status " + w.status + ")");
w = await call("/api/rasi-palan", { token: phTok, device: DEV_B, body: { rashi: 0 } });
ok(w.status === 423 && w.j.error === "device_locked", "other device → 423 device_locked");
w = await call("/api/auth/status", { token: phTok, device: DEV_B });
ok(w.status === 200 && w.j.device === "locked" && w.j.since > 0 && !w.j.requested, "status on other device: locked");
w = await call("/api/auth/device-request", { token: phTok, device: DEV_B, body: { note: "x" } });
ok(w.status === 200 && w.j.requested === true, "other device can file a change request");
w = await call("/api/auth/status", { token: phTok, device: DEV_B });
ok(w.j.requested === true, "status shows request pending");
w = await call("/api/eph-grid", { token: anonTok, device: DEV_B, method: "GET" });
ok(w.status !== 401 && w.status !== 423, "eph-grid open without phone (status " + w.status + ")");
w = await call("/api/rasi-palan", { token: anonTok, device: DEV_A, body: { rashi: 0 }, e: env({ PHONE_LOGIN: "off" }) });
ok(w.status !== 401 && w.status !== 423, "PHONE_LOGIN off → anonymous works as before (status " + w.status + ")");
w = await call("/api/rasi-palan", { token: phTok, device: DEV_A, body: { rashi: 0 }, e: env({ APP_CHECK: "enforce" }) });
ok(w.status === 401 && w.j.error === "app_check", "APP_CHECK enforce without token → 401 app_check");
w = await call("/api/compute", { device: DEV_A });
ok(w.status === 401 && w.j.error === "unauthorized", "no ID token → unauthorized");
const pre = await worker.fetch(new Request("https://w/api/compute", { method: "OPTIONS", headers: { Origin: ORIGIN } }), env(), {});
const allow = pre.headers.get("Access-Control-Allow-Headers") || "";
ok(allow.includes("X-Firebase-AppCheck") && allow.includes("X-Device-Id"), "CORS allows the new headers");
globalThis.fetch = realFetch;

console.log(fails ? `✗ ${fails} AUTH/DEVICE-LOCK CHECKS FAILED (${pass} passed)` : `✓ ALL ${pass} AUTH/DEVICE-LOCK CHECKS PASSED`);
process.exit(fails ? 1 : 0);
