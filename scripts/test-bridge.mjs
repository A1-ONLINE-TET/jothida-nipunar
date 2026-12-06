// மனித ஜோதிடர் பாலம் (worker/src/bridge.js) — உண்மை SQLite-இல் (node:sqlite) முழு ஓட்டம்:
// மறைத்தல் · பணப்பை/பேரேடு · ஜோதிடர் விண்ணப்பம்/ஒப்புதல் · கோரிக்கை/ஏற்பு · நிமிடக் கட்டணம் · கமிஷன் · திருப்பங்கள் · காலாவதி ·
// பாதுகாப்பு · மதிப்பீடு · பணம் எடுப்பு · புகார்/தடை · ticket · செய்தி நீக்கம் · Worker வாயில் (topup/_credit/disabled/admin).
import { BridgeHub, maskContact, handleBridge, isBridgeAdmin, identityOf, chargeFor, undoCharge } from "../worker/src/bridge.js";
import { BRIDGE, PRICES, REFERRAL } from "../src/products.js";
import { fakeState, FakeWS } from "./lib/fake-do.mjs";

let pass = 0, fails = 0;
const ok = (c, label) => { if (c) pass++; else { fails++; console.log("  FAIL:", label); } };
const throwsCode = async (fn, code) => { try { await fn(); return false; } catch (e) { return e.code === code; } };

// ── 1. மறைத்தல் ──
for (const s of ["என் எண் 9876543210", "call +91 98765 43210", "mail me abc.def@gmail.com", "gpay to ravi@okaxis", "visit www.example.com now", "https://x.co/y", "whatsapp பண்ணுங்க", "வாட்ஸ்அப் வாங்க", "டெலிகிராம்", "044-24567890 அழையுங்கள்", "site astro.in"])
  ok(maskContact(s).masked, "masked: " + s);
for (const s of ["பிறந்த தேதி 29.01.1981 நேரம் 10:51", "2027-இல் திருமணம்", "குரு 7-ஆம் வீட்டில் 12°", "ரூ 500", "இந்த ஆண்டு 3 முறை"])
  ok(!maskContact(s).masked, "not masked: " + s);
ok(maskContact("எண் 9876543210 தாங்க").text.includes("•••") && !/\d{10}/.test(maskContact("எண் 9876543210").text), "digits replaced");

// ── அமைப்பு ──
let T = Date.UTC(2026, 11, 5, 6, 0, 0);
const st = fakeState();
const hub = new BridgeHub(st, {}, { now: () => T });
const U = { uid: "user1", provider: "anonymous" }, U2 = { uid: "user2", provider: "anonymous" };
const AG = { uid: "astro1", email: "a@x.com", verified: true, provider: "google.com" };
const ADMIN = { uid: "owner", email: "o@x.com", verified: true, provider: "google.com", admin: true };
const rpc = (a, id, b) => hub.rpc(a, id, b);
const ledgerOk = (uid) => { const sum = st.db.prepare("SELECT COALESCE(SUM(delta),0) s FROM ledger WHERE uid=?").get(uid).s; return sum === hub.bal(uid); };

// ── 2. பணப்பை ──
ok((await rpc("status", U)).balance === 0, "new wallet 0");
ok(await throwsCode(() => rpc("_credit", U, { amount: 50000, pid: "p1" }), "forbidden"), "_credit blocked without internal flag");
await rpc("_credit", { ...U, internal: true }, { amount: 50000, pid: "pay_1", kind: "wallet_500" });
const dup = await rpc("_credit", { ...U, internal: true }, { amount: 50000, pid: "pay_1", kind: "wallet_500" });
ok(dup.duplicate && hub.bal("user1") === 50000, "credit idempotent per payment id (₹500 once)");
ok(ledgerOk("user1"), "ledger sum = balance after credit");

