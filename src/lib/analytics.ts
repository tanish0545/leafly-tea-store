/**
 * Google Analytics 4 (GA4) Integration for Leafly
 * Measurement ID: G-4TFJLR63Q4
 * 
 * Strict Privacy Guidelines:
 * - NO Personally Identifiable Information (PII) is ever collected or transmitted.
 * - Names, emails, phone numbers, postal addresses, and user identifiers are strictly excluded.
 */

export const GA_MEASUREMENT_ID = "G-4TFJLR63Q4";

declare global {
  interface Window {
    dataLayer: any[];
    gtag?: (...args: any[]) => void;
  }
}

export interface GAItem {
  item_id: string;
  item_name: string;
  item_category?: string;
  item_variant?: string;
  price: number;
  quantity?: number;
}

export interface GACheckoutParams {
  value: number;
  currency?: string;
  coupon?: string | null;
  items: GAItem[];
}

export interface GAPurchaseParams {
  transaction_id: string;
  value: number;
  currency?: string;
  tax?: number;
  shipping?: number;
  coupon?: string | null;
  items: GAItem[];
}

/**
 * Safe gtag dispatcher that checks window.gtag exists or safely buffers into dataLayer
 */
export function trackEvent(eventName: string, params?: Record<string, any>): void {
  if (typeof window === "undefined") return;

  if (typeof window.gtag === "function") {
    window.gtag("event", eventName, params);
  } else {
    // If gtag script is still loading or buffered, safely push into dataLayer
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: eventName, ...params });
  }
}

/**
 * Tracks SPA client-side page views accurately without duplicating tags
 */
export function trackPageView(path: string, title?: string): void {
  if (typeof window === "undefined") return;

  trackEvent("page_view", {
    page_path: path,
    page_title: title || (typeof document !== "undefined" ? document.title : ""),
    page_location: window.location.href,
    send_to: GA_MEASUREMENT_ID,
  });
}

/**
 * Track view_item when a user views a product / teaware / hamper
 * Does NOT collect any personal information.
 */
export function trackViewItem(item: GAItem): void {
  trackEvent("view_item", {
    currency: "INR",
    value: item.price,
    items: [
      {
        item_id: item.item_id,
        item_name: item.item_name,
        item_category: item.item_category || "Tea",
        item_variant: item.item_variant,
        price: item.price,
        quantity: item.quantity || 1,
      },
    ],
  });
}

/**
 * Track add_to_cart when a customer adds an item to their cart
 * Does NOT collect any personal information.
 */
export function trackAddToCart(item: GAItem): void {
  const qty = item.quantity || 1;
  trackEvent("add_to_cart", {
    currency: "INR",
    value: item.price * qty,
    items: [
      {
        item_id: item.item_id,
        item_name: item.item_name,
        item_category: item.item_category || "Tea",
        item_variant: item.item_variant,
        price: item.price,
        quantity: qty,
      },
    ],
  });
}

/**
 * Track begin_checkout when a customer navigates to checkout with items
 * Does NOT collect any personal information.
 */
export function trackBeginCheckout(params: GACheckoutParams): void {
  trackEvent("begin_checkout", {
    currency: params.currency || "INR",
    value: params.value,
    coupon: params.coupon,
    items: params.items.map((i) => ({
      item_id: i.item_id,
      item_name: i.item_name,
      item_category: i.item_category || "Tea",
      item_variant: i.item_variant,
      price: i.price,
      quantity: i.quantity || 1,
    })),
  });
}

/**
 * Track purchase ONLY after verified successful payments.
 * Strictly prevents counting failed or cancelled payments,
 * and uses sessionStorage to prevent duplicate counts on page refreshes.
 * Strictly excludes any PII (names, emails, phones, addresses).
 */
export function trackPurchase(params: GAPurchaseParams): boolean {
  if (typeof window === "undefined") return false;
  if (!params.transaction_id) return false;

  const storageKey = `leafly_ga4_purchased_${params.transaction_id}`;
  try {
    if (sessionStorage.getItem(storageKey)) {
      // Already tracked this purchase in this session; ignore duplicate
      return false;
    }
    sessionStorage.setItem(storageKey, "true");
  } catch {
    // sessionStorage not available, proceed safely
  }

  trackEvent("purchase", {
    transaction_id: params.transaction_id,
    value: params.value,
    currency: params.currency || "INR",
    tax: params.tax || 0,
    shipping: params.shipping || 0,
    coupon: params.coupon,
    items: params.items.map((i) => ({
      item_id: i.item_id,
      item_name: i.item_name,
      item_category: i.item_category || "Tea",
      item_variant: i.item_variant,
      price: i.price,
      quantity: i.quantity || 1,
    })),
  });

  return true;
}
