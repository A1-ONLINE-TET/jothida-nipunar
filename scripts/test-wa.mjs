// WhatsApp தினசரிப் பஞ்சாங்கச் சந்தா (worker/src/wa-daily.js) — எண், சந்தா காலம், செய்தி உரை (தமிழ் மட்டும்), template params,
// cron (காலாவதி/நிறுத்தியவர் தவிர்ப்பு), webhook (நிறுத்து/தொடங்கு, கையொப்பம்). வெளிச் சேவை அழைக்கப்படுவதில்லை — fetch + KV போலி.
//   node scripts/test-wa.mjs
import {
  normalizePhone, maskPhone, isActive, waStatus, waSubscribe, waUpdate, waUnsubscribe, dayPanchangFor, dailyMessageText,
  dailyTemplateParams, sendWaDaily, sendWaReminders, waWebhookVerify, waSignatureOk, waWebhookHandle, SUB_DAYS, GRACE_DAYS, WA_KIND,
  STOP_RE, RESUME_RE,
} from "../worker/src/wa-daily.js";
import { PRICES } from "../src/products.js";

let pass = 0, fail = 0;
const ok = (c, label) => { if (c) pass++; else { fail++; console.log("  FAIL:", label); } };
const DAY = 86400000;

// ── போலி KV + fetch ──
const kv = () => { const m = new Map(); return {
  m, get: async (k) => (m.has(k) ? m.get(k) : null), put: async (k, v) => { m.set(k, v); }, delete: async (k) => { m.delete(k); },
  list: async ({ prefix }) => ({ keys: [...m.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })), list_complete: true }),
}; };
const sent = [];
globalThis.fetch = async (url, init) => {
  const body = JSON.parse(init.body); sent.push({ url: String(url), body });
  const bad = body.to === "919999999999";
  return { ok: !bad, status: bad ? 400 : 200, json: async () => (bad ? { error: { code: 131026 } } : { messages: [{ id: "wamid.1" }] }) };
};
const env = () => ({ RL: kv(), WA_TOKEN: "t", WA_PHONE_ID: "123", WA_APP_SECRET: "s3cret", WA_VERIFY_TOKEN: "verify-me" });

// ── எண் ──
ok(normalizePhone("98765 43210") === "919876543210", "10-digit → 91 prefix");
ok(normalizePhone("098765 43210") === "919876543210", "leading 0 stripped");
ok(normalizePhone("+91 98765-43210") === "919876543210", "with country code");
ok(normalizePhone("12345") === null && normalizePhone("1234567890") === null && normalizePhone("") === null, "invalid rejected");
ok(maskPhone("919876543210") === "91******3210", "masked");
ok(PRICES[WA_KIND] === 3000, "price in products.js");

// ── நிலை / சந்தா ──
ok((await waStatus({}, "u1")).enabled === false, "disabled without secrets");
const e = env(); const now = Date.UTC(2026, 11, 3, 1, 0, 0); // 2026-12-03 06:30 IST
const st0 = await waStatus(e, "u1", now);
ok(st0.enabled && st0.pay === false && st0.price === 30 && st0.days === SUB_DAYS && st0.sub === null, "status: enabled, trial, no sub");
ok((await waSubscribe(e, "u1", { phone: "12" }, now)).error === "bad phone", "subscribe: bad phone");
const s1 = await waSubscribe(e, "u1", { phone: "9876543210", format: "pdf", lang: "ta", geo: { lat: 13.0827, lon: 80.2707 }, nakIdx: 3, moonRashiIdx: 1, name: "கண்ணன்" }, now);
ok(s1.ok && s1.sub.active && s1.sub.format === "pdf" && s1.sub.phone === "91******3210", "subscribe ok");
ok(s1.sub.paidUntil === now + SUB_DAYS * DAY, "paidUntil = now + 30 days");
ok(s1.welcome === true && sent.length === 1 && sent[0].body.to === "919876543210" && /சந்தா தொடங்கியது/.test(sent[0].body.text.body), "welcome text sent");
ok(await e.RL.get("wap:919876543210") === "u1", "phone → uid index");
const s2 = await waSubscribe(e, "u1", { phone: "9876543210", format: "text" }, now + 5 * DAY);
ok(s2.ok && s2.sub.paidUntil === now + 60 * DAY && s2.welcome === false, "renew extends from current expiry; no second welcome");
const rec = JSON.parse(await e.RL.get("wa:u1"));
ok(rec.geo.lat === 13.08 && rec.geo.lon === 80.27 && rec.nakIdx === 3 && rec.moonRashiIdx === 1 && rec.name === "கண்ணன்" && rec.format === "text", "record fields (coarse geo kept on renew)");
ok(isActive({ paidUntil: now, stopped: false }, now + (GRACE_DAYS * DAY) - 1) && !isActive({ paidUntil: now, stopped: false }, now + GRACE_DAYS * DAY), "grace period 3 days");
const u1 = await waUpdate(e, "u1", { format: "pdf" }, now);
ok(u1.ok && u1.sub.format === "pdf", "update format");
const u2 = await waUpdate(e, "u1", { phone: "9123456789" }, now);
ok(u2.ok && u2.sub.phone === "91******6789" && (await e.RL.get("wap:919876543210")) === null && (await e.RL.get("wap:919123456789")) === "u1", "update phone re-indexes");
ok((await waUpdate(e, "nobody", { format: "pdf" }, now)).error === "no subscription", "update without sub");