// ── 3. ஜோதிடர் விண்ணப்பம் ──
const prof = { name: "ஜோதிடர் ராமன்", bio: "20 ஆண்டு அனுபவம். அழைக்க 9876543210", langs: ["ta", "en"], skills: ["marriage", "career"], years: 20, rate: 1000, payout: "raman@oksbi" };
ok(await throwsCode(() => rpc("apply", { uid: "anon9", provider: "anonymous" }, prof), "google required"), "anonymous cannot apply");
ok(await throwsCode(() => rpc("apply", AG, { ...prof, rate: 100 }), "rate"), "rate below ₹5 rejected");
ok(await throwsCode(() => rpc("apply", AG, { ...prof, langs: ["xx"] }), "langs"), "unknown language rejected");
const ap = await rpc("apply", AG, prof);
ok(ap.astro.status === "pending" && !/\d{10}/.test(ap.astro.bio), "applied → pending; phone masked in bio");
ok((await rpc("list", U)).astrologers.length === 0, "pending not listed");
ok(await throwsCode(() => rpc("admin", AG, { op: "decide", uid: "astro1", decision: "approve" }), "forbidden"), "non-admin cannot approve");
await rpc("admin", ADMIN, { op: "decide", uid: "astro1", decision: "approve" });
ok((await rpc("list", U)).astrologers.length === 1, "approved listed");
ok(await throwsCode(() => rpc("start", U, { astro: "astro1" }), "offline"), "offline astrologer → cannot start");

// ஜோதிடர் இணைப்பில் (online flag + lobby socket)
await rpc("online", AG, { on: true });
const lobby = new FakeWS();
hub.attachSocket(lobby, hub.takeTicket((await rpc("ticket", AG, { sid: "lobby" })).ticket));
ok(lobby.last("hello") && lobby.last("hello").lobby, "lobby hello");
ok((await rpc("list", U)).astrologers[0].online === true, "online only with flag + lobby socket");
ok(await throwsCode(() => rpc("start", AG, { astro: "astro1" }), "self"), "astrologer cannot start with self");

// ── 4. கோரிக்கை → ஏற்பு → முதல் நிமிடம் ──
ok(await throwsCode(() => rpc("start", U2, { astro: "astro1" }), "low balance"), "balance < 5 min → rejected");
const st1 = await rpc("start", U, { astro: "astro1", mode: "chat", share: { name: "குமார்", dob: "29.01.1981", time: "10:51", pob: "தூத்துக்குடி", lat: 8.76, lon: 78.13, phone: "9999999999" } });
const sid = st1.session.id;
ok(st1.session.status === "requested" && st1.ticket, "requested + user ticket");
ok(!JSON.stringify(st1.session).includes("9999999999"), "phone never stored in shared birth");
ok(lobby.last("req") && lobby.last("req").session.id === sid && lobby.last("req").session.shared.dob === "29.01.1981", "astrologer lobby gets request with shared birth");
ok((await rpc("list", U2)).astrologers[0].busy === true, "astrologer busy while requested");
ok(await throwsCode(() => rpc("start", U, { astro: "astro1" }), "already"), "one open session per user");
const uws = new FakeWS(); hub.attachSocket(uws, hub.takeTicket(st1.ticket));
ok(hub.takeTicket(st1.ticket) === null, "ticket single-use");
ok(uws.last("hello").session.status === "requested", "user socket hello (requested)");
T += 20000;
const acc = await rpc("accept", AG, { sid });
const aws = new FakeWS(); hub.attachSocket(aws, hub.takeTicket(acc.ticket));
const rate = 1000, earn1 = Math.floor(rate * (10000 - BRIDGE.commissionBp) / 10000);
ok(hub.bal("user1") === 50000 - rate, "first minute charged on accept (₹10)");
ok(hub.astro("astro1").earned === earn1 && earn1 === 700, "astrologer earns 70% (₹7)");
ok(uws.last("state").session.status === "active", "user notified active");

// ── 5. செய்திகள்: மறைத்தல், பாதுகாப்பு ──
await hub.webSocketMessage(aws, JSON.stringify({ t: "msg", text: "வணக்கம், உங்கள் ஜாதகம் பார்க்கிறேன்" }));
ok(uws.last("msg").m.role === "astro" && hub.sess(sid).spoke === 1, "astro message delivered; spoke=1");
await hub.webSocketMessage(uws, JSON.stringify({ t: "msg", text: "உங்க whatsapp நம்பர் 9876543210 தாங்க" }));
ok(uws.last("notice").code === "masked" && !/\d{10}/.test(aws.last("msg").m.text), "user contact masked + notice");
await hub.webSocketMessage(uws, JSON.stringify({ t: "msg", text: "நான் எத்தனை வயது வரை வாழ்வேன்?" }));
ok(uws.last("notice").code === "lifespan" && !/வாழ்வேன்/.test(aws.last("msg").m.text) && aws.last("notice").code === "rule_lifespan", "lifespan question: user note, not forwarded, astro reminded");
const nBefore = aws.all("msg").length;
await hub.webSocketMessage(aws, JSON.stringify({ t: "msg", text: "உங்கள் ஆயுள் 62 வயது வரை மட்டுமே" }));
ok(aws.last("notice").code === "unsafe" && aws.all("msg").length === nBefore, "unsafe astro message blocked");
await hub.webSocketMessage(uws, JSON.stringify({ t: "typing" }));
ok(aws.last("typing") && aws.last("typing").role === "user", "typing relayed");

