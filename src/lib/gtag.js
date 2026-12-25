// Google Analytics 4 (GA4) helper.
//
// The Measurement ID is read from an environment variable so nothing is
// hard-coded in the repo. Set NEXT_PUBLIC_GA_MEASUREMENT_ID in the Cloudflare
// build environment (format: G-XXXXXXXXXX). Until it is set, every function
// here is a no-op, so this is safe to merge and deploy before the GA4
// property exists — analytics simply switches on once the ID is configured.

export const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "";

export const gaEnabled = () => Boolean(GA_MEASUREMENT_ID);

// Safe wrapper — does nothing on the server or before gtag.js has loaded.
function gtag(...args) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  window.gtag(...args);
}

// Prices across the storefront are stored in paise (integer). GA4 revenue
// must be reported in the major currency unit (rupees), so convert here.
const toRupees = (paise) => (Number(paise) || 0) / 100;

function toGaItem(item) {
  return {
    item_id: String(item.id ?? item.product_id ?? ""),
    item_name: item.name ?? "",
    price: toRupees(item.price),
    quantity: item.qty ?? item.quantity ?? 1,
  };
}

// Manual SPA page_view, sent on client-side route changes. The first page_view
// is sent automatically by gtag('config', ...) in Analytics.jsx, so this is
// only used for subsequent navigations.
export function pageview(url) {
  if (!gaEnabled()) return;
  gtag("event", "page_view", {
    page_path: url,
    page_location: typeof window !== "undefined" ? window.location.href : undefined,
    page_title: typeof document !== "undefined" ? document.title : undefined,
  });
}

export function trackViewItem(product) {
  if (!gaEnabled() || !product) return;
  gtag("event", "view_item", {
    currency: "INR",
    value: toRupees(product.price),
    items: [toGaItem(product)],
  });
}

export function trackAddToCart(product, qty = 1) {
  if (!gaEnabled() || !product) return;
  gtag("event", "add_to_cart", {
    currency: "INR",
    value: toRupees(product.price) * qty,
    items: [toGaItem({ ...product, qty })],
  });
}

export function trackBeginCheckout(items, valuePaise) {
  if (!gaEnabled()) return;
  gtag("event", "begin_checkout", {
    currency: "INR",
    value: toRupees(valuePaise),
    items: (items || []).map(toGaItem),
  });
}

export function trackPurchase({ transactionId, valuePaise, items, coupon } = {}) {
  if (!gaEnabled()) return;
  gtag("event", "purchase", {
    transaction_id: String(transactionId ?? ""),
    currency: "INR",
    value: toRupees(valuePaise),
    coupon: coupon || undefined,
    items: (items || []).map(toGaItem),
  });
}
