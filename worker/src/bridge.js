// ═══════════════════════════════════════════════════════════════════
// மனித ஜோதிடர் பாலம் (2026-12-05) — பயனர் ↔ உண்மை ஜோதிடர், செயலிக்குள் மட்டும் (அரட்டை + குரல்), நிமிடக் கட்டணம்.
//   • ஒரே Durable Object `BridgeHub` (SQLite) — ஜோதிடர் பட்டியல், பணப்பை, பேரேடு (ledger), அமர்வுகள், அரட்டைச் செய்திகள்,
//     பணம் எடுப்பு, புகார்கள் எல்லாம் ஒரே இடத்தில். பண இயக்கம் ஒவ்வொன்றும் ஒரு transaction-இல் (பணப்பை − / வருவாய் + / பேரேடு வரி).
//   • கைபேசி எண் இருவருக்கும் தெரியாது — எண், மின்னஞ்சல், இணைப்பு, UPI, WhatsApp/Telegram போன்ற சொற்கள் செய்தியில் மறைக்கப்படும்.
//   • கட்டணம்: ஜோதிடர் ஏற்றதும் முதல் நிமிடம்; பின் ஒவ்வொரு நிமிடத் தொடக்கத்திலும் (alarm). பணப்பை போதாவிட்டால் அமர்வு முடியும்.
//     ஜோதிடர் ஒரு செய்தியும் அனுப்பாமல் (குரலும் இணையாமல்) முடிந்தால் முழுத் தொகையும் திருப்பம்; ஜோதிடர் விலகினால் கடைசி நிமிடம் திருப்பம்.
//   • பாதுகாப்பு: பயனரின் செய்தி safety.js screenQuestion (மன நெருக்கடி / ஆயுள் / கருவின் பாலினம்) → பயனருக்கு உதவிக் குறிப்பு,
//     ஜோதிடருக்கு விதி நினைவூட்டல்; ஜோதிடரின் செய்தி answerIsUnsafe எனில் அனுப்பப்படாது.
//   • விலை/கமிஷன்/நேர வரம்புகள் = src/products.js `BRIDGE` (ஒரே அட்டவணை).
//   • Worker (index.js) அங்கீகாரம் செய்து அடையாளத்தை (uid, மின்னஞ்சல், நிர்வாகியா) இங்கே அனுப்பும்; இந்த DO பொது இணையத்துக்குத் திறந்தது அல்ல.
//     WebSocket = ஒருமுறை ticket (60 வி) — Firebase token URL-இல் செல்லாது.
// ═══════════════════════════════════════════════════════════════════
import { BRIDGE, WALLET_PACKS, PRICES, REFERRAL, walletPayable } from "../../src/products.js";
import { screenQuestion, answerIsUnsafe } from "./safety.js";
import { sendPushTo } from "./push.js";

const MIN = 60000;
const clip = (s, n) => (typeof s === "string" ? s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, n) : "");
const intIn = (v, lo, hi) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n >= lo && n <= hi ? n : null; };

export class BridgeError extends Error {
  constructor(code, status = 400) { super(code); this.code = code; this.status = status; }
}
const fail = (code, status) => { throw new BridgeError(code, status); };

// ── தொடர்பு விவரம் மறைத்தல் (எண்/மின்னஞ்சல்/இணைப்பு/UPI/செயலிப் பெயர்கள்) ──
// தேதி (29.01.1981), நேரம் (10:51), ஆண்டு (2027) மறையாது — 10+ இலக்க எண் வரிசை மட்டும் (இடைவெளி/கோடு பிரிப்புடன்).
const CONTACT_RES = [
  /(?:https?:\/\/|www\.)\S+/gi,
  /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g,                        // மின்னஞ்சல்
  /[\w.-]{2,}@[a-z]{2,}/gi,                                // UPI (பெயர்@வங்கி)
  /\b[\w-]+\.(?:com|in|net|org|me|link|ly|io|app|co|xyz|info|site|online|store)\b/gi,
  /(?:\+\s*\d{1,3}[\s-]*)?\d(?:[\s-]*\d){9,}/g,           // கைபேசி / தொலைபேசி (10+ இலக்கம்)
  /\b(?:whats\s*app|watsapp|wa\.me|telegram|tele\s*gram|signal|instagram|insta|facebook|snapchat|g\s*pay|google\s*pay|phone\s*pe|paytm|upi|call\s*me|my\s*number)\b/gi,
  /(வாட்ஸ்\s*அப்|வாட்சப்|வாட்ஸப்|வாட்சாப்|டெலிகிராம்|இன்ஸ்டா|ஃபேஸ்புக்|பேஸ்புக்|ஜிபே|போன்\s*பே|பேடிஎம்|கூகுள்\s*பே|என்\s*நம்பர்|உங்க\s*நம்பர்|உங்கள்\s*எண்|என்\s*எண்|நம்பர்\s*தா|கால்\s*பண்ண)/g,
  /(व्हाट्सएप|व्हाट्सऐप|टेलीग्राम|मेरा नंबर|अपना नंबर)/g,
];
export function maskContact(text) {
  let s = String(text || ""); let masked = false;
  for (const re of CONTACT_RES) s = s.replace(re, () => { masked = true; return "•••"; });
  return { text: s, masked };
}

// ── அட்டவணைகள் ──
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS astro (uid TEXT PRIMARY KEY, name TEXT, bio TEXT, langs TEXT, skills TEXT, years INTEGER, rate INTEGER,
    status TEXT, online INTEGER DEFAULT 0, seen INTEGER DEFAULT 0, r_sum INTEGER DEFAULT 0, r_n INTEGER DEFAULT 0, n_sess INTEGER DEFAULT 0,
    mins INTEGER DEFAULT 0, earned INTEGER DEFAULT 0, paid INTEGER DEFAULT 0, payout_info TEXT, email TEXT, note TEXT, created INTEGER, updated INTEGER)`,
  `CREATE TABLE IF NOT EXISTS wallet (uid TEXT PRIMARY KEY, bal INTEGER NOT NULL DEFAULT 0, updated INTEGER)`,
  `CREATE TABLE IF NOT EXISTS ledger (id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT, delta INTEGER, kind TEXT, ref TEXT, note TEXT, at INTEGER)`,
  `CREATE INDEX IF NOT EXISTS ledger_uid ON ledger(uid, id)`,
  `CREATE TABLE IF NOT EXISTS sess (id TEXT PRIMARY KEY, user TEXT, astro TEXT, status TEXT, mode TEXT, rate INTEGER, comm INTEGER,
    created INTEGER, expires INTEGER, started INTEGER, ended INTEGER, next_bill INTEGER, mins INTEGER DEFAULT 0, charged INTEGER DEFAULT 0,
    earn INTEGER DEFAULT 0, refunded INTEGER DEFAULT 0, reason TEXT, shared TEXT, uname TEXT, spoke INTEGER DEFAULT 0, masks INTEGER DEFAULT 0,
    u_left INTEGER, a_left INTEGER, warned INTEGER DEFAULT 0, stars INTEGER, review TEXT, rated INTEGER)`,
  `CREATE INDEX IF NOT EXISTS sess_user ON sess(user, created)`,
  `CREATE INDEX IF NOT EXISTS sess_astro ON sess(astro, created)`,
  `CREATE INDEX IF NOT EXISTS sess_status ON sess(status)`,
  `CREATE TABLE IF NOT EXISTS msg (id INTEGER PRIMARY KEY AUTOINCREMENT, sid TEXT, role TEXT, text TEXT, at INTEGER)`,
  `CREATE INDEX IF NOT EXISTS msg_sid ON msg(sid, id)`,
  `CREATE TABLE IF NOT EXISTS payout (id INTEGER PRIMARY KEY AUTOINCREMENT, astro TEXT, amount INTEGER, status TEXT, info TEXT, req INTEGER, done INTEGER, ref TEXT)`,
  `CREATE TABLE IF NOT EXISTS report (id INTEGER PRIMARY KEY AUTOINCREMENT, sid TEXT, by TEXT, reason TEXT, at INTEGER, done INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS payment (pid TEXT PRIMARY KEY, uid TEXT, amount INTEGER, kind TEXT, at INTEGER)`,
  `CREATE TABLE IF NOT EXISTS ticket (t TEXT PRIMARY KEY, uid TEXT, sid TEXT, role TEXT, exp INTEGER)`,
  `CREATE TABLE IF NOT EXISTS block (user TEXT, astro TEXT, PRIMARY KEY (user, astro))`,
  `CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)`,
  // பணப்பையிலிருந்து பொருள் வாங்கல் (ref = client தரும் ஒருமுறை எண்; மீண்டும் பயன்படாது)
  `CREATE TABLE IF NOT EXISTS spend (ref TEXT PRIMARY KEY, uid TEXT, kind TEXT, amount INTEGER, at INTEGER, refunded INTEGER DEFAULT 0)`,
  // நண்பர் பரிந்துரை: ஒவ்வொருவரின் குறியீடு · யார் யாரை அழைத்தார் · முதல் உண்மைக் கட்டண நாள் (புதியவரா என்று அறிய)
  `CREATE TABLE IF NOT EXISTS refcode (uid TEXT PRIMARY KEY, code TEXT UNIQUE, at INTEGER)`,
  `CREATE TABLE IF NOT EXISTS referral (uid TEXT PRIMARY KEY, referrer TEXT, at INTEGER, rewarded INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS firstpay (uid TEXT PRIMARY KEY, at INTEGER)`,
  // ஒரு கைபேசி எண் = ஒரு சாதனம் (2026-12-06; worker/src/device-lock.js) — எண் (E.164) → முதலில் பதிவான சாதனம்; மாற்றக் கோரிக்கை → நிர்வாகி ஒப்புதல்
  `CREATE TABLE IF NOT EXISTS devlock (phone TEXT PRIMARY KEY, device TEXT, uid TEXT, at INTEGER, seen INTEGER)`,
  `CREATE TABLE IF NOT EXISTS devreq (phone TEXT PRIMARY KEY, device TEXT, uid TEXT, note TEXT, at INTEGER)`,
];

const ACTIVE = new Set(["requested", "active"]);
const randId = () => (globalThis.crypto && crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`).replace(/-/g, "");
const avg = (a) => (a.r_n ? Math.round((a.r_sum / a.r_n) * 10) / 10 : null);
const splitList = (s) => String(s || "").split(",").map((x) => x.trim()).filter(Boolean);