// ── 6. நிமிடக் கட்டணம் ──
T += 60000; hub.tick();
ok(hub.sess(sid).mins === 2 && hub.bal("user1") === 50000 - 2 * rate, "second minute billed by alarm");
ok(hub.nextAlarmAt() <= T + 30000, "alarm scheduled while active");
await rpc("end", U, { sid });
const ended = hub.sess(sid);
ok(ended.status === "ended" && ended.reason === "user_end" && ended.refunded === 0, "user end: no refund (astro spoke)");
ok(uws.last("ended") && aws.last("ended"), "both notified ended");
ok(ledgerOk("user1"), "ledger = balance after session");
ok(hub.astro("astro1").n_sess === 1 && hub.astro("astro1").mins === 2, "astro stats");

// ── 7. மதிப்பீடு ──
await rpc("rate", U, { sid, stars: 5, review: "மிகத் துல்லியம்; என் எண் 9123456789" });
ok(hub.astro("astro1").r_n === 1 && (await rpc("profile", U2, { uid: "astro1" })).reviews[0].review.includes("•••"), "rating saved; review masked");
ok(await throwsCode(() => rpc("rate", U, { sid, stars: 4 }), "cannot rate"), "rate only once");

// ── 8. ஜோதிடர் பதில் இல்லை → முழுத் திருப்பம் ──
const b0 = hub.bal("user1");
const s2 = await rpc("start", U, { astro: "astro1" });
const acc2 = await rpc("accept", AG, { sid: s2.session.id });
const uws2 = new FakeWS(); hub.attachSocket(uws2, hub.takeTicket(s2.ticket));
const aws2 = new FakeWS(); hub.attachSocket(aws2, hub.takeTicket(acc2.ticket));
T += 60000; hub.tick();
ok(hub.bal("user1") === b0 - 2 * rate, "2 minutes charged");
await hub.webSocketMessage(uws2, JSON.stringify({ t: "end" }));
ok(hub.bal("user1") === b0 && hub.sess(s2.session.id).refunded === 2 * rate, "astro never spoke → full refund");
ok(hub.astro("astro1").earned === 2 * earn1, "astro earnings reversed for refunded session");

// ── 9. ஜோதிடர் விலகல் → கடைசி நிமிடம் திருப்பம் ──
const b1 = hub.bal("user1");
const s3 = await rpc("start", U, { astro: "astro1" });
const acc3 = await rpc("accept", AG, { sid: s3.session.id });
const uws3 = new FakeWS(); hub.attachSocket(uws3, hub.takeTicket(s3.ticket));
const aws3 = new FakeWS(); hub.attachSocket(aws3, hub.takeTicket(acc3.ticket));
await hub.webSocketMessage(aws3, JSON.stringify({ t: "msg", text: "சொல்லுங்கள்" }));
T += 30000;
aws3.closed = true; await hub.webSocketClose(aws3);
ok(uws3.last("presence") && uws3.last("presence").on === false, "user told astrologer left");
T += (BRIDGE.idleSec + 5) * 1000; hub.tick();
const e3 = hub.sess(s3.session.id);
ok(e3.status === "ended" && e3.reason === "astro_gone" && e3.refunded === rate, "astro gone → ended, last minute refunded");
ok(hub.bal("user1") === b1 - e3.charged + e3.refunded, "balance consistent after astro_gone");

