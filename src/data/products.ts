/* ==========================================================
   LEAFLY — SHARED PRODUCT DATA
   Single source of truth used by Shop, Teaware, Gifting, ProductDetail, etc.
   ========================================================== */

import storageCanisterImg from "../assets/teaware-storage-canister.webp";
import bambooTeaTrayImg from "../assets/bamboo-tea-tray.webp";
import glassInfuserTeapotImg from "../assets/glass-infuser-teapot.webp";
import cupSaucerImg from "../assets/teaware-cup-saucer.webp";
import bloomingTeaImg from "../assets/teaware-blooming-tea.webp";
import glassCupImg from "../assets/teaware-glass-cup.webp";
import marbleTeapotImg from "../assets/teaware-marble-teapot.webp";
import glassTeapotImg from "../assets/teaware-glass-teapot.webp";

import giftImage5 from "../assets/image5.webp";

export type TeaCategory =
  | "Green Tea"
  | "Black Tea"
  | "Oolong Tea";

export type ProductCategory = TeaCategory | "teaware" | "gifting" | string;

export function normalizeTeaCategory(category?: string): TeaCategory {
  if (!category) return "Green Tea";
  const c = category.trim().toLowerCase();
  if (c.includes("oolong")) return "Oolong Tea";
  if (c.includes("black") || c.includes("dusk") || c.includes("chamomile") || c.includes("white")) return "Black Tea";
  if (c.includes("green")) return "Green Tea";
  return "Green Tea";
}

export type ProductVariantKey = "25g" | "50g" | "100g" | "250g" | "500g" | "1kg";

export const SUPPORTED_WEIGHT_KEYS: ProductVariantKey[] = ["25g", "50g", "100g", "250g", "500g", "1kg"];

export type ProductVariant = {
  weight: ProductVariantKey | string;
  price: number;
  oldPrice?: number;
};

export type ProductNutritionRow = {
  label: string;
  value: string;
};

export type ProductBrewingStep = {
  step: number;
  title: string;
  detail: string;
};

export type ProductDetails = {
  intro: string;
  teaType: string;
  ingredients: string;
  flavorProfile: string;
  features: string[];
  brewingSteps: ProductBrewingStep[];
  itemCode?: string;
  content?: string;
  netQuantityLabel?: string;
  labelBenefits?: string;
  nutritionTitle?: string;
  nutritionPer100g?: ProductNutritionRow[];
  fssai?: string;
  packedBy?: string;
  customerCare?: string;
  email?: string;
  website?: string;
};

export type Product = {
  id: number | string;
  name: string;
  slug?: string;
  category: ProductCategory;
  origin: string;
  caffeine?: string; // Optional legacy field for backwards compatibility with existing Firestore records
  weight?: string;
  price: number;
  oldPrice?: number;
  variants?: Partial<Record<ProductVariantKey, ProductVariant>> & Record<string, ProductVariant | undefined>;
  badge?: "Premium" | "Popular" | "Bestseller" | string;
  customTag?: {
    text: string;
    color: string;
  };
  image: string;
  images?: string[];
  rating?: number;
  reviewCount?: number;
  stock?: number;
  inStock?: boolean;
  description?: string;
  productDetails?: ProductDetails;
  benefits?: string[];
  disabledVariants?: string[];
  // Teaware & Gifting metadata
  material?: string;
  capacity?: string;
  subCategory?: string;
  sku?: string;
  features?: string[];
  includes?: string[];
  subtitle?: string;
  // Availability & Soft Deletion lifecycle
  isActive?: boolean;
  isRemoved?: boolean;
  removedAt?: string | null;
};

export const AVAILABLE_BENEFITS = [
  "Immunity",
  "Relaxation",
  "Weight Management",
  "Better Focus",
  "Antioxidant Rich",
] as const;

export type BenefitOption = (typeof AVAILABLE_BENEFITS)[number];

export type AvailableVariant = {
  key: ProductVariantKey;
  weight: string;
  price: number;
  oldPrice?: number;
};

export function getProductAvailableVariants(
  product?: Product | null
): AvailableVariant[] {
  if (!product) return [];
  const list: AvailableVariant[] = [];
  if (product.variants && typeof product.variants === "object") {
    for (const key of SUPPORTED_WEIGHT_KEYS) {
      const v = product.variants[key];
      if (v && typeof v === "object" && typeof v.price === "number") {
        list.push({
          key,
          weight: v.weight || key,
          price: v.price,
          oldPrice: v.oldPrice,
        });
      }
    }
  }
  if (list.length === 0) {
    return [
      {
        key: "100g",
        weight: "100g",
        price: product?.price || 0,
        oldPrice: product?.oldPrice,
      },
    ];
  }
  return list;
}

