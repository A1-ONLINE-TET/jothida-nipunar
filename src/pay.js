// கட்டணம் — client பக்கம் (2026-12-02). AI விரிவான பலன் மட்டும் கட்டணம்; விலை/இயக்கம் சேவையகம் சொல்லும் (`/api/pay/status`).
// Razorpay checkout திறந்து, வெற்றியில் {razorpay_order_id, razorpay_payment_id, razorpay_signature} தரும் — அதைப் பதில் கோரும் அழைப்புடன் அனுப்ப வேண்டும்.
// Android (Play Store) app-இல் Razorpay அனுமதி இல்லை (Google Play Billing மட்டும்) → TWA-இல் கட்டண வசதி மறைக்கப்படும் (`isTwa`).
import { apiPayStatus, apiOrder, apiBridge } from "./api.js";
import { PRICES, walletPayable } from "./products.js";
import { t } from "./i18n/index.js";

let statusCache = null;
export async function payStatus() {
  if (statusCache) return statusCache;
  try { statusCache = await apiPayStatus(); } catch (_) { statusCache = { enabled: false, prices: {} }; }
  if (isTwa()) statusCache = { ...statusCache, enabled: false, twa: true };
  return statusCache;
}

// Trusted Web Activity (Play Store app) — முதல் ஏற்றத்தில் referrer "android-app://"; பின் அதே session-இல் நினைவில்
export function isTwa() {
  try {
    if (sessionStorage.getItem("jn_twa") === "1") return true;
    if (typeof document !== "undefined" && /^android-app:\/\//.test(document.referrer || "")) { sessionStorage.setItem("jn_twa", "1"); return true; }
  } catch (_) { /* ignore */ }
  return false;
}

function loadRazorpay() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

// பணப்பை இருப்பு போதுமெனில் (2026-12-05) — "பணப்பையிலிருந்து" / "வேறு முறையில்" தேர்வு (React-க்கு வெளியே, எல்லா வாங்கும் இடத்துக்கும் ஒன்றே)
function chooseWallet(price, balance, description) {
  return new Promise((resolve) => {
    const rs = (p) => `₹${Math.round(p) / 100}`;
    const wrap = document.createElement("div");
    wrap.setAttribute("data-pay-choose", "");
    wrap.style.cssText = "position:fixed;inset:0;z-index:9999;background:rgba(20,26,38,.45);display:flex;align-items:flex-end;justify-content:center;";
    const box = document.createElement("div");
    box.style.cssText = "width:100%;max-width:460px;background:#fff;border-radius:16px 16px 0 0;padding:18px 16px 22px;box-shadow:0 -6px 24px rgba(0,0,0,.15);font-family:inherit;";
    const h = document.createElement("div"); h.textContent = t("pay.choose.title"); h.style.cssText = "font-size:16px;font-weight:800;color:#1e2a3b;";
    const sub = document.createElement("div"); sub.textContent = `${description ? description + " · " : ""}${rs(price)}`; sub.style.cssText = "font-size:13px;color:#5a6478;margin:4px 0 14px;line-height:1.6;";
    const btn = (text, solid, val, hook) => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = text; b.setAttribute(hook, "");
      b.style.cssText = `display:block;width:100%;min-height:46px;margin-top:8px;border-radius:12px;font-family:inherit;font-size:14.5px;font-weight:700;cursor:pointer;${solid ? "border:none;background:linear-gradient(135deg,#f58a45,#e8641a);color:#fff;" : "border:1px solid #ffd6bc;background:#fff;color:#c44f0e;"}`;
      b.onclick = () => { wrap.remove(); resolve(val); };
      return b;
    };
    box.append(h, sub,
      btn(t("pay.choose.wallet", { p: rs(price), b: rs(balance) }), true, "wallet", "data-pay-wallet"),
      btn(t("pay.choose.other"), false, "other", "data-pay-other"),
      btn(t("pay.choose.cancel"), false, "cancel", "data-pay-cancel"));
    wrap.onclick = (e) => { if (e.target === wrap) { wrap.remove(); resolve("cancel"); } };
    wrap.appendChild(box);
    document.body.appendChild(wrap);
  });
}
const walletRef = () => { const b = new Uint8Array(12); crypto.getRandomValues(b); return "w" + Array.from(b, (x) => x.toString(16).padStart(2, "0")).join(""); };

// kind: "chat" | "predict" | "daily" | அறிக்கை | "wa_month" | "wallet_<n>". வெற்றி → கட்டணச் சான்று ({razorpay_*} அல்லது {wallet:true, walletRef}); ரத்து → Error("cancelled")
export async function payFor(kind, { name = "", description = "" } = {}) {
  if (walletPayable(kind) && !isTwa()) {
    let balance = null;
    try { balance = (await apiBridge("balance")).balance; } catch (_) { balance = null; }
    if (typeof balance === "number" && balance >= PRICES[kind]) {
      const c = await chooseWallet(PRICES[kind], balance, description);
      if (c === "cancel") throw new Error("cancelled");
      if (c === "wallet") return { wallet: true, walletRef: walletRef() };
    }
  }
  const order = await apiOrder(kind); // { orderId, amount, keyId, kind }
  if (!order?.orderId || !order?.keyId) throw new Error("payment not available");
  if (!(await loadRazorpay())) throw new Error("checkout failed to load");
  return new Promise((resolve, reject) => {
    const rzp = new window.Razorpay({
      key: order.keyId, order_id: order.orderId, amount: order.amount, currency: "INR",
      name: "TAMIL NANBAN ASTRO", description, prefill: { name },
      theme: { color: "#e8641a" },
      handler: (resp) => resolve({ razorpay_order_id: resp.razorpay_order_id, razorpay_payment_id: resp.razorpay_payment_id, razorpay_signature: resp.razorpay_signature }),
      modal: { ondismiss: () => reject(new Error("cancelled")) },
    });
    rzp.open();
  });
}