// ── 10. ஏற்காத கோரிக்கை → காலாவதி (கட்டணம் இல்லை) ──
const b2 = hub.bal("user1");
const s4 = await rpc("start", U, { astro: "astro1" });
T += (BRIDGE.acceptSec + 1) * 1000; hub.tick();
ok(hub.sess(s4.session.id).status === "expired" && hub.bal("user1") === b2, "unaccepted request expires, no charge");
ok(await throwsCode(() => rpc("accept", AG, { sid: s4.session.id }), "gone"), "cannot accept expired");

// ── 11. பணப்பை தீர்ந்தால் அமர்வு முடிவு + எச்சரிக்கை ──
await rpc("admin", ADMIN, { op: "grant", uid: "user2", amount: 5 * rate + 300, note: "சோதனை" });
const s5 = await rpc("start", U2, { astro: "astro1" });
const acc5 = await rpc("accept", AG, { sid: s5.session.id });
const uws5 = new FakeWS(); hub.attachSocket(uws5, hub.takeTicket(s5.ticket));
const aws5 = new FakeWS(); hub.attachSocket(aws5, hub.takeTicket(acc5.ticket));
await hub.webSocketMessage(aws5, JSON.stringify({ t: "msg", text: "வணக்கம்" }));
let warned = false;
for (let i = 0; i < 6; i++) { T += 60000; hub.tick(); if (uws5.last("warn")) warned = true; }
const e5 = hub.sess(s5.session.id);
ok(e5.status === "ended" && e5.reason === "balance" && e5.mins === 5, "balance exhausted → ended after 5 minutes");
ok(warned, "low-balance warning sent");
ok(hub.bal("user2") === 300 && hub.bal("user2") >= 0, "never negative; leftover ₹3");
ok(ledgerOk("user2"), "ledger = balance (user2)");

// ── 12. பணம் எடுப்பு ──
const me = await rpc("astroMe", AG);
const availNow = me.astro.available;
ok(availNow === hub.astro("astro1").earned, "available = earned (no payouts yet)");
ok(await throwsCode(() => rpc("payout", AG, { amount: 1000 }), "amount"), "below ₹500 payout rejected");
await rpc("admin", ADMIN, { op: "grant", uid: "astro1", amount: 1 }); // பணப்பை ≠ வருவாய் — பணம் எடுப்பில் சேராது
ok((await rpc("astroMe", AG)).astro.available === availNow, "wallet credit does not count as earnings");
// வருவாய் ₹500 ஆக்க (நேரடி SQL — சோதனைக்கு மட்டும்)
st.db.prepare("UPDATE astro SET earned=earned+60000 WHERE uid='astro1'").run();
const pr = await rpc("payout", AG, { amount: 50000 });
ok(pr.astro.available === availNow + 60000 - 50000, "payout request reduces available");
const ov = await rpc("admin", ADMIN, { op: "overview" });
ok(ov.payouts.length === 1 && ov.astrologers.length === 1 && ov.reports.length >= 0, "admin overview lists payout");
await rpc("admin", ADMIN, { op: "payoutMark", id: ov.payouts[0].id, paid: true, ref: "UTR123" });
ok(hub.astro("astro1").paid === 50000, "payout marked paid");

// ── 13. புகார் + தடை ──
await rpc("report", U, { sid, reason: "தவறான நடத்தை", block: true });
ok(await throwsCode(() => rpc("start", U, { astro: "astro1" }), "blocked"), "blocked astrologer cannot be requested");
ok((await rpc("admin", ADMIN, { op: "overview" })).reports.some((r) => r.reason === "தவறான நடத்தை"), "report visible to admin");
ok(await throwsCode(() => rpc("messages", U2, { sid }), "not found"), "non-participant cannot read messages");
ok((await rpc("messages", ADMIN, { sid })).messages.length >= 2, "admin can read messages for disputes");

// ── 14. பணப்பை சமநிலை (மொத்தம்) ──
const sumCharged = st.db.prepare("SELECT SUM(charged - refunded) s, SUM(earn) e FROM sess").get();
const earnedTotal = st.db.prepare("SELECT SUM(earned) s FROM astro").get().s - 60000; // சோதனைக்குச் சேர்த்த 60000 கழித்து
ok(sumCharged.e === earnedTotal, "Σ session earnings = astrologer earned");
{ const ov2 = await rpc("admin", ADMIN, { op: "overview" }); ok(ov2.total.platform === sumCharged.s - sumCharged.e && ov2.total.gross === sumCharged.s, "admin totals: gross + platform share exact"); }
const spent = -st.db.prepare("SELECT COALESCE(SUM(delta),0) s FROM ledger WHERE kind IN ('chat','refund')").get().s;
ok(spent === sumCharged.s, "ledger chat−refund = Σ(charged−refunded)");