export class BridgeHub {
  constructor(state, env, opts = {}) {
    this.state = state; this.env = env || {};
    this.sql = state.storage.sql;
    this.now = opts.now || (() => Date.now());
    for (const q of SCHEMA) this.sql.exec(q);
    try { state.setWebSocketAutoResponse && globalThis.WebSocketRequestResponsePair && state.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong")); } catch (_) { /* optional */ }
  }

  // ── SQL உதவிகள் ──
  q(sql, ...a) { return this.sql.exec(sql, ...a).toArray(); }
  one(sql, ...a) { return this.q(sql, ...a)[0] || null; }
  run(sql, ...a) { this.sql.exec(sql, ...a); }
  tx(fn) { const st = this.state.storage; return st.transactionSync ? st.transactionSync(fn) : fn(); }

  // ── பணப்பை (பைசா) ──
  bal(uid) { const r = this.one("SELECT bal FROM wallet WHERE uid=?", uid); return r ? r.bal : 0; }
  move(uid, delta, kind, ref = "", note = "") {
    const b = this.bal(uid) + delta;
    if (b < 0) fail("insufficient", 402);
    this.run("INSERT INTO wallet(uid, bal, updated) VALUES(?,?,?) ON CONFLICT(uid) DO UPDATE SET bal=excluded.bal, updated=excluded.updated", uid, b, this.now());
    this.run("INSERT INTO ledger(uid, delta, kind, ref, note, at) VALUES(?,?,?,?,?,?)", uid, delta, kind, String(ref || ""), String(note || "").slice(0, 120), this.now());
    return b;
  }
  // பணம் செலுத்திய பின் (Worker சரிபார்த்தது) — ஒரே payment id இரு முறை வரவு ஆகாது
  credit(uid, amount, pid, kind) {
    if (!uid || !(amount > 0) || !pid) fail("bad credit");
    return this.tx(() => {
      if (this.one("SELECT pid FROM payment WHERE pid=?", pid)) return { balance: this.bal(uid), duplicate: true };
      this.run("INSERT INTO payment(pid, uid, amount, kind, at) VALUES(?,?,?,?,?)", pid, uid, amount, kind || "topup", this.now());
      const balance = this.move(uid, amount, "topup", pid, kind || "");
      this.realPaid(uid, amount);
      return { balance: this.bal(uid) || balance };
    });
  }
  // உண்மைக் கட்டணம் (Razorpay) — முதல் கட்டண நாள் பதிவு; பரிந்துரை வழி வந்தவர் எனில் (≥ minPay) இருவருக்கும் பரிசு. transaction-க்குள் அழைக்கப்பட வேண்டும்.
  realPaid(uid, amount) {
    this.run("INSERT OR IGNORE INTO firstpay(uid, at) VALUES(?,?)", uid, this.now());
    const r = this.one("SELECT * FROM referral WHERE uid=? AND rewarded=0", uid);
    if (!r || !(amount >= REFERRAL.minPay)) return false;
    const n = this.one("SELECT COUNT(*) AS n FROM referral WHERE referrer=? AND rewarded=1", r.referrer).n;
    this.run("UPDATE referral SET rewarded=? WHERE uid=?", n >= REFERRAL.maxRewards ? -1 : 1, uid);
    if (n >= REFERRAL.maxRewards) return false;
    this.move(r.referrer, REFERRAL.bonus, "referral", "", "");
    this.move(uid, REFERRAL.bonus, "referral", "", "");
    this.pendingPush = { uid: r.referrer };
    return true;
  }
  refCode(uid) {
    const r = this.one("SELECT code FROM refcode WHERE uid=?", uid);
    if (r) return r.code;
    const A = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    for (let i = 0; i < 20; i++) {
      const b = new Uint8Array(6); crypto.getRandomValues(b);
      const code = Array.from(b, (x) => A[x % A.length]).join("");
      if (!this.one("SELECT uid FROM refcode WHERE code=?", code)) { this.run("INSERT INTO refcode(uid, code, at) VALUES(?,?,?)", uid, code, this.now()); return code; }
    }
    fail("server", 500);
  }
  async flushPush() {
    const p = this.pendingPush; this.pendingPush = null;
    if (p) await sendPushTo(this.env, p.uid, { title: "நண்பர் பரிந்துரைப் பரிசு", body: `உங்கள் நண்பர் இணைந்தார் — ₹${REFERRAL.bonus / 100} உங்கள் பணப்பையில் சேர்ந்தது`, url: "/?open=bridge", tag: "jn-referral" }).catch(() => {});
  }

  // ── ஜோதிடர் ──
  astro(uid) { return this.one("SELECT * FROM astro WHERE uid=?", uid); }
  hasLobby(uid) { return this.sockets(`astro:${uid}`).length > 0; }
  busy(uid) { return !!this.one("SELECT id FROM sess WHERE astro=? AND status IN ('requested','active') LIMIT 1", uid); }
  available(a) { return a && a.status === "approved" && a.online === 1 && this.hasLobby(a.uid) && !this.busy(a.uid); }
  publicAstro(a) {
    return {
      uid: a.uid, name: a.name, bio: a.bio, langs: splitList(a.langs), skills: splitList(a.skills), years: a.years, rate: a.rate,
      online: a.status === "approved" && a.online === 1 && this.hasLobby(a.uid), busy: this.busy(a.uid),
      rating: avg(a), ratingN: a.r_n, sessions: a.n_sess, minutes: a.mins,
    };
  }
  profileFields(b) {
    const name = clip(b.name, 40);
    if (name.length < 2) fail("name");
    const langs = (Array.isArray(b.langs) ? b.langs : []).filter((l) => BRIDGE.langs.includes(l));
    const skills = (Array.isArray(b.skills) ? b.skills : []).filter((k) => BRIDGE.skills.includes(k));
    if (!langs.length) fail("langs");
    if (!skills.length) fail("skills");
    const years = intIn(b.years, 0, 70); if (years === null) fail("years");
    const rate = intIn(b.rate, BRIDGE.rateMin, BRIDGE.rateMax); if (rate === null) fail("rate");
    const bio = maskContact(clip(b.bio, 500)).text;
    const payout = clip(b.payout, 120);
    return { name: maskContact(name).text, langs: langs.join(","), skills: skills.join(","), years, rate, bio, payout };
  }

  // ── அமர்வு ──
  sess(id) { return this.one("SELECT * FROM sess WHERE id=?", id); }
  sessView(s, role) {
    const a = this.astro(s.astro) || {};
    let shared = null; try { shared = s.shared ? JSON.parse(s.shared) : null; } catch (_) { shared = null; }
    const v = {
      id: s.id, status: s.status, mode: s.mode, rate: s.rate, mins: s.mins, created: s.created, expires: s.expires,
      started: s.started, ended: s.ended, reason: s.reason || "", astro: { uid: s.astro, name: a.name || "" },
      userName: s.uname || "", shared: role === "astro" || role === "user" || role === "admin" ? shared : null,
      stars: s.stars || null, rated: !!s.rated, nextBill: s.next_bill || null,
    };
    if (role === "user" || role === "admin") { v.charged = s.charged - s.refunded; v.refunded = s.refunded; }
    if (role === "astro" || role === "admin") v.earn = s.earn;
    return v;
  }
  sharedFrom(b) {
    if (!b || typeof b !== "object") return null;
    const o = {
      name: clip(b.name, 40), dob: clip(b.dob, 12), time: clip(b.time, 8), pob: clip(b.pob, 80), gender: clip(b.gender, 6),
      lat: Number.isFinite(Number(b.lat)) ? Math.round(Number(b.lat) * 100) / 100 : null,
      lon: Number.isFinite(Number(b.lon)) ? Math.round(Number(b.lon) * 100) / 100 : null,
      tz: /^[A-Za-z_]{2,20}\/[A-Za-z_\/-]{2,30}$/.test(b.tz || "") ? b.tz : "",
    };
    return o.dob ? o : null;
  }
  earnOf(amount, comm) { return Math.floor(amount * (10000 - comm) / 10000); }
  chargeMinute(s, t) {
    if (this.bal(s.user) < s.rate) return false;
    this.move(s.user, -s.rate, "chat", s.id, "");
    const earn = this.earnOf(s.rate, s.comm);
    this.run("UPDATE astro SET earned=earned+?, mins=mins+1 WHERE uid=?", earn, s.astro);
    this.run("UPDATE sess SET mins=mins+1, charged=charged+?, earn=earn+?, next_bill=? WHERE id=?", s.rate, earn, s.started + (s.mins + 1) * MIN, s.id);
    return true;
  }
  refund(s, amount, note) {
    amount = Math.min(amount, s.charged - s.refunded);
    if (!(amount > 0)) return 0;
    const earnBack = Math.min(this.earnOf(amount, s.comm), s.earn);
    this.move(s.user, amount, "refund", s.id, note || "");
    this.run("UPDATE astro SET earned=MAX(0, earned-?) WHERE uid=?", earnBack, s.astro);
    this.run("UPDATE sess SET refunded=refunded+?, earn=earn-? WHERE id=?", amount, earnBack, s.id);
    return amount;
  }
  endSession(id, reason) {
    const t = this.now();
    const done = this.tx(() => {
      const s = this.sess(id);
      if (!s || !ACTIVE.has(s.status)) return null;
      if (s.status === "requested") {
        const st = reason === "declined" ? "declined" : reason === "expired" ? "expired" : "cancelled";
        this.run("UPDATE sess SET status=?, ended=?, reason=? WHERE id=?", st, t, reason, id);
        return this.sess(id);
      }
      this.run("UPDATE sess SET status='ended', ended=?, reason=? WHERE id=?", t, reason, id);
      const s2 = this.sess(id);
      if (!s2.spoke) this.refund(s2, s2.charged, "ஜோதிடர் பதில் இல்லை");
      else if (reason === "astro_gone" || reason === "astro_end_early") this.refund(s2, s2.rate, "கடைசி நிமிடம்");
      this.run("UPDATE astro SET n_sess=n_sess+1 WHERE uid=?", s2.astro);
      return this.sess(id);
    });
    if (!done) return null;
    this.broadcast(id, (role) => ({ t: "ended", reason, session: this.sessView(done, role), balance: role === "user" ? this.bal(done.user) : undefined }));
    this.lobbyPush(done.astro, { t: "state", session: this.sessView(done, "astro") });
    return done;
  }

  // ── WebSocket ──
  sockets(tag) { try { return this.state.getWebSockets(tag) || []; } catch (_) { return []; } }
  send(ws, obj) { try { ws.send(JSON.stringify(obj)); } catch (_) { /* closed */ } }
  broadcast(sid, make) { for (const role of ["user", "astro"]) { const m = make(role); for (const ws of this.sockets(`s:${sid}:${role}`)) this.send(ws, m); } }
  toRole(sid, role, obj) { for (const ws of this.sockets(`s:${sid}:${role}`)) this.send(ws, obj); }
  lobbyPush(uid, obj) { for (const ws of this.sockets(`astro:${uid}`)) this.send(ws, obj); }
  history(sid, limit = 300) { return this.q("SELECT id, role, text, at FROM msg WHERE sid=? ORDER BY id DESC LIMIT ?", sid, limit).reverse(); }
  pendingFor(uid) { return this.q("SELECT * FROM sess WHERE astro=? AND status IN ('requested','active') ORDER BY created", uid).map((s) => this.sessView(s, "astro")); }

  issueTicket(uid, sid, role) {
    const t = randId();
    this.run("DELETE FROM ticket WHERE exp < ?", this.now());
    this.run("INSERT INTO ticket(t, uid, sid, role, exp) VALUES(?,?,?,?,?)", t, uid, sid, role, this.now() + 60000);
    return t;
  }
  takeTicket(t) {
    const row = this.one("SELECT * FROM ticket WHERE t=?", String(t || ""));
    if (!row) return null;
    this.run("DELETE FROM ticket WHERE t=?", row.t);
    return row.exp >= this.now() ? row : null;
  }
  // சேவையகப் பக்க WebSocket-ஐ (hibernation) இணைத்தல் — fetch() WebSocketPair-இலிருந்து; சோதனையில் போலி ws
  attachSocket(ws, tk) {
    const lobby = tk.sid === "lobby";
    const tags = lobby ? [`astro:${tk.uid}`] : [`s:${tk.sid}`, `s:${tk.sid}:${tk.role}`];
    this.state.acceptWebSocket(ws, tags);
    try { ws.serializeAttachment({ uid: tk.uid, role: tk.role, sid: tk.sid, at: this.now(), win: 0, n: 0 }); } catch (_) {}
    if (lobby) {
      this.run("UPDATE astro SET seen=? WHERE uid=?", this.now(), tk.uid);
      this.send(ws, { t: "hello", lobby: true, pending: this.pendingFor(tk.uid) });
      return;
    }
    const s = this.sess(tk.sid);
    if (!s) { this.send(ws, { t: "error", code: "no session" }); return; }
    this.run(`UPDATE sess SET ${tk.role === "user" ? "u_left" : "a_left"}=NULL WHERE id=?`, tk.sid);
    this.send(ws, { t: "hello", role: tk.role, session: this.sessView(s, tk.role), history: this.history(tk.sid), balance: tk.role === "user" ? this.bal(s.user) : undefined });
    this.toRole(tk.sid, tk.role === "user" ? "astro" : "user", { t: "presence", role: tk.role, on: true });
  }
  onClose(ws) {
    let att = null; try { att = ws.deserializeAttachment(); } catch (_) {}
    if (!att || att.sid === "lobby") return;
    const left = this.sockets(`s:${att.sid}:${att.role}`).filter((x) => x !== ws).length === 0;
    if (left) {
      this.run(`UPDATE sess SET ${att.role === "user" ? "u_left" : "a_left"}=? WHERE id=? AND status IN ('requested','active')`, this.now(), att.sid);
      this.toRole(att.sid, att.role === "user" ? "astro" : "user", { t: "presence", role: att.role, on: false });
    }
  }
  async onMessage(ws, data) {
    let att = null; try { att = ws.deserializeAttachment(); } catch (_) {}
    if (!att) return;
    if (data === "ping") { this.send(ws, "pong"); return; }
    let m = null; try { m = JSON.parse(String(data)); } catch (_) { return; }
    if (!m || typeof m !== "object") return;
    const t = this.now();
    // ஒரு socket-க்கு நிமிடத்துக்கு 40 நிகழ்வு (spam தடுப்பு; rtc signaling உட்பட)
    const win = Math.floor(t / MIN);
    if (att.win !== win) { att.win = win; att.n = 0; }
    att.n += 1; try { ws.serializeAttachment(att); } catch (_) {}
    if (att.n > 40 && m.t !== "rtc") { this.send(ws, { t: "notice", code: "slow" }); return; }
    if (att.sid === "lobby") { if (m.t === "seen") this.run("UPDATE astro SET seen=? WHERE uid=?", t, att.uid); return; }
    const s = this.sess(att.sid);
    if (!s) return;
    const other = att.role === "user" ? "astro" : "user";
    switch (m.t) {
      case "msg": {
        if (s.status !== "active") { this.send(ws, { t: "notice", code: "not active" }); return; }
        let text = clip(m.text, 1000);
        if (!text) return;
        if (att.role === "user") {
          const sc = screenQuestion(text, clip(m.lang, 2) || "ta");
          if (sc && ["crisis", "fetal_sex", "lifespan"].includes(sc.kind)) {
            this.send(ws, { t: "notice", code: sc.kind, text: sc.answer });
            this.toRole(s.id, "astro", { t: "notice", code: `rule_${sc.kind}` });
            if (sc.kind !== "crisis") return; // ஆயுள்/கருவின் பாலினம் — ஜோதிடருக்குக் கேள்வி செல்லாது
          }
        } else if (answerIsUnsafe(text)) { this.send(ws, { t: "notice", code: "unsafe" }); return; }
        const mk = maskContact(text);
        if (mk.masked) {
          this.send(ws, { t: "notice", code: "masked" });
          this.run("UPDATE sess SET masks=masks+1 WHERE id=?", s.id);
          if (att.role === "astro" && s.masks + 1 === 3) this.run("INSERT INTO report(sid, by, reason, at) VALUES(?,?,?,?)", s.id, "system", "தொடர்பு விவரம் பகிர முயற்சி (3 முறை)", t);
        }
        text = mk.text;
        this.run("INSERT INTO msg(sid, role, text, at) VALUES(?,?,?,?)", s.id, att.role, text, t);
        const id = (this.one("SELECT last_insert_rowid() AS id") || {}).id;
        if (att.role === "astro" && !s.spoke) this.run("UPDATE sess SET spoke=1 WHERE id=?", s.id);
        const msg = { id, role: att.role, text, at: t };
        this.broadcast(s.id, () => ({ t: "msg", m: msg }));
        return;
      }
      case "typing": this.toRole(s.id, other, { t: "typing", role: att.role }); return;
      case "rtc": if (s.status === "active" && m.data && JSON.stringify(m.data).length < 16000) this.toRole(s.id, other, { t: "rtc", data: m.data }); return;
      case "rtcon": if (s.status === "active") { this.run("UPDATE sess SET spoke=1 WHERE id=?", s.id); this.toRole(s.id, other, { t: "rtcon" }); } return;
      case "end": {
        const early = att.role === "astro" && s.status === "active" && s.mins <= 1;
        this.endSession(s.id, att.role === "user" ? (s.status === "requested" ? "cancelled" : "user_end") : early ? "astro_end_early" : "astro_end");
        await this.scheduleAlarm(); return;
      }
      default: return;
    }
  }

  // ── கால இயக்கம்: கோரிக்கை காலாவதி, நிமிடக் கட்டணம், இணைப்பில்லா அமர்வு முடிவு, பழைய செய்தி நீக்கம் ──
  present(s, role, t) {
    if (this.sockets(`s:${s.id}:${role}`).length) return true;
    const left = role === "user" ? s.u_left : s.a_left;
    const since = left || s.started || s.created;
    return t - since <= BRIDGE.idleSec * 1000;
  }
  tick(t = this.now()) {
    for (const r of this.q("SELECT id FROM sess WHERE status='requested' AND expires<=?", t)) this.endSession(r.id, "expired");
    for (const s of this.q("SELECT * FROM sess WHERE status='active'")) {
      if (!this.present(s, "astro", t)) { this.endSession(s.id, "astro_gone"); continue; }
      if (!this.present(s, "user", t)) { this.endSession(s.id, "user_gone"); continue; }
      if (s.next_bill > t) continue;
      const ok = this.tx(() => { const cur = this.sess(s.id); return cur && cur.status === "active" ? this.chargeMinute(cur, t) : false; });
      if (!ok) { this.endSession(s.id, "balance"); continue; }
      const cur = this.sess(s.id), bal = this.bal(cur.user);
      this.broadcast(s.id, (role) => ({ t: "state", session: this.sessView(cur, role), balance: role === "user" ? bal : undefined }));
      if (bal < cur.rate * 2) this.toRole(s.id, "user", { t: "warn", code: "low", balance: bal, minutesLeft: Math.floor(bal / cur.rate) });
    }
    const last = Number((this.one("SELECT v FROM meta WHERE k='clean'") || {}).v || 0);
    if (t - last > 6 * 3600 * 1000) {
      const cut = t - BRIDGE.msgDays * 86400 * 1000;
      this.run("DELETE FROM msg WHERE sid IN (SELECT id FROM sess WHERE ended IS NOT NULL AND ended < ?)", cut);
      this.run("DELETE FROM ticket WHERE exp < ?", t);
      this.run("INSERT INTO meta(k, v) VALUES('clean', ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", String(t));
    }
  }
  nextAlarmAt(t = this.now()) {
    const r = this.one("SELECT MIN(expires) AS e FROM sess WHERE status='requested'");
    const b = this.one("SELECT MIN(next_bill) AS n, COUNT(*) AS c FROM sess WHERE status='active'");
    let next = Infinity;
    if (r && r.e) next = Math.min(next, r.e);
    if (b && b.c) next = Math.min(next, b.n, t + 30000); // செயலில் அமர்வு உள்ளவரை 30 வி-க்கு ஒருமுறை இணைப்புச் சோதனை
    return next === Infinity ? null : Math.max(next, t + 1000);
  }
  async scheduleAlarm() {
    const at = this.nextAlarmAt();
    if (!at || !this.state.storage.setAlarm) return;
    try { const cur = await this.state.storage.getAlarm(); if (!cur || cur > at || cur < this.now()) await this.state.storage.setAlarm(at); } catch (_) {}
  }

  // ── RPC (Worker → இங்கே). id = {uid, email, verified, provider, admin, internal} ──
  async rpc(action, id, b = {}) {
    const uid = id && id.uid;
    if (!uid) fail("unauthorized", 401);
    const t = this.now();
    switch (action) {
      case "status": {
        const a = this.astro(uid);
        const act = this.one("SELECT * FROM sess WHERE user=? AND status IN ('requested','active') ORDER BY created DESC LIMIT 1", uid);
        return {
          balance: this.bal(uid), packs: WALLET_PACKS, admin: !!id.admin,
          astro: a ? { status: a.status, online: a.online === 1 } : null,
          active: act ? this.sessView(act, "user") : null,
          config: { commissionBp: BRIDGE.commissionBp, rateMin: BRIDGE.rateMin, rateMax: BRIDGE.rateMax, rateDefault: BRIDGE.rateDefault, minMinutes: BRIDGE.minMinutes, acceptSec: BRIDGE.acceptSec, minPayout: BRIDGE.minPayout, skills: BRIDGE.skills, langs: BRIDGE.langs },
        };
      }
      case "list": {
        const rows = this.q("SELECT * FROM astro WHERE status='approved'").map((a) => this.publicAstro(a));
        rows.sort((x, y) => (Number(y.online && !y.busy) - Number(x.online && !x.busy)) || ((y.rating || 0) - (x.rating || 0)) || (y.sessions - x.sessions));
        return { astrologers: rows };
      }
      case "profile": {
        const a = this.astro(clip(b.uid, 128));
        if (!a || a.status !== "approved") fail("not found", 404);
        const reviews = this.q("SELECT stars, review, uname, ended FROM sess WHERE astro=? AND rated=1 ORDER BY ended DESC LIMIT 10", a.uid)
          .map((r) => ({ stars: r.stars, review: r.review || "", by: (r.uname || "").slice(0, 1), at: r.ended }));
        return { astrologer: this.publicAstro(a), reviews };
      }
      case "wallet":
        return { balance: this.bal(uid), ledger: this.q("SELECT delta, kind, ref, note, at FROM ledger WHERE uid=? ORDER BY id DESC LIMIT 60", uid) };
      case "_credit": {
        if (!id.internal) fail("forbidden", 403);
        const r = this.credit(uid, Number(b.amount), clip(b.pid, 64), clip(b.kind, 20));
        await this.flushPush();
        return r;
      }
      case "balance": return { balance: this.bal(uid) };
      // ── சாதனப் பூட்டு (Worker மட்டும்; device-lock.js) ──
      case "_dev": {
        if (!id.internal) fail("forbidden", 403);
        const phone = clip(b.phone, 20), device = clip(b.device, 64);
        if (!/^\+\d{8,15}$/.test(phone) || !/^[a-f0-9]{32}$/.test(device)) fail("bad device");
        // கடுமையான 1:1 (2026-12-06 — உரிமையாளர்: "ஒரு சாதனத்துக்கு ஒரே எண்; வேறு சாதனத்தில் அதே எண்ணுக்கும், அதே சாதனத்தில்
        // வேறு எண்ணுக்கும் OTP அனுப்பக் கூடாது"): phone→device மட்டுமல்ல, device→phone-உம் ஒன்றே.
        //   "pre"   = பதிவு செய்யாமல் சரிபார் (OTP அனுப்பும் முன்; otp-verify-இல் மீண்டும்) → ok | phoneOther | deviceOther
        //   "check" = உள்நுழைந்த அழைப்பு: இல்லையேல் பதிவு (new), பொருந்தினால் ok, இல்லையேல் locked
        if (b.op === "pre" || b.op === "check") {
          return this.tx(() => {
            const row = this.one("SELECT * FROM devlock WHERE phone=?", phone);
            const other = this.one("SELECT phone, at FROM devlock WHERE device=? AND phone<>?", device, phone);
            if (b.op === "pre") {
              if (row && row.device !== device) { const rq = this.one("SELECT device FROM devreq WHERE phone=?", phone); return { state: "phoneOther", at: row.at, requested: !!(rq && rq.device === device) }; }
              if (!row && other) return { state: "deviceOther", phone: other.phone, at: other.at };
              return { state: "ok" };
            }
            if (!row) {
              if (other) return { state: "locked", reason: "deviceOther", at: other.at, requested: false };   // இந்தச் சாதனம் ஏற்கனவே வேறு எண்ணுக்கு
              this.run("INSERT INTO devlock(phone, device, uid, at, seen) VALUES(?,?,?,?,?)", phone, device, uid, t, t); return { state: "new" };
            }
            if (row.device === device) { this.run("UPDATE devlock SET uid=?, seen=? WHERE phone=?", uid, t, phone); return { state: "ok" }; }
            const rq = this.one("SELECT device FROM devreq WHERE phone=?", phone);
            return { state: "locked", reason: "phoneOther", at: row.at, requested: !!(rq && rq.device === device) };
          });
        }
        if (b.op === "request") {
          const row = this.one("SELECT device FROM devlock WHERE phone=?", phone);
          if (!row || row.device === device) return { requested: false };
          this.run("INSERT INTO devreq(phone, device, uid, note, at) VALUES(?,?,?,?,?) ON CONFLICT(phone) DO UPDATE SET device=excluded.device, uid=excluded.uid, note=excluded.note, at=excluded.at",
            phone, device, uid, clip(b.note, 200), t);
          return { requested: true };
        }
        fail("bad op");
      }
      // பணப்பையிலிருந்து பொருள் வாங்கல் — Worker மட்டும் (தொகை சேவையக விலை அட்டவணையிலிருந்து); ref ஒருமுறை மட்டும்
      case "_spend": {
        if (!id.internal) fail("forbidden", 403);
        const kind = clip(b.kind, 20), ref = clip(b.ref, 40);
        if (!walletPayable(kind) || !/^[A-Za-z0-9_-]{8,40}$/.test(ref)) fail("bad spend");
        return this.tx(() => {
          if (this.one("SELECT ref FROM spend WHERE ref=?", ref)) fail("used", 409);
          const amount = PRICES[kind];
          this.run("INSERT INTO spend(ref, uid, kind, amount, at) VALUES(?,?,?,?,?)", ref, uid, kind, amount, t);
          return { balance: this.move(uid, -amount, "spend", ref, kind), id: `w_${ref}` };
        });
      }
      // சேவை தர முடியாமல் போனால் (Worker) — அதே பயனரின் அதே வாங்கல் மட்டும், ஒருமுறை
      case "_unspend": {
        if (!id.internal) fail("forbidden", 403);
        const ref = clip(b.ref, 40);
        return this.tx(() => {
          const r = this.one("SELECT * FROM spend WHERE ref=? AND uid=? AND refunded=0", ref, uid);
          if (!r) return { ok: false };
          this.run("UPDATE spend SET refunded=1 WHERE ref=?", ref);
          return { ok: true, balance: this.move(uid, r.amount, "refund", ref, r.kind) };
        });
      }
      // Razorpay வழி பொருள் வாங்கிய பின் (Worker சரிபார்த்தது) — முதல் கட்டணம் / பரிந்துரைப் பரிசு
      case "_paid": {
        if (!id.internal) fail("forbidden", 403);
        const amount = intIn(b.amount, 1, 1e8) || 0;
        const rewarded = this.tx(() => this.realPaid(uid, amount));
        await this.flushPush();
        return { rewarded };
      }
      // ── நண்பர் பரிந்துரை ──
      case "refInfo": {
        const code = this.refCode(uid);
        const st = this.one("SELECT COUNT(*) AS n, SUM(CASE WHEN rewarded=1 THEN 1 ELSE 0 END) AS r FROM referral WHERE referrer=?", uid);
        const mine = this.one("SELECT rewarded FROM referral WHERE uid=?", uid);
        return { code, link: `${REFERRAL.site}/?ref=${code}`, joined: st.n || 0, rewarded: st.r || 0, earned: (st.r || 0) * REFERRAL.bonus,
          bonus: REFERRAL.bonus, minPay: REFERRAL.minPay, invited: mine ? (mine.rewarded === 1 ? "rewarded" : "pending") : null, balance: this.bal(uid) };
      }
      case "refClaim": {
        const code = clip(b.code, 12).toUpperCase();
        const owner = this.one("SELECT uid FROM refcode WHERE code=?", code);
        if (!owner) return { status: "invalid" };
        if (owner.uid === uid) return { status: "self" };
        if (this.one("SELECT uid FROM referral WHERE uid=?", uid)) return { status: "already" };
        if (this.one("SELECT uid FROM firstpay WHERE uid=?", uid) || this.one("SELECT uid FROM refcode WHERE uid=?", uid)) return { status: "notNew" };
        this.run("INSERT INTO referral(uid, referrer, at) VALUES(?,?,?)", uid, owner.uid, t);
        return { status: "claimed", bonus: REFERRAL.bonus, minPay: REFERRAL.minPay };
      }
      case "start": {
        const a = this.astro(clip(b.astro, 128));
        if (!a || a.status !== "approved") fail("not found", 404);
        if (a.uid === uid) fail("self");
        if (this.one("SELECT 1 AS x FROM block WHERE user=? AND astro=?", uid, a.uid)) fail("blocked", 403);
        if (this.one("SELECT id FROM sess WHERE user=? AND status IN ('requested','active') LIMIT 1", uid)) fail("already", 409);
        if (!this.available(a)) fail(this.busy(a.uid) ? "busy" : "offline", 409);
        const recent = (this.one("SELECT COUNT(*) AS c FROM sess WHERE user=? AND created>?", uid, t - 3600000) || {}).c || 0;
        if (recent >= BRIDGE.maxReqPerHour) fail("too many", 429);
        if (this.bal(uid) < a.rate * BRIDGE.minMinutes) fail("low balance", 402);
        const sid = randId();
        const mode = b.mode === "voice" ? "voice" : "chat";
        const shared = this.sharedFrom(b.share);
        const uname = clip((shared && shared.name) || b.uname, 40);
        this.run(`INSERT INTO sess(id, user, astro, status, mode, rate, comm, created, expires, shared, uname) VALUES(?,?,?,?,?,?,?,?,?,?,?)`,
          sid, uid, a.uid, "requested", mode, a.rate, BRIDGE.commissionBp, t, t + BRIDGE.acceptSec * 1000, shared ? JSON.stringify(shared) : null, uname);
        const s = this.sess(sid);
        this.lobbyPush(a.uid, { t: "req", session: this.sessView(s, "astro") });
        await sendPushTo(this.env, a.uid, { title: "புதிய ஆலோசனைக் கோரிக்கை", body: `${uname || "ஒரு பயனர்"} — ${mode === "voice" ? "குரல்" : "அரட்டை"} · ${BRIDGE.acceptSec} வினாடிக்குள் ஏற்கவும்`, url: "/?open=astro", tag: "jn-bridge-req" }).catch(() => {});
        return { session: this.sessView(s, "user"), ticket: this.issueTicket(uid, sid, "user") };
      }
      case "accept": {
        const ok = this.tx(() => {
          const s = this.sess(clip(b.sid, 64));
          if (!s || s.astro !== uid) fail("not found", 404);
          if (s.status !== "requested") fail("gone", 409);
          if (s.expires < t) fail("expired", 409);
          if (this.bal(s.user) < s.rate) fail("user balance", 409);
          this.run("UPDATE sess SET status='active', started=?, next_bill=? WHERE id=?", t, t, s.id);
          return this.chargeMinute(this.sess(s.id), t);
        });
        const s = this.sess(clip(b.sid, 64));
        if (!ok) { this.endSession(s.id, "balance"); fail("user balance", 409); }
        this.broadcast(s.id, (role) => ({ t: "state", session: this.sessView(s, role), balance: role === "user" ? this.bal(s.user) : undefined }));
        return { session: this.sessView(s, "astro"), ticket: this.issueTicket(uid, s.id, "astro") };
      }
      case "decline": {
        const s = this.sess(clip(b.sid, 64));
        if (!s || s.astro !== uid) fail("not found", 404);
        this.endSession(s.id, "declined");
        return { ok: true };
      }
      case "end": {
        const s = this.sess(clip(b.sid, 64));
        if (!s || (s.user !== uid && s.astro !== uid)) fail("not found", 404);
        const role = s.user === uid ? "user" : "astro";
        const early = role === "astro" && s.status === "active" && s.mins <= 1;
        const done = this.endSession(s.id, role === "user" ? (s.status === "requested" ? "cancelled" : "user_end") : (s.status === "requested" ? "declined" : early ? "astro_end_early" : "astro_end"));
        return { session: this.sessView(done || this.sess(s.id), role), balance: role === "user" ? this.bal(uid) : undefined };
      }
      case "ticket": {
        const sid = clip(b.sid, 64);
        if (sid === "lobby") {
          const a = this.astro(uid);
          if (!a || a.status !== "approved") fail("not astrologer", 403);
          return { ticket: this.issueTicket(uid, "lobby", "astro") };
        }
        const s = this.sess(sid);
        if (!s || (s.user !== uid && s.astro !== uid)) fail("not found", 404);
        return { ticket: this.issueTicket(uid, sid, s.user === uid ? "user" : "astro") };
      }
      case "rate": {
        const s = this.sess(clip(b.sid, 64));
        if (!s || s.user !== uid) fail("not found", 404);
        if (s.status !== "ended" || s.rated) fail("cannot rate", 409);
        const stars = intIn(b.stars, 1, 5); if (stars === null) fail("stars");
        const review = maskContact(clip(b.review, 300)).text;
        this.tx(() => {
          this.run("UPDATE sess SET stars=?, review=?, rated=1 WHERE id=?", stars, review, s.id);
          this.run("UPDATE astro SET r_sum=r_sum+?, r_n=r_n+1 WHERE uid=?", stars, s.astro);
        });
        return { ok: true };
      }
      case "report": {
        const s = this.sess(clip(b.sid, 64));
        if (!s || (s.user !== uid && s.astro !== uid)) fail("not found", 404);
        const reason = clip(b.reason, 400); if (!reason) fail("reason");
        this.run("INSERT INTO report(sid, by, reason, at) VALUES(?,?,?,?)", s.id, uid, reason, t);
        if (b.block && s.user === uid) this.run("INSERT OR IGNORE INTO block(user, astro) VALUES(?,?)", uid, s.astro);
        return { ok: true };
      }
      case "history": {
        const rows = this.q("SELECT * FROM sess WHERE user=? ORDER BY created DESC LIMIT 30", uid).map((s) => this.sessView(s, "user"));
        return { sessions: rows };
      }
      case "messages": {
        const s = this.sess(clip(b.sid, 64));
        if (!s || (s.user !== uid && s.astro !== uid && !id.admin)) fail("not found", 404);
        return { messages: this.history(s.id, 500), session: this.sessView(s, s.user === uid ? "user" : s.astro === uid ? "astro" : "admin") };
      }

      // ── "என் தரவை நீக்கு" (கணக்குப் பக்கம்) — அரட்டைச் செய்திகள், பகிர்ந்த பிறப்பு விவரம், மதிப்புரைப் பெயர், தடைப் பட்டியல் நீக்கம்;
      //    நடப்பு அமர்வு முடிக்கப்படும். பணப்பை/பேரேடு/கட்டண எண் = நிதிப் பதிவு (சட்டப்படி வைக்கப்படும்); ஜோதிடர் எனில் சுயவிவரம் நீக்கம் (வருவாய்க் கணக்கு மட்டும்)
      case "forget": {
        for (const r of this.q("SELECT id FROM sess WHERE (user=? OR astro=?) AND status IN ('requested','active')", uid, uid)) this.endSession(r.id, "cancelled");
        this.tx(() => {
          this.run("DELETE FROM msg WHERE sid IN (SELECT id FROM sess WHERE user=? OR astro=?)", uid, uid);
          this.run("UPDATE sess SET shared=NULL, uname='', review='' WHERE user=?", uid);
          this.run("DELETE FROM block WHERE user=?", uid);
          this.run("DELETE FROM ticket WHERE uid=?", uid);
          this.run("DELETE FROM refcode WHERE uid=?", uid);
          this.run("DELETE FROM devlock WHERE uid=?", uid);   // பதிவான சாதனத்திலிருந்தே நீக்குகிறார் — அடுத்த உள்நுழைவு மீண்டும் பதியும்
          this.run("DELETE FROM devreq WHERE uid=?", uid);
          this.run("UPDATE astro SET status='deleted', online=0, bio='', payout_info='', email='', note='பயனர் தரவை நீக்கினார்', updated=? WHERE uid=?", t, uid);
        });
        return { ok: true, balance: this.bal(uid) };
      }

      // ── ஜோதிடர் ──
      case "apply": {
        if (id.provider !== "google.com" || !id.verified || !id.email) fail("google required", 403);
        const f = this.profileFields(b);
        const a = this.astro(uid);
        if (a && (a.status === "approved" || a.status === "suspended")) fail("exists", 409);
        this.run(`INSERT INTO astro(uid, name, bio, langs, skills, years, rate, status, payout_info, email, created, updated) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)
          ON CONFLICT(uid) DO UPDATE SET name=excluded.name, bio=excluded.bio, langs=excluded.langs, skills=excluded.skills, years=excluded.years,
          rate=excluded.rate, status='pending', payout_info=excluded.payout_info, email=excluded.email, updated=excluded.updated`,
          uid, f.name, f.bio, f.langs, f.skills, f.years, f.rate, "pending", f.payout, String(id.email).slice(0, 120), t, t);
        return { astro: this.astroSelf(uid) };
      }
      case "astroMe": {
        const a = this.astro(uid);
        if (!a) return { astro: null };
        return { astro: this.astroSelf(uid), pending: a.status === "approved" ? this.pendingFor(uid) : [],
          sessions: this.q("SELECT * FROM sess WHERE astro=? AND status NOT IN ('requested','active') ORDER BY created DESC LIMIT 30", uid).map((s) => this.sessView(s, "astro")),
          payouts: this.q("SELECT id, amount, status, req, done, ref FROM payout WHERE astro=? ORDER BY id DESC LIMIT 20", uid) };
      }
      case "astroUpdate": {
        const a = this.astro(uid);
        if (!a) fail("not astrologer", 404);
        const f = this.profileFields({ ...b, name: b.name || a.name });
        // பெயர் மாற்றம் = மீண்டும் ஒப்புதல் (அடையாளம்); மற்றவை உடனே
        const renamed = f.name !== a.name && a.status === "approved";
        this.run(`UPDATE astro SET name=?, bio=?, langs=?, skills=?, years=?, rate=?, payout_info=?, updated=?${renamed ? ", status='pending', online=0" : ""} WHERE uid=?`,
          f.name, f.bio, f.langs, f.skills, f.years, f.rate, f.payout || a.payout_info, t, uid);
        return { astro: this.astroSelf(uid), reapproval: renamed };
      }
      case "online": {
        const a = this.astro(uid);
        if (!a || a.status !== "approved") fail("not astrologer", 403);
        this.run("UPDATE astro SET online=?, seen=? WHERE uid=?", b.on ? 1 : 0, t, uid);
        return { astro: this.astroSelf(uid) };
      }
      case "payout": {
        const a = this.astro(uid);
        if (!a || !["approved", "suspended"].includes(a.status)) fail("not astrologer", 403);
        const avail = this.availableEarn(a);
        const amount = intIn(b.amount, BRIDGE.minPayout, 10_000_000);
        if (amount === null || amount > avail) fail("amount");
        if (!a.payout_info) fail("payout info");
        this.run("INSERT INTO payout(astro, amount, status, info, req) VALUES(?,?,?,?,?)", uid, amount, "requested", a.payout_info, t);
        return { astro: this.astroSelf(uid) };
      }

      // ── நிர்வாகம் (BRIDGE_ADMINS) ──
      case "admin": {
        if (!id.admin) fail("forbidden", 403);
        return this.admin(clip(b.op, 20), b, t);
      }
      default: fail("bad action");
    }
    return null;
  }
  availableEarn(a) {
    const pend = (this.one("SELECT COALESCE(SUM(amount),0) AS s FROM payout WHERE astro=? AND status='requested'", a.uid) || {}).s || 0;
    return a.earned - a.paid - pend;
  }
  astroSelf(uid) {
    const a = this.astro(uid);
    if (!a) return null;
    return { ...this.publicAstro(a), status: a.status, online: a.online === 1, note: a.note || "", payout: a.payout_info || "",
      earned: a.earned, paid: a.paid, available: this.availableEarn(a), email: a.email };
  }
  admin(op, b, t) {
    switch (op) {
      case "overview": {
        const day = t - 86400000;
        const st = this.one(`SELECT COUNT(*) AS n, COALESCE(SUM(charged-refunded),0) AS gross, COALESCE(SUM(earn),0) AS earn, COALESCE(SUM(mins),0) AS mins FROM sess WHERE started>=?`, day) || {};
        const all = this.one(`SELECT COALESCE(SUM(charged-refunded),0) AS gross, COALESCE(SUM(earn),0) AS earn FROM sess`) || {};
        return {
          today: { sessions: st.n, gross: st.gross, platform: st.gross - st.earn, minutes: st.mins },
          total: { gross: all.gross, platform: all.gross - all.earn },
          pending: this.q("SELECT * FROM astro WHERE status='pending' ORDER BY updated").map((a) => ({ ...this.publicAstro(a), status: a.status, email: a.email, payout: a.payout_info })),
          astrologers: this.q("SELECT * FROM astro WHERE status IN ('approved','suspended') ORDER BY name").map((a) => ({ ...this.publicAstro(a), status: a.status, email: a.email, earned: a.earned, paid: a.paid, available: this.availableEarn(a) })),
          payouts: this.q("SELECT p.*, a.name AS name FROM payout p LEFT JOIN astro a ON a.uid=p.astro WHERE p.status='requested' ORDER BY p.req"),
          reports: this.q("SELECT r.*, s.astro AS astro, s.user AS user FROM report r LEFT JOIN sess s ON s.id=r.sid WHERE r.done=0 ORDER BY r.at DESC LIMIT 50"),
          active: this.q("SELECT * FROM sess WHERE status IN ('requested','active')").map((s) => this.sessView(s, "admin")),
          devReqs: this.q("SELECT r.phone, r.note, r.at, l.at AS since, l.seen AS seen FROM devreq r LEFT JOIN devlock l ON l.phone=r.phone ORDER BY r.at"),
        };
      }
      case "decide": {
        const a = this.astro(clip(b.uid, 128)); if (!a) fail("not found", 404);
        const map = { approve: "approved", reject: "rejected", suspend: "suspended", reinstate: "approved" };
        const st = map[b.decision]; if (!st) fail("decision");
        this.run("UPDATE astro SET status=?, note=?, updated=?" + (st !== "approved" ? ", online=0" : "") + " WHERE uid=?", st, clip(b.note, 200), t, a.uid);
        return { ok: true };
      }
      case "payoutMark": {
        const p = this.one("SELECT * FROM payout WHERE id=?", intIn(b.id, 1, 1e12) || 0); if (!p) fail("not found", 404);
        if (p.status !== "requested") fail("done", 409);
        if (b.paid) {
          this.tx(() => {
            this.run("UPDATE payout SET status='paid', done=?, ref=? WHERE id=?", t, clip(b.ref, 80), p.id);
            this.run("UPDATE astro SET paid=paid+? WHERE uid=?", p.amount, p.astro);
          });
        } else this.run("UPDATE payout SET status='rejected', done=?, ref=? WHERE id=?", t, clip(b.ref, 80), p.id);
        return { ok: true };
      }
      case "refund": {
        const s = this.sess(clip(b.sid, 64)); if (!s) fail("not found", 404);
        const amt = intIn(b.amount, 1, 10_000_000); if (amt === null) fail("amount");
        const done = this.tx(() => this.refund(this.sess(s.id), amt, clip(b.note, 100) || "நிர்வாகத் திருப்பம்"));
        return { refunded: done };
      }
      case "grant": {
        const uid = clip(b.uid, 128); const amt = intIn(b.amount, 1, 10_000_000);
        if (!uid || amt === null) fail("bad grant");
        return { balance: this.tx(() => this.move(uid, amt, "bonus", "admin", clip(b.note, 100) || "நிர்வாக வரவு")) };
      }
      // சாதன மாற்றம் ஒப்புதல்: பழைய பதிவு நீக்கம் → அந்த எண் அடுத்து உள்நுழையும் சாதனமே பதிவாகும். மறுப்பு: கோரிக்கை மட்டும் நீக்கம்.
      case "devReset": {
        const phone = clip(b.phone, 20); if (!phone) fail("bad phone");
        this.tx(() => { if (b.approve !== false) this.run("DELETE FROM devlock WHERE phone=?", phone); this.run("DELETE FROM devreq WHERE phone=?", phone); });
        return { ok: true };
      }
      case "reportDone": { this.run("UPDATE report SET done=1 WHERE id=?", intIn(b.id, 1, 1e12) || 0); return { ok: true }; }
      default: fail("bad op");
    }
    return null;
  }

  // ── Durable Object நுழைவாயில்கள் ──
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname.endsWith("/ws")) {
      if (request.headers.get("Upgrade") !== "websocket") return new Response("expected websocket", { status: 426 });
      const tk = this.takeTicket(url.searchParams.get("ticket"));
      if (!tk) return new Response("bad ticket", { status: 401 });
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.attachSocket(server, tk);
      return new Response(null, { status: 101, webSocket: client });
    }
    if (url.pathname.endsWith("/rpc") && request.method === "POST") {
      let p = null; try { p = await request.json(); } catch (_) { p = null; }
      try {
        const r = await this.rpc(p && p.action, p && p.id, (p && p.body) || {});
        await this.scheduleAlarm();
        return Response.json({ ok: true, r });
      } catch (e) {
        if (e instanceof BridgeError) return Response.json({ ok: false, error: e.code }, { status: e.status });
        return Response.json({ ok: false, error: "server" }, { status: 500 });
      }
    }
    return new Response("not found", { status: 404 });
  }
  async alarm() { this.tick(); await this.scheduleAlarm(); }
  async webSocketMessage(ws, data) { await this.onMessage(ws, data); }
  async webSocketClose(ws) { this.onClose(ws); try { ws.close(1000, "bye"); } catch (_) {} }
  async webSocketError(ws) { this.onClose(ws); }
}

