/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { type ProductVariantKey, type Product } from "../data/products";
import type { TeawareItem } from "../data/teaware";
import type { GiftHamper } from "../data/gifting";
import { useProducts } from "./ProductContext";
import { useTeaware } from "./TeawareContext";
import { useGifting } from "./GiftingContext";

export type CartProduct = {
  id: number | string;
  name: string;
  category: string;
  origin: string;
  caffeine?: string;
  weight?: string;
  price: number;
  oldPrice?: number;
  badge?: string;
  image: string;
  stock?: number;
  inStock?: boolean;
  material?: string;
  capacity?: string;
  subCategory?: string;
  sku?: string;
  features?: string[];
  includes?: string[];
  variants?: Product["variants"];
};

export type CartItem = {
  id: string; // Composite key: `${product.id}-${variant}`
  product: CartProduct;
  variant: ProductVariantKey | string;
  weight: string;
  price: number;
  oldPrice?: number;
  quantity: number;
};

type CartContextType = {
  items: CartItem[];
  cartCount: number;
  subtotal: number;
  isCartOpen: boolean;
  animatingProduct: CartProduct | null;

  addToCart: (
    product: CartProduct,
    quantity?: number,
    variant?: ProductVariantKey | string,
    customPrice?: number,
    customOldPrice?: number
  ) => void;
  triggerAddedAnimation: (product: CartProduct) => void;
  closeAddedAnimation: () => void;
  increaseQuantity: (id: string | number) => void;
  decreaseQuantity: (id: string | number) => void;
  removeFromCart: (id: string | number) => void;
  clearCart: () => void;

  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
};

const CartContext = createContext<
  CartContextType | undefined
>(undefined);

const STORAGE_KEY = "leafly-cart-v2";

import AddedToRitualModal from "../components/AddedToRitualModal";
import { trackAddToCart } from "../lib/analytics";

export function isTeawareItem(
  product?: CartProduct | null,
  teawareList: TeawareItem[] = []
): boolean {
  if (!product) return false;
  const pCat = (product.category || "").toLowerCase();
  const pId = String(product.id);

  if (
    pCat === "teaware" ||
    pCat.includes("teaware") ||
    pCat === "teapots" ||
    pCat === "tea cups" ||
    pCat === "serving & trays" ||
    pCat === "storage & accessories"
  ) {
    return true;
  }

  return teawareList.some(
    (t) => String(t.id) === pId || t.name.toLowerCase() === (product.name || "").toLowerCase()
  );
}

export function isHamperItem(
  product?: CartProduct | null,
  hampersList: GiftHamper[] = []
): boolean {
  if (!product) return false;
  const pCat = (product.category || "").toLowerCase();
  const pId = String(product.id);

  if (
    pCat === "luxury gift sets" ||
    pCat === "gift hamper" ||
    pCat.includes("hamper") ||
    pCat.includes("gift")
  ) {
    return true;
  }

  return hampersList.some(
    (h) => String(h.id) === pId || h.name.toLowerCase() === (product.name || "").toLowerCase()
  );
}