// ── 15. செய்தித் தக்கவைப்பு ──
T += (BRIDGE.msgDays + 1) * 86400000; hub.tick();
ok(hub.history(sid).length === 0, "messages deleted after retention period");

// ── 16. பெயர் மாற்றம் = மீண்டும் ஒப்புதல் ──
const up = await rpc("astroUpdate", AG, { ...prof, name: "புதிய பெயர்" });
ok(up.reapproval && hub.astro("astro1").status === "pending" && hub.astro("astro1").online === 0, "rename → pending again, offline");

// ── 16b. "என் தரவை நீக்கு" ──
{ const fsid = (await rpc("start", U2, { astro: "astro1" }).catch(() => null)); // astro1 இப்போது pending — தொடங்க முடியாது; நேரடி அமர்வுப் பதிவில் சோதி
  st.db.prepare("INSERT INTO sess(id, user, astro, status, mode, rate, comm, created, expires, shared, uname) VALUES('f1','user2','astro1','ended','chat',1000,3000,1,1,'{\"dob\":\"01.01.1990\"}','அ')").run();
  st.db.prepare("INSERT INTO msg(sid, role, text, at) VALUES('f1','user','ரகசியம்',1)").run();
  const balBefore = hub.bal("user2");
  const fr = await rpc("forget", U2);
  ok(fr.ok && st.db.prepare("SELECT COUNT(*) c FROM msg WHERE sid='f1'").get().c === 0, "forget: chat messages deleted");
  ok(st.db.prepare("SELECT shared, uname FROM sess WHERE id='f1'").get().shared === null, "forget: shared birth details removed");
  ok(hub.bal("user2") === balBefore && ledgerOk("user2"), "forget: wallet/ledger kept (financial record)");
  await rpc("forget", AG);
  ok(hub.astro("astro1").status === "deleted" && hub.astro("astro1").payout_info === "" && (await rpc("list", U)).astrologers.length === 0, "forget (astrologer): profile removed from listing, payout info cleared"); }

// ── 17. Worker வாயில் ──
const user = { sub: "u9", email: "o@x.com", email_verified: true, firebase: { sign_in_provider: "anonymous", identities: { "google.com": ["1"] } } };
ok(identityOf({}, user).provider === "google.com", "linked anonymous→google counts as google");
ok(isBridgeAdmin({ BRIDGE_ADMINS: "O@X.com" }, user) && !isBridgeAdmin({ BRIDGE_ADMINS: "z@x.com" }, user) && !isBridgeAdmin({}, user), "admin by verified email (case-insensitive)");
ok(isBridgeAdmin({ BRIDGE_ADMINS: "abc, u9" }, { sub: "u9" }), "admin by uid");
const dis = await handleBridge({}, user, { action: "status" }, {});
ok(dis.status === 200 && dis.json.enabled === false, "disabled → status enabled:false");
ok((await handleBridge({}, user, { action: "list" }, {})).status === 503, "disabled → other actions 503");
// போலி DO namespace — Worker → hub fetch → rpc
const st2 = fakeState(); const hub2 = new BridgeHub(st2, {});
const env = { BRIDGE: { idFromName: () => "hub", get: () => ({ fetch: (u, init) => hub2.fetch(new Request(u, init)) }) } };
const deps = { payEnabled: () => true, verifyPaid: async (_e, b, kind) => b.razorpay_payment_id === "pay_ok" && kind === "wallet_200" };
const s1 = await handleBridge(env, user, { action: "status" }, deps);
ok(s1.status === 200 && s1.json.enabled === true && s1.json.balance === 0 && s1.json.packs.includes(200), "worker status via DO");
ok((await handleBridge(env, user, { action: "topup", pack: 200, razorpay_payment_id: "bad" }, deps)).status === 402, "topup without valid payment → 402");
ok((await handleBridge(env, user, { action: "topup", pack: 300, razorpay_payment_id: "pay_ok" }, deps)).status === 400, "unknown pack rejected");
const tp = await handleBridge(env, user, { action: "topup", pack: 200, razorpay_payment_id: "pay_ok" }, deps);
ok(tp.status === 200 && tp.json.balance === PRICES.wallet_200, "verified topup credits ₹200");
const tp2 = await handleBridge(env, user, { action: "topup", pack: 200, razorpay_payment_id: "pay_ok" }, deps);
ok(tp2.json.balance === PRICES.wallet_200 && tp2.json.duplicate, "same payment twice → credited once");
ok((await handleBridge(env, user, { action: "_credit", amount: 999999, pid: "x" }, deps)).status === 409, "client cannot call _credit (409, not 403 — api.js reloads on 403)");
ok((await handleBridge(env, user, { action: "admin", op: "overview" }, deps)).status === 409, "non-admin → 409 (never 403)");
ok((await handleBridge(env, user, { action: "nonsense" }, deps)).status === 400, "unknown action 400");