// ═══════════════════════════════════════════════════════════════════
// Worker பக்கம் (index.js அழைக்கும்)
// ═══════════════════════════════════════════════════════════════════
export const bridgeEnabled = (env) => !!(env && env.BRIDGE);
const hub = (env) => env.BRIDGE.get(env.BRIDGE.idFromName("hub"));
export function isBridgeAdmin(env, user) {
  const list = splitList(env && env.BRIDGE_ADMINS).map((x) => x.toLowerCase());
  if (!list.length || !user) return false;
  if (list.includes(String(user.sub || "").toLowerCase())) return true;
  return !!(user.email && user.email_verified && list.includes(String(user.email).toLowerCase()));
}
export function identityOf(env, user) {
  // பெயரில்லாக் கணக்கை Google-உடன் இணைத்தபின் sign_in_provider "anonymous" ஆகவே இருக்கலாம் — identities-இல் google.com இருந்தாலும் Google கணக்கே
  const fb = user.firebase || {};
  const google = fb.sign_in_provider === "google.com" || !!(fb.identities && fb.identities["google.com"]);
  return { uid: user.sub, email: user.email || "", verified: !!user.email_verified, provider: google ? "google.com" : (fb.sign_in_provider || ""), admin: isBridgeAdmin(env, user) };
}
// device-lock.js-க்கு (சாதனப் பூட்டு) — பாலம் இல்லாத சூழலில் null (வாயில் தடுக்காது)
export function hubCaller(env) { return bridgeEnabled(env) ? (action, id, body) => callHub(env, action, id, body) : async () => null; }
async function callHub(env, action, id, body) {
  const res = await hub(env).fetch("https://hub/rpc", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, id, body }) });
  const j = await res.json().catch(() => ({ ok: false, error: "server" }));
  return { status: res.status, j };
}
// ── பணப்பையிலிருந்து / Razorpay வழி பொருள் வாங்கல் (index.js, wa-daily.js) ──
// body.wallet === true → பணப்பையிலிருந்து (கட்டணம் இயக்கத்தில் இருக்கும்போது மட்டும்); இல்லையேல் Razorpay சரிபார்ப்பு + முதல் கட்டணம்/பரிந்துரைப் பதிவு.
// வெற்றி → {via, id, ref?}; தோல்வி → null.
export async function chargeFor(env, user, body, kind, deps) {
  const uid = user && user.sub;
  if (body && body.wallet === true) {
    if (!bridgeEnabled(env) || !deps.payEnabled(env) || !uid || !walletPayable(kind)) return null;
    const ref = clip(body.walletRef, 40);
    const { j } = await callHub(env, "_spend", { uid, internal: true }, { kind, ref });
    return j.ok ? { via: "wallet", id: j.r.id, ref } : null;
  }
  if (!(await deps.verifyPaid(env, body, kind))) return null;
  if (bridgeEnabled(env) && uid) await callHub(env, "_paid", { uid, internal: true }, { amount: PRICES[kind] }).catch(() => null);
  return { via: "razorpay", id: clip(body.razorpay_payment_id, 64) };
}
// சேவை தர முடியாவிட்டால் பணப்பை வாங்கலைத் திருப்பு (Razorpay — நிர்வாகம் கையால்)
export async function undoCharge(env, user, charge) {
  if (!charge || charge.via !== "wallet" || !bridgeEnabled(env)) return;
  await callHub(env, "_unspend", { uid: user.sub, internal: true }, { ref: charge.ref }).catch(() => null);
}

