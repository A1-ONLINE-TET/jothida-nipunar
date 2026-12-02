// கட்டணம் — client பக்கம் (2026-12-02). AI விரிவான பலன் மட்டும் கட்டணம்; விலை/இயக்கம் சேவையகம் சொல்லும் (`/api/pay/status`).
// Razorpay checkout திறந்து, வெற்றியில் {razorpay_order_id, razorpay_payment_id, razorpay_signature} தரும் — அதைப் பதில் கோரும் அழைப்புடன் அனுப்ப வேண்டும்.
// Android (Play Store) app-இல் Razorpay அனுமதி இல்லை (Google Play Billing மட்டும்) → TWA-இல் கட்டண வசதி மறைக்கப்படும் (`isTwa`).
import { apiPayStatus, apiOrder } from "./api.js";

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

// kind: "chat" | "predict" | "daily". வெற்றி → கட்டணச் சான்று; ரத்து → Error("cancelled")
export async function payFor(kind, { name = "", description = "" } = {}) {
  const order = await apiOrder(kind); // { orderId, amount, keyId, kind }
  if (!order?.orderId || !order?.keyId) throw new Error("payment not available");
  if (!(await loadRazorpay())) throw new Error("checkout failed to load");
  return new Promise((resolve, reject) => {
    const rzp = new window.Razorpay({
      key: order.keyId, order_id: order.orderId, amount: order.amount, currency: "INR",
      name: "SATHYA ASTRO", description, prefill: { name },
      theme: { color: "#e8641a" },
      handler: (resp) => resolve({ razorpay_order_id: resp.razorpay_order_id, razorpay_payment_id: resp.razorpay_payment_id, razorpay_signature: resp.razorpay_signature }),
      modal: { ondismiss: () => reject(new Error("cancelled")) },
    });
    rzp.open();
  });
}
