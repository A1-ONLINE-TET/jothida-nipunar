// Durable Object state-இன் உள்ளூர் போலி (சோதனை + UI smoke) — உண்மை SQLite (node:sqlite), hibernation WebSocket tags, alarm.
// Cloudflare-இன் `state.storage.sql.exec(q, ...bind)` → cursor {toArray, one}; `transactionSync`; `acceptWebSocket/getWebSockets`.
import { DatabaseSync } from "node:sqlite";

const bind = (a) => a.map((v) => (v === undefined ? null : typeof v === "boolean" ? (v ? 1 : 0) : v));

export function fakeState() {
  const db = new DatabaseSync(":memory:");
  const sockets = [];
  let alarm = null;
  const sql = {
    exec(q, ...args) {
      const rows = db.prepare(q).all(...bind(args));
      return { toArray: () => rows, one: () => { if (rows.length !== 1) throw new Error("expected one row"); return rows[0]; }, [Symbol.iterator]: () => rows[Symbol.iterator]() };
    },
  };
  return {
    db, sockets,
    storage: {
      sql,
      transactionSync(fn) { db.exec("BEGIN"); try { const r = fn(); db.exec("COMMIT"); return r; } catch (e) { db.exec("ROLLBACK"); throw e; } },
      async setAlarm(t) { alarm = t; }, async getAlarm() { return alarm; },
      get alarmAt() { return alarm; },
    },
    acceptWebSocket(ws, tags) { ws.tags = tags; sockets.push(ws); },
    getWebSockets(tag) { return sockets.filter((w) => !w.closed && (!tag || w.tags.includes(tag))); },
    setWebSocketAutoResponse() {},
  };
}

export class FakeWS {
  constructor() { this.out = []; this.att = null; this.closed = false; }
  send(s) { this.out.push(typeof s === "string" && s[0] === "{" ? JSON.parse(s) : s); }
  serializeAttachment(a) { this.att = JSON.parse(JSON.stringify(a)); }
  deserializeAttachment() { return this.att ? JSON.parse(JSON.stringify(this.att)) : null; }
  close() { this.closed = true; }
  last(t) { for (let i = this.out.length - 1; i >= 0; i--) if (!t || this.out[i].t === t) return this.out[i]; return null; }
  all(t) { return this.out.filter((m) => m.t === t); }
}