// ── 18. பணப்பையிலிருந்து வாங்கல் (chargeFor) ──
{ const bal0 = hub2.bal("u9"); // ₹200 (topup)
  const D = { payEnabled: () => true, verifyPaid: async (_e, b) => b.razorpay_payment_id === "pay_x" };
  ok((await chargeFor(env, user, { wallet: true, walletRef: "ref_aaaa1111" }, "full", D)) === null, "wallet: ₹249 > ₹200 balance → refused");
  ok(hub2.bal("u9") === bal0, "refused spend leaves balance");
  const c1 = await chargeFor(env, user, { wallet: true, walletRef: "ref_bbbb2222" }, "porutham", D);
  ok(c1 && c1.via === "wallet" && hub2.bal("u9") === bal0 - PRICES.porutham, "wallet: porutham ₹99 debited");
  ok((await chargeFor(env, user, { wallet: true, walletRef: "ref_bbbb2222" }, "chat", D)) === null, "wallet ref one-time (replay refused)");
  ok((await chargeFor(env, user, { wallet: true, walletRef: "ref_cccc3333" }, "wallet_100", D)) === null, "wallet cannot buy wallet top-up");
  ok((await chargeFor(env, user, { wallet: true, walletRef: "x" }, "chat", D)) === null, "bad ref rejected");
  ok((await chargeFor(env, user, { wallet: true, walletRef: "ref_dddd4444" }, "chat", { ...D, payEnabled: () => false })) === null, "wallet spend off when payments off (trial)");
  ok((await chargeFor({}, user, { wallet: true, walletRef: "ref_eeee5555" }, "chat", D)) === null, "wallet spend off without bridge");
  await undoCharge(env, user, c1);
  ok(hub2.bal("u9") === bal0, "undo → refunded");
  await undoCharge(env, user, c1);
  ok(hub2.bal("u9") === bal0, "undo only once");
  ok((await handleBridge(env, user, { action: "_spend", kind: "chat", ref: "ref_ffff6666" }, deps)).status === 409, "client cannot call _spend");
  ok(st2.db.prepare("SELECT COALESCE(SUM(delta),0) s FROM ledger WHERE uid='u9'").get().s === hub2.bal("u9"), "ledger = balance after spend/undo");
  ok((await chargeFor(env, user, { razorpay_payment_id: "pay_bad" }, "chat", D)) === null, "razorpay: unverified → null");
  const c2 = await chargeFor(env, user, { razorpay_payment_id: "pay_x" }, "chat", D);
  ok(c2 && c2.via === "razorpay" && c2.id === "pay_x", "razorpay: verified → charge id"); }

