// கட்டண module சோதனை (worker/src/pay.js): விலை அட்டவணை, கையொப்பம், keys இல்லாமல் எதுவும் அனுமதிக்கப்படாமை, ஒரே payment மீண்டும் பயன்படாமை.
import { PRICES, payEnabled, priceTable, verifySignature, verifyPaid, createOrder } from "../worker/src/pay.js";
import { createHmac } from "node:crypto";
let fails = 0; const ok = (c, l) => { if (c) console.log("  ✓", l); else { fails++; console.log("  ✗", l); } };
ok(PRICES.chat === 4900 && PRICES.predict === 4900 && PRICES.daily === 1200, "விலைகள்: chat ₹49 · predict ₹49 · daily ₹12");
ok(priceTable().chat === 49 && priceTable().daily === 12 && priceTable().full === 249 && priceTable().super === 399 && priceTable().porutham === 99 && priceTable().yearly === 149 && priceTable().marriage === 129, "priceTable ரூபாயில் (AI + அறிக்கைகள்)");
ok(payEnabled({}) === false && payEnabled({ RAZORPAY_KEY_ID: "a" }) === false && payEnabled({ RAZORPAY_KEY_ID: "a", RAZORPAY_KEY_SECRET: "b" }) === true, "payEnabled = இரு key-யும் இருந்தால் மட்டும்");
ok((await verifyPaid({}, { razorpay_order_id: "o", razorpay_payment_id: "p", razorpay_signature: "s" }, "chat")) === false, "keys இல்லாமல் verifyPaid false");
let threw = false; try { await createOrder({}, "chat"); } catch (_) { threw = true; } ok(threw, "keys இல்லாமல் createOrder பிழை");
const env = { RAZORPAY_KEY_ID: "rzp_test_x", RAZORPAY_KEY_SECRET: "secret123" };
const sig = createHmac("sha256", env.RAZORPAY_KEY_SECRET).update("order_1|pay_1").digest("hex");
ok((await verifySignature(env, "order_1", "pay_1", sig)) === true, "சரியான HMAC கையொப்பம் ஏற்கப்படும்");
ok((await verifySignature(env, "order_1", "pay_1", sig.replace(/^./, (c) => (c === "0" ? "1" : "0")))) === false, "தவறான கையொப்பம் நிராகரிப்பு");
ok((await verifySignature(env, "order_2", "pay_1", sig)) === false, "வேறு order-க்கு அதே கையொப்பம் நிராகரிப்பு");
// Razorpay API-ஐ fetch mock-இல்: order paid + kind chat → true; இரண்டாம் முறை (அதே payment) → false; kind மாறினால் → false
const realFetch = globalThis.fetch;
globalThis.fetch = async (url) => ({ ok: true, json: async () => ({ id: "order_1", status: "paid", amount: 4900, notes: { kind: "chat" } }) });
const body = { razorpay_order_id: "order_1", razorpay_payment_id: "pay_1", razorpay_signature: sig };
ok((await verifyPaid(env, body, "chat")) === true, "paid order + chat kind → ஏற்பு");
ok((await verifyPaid(env, body, "chat")) === false, "அதே payment மீண்டும் → நிராகரிப்பு (replay)");
const sig2 = createHmac("sha256", env.RAZORPAY_KEY_SECRET).update("order_1|pay_2").digest("hex");
ok((await verifyPaid(env, { ...body, razorpay_payment_id: "pay_2", razorpay_signature: sig2 }, "predict")) === false, "chat order-ஐ predict-க்குப் பயன்படுத்த முடியாது (kind/தொகை)");
// KV இருந்தால் KV-இல் பதிவு
const kv = new Map(); const envKv = { ...env, RL: { get: async (k) => kv.get(k) || null, put: async (k, v) => kv.set(k, v) } };
const sig3 = createHmac("sha256", env.RAZORPAY_KEY_SECRET).update("order_1|pay_3").digest("hex");
ok((await verifyPaid(envKv, { ...body, razorpay_payment_id: "pay_3", razorpay_signature: sig3 }, "chat")) === true && kv.has("pay:pay_3"), "KV இருந்தால் payment KV-இல் குறிக்கப்படும்");
ok((await verifyPaid(envKv, { ...body, razorpay_payment_id: "pay_3", razorpay_signature: sig3 }, "chat")) === false, "KV replay நிராகரிப்பு");
globalThis.fetch = realFetch;