export function calculate25gPrice(price50: number): number {
  if (!price50 || price50 <= 0) return 0;
  const half = price50 * 0.5;
  if (price50 % 10 === 9) {
    return Math.round((price50 + 1) * 0.5);
  }
  const rounded10 = Math.round(half / 10) * 10;
  if (Math.abs(rounded10 - half) <= 3) {
    return rounded10;
  }
  return Math.round(half);
}

export function calculate25gOldPrice(oldPrice50?: number): number | undefined {
  if (!oldPrice50 || oldPrice50 <= 0) return undefined;
  if (oldPrice50 % 10 === 9) {
    return Math.round((oldPrice50 + 1) * 0.5);
  }
  const half = oldPrice50 * 0.5;
  const rounded10 = Math.round(half / 10) * 10;
  if (Math.abs(rounded10 - half) <= 2) {
    return rounded10;
  }
  return Math.round(half);
}

export function getProductImages(product?: { image?: string; images?: string[] } | null): string[] {
  if (!product) return [];
  if (product.images && Array.isArray(product.images) && product.images.length > 0) {
    return product.images.filter(Boolean);
  }
  if (product.image) {
    return [product.image];
  }
  return [];
}

export function isProductInStock(product?: Product | null): boolean {
  if (!product) return false;
  if (product.inStock === false) return false;
  if (typeof product.stock === "number" && product.stock <= 0) return false;
  return true;
}