// ── கட்டணம் இயங்கும்போது சான்று கட்டாயம் ──
const ep = { ...env(), RAZORPAY_KEY_ID: "rzp_test", RAZORPAY_KEY_SECRET: "sec" };
ok((await waSubscribe(ep, "u9", { phone: "9876543210" }, now)).error === "payment", "pay enabled → payment proof required");
ok((await waStatus(ep, "u9", now)).pay === true, "status.pay true with Razorpay keys");

// ── செய்தி உரை (தமிழ் மட்டும்) ──
const p = dayPanchangFor(13.0827, 80.2707, new Date(2026, 11, 3, 6, 30));
const r1 = { ...rec, format: "text" };
const txt = dailyMessageText(r1, p);
const stripAllowed = (s) => s.replace(/https?:\/\/\S+/g, "").replace(/\b(Sathya Astro|PDF|WhatsApp)\b/g, "");
ok(!/[A-Za-z]/.test(stripAllowed(txt)), "daily text: no Latin outside URL/brand: " + txt.split("\n").find((l) => /[A-Za-z]/.test(stripAllowed(l))));
ok(/திதி|நட்சத்திரம்/.test(txt) && /ராகு/.test(txt) && /நல்ல நேரம்/.test(txt), "daily text has tithi/nak/rahu/good hours");
ok(/உங்கள் தினப்பலன்: https:\/\/www\.sathyaastro\.com\/\?open=daily/.test(txt), "text format → daily link");
const txtPdf = dailyMessageText({ ...rec, format: "pdf" }, p);
ok(/PDF: https:\/\/www\.sathyaastro\.com\/\?open=daily&pdf=1/.test(txtPdf), "pdf format → pdf link");
ok(/கண்ணன்/.test(txt) && /தாரா|சந்திராஷ்டம/.test(txt), "personal line (name + tara)");
ok(/உங்கள் ராசி \(.+\) —/.test(txt), "rasi palan line (moon-sign gochara mood)");
ok(!/undefined|NaN|null|\(.*\)$/m.test(txt.replace(/\(.*வரை\)/g, "")), "no undefined/NaN");
const params = dailyTemplateParams(r1, p);
ok(Array.isArray(params) && params.length === 8, "template: 8 params");
ok(params.every((x) => typeof x === "string" && !/[\n\t]/.test(x) && x.length <= 180 && x.length > 0 && !/ {2,}/.test(x)), "template params: no newline/tabs, ≤180, non-empty");
ok(!/[A-Za-z]/.test(params.join(" ")), "template params Tamil only");
ok(dayPanchangFor(28.61, 77.21, new Date(2026, 11, 3, 6, 30)).sunrise !== p.sunrise, "panchangam depends on place");

// ── cron: அனுப்புதல் ──
sent.length = 0;
const ec = env();
const put = (uid, r) => ec.RL.put(`wa:${uid}`, JSON.stringify(r));
const base = { phone: "919876543210", format: "text", lang: "ta", geo: { lat: 13.08, lon: 80.27 }, nakIdx: 3, moonRashiIdx: 1, name: "அ", since: now, paidUntil: now + 10 * DAY, stopped: false };
await put("a", base);                                            // செயலில், சாளரம் மூடியது → template
await put("b", { ...base, lastInbound: now - 3600e3 });          // 24 மணி சாளரம் திறந்தது → உரை
await put("c", { ...base, paidUntil: now - 10 * DAY });          // காலாவதி
await put("d", { ...base, stopped: true });                      // நிறுத்தியவர்
await put("e", { ...base, phone: "919999999999" });              // WhatsApp-இல் இல்லாத எண் → 131026 → stopped
const res = await sendWaDaily(ec, now);
ok(res.sent === 2 && res.expired === 1 && res.stopped === 1 && res.failed === 1, "cron counts: " + JSON.stringify(res));
ok(sent.some((s) => s.body.type === "template" && s.body.template.name === "daily_panchangam" && s.body.template.language.code === "ta"), "closed window → template daily_panchangam (ta)");
ok(sent.some((s) => s.body.type === "text" && s.body.to === "919876543210"), "open window → plain text");
ok(JSON.parse(await ec.RL.get("wa:e")).stopped === true, "131026 → marked stopped");
{ // KV எழுத்துச் சிக்கனம்: வெற்றியில் பதிவு மீண்டும் எழுதப்படாது; தோல்வியில் (failCount/stopped மாற்றம்) மட்டும் எழுதும்
  let writes = 0; const realPut = ec.RL.put.bind(ec.RL); ec.RL.put = async (...a) => { writes++; return realPut(...a); };
  await sendWaDaily(ec, now + 86400e3 * 0); ec.RL.put = realPut;
  ok(writes === 0, "success → no KV write (only state changes are written): " + writes);
  ok(JSON.parse(await ec.RL.get("wa:a")).failCount === undefined, "successful subscriber record unchanged");
}
ok((await sendWaDaily({ RL: kv() }, now)).skipped === "disabled", "cron no-op without secrets");