// ── உரிமங்கள் (license.js + products.js) — 2026-12-02 ──
{
  const P = await import("../src/products.js");
  const L = await import("../worker/src/license.js");
  const b = { dobISO: "1981-01-29", time24: "10:51", lat: 8.7642, lon: 78.1348 };
  const ck = P.chartKey(b);
  ok(ck === "1981-01-29|10:51|8.76|78.13", "chartKey = தேதி|நேரம்|அட்சம்|தீர்க்கம் (0.01°)");
  ok(P.chartKey({ ...b, lat: 8.7649 }) === ck && P.chartKey({ ...b, lat: 8.77 }) !== ck, "chartKey வட்டம் 0.01°");
  ok(P.pairKey(b, { ...b, dobISO: "1985-05-05" }) === P.pairKey({ ...b, dobISO: "1985-05-05" }, b), "pairKey வரிசை பொருட்படாது");
  ok(P.covers("full", ck, "marriage", ck) && P.covers("super", ck, "career", ck) && !P.covers("marriage", ck, "career", ck), "full/super → பிரிவு அறிக்கை; பிரிவு → வேறு பிரிவு இல்லை");
  ok(!P.covers("full", ck, "yearly", P.yearlyKey(b, 2026)) && P.covers("super", ck, "yearly", P.yearlyKey(b, 2026)) && P.covers("yearly", P.yearlyKey(b, 2026), "yearly", P.yearlyKey(b, 2026)), "yearly: yearly/super மட்டும்");
  const pk = P.pairKey(b, { ...b, dobISO: "1985-05-05" }), ckG = P.chartKey({ ...b, lat: P.PORUTHAM_GEO.lat, lon: P.PORUTHAM_GEO.lon });
  ok(P.covers("super", ckG, "porutham", pk) && !P.covers("full", ckG, "porutham", pk), "porutham: ஜோடியில் ஒருவரின் super திறக்கும்; full திறக்காது");
  ok(!P.covers("full", "other", "marriage", ck), "வேறு ஜாதகக் குறி → இல்லை");
  const env = { RAZORPAY_KEY_ID: "rzp_test_x", RAZORPAY_KEY_SECRET: "secret123" };
  const tok = await L.signLicense(env, { product: "full", key: ck, paymentId: "pay_9" });
  ok(typeof tok === "string" && tok.includes("."), "signLicense token");
  const parsed = await L.parseLicense(env, tok);
  ok(parsed && parsed.product === "full" && parsed.key === ck && parsed.paymentId === "pay_9", "parseLicense மீட்பு");
  ok((await L.parseLicense(env, tok.slice(0, -2) + "zz")) === null, "கையொப்பம் மாற்றினால் நிராகரிப்பு");
  ok((await L.parseLicense({ ...env, RAZORPAY_KEY_SECRET: "other" }, tok)) === null, "வேறு ரகசியம் → நிராகரிப்பு");
  ok((await L.signLicense(env, { product: "chat", key: ck })) === null, "AI வகைக்கு உரிமம் இல்லை");
  ok((await L.licensed(env, [tok], "marriage", ck)) === true && (await L.licensed(env, tok, "yearly", P.yearlyKey(b, 2026))) === false, "licensed(): full → marriage ✓, yearly ✗");
  ok((await L.licensed({}, null, "full", ck)) === true, "சோதனைக் காலம் (Razorpay keys இல்லை) → எல்லாம் திறந்தே");
  ok((await L.licensed(env, null, "full", ck)) === false, "கட்டணம் இயக்கத்தில் + உரிமம் இல்லை → பூட்டு");
  // ── ஆண்டு உறுப்பினர் (2026-12-05) ──
  const now = Date.now(), DAY = 86400000;
  ok(P.PRICES.annual === 39900 && P.MEMBER.days === 365, "ஆண்டு உறுப்பினர் ₹399 / 365 நாள்");
  ok((await L.signLicense(env, { product: "annual", key: "uidA" })) === null, "உறுப்பினர் token-க்கு முடிவு நாள் கட்டாயம்");
  const mt = await L.signLicense(env, { product: "annual", key: "uidA", exp: now + 365 * DAY });
  const pm = await L.parseLicense(env, mt);
  ok(pm && pm.product === "annual" && pm.key === "uidA" && Math.abs(pm.exp - (now + 365 * DAY)) < 5, "உறுப்பினர் token: uid + முடிவு நாள்");
  const otherCk = P.chartKey({ ...b, dobISO: "1990-02-02" });
  ok(await L.licensed(env, [mt], "full", otherCk, "uidA") && await L.licensed(env, [mt], "porutham", P.pairKey(b, { ...b, dobISO: "1990-02-02" }), "uidA") && await L.licensed(env, [mt], "yearly", P.yearlyKey(b, 2027), "uidA"), "உறுப்பினர்: எந்த ஜாதகத்துக்கும் full/porutham/yearly");
  ok(!(await L.licensed(env, [mt], "full", ck, "uidB")) && !(await L.licensed(env, [mt], "full", ck)), "உறுப்பினர் token வேறு கணக்கில் / uid இல்லாமல் பயன்படாது");
  ok(!(await L.licensed(env, [mt], "full", ck, "uidA", now + 366 * DAY)), "காலம் முடிந்தால் பூட்டு");
  ok((await L.memberExp(env, [tok, mt], "uidA")) === pm.exp && (await L.memberExp(env, [mt], "uidB")) === 0, "memberExp: இந்தக் கணக்கின் முடிவு மட்டும்");
  ok(P.hasLicense([{ product: "annual", key: "uidA", exp: now + DAY }], "marriage", ck) && !P.hasLicense([{ product: "annual", key: "uidA", exp: now - DAY }], "marriage", ck), "client hasLicense: செயலில் உள்ள உறுப்பினர் மட்டும்");
  ok(P.memberUntil([{ product: "annual", exp: now + 5 * DAY }, { product: "annual", exp: now + 9 * DAY }, { product: "full", key: ck }]) === now + 9 * DAY && P.memberUntil([]) === 0, "memberUntil = நீண்ட முடிவு");
  ok(!P.covers("annual", "uidA", "annual", "uidA"), "உறுப்பினர் தன்னையே உள்ளடக்காது (புதுப்பிப்பு வாங்கலாம்)");
  { const wa = await import("../worker/src/wa-daily.js");
    const kv = new Map(); const envW = { RL: { get: async (k) => kv.get(k) || null, put: async (k, v) => kv.set(k, v), delete: async (k) => kv.delete(k) }, WA_TOKEN: "t", WA_PHONE_ID: "p", RAZORPAY_KEY_ID: "a", RAZORPAY_KEY_SECRET: "b" };
    const rf = globalThis.fetch; globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({ messages: [{ id: "m" }] }) });
    const r = await wa.waSubscribe(envW, "uidA", { phone: "9876543210", format: "text" }, now, async () => true, now + 200 * DAY);
    globalThis.fetch = rf;
    ok(r.ok && JSON.parse(kv.get("wa:uidA")).paidUntil === now + 200 * DAY, "உறுப்பினர்: WhatsApp சந்தா உறுப்பினர் முடிவு வரை (கட்டணம் இல்லை)"); }
  // computeYearlyReport அமைப்பு
  const c = await import("../worker/src/compute.js");
  const birth = { ...b, ayanamsaKey: "lahiri", nodeType: "mean", tz: "Asia/Kolkata", tzOffset: 5.5, name: "சோதனை" };
  const Y = c.computeYearlyReport(c.buildHoroscope(birth, null), birth, 2026);
  ok(Y && Y.year === 2026 && Y.months.length === 12 && Y.months.every((m) => m.forecast && m.forecast.planets && m.forecast.planets.length === 9) && Y.varsha && Y.varsha.varshaLagnaName, "ஆண்டுப் பலன் அறிக்கை: வர்ஷபலன் + 12 மாதம் × 9 கிரகம்");
  const prose = [];
  for (const M of Y.months) { if (M.sadeSati) prose.push(M.sadeSati.phase, M.sadeSati.stage, M.sadeSati.desc); if (M.guru) prose.push(M.guru.desc, M.guru.rashi); if (M.forecast) { prose.push(M.forecast.dasha && M.forecast.dasha.md, M.forecast.dasha && M.forecast.dasha.ad); for (const c of M.forecast.changes || []) prose.push(c.ta, c.to, c.from); for (const g of M.forecast.cautionDays || []) prose.push(g.reason, g.tara); } }
  if (Y.varsha) prose.push(Y.varsha.varshaLagnaName, Y.varsha.munthaName, Y.varsha.munthaLord, ...(Y.varsha.annualPlacements || []).flatMap((p) => [p.ta, p.rashi]));
  ok(!prose.filter(Boolean).some((x) => /[A-Za-z]/.test(String(x))), "ஆண்டுப் பலன் உரைப் புலங்களில் Latin எழுத்து இல்லை");
}
console.log(fails ? `✗ PAY TESTS: ${fails} failed` : "✓ ALL PAY TESTS PASSED"); if (fails) process.exit(1);
