// கட்டண module சோதனை (worker/src/pay.js): விலை அட்டவணை, கையொப்பம், keys இல்லாமல் எதுவும் அனுமதிக்கப்படாமை, ஒரே payment மீண்டும் பயன்படாமை.
import { PRICES, payEnabled, priceTable, verifySignature, verifyPaid, createOrder } from "../worker/src/pay.js";
import { createHmac } from "node:crypto";
let fails = 0; const ok = (c, l) => { if (c) console.log("  ✓", l); else { fails++; console.log("  ✗", l); } };
ok(PRICES.chat === 4900 && PRICES.predict === 4900 && PRICES.daily === 1900, "விலைகள்: chat ₹49 · predict ₹49 · daily ₹19");
ok(JSON.stringify(priceTable()) === JSON.stringify({ chat: 49, predict: 49, daily: 19 }), "priceTable ரூபாயில்");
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
console.log(fails ? `✗ PAY TESTS: ${fails} failed` : "✓ ALL PAY TESTS PASSED"); if (fails) process.exit(1);