// ── 19. நண்பர் பரிந்துரை ──
{ const D = { payEnabled: () => true, verifyPaid: async (_e, b) => String(b.razorpay_payment_id || "").startsWith("pay_") };
  const R = { sub: "ref_owner" }, N = { sub: "newbie" }, N2 = { sub: "newbie2" }, OLD = { sub: "u9" };
  const info = (await handleBridge(env, R, { action: "refInfo" }, deps)).json;
  ok(/^[A-Z2-9]{6}$/.test(info.code) && info.link.endsWith(`/?ref=${info.code}`) && info.joined === 0, "refInfo: code + link");
  ok((await handleBridge(env, R, { action: "refInfo" }, deps)).json.code === info.code, "code stable");
  ok((await handleBridge(env, R, { action: "refClaim", code: info.code }, deps)).json.status === "self", "self-referral refused");
  ok((await handleBridge(env, N, { action: "refClaim", code: "ZZZZZZ" }, deps)).json.status === "invalid", "invalid code");
  ok((await handleBridge(env, OLD, { action: "refClaim", code: info.code }, deps)).json.status === "notNew", "already-paid user cannot be referred");
  ok((await handleBridge(env, N, { action: "refClaim", code: info.code.toLowerCase() }, deps)).json.status === "claimed", "new user claims (case-insensitive)");
  ok((await handleBridge(env, N, { action: "refClaim", code: info.code }, deps)).json.status === "already", "claim once");
  // சிறு கட்டணம் (₹49 < minPay) → பரிசு இல்லை, ஆனால் பின்னர் பெரிய கட்டணமும் முதல் கட்டணம் அல்ல — பரிசு காத்திருக்கும்
  await chargeFor(env, N, { razorpay_payment_id: "pay_n1" }, "chat", D);
  ok(hub2.bal("newbie") === 0 && hub2.bal("ref_owner") === 0, "payment below ₹99 → no reward yet");
  await chargeFor(env, N, { razorpay_payment_id: "pay_n2" }, "full", D);
  ok(hub2.bal("newbie") === REFERRAL.bonus && hub2.bal("ref_owner") === REFERRAL.bonus, "₹249 payment → both get ₹20");
  await chargeFor(env, N, { razorpay_payment_id: "pay_n3" }, "full", D);
  ok(hub2.bal("ref_owner") === REFERRAL.bonus, "reward once per referred friend");
  ok(REFERRAL.bonus * 2 < REFERRAL.minPay, "self-referral never profitable (2×bonus < minPay)");
  // பணப்பை நிரப்புதலும் உண்மைக் கட்டணமே
  await handleBridge(env, N2, { action: "refClaim", code: info.code }, deps);
  const D2 = { payEnabled: () => true, verifyPaid: async (_e, b, kind) => b.razorpay_payment_id === "pay_t1" && kind === "wallet_100" };
  await handleBridge(env, N2, { action: "topup", pack: 100, razorpay_payment_id: "pay_t1" }, D2);
  ok(hub2.bal("newbie2") === 10000 + REFERRAL.bonus && hub2.bal("ref_owner") === 2 * REFERRAL.bonus, "₹100 wallet top-up counts as first payment → rewards");
  const i2 = (await handleBridge(env, R, { action: "refInfo" }, deps)).json;
  ok(i2.joined === 2 && i2.rewarded === 2 && i2.earned === 2 * REFERRAL.bonus, "refInfo stats");
  ok((await handleBridge(env, N, { action: "refInfo" }, deps)).json.invited === "rewarded", "friend sees own reward");
  ok((await handleBridge(env, N, { action: "_paid", amount: 99999 }, deps)).status === 409, "client cannot call _paid");
  for (const u of ["ref_owner", "newbie", "newbie2"]) ok(st2.db.prepare("SELECT COALESCE(SUM(delta),0) s FROM ledger WHERE uid=?").get(u).s === hub2.bal(u), "ledger = balance: " + u);
  // அதிகபட்ச வரம்பு
  st2.db.prepare("UPDATE referral SET rewarded=1 WHERE referrer='ref_owner'").run();
  for (let i = 0; i < REFERRAL.maxRewards; i++) st2.db.prepare("INSERT INTO referral(uid, referrer, at, rewarded) VALUES(?,?,?,1)").run("fake" + i, "ref_owner", 1);
  await handleBridge(env, { sub: "late" }, { action: "refClaim", code: info.code }, deps);
  const before = hub2.bal("ref_owner");
  await chargeFor(env, { sub: "late" }, { razorpay_payment_id: "pay_l1" }, "full", D);
  ok(hub2.bal("ref_owner") === before && hub2.bal("late") === 0, "cap: no reward after maxRewards");
  await handleBridge(env, R, { action: "forget" }, deps);
  ok((await handleBridge(env, { sub: "z1" }, { action: "refClaim", code: info.code }, deps)).json.status === "invalid", "forget removes referral code"); }

console.log(fails ? `✗ ${fails} BRIDGE CHECKS FAILED (${pass} passed)` : `✓ ALL ${pass} BRIDGE CHECKS PASSED`);
process.exit(fails ? 1 : 0);