export function resolveLiveCatalogProduct(
  itemProduct: CartProduct | null | undefined,
  products: Product[],
  teaware: TeawareItem[],
  hampers: GiftHamper[]
): { price: number; oldPrice?: number; stock: number; inStock: boolean; image: string; name: string; variants?: Product["variants"] } | null {
  if (!itemProduct || !itemProduct.id) return null;
  const pId = String(itemProduct.id);
  const pNameLower = (itemProduct.name || "").toLowerCase();

  // 1. Check Gifting Hampers if category or item indicates hamper
  if (isHamperItem(itemProduct, hampers)) {
    const match = hampers.find(h => String(h.id) === pId || h.name.toLowerCase() === pNameLower);
    if (match) {
      const stock = typeof match.stock === "number" ? match.stock : 10;
      return {
        price: Number(match.price) || 0,
        oldPrice: match.oldPrice ? Number(match.oldPrice) : undefined,
        stock,
        inStock: match.inStock !== false && stock > 0,
        image: match.image,
        name: match.name,
      };
    }
  }

  // 2. Check Teaware if category or item indicates teaware
  if (isTeawareItem(itemProduct, teaware)) {
    const match = teaware.find(t => String(t.id) === pId || t.name.toLowerCase() === pNameLower);
    if (match) {
      const stock = typeof match.stock === "number" ? match.stock : 10;
      return {
        price: Number(match.price) || 0,
        oldPrice: match.oldPrice ? Number(match.oldPrice) : undefined,
        stock,
        inStock: match.inStock !== false && stock > 0,
        image: match.image,
        name: match.name,
      };
    }
  }

  // 3. Check Tea Products
  const teaMatch = products.find(p => String(p.id) === pId || p.name.toLowerCase() === pNameLower);
  if (teaMatch) {
    const stock = typeof teaMatch.stock === "number" ? teaMatch.stock : 10;
    return {
      price: Number(teaMatch.price) || 0,
      oldPrice: teaMatch.oldPrice ? Number(teaMatch.oldPrice) : undefined,
      stock,
      inStock: teaMatch.inStock !== false && stock > 0,
      image: teaMatch.image,
      name: teaMatch.name,
      variants: teaMatch.variants,
    };
  }

  // 4. Fallback search across teaware, then hampers if category wasn't explicit
  const twFallback = teaware.find(t => String(t.id) === pId);
  if (twFallback) {
    const stock = typeof twFallback.stock === "number" ? twFallback.stock : 10;
    return {
      price: Number(twFallback.price) || 0,
      oldPrice: twFallback.oldPrice ? Number(twFallback.oldPrice) : undefined,
      stock,
      inStock: twFallback.inStock !== false && stock > 0,
      image: twFallback.image,
      name: twFallback.name,
    };
  }

  const hFallback = hampers.find(h => String(h.id) === pId);
  if (hFallback) {
    const stock = typeof hFallback.stock === "number" ? hFallback.stock : 10;
    return {
      price: Number(hFallback.price) || 0,
      oldPrice: hFallback.oldPrice ? Number(hFallback.oldPrice) : undefined,
      stock,
      inStock: hFallback.inStock !== false && stock > 0,
      image: hFallback.image,
      name: hFallback.name,
    };
  }

  return null;
}