// POST /api/bridge {action, ...} — பணப்பை நிரப்புதல் (topup) இங்கே கட்டணச் சரிபார்ப்புக்குப் பின் `_credit`.
export async function handleBridge(env, user, body, deps) {
  if (!bridgeEnabled(env)) return { status: body && body.action === "status" ? 200 : 503, json: body && body.action === "status" ? { enabled: false } : { error: "disabled" } };
  const action = clip(body && body.action, 20);
  const id = identityOf(env, user);
  if (action === "topup") {
    const pack = Number(body.pack);
    if (!WALLET_PACKS.includes(pack)) return { status: 400, json: { error: "bad pack" } };
    const kind = `wallet_${pack}`;
    if (!deps.payEnabled(env)) return { status: 503, json: { error: "payment not available" } };
    if (!(await deps.verifyPaid(env, body, kind))) return { status: 402, json: { error: "payment verification failed" } };
    const { status, j } = await callHub(env, "_credit", { ...id, internal: true }, { amount: PRICES[kind], pid: clip(body.razorpay_payment_id, 64), kind });
    return { status: status === 403 ? 409 : status, json: j.ok ? j.r : { error: j.error } };
  }
  // client api.js எந்த 403-ஐயும் "அணுகல் மறுப்பு" எனக் கருதிப் பக்கத்தை reload செய்யும் — பாலத்தின் வணிகப் பிழைகள் 403 ஆகச் செல்லக் கூடாது (→ 409)
  if (action.startsWith("_")) return { status: 409, json: { error: "forbidden" } };
  const { status, j } = await callHub(env, action, id, body || {});
  if (!j.ok) return { status: status === 403 ? 409 : status, json: { error: j.error } };
  if (action === "status") return { status: 200, json: { enabled: true, pay: deps.payEnabled(env), ...j.r } };
  return { status: 200, json: j.r };
}
// GET /api/bridge/ws?ticket= — Firebase token இல்லை; ticket-ஏ அங்கீகாரம் (DO-இல் ஒருமுறைப் பயன்பாடு, 60 வி)
export async function bridgeSocket(env, request) {
  if (!bridgeEnabled(env)) return new Response("disabled", { status: 503 });
  if (request.headers.get("Upgrade") !== "websocket") return new Response("expected websocket", { status: 426 });
  return hub(env).fetch(request);
}

