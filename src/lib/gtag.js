// Analytics helpers — Google Analytics 4 (gtag) AND Meta Pixel (fbq).
//
// Both IDs are read from environment variables so nothing is hard-coded:
//   NEXT_PUBLIC_GA_MEASUREMENT_ID   (format: G-XXXXXXXXXX)
//   NEXT_PUBLIC_META_PIXEL_ID       (numeric Pixel ID)
// Each provider is a no-op until its ID is set, so this is safe to merge and
// deploy before either property/pixel exists — each switches on independently
// once its ID is configured in the Cloudflare build environment.

export const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "";
export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID || "";

export const gaEnabled = () => Boolean(GA_MEASUREMENT_ID);
export const metaEnabled = () => Boolean(META_PIXEL_ID);
export const analyticsEnabled = () => gaEnabled() || metaEnabled();

// Safe wrappers — do nothing on the server or before the tag has loaded.
function gtag(...args) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  window.gtag(...args);
}
function fbq(...args) {
  if (typeof window === "undefined" || typeof window.fbq !== "function") return;
  window.fbq(...args);
}

// Prices across the storefront are stored in paise (integer). Both GA4 and Meta
// report revenue in the major currency unit (rupees), so convert here.
const toRupees = (paise) => (Number(paise) || 0) / 100;

function toGaItem(item) {
  return {
    item_id: String(item.id ?? item.product_id ?? ""),
    item_name: item.name ?? "",
    price: toRupees(item.price),
    quantity: item.qty ?? item.quantity ?? 1,
  };
}
const contentId = (item) => String(item.id ?? item.product_id ?? "");

// Manual SPA page_view, sent on client-side route changes. The first view is
// sent automatically (gtag config + the Pixel's base init), so this is only
// used for subsequent navigations.
export function pageview(url) {
  if (gaEnabled()) {
    gtag("event", "page_view", {
      page_path: url,
      page_location: typeof window !== "undefined" ? window.location.href : undefined,
      page_title: typeof document !== "undefined" ? document.title : undefined,
    });
  }
  if (metaEnabled()) fbq("track", "PageView");
}

export function trackViewItem(product) {
  if (!product) return;
  const value = toRupees(product.price);
  if (gaEnabled()) gtag("event", "view_item", { currency: "INR", value, items: [toGaItem(product)] });
  if (metaEnabled())
    fbq("track", "ViewContent", {
      content_ids: [contentId(product)],
      content_name: product.name,
      content_type: "product",
      value,
      currency: "INR",
    });
}

export function trackAddToCart(product, qty = 1) {
  if (!product) return;
  const value = toRupees(product.price) * qty;
  if (gaEnabled()) gtag("event", "add_to_cart", { currency: "INR", value, items: [toGaItem({ ...product, qty })] });
  if (metaEnabled())
    fbq("track", "AddToCart", {
      content_ids: [contentId(product)],
      content_name: product.name,
      content_type: "product",
      value,
      currency: "INR",
    });
}

export function trackBeginCheckout(items, valuePaise) {
  const value = toRupees(valuePaise);
  const list = items || [];
  if (gaEnabled()) gtag("event", "begin_checkout", { currency: "INR", value, items: list.map(toGaItem) });
  if (metaEnabled())
    fbq("track", "InitiateCheckout", {
      content_ids: list.map(contentId),
      content_type: "product",
      num_items: list.reduce((n, i) => n + (i.qty ?? i.quantity ?? 1), 0),
      value,
      currency: "INR",
    });
}

export function trackPurchase({ transactionId, valuePaise, items, coupon } = {}) {
  const value = toRupees(valuePaise);
  const list = items || [];
  if (gaEnabled())
    gtag("event", "purchase", {
      transaction_id: String(transactionId ?? ""),
      currency: "INR",
      value,
      coupon: coupon || undefined,
      items: list.map(toGaItem),
    });
  if (metaEnabled())
    fbq("track", "Purchase", {
      content_ids: list.map(contentId),
      content_type: "product",
      num_items: list.reduce((n, i) => n + (i.qty ?? i.quantity ?? 1), 0),
      value,
      currency: "INR",
    });
}