export function CartProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { products } = useProducts();
  const { teaware } = useTeaware();
  const { hampers } = useGifting();

  const [animatingProduct, setAnimatingProduct] = useState<CartProduct | null>(null);

  const [rawItems, setRawItems] = useState<CartItem[]>(() => {
    try {
      const saved =
        localStorage.getItem(STORAGE_KEY);

      if (!saved) {
        return [];
      }

      const parsed = JSON.parse(saved);

      if (!Array.isArray(parsed)) {
        return [];
      }

      // Strictly parse legitimate cart items added by user; never invent or fallback to product 1
      const validItems: CartItem[] = [];
      for (const item of parsed) {
        if (!item || typeof item !== "object") continue;
        const prod = item.product;
        const prodId = prod?.id || (typeof item.id === "string" && !item.id.includes("-") ? item.id : null);
        if (!prod || !prodId || !prod.name) continue;

        const variant: ProductVariantKey | string = item.variant || "100g";
        const compositeId = item.id && typeof item.id === "string" && item.id.includes("-")
          ? item.id
          : `${prodId}-${variant}`;

        validItems.push({
          id: compositeId,
          product: {
            ...prod,
            id: prodId,
            origin: (prod.origin && prod.origin.toLowerCase().includes("assam")) ? "Darjeeling" : (prod.origin || "Darjeeling"),
          },
          variant,
          weight: item.weight || (typeof variant === "string" ? variant : "100g"),
          price: typeof item.price === "number" ? item.price : prod.price || 0,
          oldPrice: item.oldPrice ?? prod.oldPrice,
          quantity: typeof item.quantity === "number" && item.quantity > 0 ? item.quantity : 1,
        });
      }

      return validItems;
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] =
    useState(false);

  // Synchronize cart items with live catalog data dynamically whenever products, teaware, or hampers update
  // Drop any items that are corrupted, missing, removed, or out of stock (stock <= 0)
  const items = useMemo<CartItem[]>(() => {
    return rawItems
      .filter((item) => {
        if (!item || !item.product || !item.product.id) return false;
        const live = resolveLiveCatalogProduct(item.product, products, teaware, hampers);
        if (!live) return false;
        // Live stock validation: if stock <= 0 or inStock is false, filter out immediately
        if (live.inStock === false || (typeof live.stock === "number" && live.stock <= 0)) {
          return false;
        }
        return true;
      })
      .map((item) => {
        const live = resolveLiveCatalogProduct(item.product, products, teaware, hampers);
        if (!live) return item;

        // Resolve variant pricing if tea product has customized variants
        let effectivePrice = live.price;
        let effectiveOldPrice = live.oldPrice;

        const tea = products.find((p) => String(p.id) === String(item.product.id) || p.name.toLowerCase() === (item.product.name || "").toLowerCase());
        if (tea && item.variant && tea.variants?.[item.variant]) {
          const varData = tea.variants[item.variant];
          if (varData?.price) {
            effectivePrice = Number(varData.price);
            effectiveOldPrice = varData.oldPrice ? Number(varData.oldPrice) : undefined;
          }
        }

        return {
          ...item,
          price: effectivePrice,
          oldPrice: effectiveOldPrice,
          product: {
            ...item.product,
            origin: ("origin" in live && typeof (live as any).origin === "string") ? (live as any).origin : (item.product?.origin || "Darjeeling"),
            price: effectivePrice,
            oldPrice: effectiveOldPrice,
            stock: live.stock,
            inStock: live.inStock,
            image: live.image,
            name: live.name,
          },
        };
      });
  }, [rawItems, products, teaware, hampers]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(items)
      );
    } catch {
      // Ignore storage errors.
    }
  }, [items]);

  const triggerAddedAnimation = (product: CartProduct) => {
    const live = resolveLiveCatalogProduct(product, products, teaware, hampers);
    const stock = live ? live.stock : typeof product.stock === "number" ? product.stock : 10;
    if (stock <= 0) return;
    setAnimatingProduct(product);
  };

  const closeAddedAnimation = () => {
    setAnimatingProduct(null);
  };

  const addToCart = (
    product: CartProduct,
    quantity = 1,
    variant: ProductVariantKey | string = "100g",
    customPrice?: number,
    customOldPrice?: number
  ) => {
    const isTw = isTeawareItem(product, teaware);
    const isGh = isHamperItem(product, hampers);
    const pfx = isTw ? "tw" : isGh ? "gh" : "tea";
    const cartItemId = `${pfx}-${product.id}-${variant}`;

    // Live availability check: block if stock <= 0
    const live = resolveLiveCatalogProduct(product, products, teaware, hampers);
    const stock = live ? live.stock : typeof product.stock === "number" ? product.stock : 10;
    const inStock = live ? live.inStock : product.inStock !== false && stock > 0;

    if (!inStock || stock <= 0) {
      console.warn("Product is currently unavailable / out of stock.");
      return;
    }

    let itemPrice = typeof customPrice === "number" ? customPrice : (live ? live.price : product.price);
    let itemOldPrice = customOldPrice !== undefined ? customOldPrice : (live ? live.oldPrice : product.oldPrice);

    if (live && live.variants?.[variant]?.price) {
      itemPrice = Number(live.variants[variant]!.price);
      itemOldPrice = live.variants[variant]!.oldPrice ? Number(live.variants[variant]!.oldPrice) : undefined;
    } else if (product.variants?.[variant]?.price) {
      itemPrice = Number(product.variants[variant]!.price);
      itemOldPrice = product.variants[variant]!.oldPrice ? Number(product.variants[variant]!.oldPrice) : undefined;
    }

    // Google Analytics 4 (GA4): track add_to_cart (no PII)
    trackAddToCart({
      item_id: String(product.id),
      item_name: product.name,
      item_category: product.category || (isTw ? "Teaware" : isGh ? "Gifting" : "Tea"),
      item_variant: typeof variant === "string" ? variant : "100g",
      price: itemPrice,
      quantity,
    });

    // Trigger Fly-To-Cart visual animation (product image arcs toward cart icon)
    if (typeof window !== "undefined") {
      let startRect: DOMRect | undefined;
      const activeEl = document.activeElement;
      if (activeEl && activeEl.closest) {
        const card = activeEl.closest(".product-card, .teaware-card, .gifting-hamper-card, .pdp-layout, .pdp-image-wrap");
        const img = card?.querySelector("img");
        if (img) {
          startRect = img.getBoundingClientRect();
        } else {
          startRect = activeEl.getBoundingClientRect();
        }
      }
      window.dispatchEvent(
        new CustomEvent("leafly-fly-to-cart", {
          detail: { image: product.image, startRect },
        })
      );
    }

    // Trigger the ritual pouch+trolley modal animation (AddedToRitualModal)
    triggerAddedAnimation(product);

    setRawItems((current) => {
      const existingIndex = current.findIndex(
        (item) =>
          item.id === cartItemId ||
          (String(item.product.id) === String(product.id) &&
            item.variant === variant &&
            item.id.startsWith(pfx))
      );

      if (existingIndex > -1) {
        return current.map((item, index) =>
          index === existingIndex
            ? {
                ...item,
                price: itemPrice,
                oldPrice: itemOldPrice,
                quantity: item.quantity + quantity,
              }
            : item
        );
      }

      return [
        ...current,
        {
          id: cartItemId,
          product: {
            ...product,
            weight: variant,
            price: itemPrice,
            oldPrice: itemOldPrice,
            stock,
            inStock,
          },
          variant,
          weight: variant,
          price: itemPrice,
          oldPrice: itemOldPrice,
          quantity,
        },
      ];
    });
  };

  const increaseQuantity = (id: string | number) => {
    const key = String(id);
    setRawItems((current) =>
      current.map((item) =>
        item.id === key || String(item.product.id) === key
          ? {
              ...item,
              quantity: item.quantity + 1,
            }
          : item
      )
    );
  };

  const decreaseQuantity = (id: string | number) => {
    const key = String(id);
    setRawItems((current) =>
      current
        .map((item) =>
          item.id === key || String(item.product.id) === key
            ? {
                ...item,
                quantity: item.quantity - 1,
              }
            : item
        )
        .filter(
          (item) => item.quantity > 0
        )
    );
  };

  const removeFromCart = (id: string | number) => {
    const key = String(id);
    setRawItems((current) =>
      current.filter(
        (item) => item.id !== key && String(item.product.id) !== key
      )
    );
  };

  const clearCart = useCallback(() => {
    setRawItems([]);
  }, []); // Stable reference — MUST NOT depend on state to avoid infinite loops in consumers

  const openCart = () => {
    setIsCartOpen(true);
  };

  const closeCart = () => {
    setIsCartOpen(false);
  };

  const toggleCart = () => {
    setIsCartOpen((current) => !current);
  };

  const cartCount = useMemo(
    () =>
      items.reduce(
        (total, item) =>
          total + item.quantity,
        0
      ),
    [items]
  );

  const subtotal = useMemo(
    () =>
      items.reduce(
        (total, item) =>
          total +
          item.price *
            item.quantity,
        0
      ),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        cartCount,
        subtotal,
        isCartOpen,
        animatingProduct,

        addToCart,
        triggerAddedAnimation,
        closeAddedAnimation,
        increaseQuantity,
        decreaseQuantity,
        removeFromCart,
        clearCart,

        openCart,
        closeCart,
        toggleCart,
      }}
    >
      {children}
      <AddedToRitualModal
        product={animatingProduct}
        onClose={closeAddedAnimation}
      />
    </CartContext.Provider>
  );
}

export function useCart() {
  const context =
    useContext(CartContext);

  if (!context) {
    throw new Error(
      "useCart must be used inside CartProvider"
    );
  }

  return context;
}