export function getProductSlug(product: { id?: number | string; name: string; slug?: string }): string {
  if (product.slug) return product.slug;
  return product.name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const STANDARD_PACK_INFO = {
  fssai: "21526024001622",
  packedBy: "Bharat Standard, Navi Mumbai, Maharashtra 410206, India",
  email: "bharat.standard123@gmail.com",
  customerCare: "7021913843",
  website: "www.leaflytea.in",
};

const LABEL_BREWING_STEPS: ProductBrewingStep[] = [
  { step: 1, title: "Boil Water", detail: "Heat water to 85°C – 90°C." },
  { step: 2, title: "Add Tea", detail: "Add 1 teaspoon of loose leaf tea." },
  { step: 3, title: "Steep", detail: "Brew for 3–4 minutes." },
  { step: 4, title: "Enjoy", detail: "Sip slowly & enjoy the tea." },
];

export const products: Product[] = [
  {
    id: 1,
    name: "Natural Green Tea",
    category: "Green Tea",
    origin: "Darjeeling",
    weight: "100g",
    price: 699,
    oldPrice: 799,
    variants: {
      "25g": { weight: "25g", price: 150, oldPrice: 205 },
      "50g": { weight: "50g", price: 299, oldPrice: 410 },
      "100g": { weight: "100g", price: 699, oldPrice: 799 },
      "250g": { weight: "250g", price: 1549, oldPrice: 1799 },
    },
    badge: "Premium",
    benefits: ["Antioxidant Rich", "Immunity", "Better Focus"],
    image: "/leafly-green-tea.webp",
    images: [
      "/leafly-green-tea.webp",
      "/assets/products/green-tea-angle.webp",
      "/assets/products/green-tea-lifestyle.webp",
      "/assets/products/green-tea-hero.webp",
      "/assets/products/green-tea-label.webp",
    ],
    description:
      "Fresh, vibrant whole-leaf green tea (Camellia sinensis) with delicate vegetal notes and a clean, refreshing finish crafted for mindful everyday rituals.",
    productDetails: {
      intro:
        "Fresh, vibrant whole-leaf green tea crafted for quiet mornings and mindful moments. Selected for clarity, purity, and a clean, refreshing cup.",
      teaType: "Green Tea (Whole Leaf)",
      ingredients: "100% Natural Green Tea (Camellia sinensis)",
      flavorProfile:
        "Delicate vegetal character with a light, bright liquor and a clean, smooth finish.",
      features: [
        "Whole-leaf green tea (Camellia sinensis)",
        "Small-batch packed in airtight resealable pouches",
        "No artificial flavourings, colours, or preservatives",
        "Suitable for pure, unblended daily brewing",
      ],
      brewingSteps: LABEL_BREWING_STEPS,
      itemCode: "GT",
      content: "Green Tea",
      netQuantityLabel: "50g (pack label reference)",
      labelBenefits:
        "Camellia sinensis known as high in antioxidant improves blood sugar control, support in fat loss, boost metabolism. The mix of caffeine and the amino acid L-theanine sharpens focus and boost alertness.",
      nutritionTitle: "Green Tea Nutritional Information (per 100g)",
      nutritionPer100g: [
        { label: "Sodium as Na", value: "1.74 mg" },
        { label: "Energy", value: "355.66 Kcal" },
        { label: "Total Sugars", value: "<0.5 g" },
        { label: "Carbohydrates", value: "62.24 g" },
        { label: "Protein", value: "24.20 g" },
        { label: "Total Fat", value: "1.10 g" },
      ],
      ...STANDARD_PACK_INFO,
    },
    reviewCount: 0,
  },
  {
    id: 2,
    name: "Golden Dusk Black Tea + Chamomile",
    category: "Black Tea",
    origin: "Darjeeling",
    weight: "100g",
    price: 899,
    variants: {
      "25g": { weight: "25g", price: 95, oldPrice: 192 },
      "50g": { weight: "50g", price: 189, oldPrice: 384 },
      "100g": { weight: "100g", price: 899 },
      "250g": { weight: "250g", price: 1999, oldPrice: 2249 },
    },
    badge: "Popular",
    benefits: ["Relaxation", "Antioxidant Rich", "Immunity"],
    image: "/leafly-white-tea.webp",
    images: [
      "/leafly-white-tea.webp",
      "/assets/products/chamomile-black-tea-split.webp",
      "/assets/products/white-tea-angle.webp",
      "/assets/products/white-tea-lifestyle.webp",
      "/assets/products/white-tea-hero.webp",
      "/assets/products/black-tea-label.webp",
    ],
    description:
      "Golden Dusk (Chamomile & Black Tea) combines the warmth of whole-leaf black tea with the gentle, soothing fragrance of chamomile flowers for a comforting cup.",
    productDetails: {
      intro:
        "Golden Dusk brings together the warmth of whole-leaf black tea and the gentle, soothing fragrance of chamomile flowers. A comforting Chamomile & Black Tea blend crafted for calm, unhurried evenings.",
      teaType: "Black Tea Blend (Chamomile & Black Tea)",
      ingredients: "Black Tea (Camellia sinensis), Whole Chamomile Flowers",
      flavorProfile:
        "Warm, smooth amber liquor balancing full-bodied black tea depth with soft, floral chamomile aroma.",
      features: [
        "Whole-leaf black tea paired with visible chamomile blossoms",
        "Traditionally fired, handpicked leaves",
        "Packed in airtight resealable pouch to preserve aroma",
        "No artificial flavourings or preservatives",
      ],
      brewingSteps: LABEL_BREWING_STEPS,
      itemCode: "BT",
      content: "Black Tea",
      netQuantityLabel: "50g (base pack label reference)",
      labelBenefits:
        "Camellia sinensis known as high in antioxidant, Flavonoids and Polyphenols help reduce risk factors for heart disease, including high blood pressure, high cholesterol and stroke. Good for gut and oral health. It provides energy and focus.",
      nutritionTitle: "Black Tea Nutritional Information (per 100g, base tea label)",
      nutritionPer100g: [
        { label: "Protein", value: "23.87 g" },
        { label: "Fat", value: "BLQ(0.5)" },
        { label: "Carbohydrate", value: "64.77 g" },
        { label: "Energy", value: "354.56 Kcal" },
        { label: "Sugar", value: "BLQ(0.5)" },
        { label: "Sodium", value: "1.57 mg/kg" },
      ],
      ...STANDARD_PACK_INFO,
    },
    reviewCount: 0,
  },
  {
    id: 3,
    name: "Premium Oolong Black Tea",
    category: "Oolong Tea",
    origin: "Darjeeling",
    weight: "100g",
    price: 749,
    oldPrice: 849,
    variants: {
      "25g": { weight: "25g", price: 200, oldPrice: 250 },
      "50g": { weight: "50g", price: 399, oldPrice: 499 },
      "100g": { weight: "100g", price: 749, oldPrice: 849 },
      "250g": { weight: "250g", price: 1649, oldPrice: 1899 },
    },
    badge: "Bestseller",
    benefits: ["Better Focus", "Antioxidant Rich"],
    image: "/leafly-black-tea.webp",
    images: [
      "/leafly-black-tea.webp",
      "/assets/products/black-tea-angle.webp",
      "/assets/products/black-tea-lifestyle.webp",
      "/assets/products/black-tea-hero.webp",
    ],
    description:
      "Rich, expressive traditionally fired whole leaves selected for depth and balance. A full-bodied cup with warmth, character, and a lingering finish.",
    productDetails: {
      intro:
        "Rich, expressive whole-leaf tea selected for depth and balance. Traditionally fired for a full-bodied cup with warmth, character, and a lingering finish.",
      teaType: "Oolong Black Tea (Whole Leaf)",
      ingredients: "100% Oolong Black Tea (Camellia sinensis)",
      flavorProfile:
        "Deep, complex, and full-bodied with toasted warmth and a smooth, lingering finish.",
      features: [
        "Traditionally fired whole-leaf tea",
        "Rich, balanced depth suited for slow sipping",
        "Packed in airtight resealable pouch for lasting freshness",
        "No artificial flavourings or preservatives",
      ],
      brewingSteps: LABEL_BREWING_STEPS,
      netQuantityLabel: "50g (pouch label)",
      ...STANDARD_PACK_INFO,
    },
    reviewCount: 0,
  },
  {
    id: 4,
    name: "Red Oolong Tea",
    category: "Oolong Tea",
    origin: "Darjeeling",
    weight: "100g",
    price: 999,
    variants: {
      "25g": { weight: "25g", price: 300, oldPrice: 350 },
      "50g": { weight: "50g", price: 599, oldPrice: 700 },
      "100g": { weight: "100g", price: 999 },
      "250g": { weight: "250g", price: 2199, oldPrice: 2499 },
    },
    badge: "Premium",
    benefits: ["Weight Management", "Relaxation", "Antioxidant Rich"],
    image: "/leafly-oolong-tea.webp",
    images: [
      "/leafly-oolong-tea.webp",
      "/assets/products/oolong-tea-angle.webp",
      "/assets/products/oolong-tea-lifestyle.webp",
      "/assets/products/oolong-tea-hero.webp",
      "/assets/products/red-oolong-tea-label.webp",
    ],
    description:
      "Darjeeling Red Oolong tea is a rare, heavily oxidized whole-leaf tea from the Himalayan foothills that bridges the gap between bright, floral oolongs and rich, full-bodied black teas.\n\nUnlike traditional Darjeelings—which are often lightly oxidized—red oolong undergoes a longer, carefully controlled oxidation process (typically around 70% to 85%). Many batches are harvested in the autumn or winter months, sometimes allowing the leaves to experience light frosts on the bush before plucking, which triggers a slow, natural fermentation.",
    productDetails: {
      intro:
        "Darjeeling Red Oolong tea is a rare, heavily oxidized whole-leaf tea from the Himalayan foothills that bridges the gap between bright, floral oolongs and rich, full-bodied black teas.\n\nUnlike traditional Darjeelings—which are often lightly oxidized—red oolong undergoes a longer, carefully controlled oxidation process (typically around 70% to 85%). Many batches are harvested in the autumn or winter months, sometimes allowing the leaves to experience light frosts on the bush before plucking, which triggers a slow, natural fermentation.",
      teaType: "Red Oolong Tea (Semi-Oxidised Whole Leaf)",
      ingredients: "100% Red Oolong Tea (Camellia sinensis)",
      flavorProfile:
        "Smooth amber cup with layered aroma, rounded mouthfeel, and a clean, refined finish.",
      features: [
        "Semi-oxidised whole-leaf Red Oolong (Camellia sinensis)",
        "Complex character suited for multiple steepings",
        "Packed in airtight resealable pouch to retain aroma",
        "No artificial flavourings or preservatives",
      ],
      brewingSteps: LABEL_BREWING_STEPS,
      itemCode: "OT",
      content: "Red Oolong Tea",
      labelBenefits:
        "Camellia sinensis known to be rich in antioxidants, It helps regulate glucose spikes & supports insulin for Type 2 diabetes, Boosts metabolism & supports weight management, It promotes healthy circulation, Supports skin clarity from within, Contains natural L-theanine & caffeine for steady focus without jitters, and is good for heart health.",
      nutritionTitle: "Red Oolong Tea Nutritional Information (per 100g)",
      nutritionPer100g: [
        { label: "Energy", value: "365.43 Kcal" },
        { label: "Carbohydrates", value: "68.38 gm" },
        { label: "Moisture", value: "5.37 gm" },
        { label: "Ash", value: "5.88 gm" },
        { label: "Total Fat", value: "2.08 gm" },
        { label: "Protein", value: "18.28 gm" },
      ],
      ...STANDARD_PACK_INFO,
    },
    reviewCount: 0,
  },
  {
    id: 5,
    name: "Rosy Dew — Rose Green Tea",
    slug: "rosy-dew",
    category: "Green Tea",
    origin: "Darjeeling",
    weight: "100g",
    price: 799,
    oldPrice: 899,
    variants: {
      "25g": { weight: "25g", price: 175, oldPrice: 225 },
      "50g": { weight: "50g", price: 349, oldPrice: 449 },
      "100g": { weight: "100g", price: 799, oldPrice: 899 },
      "250g": { weight: "250g", price: 1749, oldPrice: 1999 },
    },
    badge: "Popular",
    benefits: ["Relaxation", "Antioxidant Rich", "Immunity"],
    image: "/leafly-rosy-dew.webp",
    images: [
      "/leafly-rosy-dew.webp",
      "/assets/products/rosy-dew-angle.webp",
    ],
    description:
      "Rosy Dew is a delicate, aromatic infusion that pairs crisp, high-elevation Darjeeling green tea leaves with whole, fragrant rose petals.\n\nDesigned to evoke the freshness of a misty morning in the Himalayan foothills, this blend balances the light, grassy brightness of whole-leaf green tea with the soft, natural sweetness of garden roses.",
    productDetails: {
      intro:
        "Rosy Dew is a delicate, aromatic infusion that pairs crisp, high-elevation Darjeeling green tea leaves with whole, fragrant rose petals.\n\nDesigned to evoke the freshness of a misty morning in the Himalayan foothills, this blend balances the light, grassy brightness of whole-leaf green tea with the soft, natural sweetness of garden roses.",
      teaType: "Rose Green Tea (Floral Blend)",
      ingredients: "Green Tea (Camellia sinensis), Dried Rose Petals",
      flavorProfile:
        "Light, floral aroma with soft rose notes balanced over clean, refreshing green tea.",
      features: [
        "Whole green tea leaves blended with visible rose petals",
        "1 small teaspoon per 150ml cup (per pouch label)",
        "Packed in airtight resealable pouch to protect delicate petals",
        "No artificial flavourings or preservatives",
      ],
      brewingSteps: [
        { step: 1, title: "Heat Water", detail: "Heat fresh water to around 80°C – 85°C." },
        { step: 2, title: "Add Tea", detail: "Use 1 small teaspoon for 1 cup (150ml)." },
        { step: 3, title: "Steep", detail: "Steep gently for 2–3 minutes." },
        { step: 4, title: "Enjoy", detail: "Strain, sip slowly & enjoy the floral cup." },
      ],
      content: "Rose Green Tea",
      fssai: "21526024001622",
      packedBy: "Bharat Standard, Navi Mumbai, Maharashtra 410206, India",
      email: "support@leaflytea.in",
      customerCare: "7021913843",
      website: "www.leaflytea.in",
    },
    reviewCount: 0,
    stock: 10,
    inStock: true,
  },
  {
    id: 6,
    name: "Blue Haze — Lavender Green Tea",
    slug: "blue-haze",
    category: "Green Tea",
    origin: "Darjeeling",
    weight: "100g",
    price: 849,
    oldPrice: 949,
    variants: {
      "25g": { weight: "25g", price: 185, oldPrice: 240 },
      "50g": { weight: "50g", price: 369, oldPrice: 479 },
      "100g": { weight: "100g", price: 849, oldPrice: 949 },
      "250g": { weight: "250g", price: 1849, oldPrice: 2099 },
    },
    badge: "Premium",
    benefits: ["Relaxation", "Better Focus", "Immunity"],
    image: "/leafly-blue-haze.webp",
    images: [
      "/leafly-blue-haze.webp",
      "/assets/products/blue-haze-angle.webp",
    ],
    description:
      "Blue Haze tea is an aromatic, calming infusion that pairs the crisp, delicate character of high-grown Darjeeling green tea with the soothing floral notes of dried lavender buds and a bright, zesty lift of lemongrass.\n\nCombines the natural L-theanine in Darjeeling green tea and the calming properties of lavender with a gentle, low-caffeine lift—ideal for slow mornings, mid-afternoon resets, or unwinding early in the evening.",
    productDetails: {
      intro:
        "Blue Haze tea is an aromatic, calming infusion that pairs the crisp, delicate character of high-grown Darjeeling green tea with the soothing floral notes of dried lavender buds and a bright, zesty lift of lemongrass.\n\nCombines the natural L-theanine in Darjeeling green tea and the calming properties of lavender with a gentle, low-caffeine lift—ideal for slow mornings, mid-afternoon resets, or unwinding early in the evening.",
      teaType: "Lavender Green Tea (Botanical Blend)",
      ingredients: "Green Tea (Camellia sinensis), Dried Lavender Buds",
      flavorProfile:
        "Soft lavender fragrance with crisp herbal clarity and a gentle, smooth green tea finish.",
      features: [
        "Whole green tea leaves blended with dried lavender botanicals",
        "1 small teaspoon per 150ml cup (per pouch label)",
        "Packed in airtight resealable pouch to preserve volatile aroma",
        "No artificial flavourings or preservatives",
      ],
      brewingSteps: [
        { step: 1, title: "Heat Water", detail: "Heat fresh water to around 80°C – 85°C." },
        { step: 2, title: "Add Tea", detail: "Use 1 small teaspoon for 1 cup (150ml)." },
        { step: 3, title: "Steep", detail: "Steep gently for 2–3 minutes." },
        { step: 4, title: "Enjoy", detail: "Strain, sip slowly & enjoy the soothing cup." },
      ],
      content: "Lavender Green Tea",
      fssai: "21526024001622",
      packedBy: "Bharat Standard, Navi Mumbai, Maharashtra 410206, India",
      email: "support@leaflytea.in",
      customerCare: "7021913843",
      website: "www.leaflytea.in",
    },
    reviewCount: 0,
    stock: 10,
    inStock: true,
  },
  {
    id: 7,
    name: "Lemongrass & Green Tea",
    slug: "lemongrass-green-tea",
    category: "Green Tea",
    origin: "Darjeeling",
    weight: "50g",
    price: 0,
    badge: "Coming Soon",
    image: "/assets/products/lemongrass-green-tea-split.webp",
    images: ["/assets/products/lemongrass-green-tea-split.webp"],
    description:
      "A bright botanical blend pairing whole-leaf green tea with cut lemongrass stalks. Clean, crisp, and lightly citrusy — crafted for refreshing everyday brewing.",
    productDetails: {
      intro:
        "A bright botanical blend pairing whole-leaf green tea with cut lemongrass stalks. Crafted as a crisp, refreshing cup for morning and afternoon tea rituals.",
      teaType: "Green Tea Blend (Lemongrass & Green Tea)",
      ingredients: "Green Tea (Camellia sinensis), Dried Lemongrass",
      flavorProfile:
        "Clean, light golden liquor with fresh vegetal green tea notes lifted by a natural citrusy lemongrass aroma.",
      features: [
        "Visible rolled green tea leaves blended with dried lemongrass pieces",
        "Brewed liquor shows a clear pale-gold tone",
        "No artificial flavourings or preservatives",
      ],
      brewingSteps: LABEL_BREWING_STEPS,
      content: "Lemongrass & Green Tea",
      website: "www.leaflytea.in",
    },
    reviewCount: 0,
    stock: 0,
    inStock: true,
    isActive: false,
  },
  {
    id: 8,
    name: "Chamomile Green Tea",
    slug: "chamomile-green-tea",
    category: "Green Tea",
    origin: "Darjeeling",
    weight: "50g",
    price: 0,
    badge: "Coming Soon",
    image: "/assets/products/chamomile-green-tea-split.webp",
    images: ["/assets/products/chamomile-green-tea-split.webp"],
    description:
      "A gentle floral green tea combining whole green tea leaves with dried chamomile flowers. Smooth, mellow, and aromatic with a soft golden cup.",
    productDetails: {
      intro:
        "A gentle floral green tea combining whole-leaf green tea with whole dried chamomile blossoms. Crafted for calm, soothing everyday tea moments.",
      teaType: "Green Tea Blend (Chamomile Green Tea)",
      ingredients: "Green Tea (Camellia sinensis), Dried Chamomile Flowers",
      flavorProfile:
        "Smooth pale-gold cup balancing delicate green tea clarity with soft, mellow floral chamomile notes.",
      features: [
        "Visible whole green tea leaves blended with dried chamomile blossoms",
        "Delicate golden liquor with natural floral aroma",
        "No artificial flavourings or preservatives",
      ],
      brewingSteps: LABEL_BREWING_STEPS,
      content: "Chamomile Green Tea",
      website: "www.leaflytea.in",
    },
    reviewCount: 0,
    stock: 0,
    inStock: true,
    isActive: false,
  },

  // ==========================================
  // TEAWARE PRODUCTS (category = "teaware")
  // ==========================================
  {
    id: 101,
    name: "Leafly Tea Storage Canister",
    category: "teaware",
    subCategory: "Storage & Accessories",
    material: "UV-Shield Stainless Steel",
    capacity: "150g Storage",
    price: 799,
    oldPrice: 949,
    sku: "LF-TW-101",
    origin: "UV-Shield Stainless Steel",
    weight: "150g Storage",
    reviewCount: 0,
    badge: "Popular",
    image: storageCanisterImg,
    description: "Double-lidded airtight stainless steel canister engineered to protect high-mountain tea leaves from light, oxygen, and moisture, locking in volatile aromatic oils for long-lasting freshness.",
    features: [
      "Double-lidded airtight seal keeps out humidity and odors",
      "100% opaque UV-barrier prevents light degradation",
      "Food-safe, odor-neutral stainless steel interior",
      "Matte forest finish with subtle gold Leafly emblem",
    ],
    stock: 10,
    inStock: true,
  },
  {
    id: 102,
    name: "Bamboo Tea Serving Tray",
    category: "teaware",
    subCategory: "Serving & Trays",
    material: "Organic Solid Bamboo",
    capacity: "Gongfu Tea Ritual Size",
    price: 1299,
    oldPrice: 1499,
    sku: "LF-TW-102",
    origin: "Organic Solid Bamboo",
    weight: "Gongfu Size",
    reviewCount: 0,
    badge: "Premium",
    image: bambooTeaTrayImg,
    description: "Handcrafted natural bamboo serving tray featuring an integrated water drainage slot and catch basin, designed for clean and meditative Gongfu tea rituals and everyday tabletop elegance.",
    features: [
      "Slotted bamboo drainage deck with removable wastewater tray",
      "Treated with food-safe water-resistant natural plant oil",
      "Smooth rounded edges and non-slip silicone base feet",
      "Accommodates teapot, aroma pitcher, and 4 tasting cups",
    ],
    stock: 10,
    inStock: true,
  },
  {
    id: 103,
    name: "Glass Tea Infuser Pot",
    category: "teaware",
    subCategory: "Teapots",
    material: "Thermal Borosilicate Glass",
    capacity: "650ml (3-4 cups)",
    price: 1699,
    oldPrice: 1999,
    sku: "LF-TW-103",
    origin: "Thermal Borosilicate Glass",
    weight: "650ml",
    reviewCount: 0,
    badge: "Bestseller",
    image: glassInfuserTeapotImg,
    description: "High-grade borosilicate glass teapot equipped with an ultra-fine removable coil infuser in the spout, allowing whole orthodox leaves maximum room to unfurl and circulate freely.",
    features: [
      "Thermal shock resistant from -20°C to 150°C",
      "Precision non-drip pour spout with stainless leaf filter",
      "Crystal-clear optical transparency showcases liquor hue",
      "Stovetop safe on low flame and induction warmers",
    ],
    stock: 10,
    inStock: true,
  },
  {
    id: 104,
    name: "Leafly Tea Cup & Saucer Set",
    category: "teaware",
    subCategory: "Tea Cups",
    material: "High-Fired Glazed Ceramic",
    capacity: "220ml Cup + Saucer",
    price: 899,
    oldPrice: 1099,
    sku: "LF-TW-104",
    origin: "High-Fired Glazed Ceramic",
    weight: "220ml",
    reviewCount: 0,
    badge: "Popular",
    image: cupSaucerImg,
    description: "Artisan glazed ceramic cup and matching saucer with delicate gold rim detailing. The gently flared lip aerates hot liquor, accentuating floral, honeyed, and muscatel top notes.",
    features: [
      "Silky mineral food glaze prevents flavor or tannin absorption",
      "Weighted ergonomic handle for stable, balanced grip",
      "Thick ceramic walls maintain optimal sipping temperature",
      "Microwave and dishwasher safe",
    ],
    stock: 10,
    inStock: true,
  },
  {
    id: 105,
    name: "Blooming Tea Glass Teapot",
    category: "teaware",
    subCategory: "Teapots",
    material: "Mouth-Blown Borosilicate Glass",
    capacity: "800ml (4-5 cups)",
    price: 1899,
    oldPrice: 2199,
    sku: "LF-TW-105",
    origin: "Mouth-Blown Borosilicate Glass",
    weight: "800ml",
    reviewCount: 0,
    badge: "Premium",
    image: bloomingTeaImg,
    description: "Spherical crystal-clear glass teapot designed especially to celebrate blooming flower teas, artisan tea spheres, and expansive white peony leaves with full 360-degree visual theatre.",
    features: [
      "Extra-wide rounded globe bowl allows flowers to blossom fully",
      "Integrated micro-slotted glass lid filter",
      "Lightweight yet structurally reinforced borosilicate",
      "Heat-resistant glass handle stays cool during pouring",
    ],
    stock: 10,
    inStock: true,
  },
  {
    id: 106,
    name: "Double-Wall Glass Tea Cup",
    category: "teaware",
    subCategory: "Tea Cups",
    material: "Double-Walled Thermal Glass",
    capacity: "200ml (Set of 2)",
    price: 649,
    oldPrice: 799,
    sku: "LF-TW-106",
    origin: "Double-Walled Thermal Glass",
    weight: "Set of 2",
    reviewCount: 0,
    badge: "Bestseller",
    image: glassCupImg,
    description: "Suspended thermal double-wall glass structure keeps brewed tea piping hot inside while remaining comfortably cool to the touch on the exterior, with zero condensation rings.",
    features: [
      "Vacuum-insulated double layer eliminates sweat and heat transfer",
      "Smooth contoured sipping rim for a velvet mouthfeel",
      "Optical floating effect displays rich tea liquor colors",
      "Lead-free, BPA-free laboratory-grade glass",
    ],
    stock: 10,
    inStock: true,
  },
  {
    id: 107,
    name: "Marble Finish Tea Pot",
    category: "teaware",
    subCategory: "Teapots",
    material: "High-Fired Stoneware & Marble Glaze",
    capacity: "550ml",
    price: 2199,
    oldPrice: 2499,
    sku: "LF-TW-107",
    origin: "High-Fired Stoneware",
    weight: "550ml",
    reviewCount: 0,
    badge: "Premium",
    image: marbleTeapotImg,
    description: "Handcrafted stoneware teapot finished in a serene natural marble-veined glaze. Superior heat retention makes it the perfect vessel for full-bodied black teas and artisanal oolongs.",
    features: [
      "Dense stoneware walls retain steady brewing temperature",
      "Built-in multi-hole ceramic filter inside the spout base",
      "Hand-applied unique marble veining on every single piece",
      "Includes bamboo resting coaster",
    ],
    stock: 10,
    inStock: true,
  },
  {
    id: 108,
    name: "Premium Glass Tea Pot",
    category: "teaware",
    subCategory: "Teapots",
    material: "Mouth-Blown Borosilicate Glass",
    capacity: "750ml (3-4 cups)",
    price: 1999,
    oldPrice: 2299,
    sku: "LF-TW-108",
    origin: "Mouth-Blown Borosilicate Glass",
    weight: "750ml",
    reviewCount: 0,
    badge: "Bestseller",
    image: glassTeapotImg,
    description: "A contemporary classic teapot featuring an extra-large laser-perforated stainless steel infuser basket, allowing whole single-estate leaves plenty of space for balanced extraction.",
    features: [
      "Extra-deep 304 stainless steel micro-infuser basket",
      "Precision curved goose-style spout for drip-free pouring",
      "Wide flat base ensures stability on desks and tea trays",
      "Lid locks snugly in place even during full 90-degree tilts",
    ],
    stock: 10,
    inStock: true,
  },

  // ==========================================
  // GIFTING PRODUCTS (category = "gifting")
  // ==========================================
  {
    id: 201,
    name: "The Royal Flush Heritage Box",
    category: "gifting",
    subCategory: "Luxury Gift Sets",
    subtitle: "Darjeeling First Flush, Nilgiri White Needle & Brass Infuser",
    price: 2499,
    sku: "LF-GF-201",
    origin: "Darjeeling & Nilgiri Estates",
    weight: "Gift Box",
    badge: "MOST POPULAR",
    image: "/royal-flush-heritage-box.png",
    images: ["/royal-flush-heritage-box.png"],
    includes: [
      "1x Darjeeling First Flush (50g)",
      "1x Nilgiri White Needle (50g)",
      "Handmade Brass Scoop",
      "Artisan Keepsake Box",
    ],
    stock: 10,
    inStock: true,
    description: "Curated royal tea chest featuring prime Darjeeling first flush harvests and heirloom ritual brewing brassware in an embossed gold foil chest.",
  },
  {
    id: 202,
    name: "The Morning Tranquility Ensemble",
    category: "gifting",
    subCategory: "Luxury Gift Sets",
    subtitle: "Darjeeling Golden Tips, Pure Blossom Honey & Ceramic Cup",
    price: 1899,
    sku: "LF-GF-202",
    origin: "Darjeeling Single-Estates",
    weight: "Gift Box",
    badge: "BEST FOR MORNINGS",
    image: "/morning-tranquility-ensemble.png",
    images: ["/morning-tranquility-ensemble.png"],
    includes: [
      "1x Darjeeling Golden Reserve (100g)",
      "Wild Forest Blossom Honey (150g)",
      "Hand-thrown Terracotta Tumbler",
      "Tasting Journal Booklet",
    ],
    stock: 10,
    inStock: true,
    description: "An uplifting dawn ritual pairing single-estate Darjeeling leaves with raw blossom honey and an artisanal ceramic tumbler.",
  },
  {
    id: 203,
    name: "The Grand Estate Connoisseur Hamper",
    category: "gifting",
    subCategory: "Luxury Gift Sets",
    subtitle: "Complete Terroir Flight with Handcrafted Teaware",
    price: 3899,
    sku: "LF-GF-203",
    origin: "Darjeeling High Terroirs",
    weight: "Gift Box",
    badge: "LUXURY EDITION",
    image: giftImage5,
    images: [giftImage5],
    includes: [
      "4x Single-Estate Harvests (50g each)",
      "Double-Walled Glass Steeper",
      "Pure Sandalwood Scented Coaster",
      "Personalized Wax-Sealed Gift Card",
    ],
    stock: 10,
    inStock: true,
    description: "The definitive collector's chest containing four grand Darjeeling harvest flights alongside precision double-walled glass brewing gear.",
  },
];