// ── குரல் அழைப்பு (WebRTC) ICE சேவையகங்கள் — Cloudflare STUN எப்போதும்; TURN (Cloudflare Realtime) ரகசியங்கள் இருந்தால் மட்டும் ──
// TURN இல்லாமல் சில கைபேசி இணையங்களில் (symmetric NAT) குரல் இணையாது — அப்போது அரட்டை தொடரும். ரகசியங்கள்: TURN_KEY_ID, TURN_KEY_TOKEN.
export async function iceServers(env) {
  const stun = [{ urls: ["stun:stun.cloudflare.com:3478"] }];
  if (!env || !env.TURN_KEY_ID || !env.TURN_KEY_TOKEN) return { iceServers: stun, turn: false };
  try {
    const res = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(env.TURN_KEY_ID)}/credentials/generate-ice-servers`, {
      method: "POST", headers: { Authorization: `Bearer ${env.TURN_KEY_TOKEN}`, "Content-Type": "application/json" }, body: JSON.stringify({ ttl: 3 * 3600 }),
    });
    if (!res.ok) return { iceServers: stun, turn: false };
    const j = await res.json();
    const list = Array.isArray(j.iceServers) ? j.iceServers : j.iceServers ? [j.iceServers] : [];
    return { iceServers: list.length ? list : stun, turn: list.length > 0 };
  } catch (_) { return { iceServers: stun, turn: false }; }
}