// ── நினைவூட்டல் ──
sent.length = 0;
const er = env();
await er.RL.put("wa:x", JSON.stringify({ ...base, paidUntil: now + 2 * DAY }));
await er.RL.put("wa:y", JSON.stringify({ ...base, paidUntil: now + 20 * DAY }));
await er.RL.put("wa:z", JSON.stringify({ ...base, paidUntil: now + 2 * DAY, reminded: String(now + 2 * DAY) }));
const rr = await sendWaReminders(er, now);
ok(rr.sent === 1 && sent.length === 1 && /புதுப்பி/.test(sent[0].body.text.body), "reminder only within 3 days and once");
ok((await sendWaReminders(er, now)).sent === 0, "reminder not repeated");

// ── webhook ──
const ew = env();
const v1 = waWebhookVerify(ew, new URL("https://x/api/wa/webhook?hub.mode=subscribe&hub.verify_token=verify-me&hub.challenge=abc"));
ok(v1.status === 200 && (await v1.text()) === "abc", "verify ok → challenge echoed");
ok(waWebhookVerify(ew, new URL("https://x/api/wa/webhook?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=abc")).status === 403 && waWebhookVerify({ RL: kv() }, new URL("https://x/?hub.mode=subscribe&hub.challenge=abc")).status === 403, "verify rejects wrong/missing token");
const raw = JSON.stringify({ object: "whatsapp_business_account", entry: [{ changes: [{ value: { messages: [{ from: "919876543210", type: "text", text: { body: "நிறுத்து" } }] } }] }] });
const key = await crypto.subtle.importKey("raw", new TextEncoder().encode("s3cret"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
const hex = [...new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw)))].map((b) => b.toString(16).padStart(2, "0")).join("");
ok(await waSignatureOk(ew, raw, "sha256=" + hex), "signature valid");
ok(!(await waSignatureOk(ew, raw + " ", "sha256=" + hex)) && !(await waSignatureOk(ew, raw, "sha256=" + "0".repeat(64))) && !(await waSignatureOk({ RL: kv() }, raw, "sha256=" + hex)), "signature invalid / no secret");
await ew.RL.put("wa:w", JSON.stringify(base)); await ew.RL.put("wap:919876543210", "w");
sent.length = 0;
const h1 = await waWebhookHandle(ew, JSON.parse(raw), now);
ok(h1.handled === 1 && h1.stopped === 1 && JSON.parse(await ew.RL.get("wa:w")).stopped === true && sent.length === 1 && /நிறுத்தப்பட்டன/.test(sent[0].body.text.body), "STOP → stopped + confirmation");
const h2 = await waWebhookHandle(ew, { entry: [{ changes: [{ value: { messages: [{ from: "919876543210", type: "text", text: { body: "தொடங்கு" } }] } }] }] }, now);
ok(h2.resumed === 1 && JSON.parse(await ew.RL.get("wa:w")).stopped === false, "resume");
const h3 = await waWebhookHandle(ew, { entry: [{ changes: [{ value: { messages: [{ from: "919876543210", type: "text", text: { body: "நன்றி" } }] } }] }] }, now + 1000);
ok(h3.handled === 1 && h3.stopped === 0 && JSON.parse(await ew.RL.get("wa:w")).lastInbound === now + 1000, "other text → lastInbound only");
ok((await waWebhookHandle(ew, { entry: [{ changes: [{ value: { messages: [{ from: "911111111111", type: "text", text: { body: "stop" } }] } }] }] }, now)).handled === 0, "unknown number ignored");
ok((await waWebhookHandle(ew, { entry: [{ changes: [{ value: { messages: [{ from: "919876543210", type: "text", text: { body: "STOP" } }] } }] }] }, now)).stopped === 1, "English STOP");
ok(STOP_RE.test("நிறுத்து") && STOP_RE.test("நிறுத்தவும் please") && STOP_RE.test(" Stop") && STOP_RE.test("बंद करो") && !STOP_RE.test("stopped?") && !STOP_RE.test("நிறுத்துங்கள்"), "STOP_RE word forms (Unicode boundary)");
ok(RESUME_RE.test("தொடங்கு") && RESUME_RE.test("resume") && !RESUME_RE.test("தொடங்குவது எப்போது"), "RESUME_RE word boundary (Unicode)");

// ── நிறுத்து (கணக்குப் பக்கம்) ──
const un = await waUnsubscribe(ew, "w");
ok(un.ok && (await ew.RL.get("wa:w")) === null && (await ew.RL.get("wap:919876543210")) === null, "unsubscribe deletes record + index");

console.log(fail === 0 ? `✓ ALL ${pass} WA CHECKS PASSED` : `✗ ${fail} WA CHECKS FAILED (${pass} passed)`);
process.exit(fail ? 1 : 0);
