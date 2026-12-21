import { useState, useEffect, useMemo, useRef } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { useAuth } from "../context/AuthContext";
import { db } from "../lib/firebase";
import { collection, onSnapshot, addDoc, doc, setDoc, serverTimestamp } from "firebase/firestore";
import { type Product, type ProductVariantKey, getProductSlug, isProductInStock, getProductImages, getProductAvailableVariants } from "../data/products";
import { useTeaware } from "../context/TeawareContext";
import { useGifting } from "../context/GiftingContext";
import { useProducts } from "../context/ProductContext";
import ProductGallery from "../components/ProductGallery";
import Footer from "../components/Footer";
import SEO from "../components/SEO";
import { generateProductSchema, generateTeawareSchema, generateBreadcrumbSchema } from "../lib/seoData";
import "./ProductDetail.css";
import { trackViewItem } from "../lib/analytics";

interface CustomerReview {
  id: string;
  customerName: string;
  rating: number;
  feedback: string;
  createdAt: string;
  status?: string;
  isVerified?: boolean;
}

export default function ProductDetail() {
  const { slug, id } = useParams<{ slug?: string; id?: string }>();
  const navigate = useNavigate();
  const { products } = useProducts();
  const { teaware } = useTeaware();
  const { hampers } = useGifting();
  const { currentUser, firebaseUser } = useAuth();

  const { addToCart } = useCart();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();

  const [selectedVariant, setSelectedVariant] = useState<ProductVariantKey>("100g");
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);

  const identifier = (slug || id || "").toLowerCase().trim();
  const isTeawareRoute = window.location.pathname.startsWith("/teaware");
  const isGiftingRoute = window.location.pathname.startsWith("/gifting");

  const teawareItem = teaware.find(
    (t) => getProductSlug(t) === identifier || String(t.id) === identifier
  );

  const hamperItem = hampers.find(
    (h) => getProductSlug(h) === identifier || String(h.id) === identifier
  );

  const resolveHamperImage = (h: { id?: number | string; name?: string; image?: string }) => {
    const idStr = String(h.id || "");
    const nameLower = (h.name || "").toLowerCase();
    if (idStr === "201" || nameLower.includes("royal flush")) {
      return "/royal-flush-heritage-box.png";
    }
    if (idStr === "202" || nameLower.includes("morning tranquility")) {
      return "/morning-tranquility-ensemble.png";
    }
    return h.image || "";
  };

  const rawProduct: Product | undefined =
    (isTeawareRoute && teawareItem
      ? {
          id: teawareItem.id,
          name: teawareItem.name,
          category: "Teaware" as unknown as Product["category"],
          origin: teawareItem.material || "Artisan Craft",
          weight: teawareItem.capacity || "1 Unit",
          price: Number(teawareItem.price) || 0,
          oldPrice: teawareItem.oldPrice ? Number(teawareItem.oldPrice) : undefined,
          badge: teawareItem.badge || "Artisan",
          image: teawareItem.image,
          variants: {
            "100g": {
              weight: teawareItem.capacity || "Standard",
              price: Number(teawareItem.price) || 0,
              oldPrice: teawareItem.oldPrice ? Number(teawareItem.oldPrice) : undefined,
            },
            "250g": {
              weight: teawareItem.capacity || "Standard",
              price: Number(teawareItem.price) || 0,
              oldPrice: teawareItem.oldPrice ? Number(teawareItem.oldPrice) : undefined,
            },
          },
          rating: teawareItem.rating,
          reviewCount: teawareItem.reviewCount,
          description: teawareItem.description,
          stock: typeof teawareItem.stock === "number" ? teawareItem.stock : 10,
          inStock: teawareItem.inStock !== false && (typeof teawareItem.stock !== "number" || teawareItem.stock > 0),
          isActive: teawareItem.isActive !== false,
        }
      : isGiftingRoute && hamperItem
      ? {
          id: hamperItem.id,
          name: hamperItem.name,
          category: "Gifting" as unknown as Product["category"],
          origin: "Curated Estate Blend",
          weight: "Gift Box",
          price: Number(hamperItem.price) || 0,
          oldPrice: hamperItem.oldPrice ? Number(hamperItem.oldPrice) : undefined,
          badge: hamperItem.badge || "Luxury Gift Set",
          image: resolveHamperImage(hamperItem),
          images: [resolveHamperImage(hamperItem)],
          variants: {
            "100g": {
              weight: "Gift Box",
              price: Number(hamperItem.price) || 0,
              oldPrice: hamperItem.oldPrice ? Number(hamperItem.oldPrice) : undefined,
            },
            "250g": {
              weight: "Gift Box",
              price: Number(hamperItem.price) || 0,
              oldPrice: hamperItem.oldPrice ? Number(hamperItem.oldPrice) : undefined,
            },
          },
          description: hamperItem.description || hamperItem.subtitle,
          stock: typeof hamperItem.stock === "number" ? hamperItem.stock : 10,
          inStock: hamperItem.inStock !== false && (typeof hamperItem.stock !== "number" || hamperItem.stock > 0),
          isActive: hamperItem.isActive !== false,
        }
      : products.find(
          (p) =>
            !p.isRemoved &&
            (getProductSlug(p) === identifier ||
              String(p.id) === identifier ||
              (String(p.id) === "2" &&
                (identifier === "white-tea" ||
                  identifier === "silver-tips-white-tea" ||
                  identifier === "golden-dusk-black-tea" ||
                  identifier === "golden-dusk-black-tea-chamomile" ||
                  identifier === "chamomile-black-tea" ||
                  identifier === "chamomile-and-black-tea")) ||
                (String(p.id) === "5" &&
                  (identifier === "rosy-dew" ||
                    identifier === "rosy-dew-rose-green-tea" ||
                    identifier === "rose-green-tea")) ||
                (String(p.id) === "6" &&
                  (identifier === "blue-haze" ||
                    identifier === "blue-haze-lavender-green-tea" ||
                    identifier === "lavender-green-tea")) ||
                (String(p.id) === "7" &&
                  (identifier === "lemongrass-green-tea" ||
                    identifier === "lemongrass-and-green-tea")) ||
                (String(p.id) === "8" &&
                  (identifier === "chamomile-green-tea" ||
                    identifier === "chamomile-and-green-tea")))
        ) ||
        (teawareItem
          ? {
              id: teawareItem.id,
              name: teawareItem.name,
              category: "Teaware" as unknown as Product["category"],
              origin: teawareItem.material || "Artisan Craft",
              weight: teawareItem.capacity || "1 Unit",
              price: Number(teawareItem.price) || 0,
              oldPrice: teawareItem.oldPrice ? Number(teawareItem.oldPrice) : undefined,
              badge: teawareItem.badge || "Artisan",
              image: teawareItem.image,
              variants: {
                "100g": {
                  weight: teawareItem.capacity || "Standard",
                  price: Number(teawareItem.price) || 0,
                  oldPrice: teawareItem.oldPrice ? Number(teawareItem.oldPrice) : undefined,
                },
                "250g": {
                  weight: teawareItem.capacity || "Standard",
                  price: Number(teawareItem.price) || 0,
                  oldPrice: teawareItem.oldPrice ? Number(teawareItem.oldPrice) : undefined,
                },
              },
              rating: teawareItem.rating,
              reviewCount: teawareItem.reviewCount,
              description: teawareItem.description,
              stock: typeof teawareItem.stock === "number" ? teawareItem.stock : 10,
              inStock: teawareItem.inStock !== false && (typeof teawareItem.stock !== "number" || teawareItem.stock > 0),
              isActive: teawareItem.isActive !== false,
            }
          : hamperItem
          ? {
              id: hamperItem.id,
              name: hamperItem.name,
              category: "Gifting" as unknown as Product["category"],
              origin: "Curated Estate Blend",
              weight: "Gift Box",
              price: Number(hamperItem.price) || 0,
              oldPrice: hamperItem.oldPrice ? Number(hamperItem.oldPrice) : undefined,
              badge: hamperItem.badge || "Luxury Gift Set",
              image: resolveHamperImage(hamperItem),
              images: [resolveHamperImage(hamperItem)],
              variants: {
                "100g": {
                  weight: "Gift Box",
                  price: Number(hamperItem.price) || 0,
                  oldPrice: hamperItem.oldPrice ? Number(hamperItem.oldPrice) : undefined,
                },
                "250g": {
                  weight: "Gift Box",
                  price: Number(hamperItem.price) || 0,
                  oldPrice: hamperItem.oldPrice ? Number(hamperItem.oldPrice) : undefined,
                },
              },
              description: hamperItem.description || hamperItem.subtitle,
              stock: typeof hamperItem.stock === "number" ? hamperItem.stock : 10,
              inStock: hamperItem.inStock !== false && (typeof hamperItem.stock !== "number" || hamperItem.stock > 0),
            }
          : undefined));

  const product: Product | undefined = useMemo(() => {
    if (!rawProduct) return undefined;
    const idStr = String(rawProduct.id || "");
    const nameLower = (rawProduct.name || "").toLowerCase();
    if (idStr === "201" || nameLower.includes("royal flush")) {
      return {
        ...rawProduct,
        image: "/royal-flush-heritage-box.png",
        images: ["/royal-flush-heritage-box.png"],
      };
    }
    if (idStr === "202" || nameLower.includes("morning tranquility")) {
      return {
        ...rawProduct,
        image: "/morning-tranquility-ensemble.png",
        images: ["/morning-tranquility-ensemble.png"],
      };
    }
    return rawProduct;
  }, [rawProduct]);

  /* --- customer reviews & tasting notes -------------------- */
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState<string | null>(null);
  const [isWritingReview, setIsWritingReview] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewHoverRating, setReviewHoverRating] = useState<number | null>(null);
  const [reviewName, setReviewName] = useState(currentUser?.name || currentUser?.displayName || "");
  const [reviewFeedback, setReviewFeedback] = useState("");
  const [reviewHoneypot, setReviewHoneypot] = useState("");
  const [sessionSubmittedProducts, setSessionSubmittedProducts] = useState<Record<string, boolean>>({});
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewSuccessMsg, setReviewSuccessMsg] = useState<string | null>(null);
  const [reviewErrorMsg, setReviewErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (currentUser?.name || currentUser?.displayName) {
      setReviewName(currentUser.name || currentUser.displayName || "");
    }
  }, [currentUser]);

  useEffect(() => {
    if (!product) return;

    const isMatch = (r: any) => {
      if (!product) return false;
      const targetId = String(product.id || "").trim();
      const targetSlug = getProductSlug(product).trim().toLowerCase();

      // Check product identifiers strictly
      const rProdId = String(r.productId ?? r.product_id ?? "").trim();
      const rSlug = String(r.slug ?? r.productSlug ?? r.product_slug ?? "").trim().toLowerCase();

      // Stable product ID matching:
      // Primary: exact string match on stable productId (e.g. "1" for Green Tea, "2" for Black Tea)
      // Fallback: exact match on unique product slug
      const matchesId = Boolean(targetId && rProdId === targetId);
      const matchesSlug = Boolean(
        (targetSlug && rSlug === targetSlug) ||
        (targetSlug && rProdId.toLowerCase() === targetSlug)
      );

      const status = typeof r.status === "string" ? r.status.trim().toLowerCase() : "";
      // Public visitors only see approved reviews (defaulting to approved if unset)
      const isVisible = !status || status === "approved";

      return (matchesId || matchesSlug) && isVisible;
    };

    const mapReview = (d: any, fallbackId: string): CustomerReview => {
      const rawRating = Number(d.rating);
      const safeRating = !isNaN(rawRating) && rawRating >= 1 && rawRating <= 5 ? Math.round(rawRating) : 5;
      const resolvedDate = d.createdAt || (d.timestamp?.toDate ? d.timestamp.toDate().toISOString() : new Date().toISOString());

      return {
        id: d.id || fallbackId,
        customerName: d.customerName || d.author || d.userName || d.name || "Leafly Patron",
        rating: safeRating,
        feedback: d.feedback || d.comment || d.review || d.text || "",
        createdAt: resolvedDate,
        status: d.status || "Approved",
        isVerified: Boolean(d.isVerified === true || (d.orderId && typeof d.orderId === "string" && d.orderId.length > 0)),
      };
    };

    // Real-time Firestore sync with single authoritative source (no localStorage cache)
    const reviewsCol = collection(db, "reviews");
    const unsubscribe = onSnapshot(
      reviewsCol,
      (snapshot) => {
        const fetched: CustomerReview[] = [];
        snapshot.forEach((docSnap) => {
          const d = docSnap.data();
          if (isMatch(d)) {
            fetched.push(mapReview(d, docSnap.id));
          }
        });

        fetched.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setReviews(fetched);
        setReviewsLoading(false);
        setReviewsError(null);
      },
      (err) => {
        console.error("Could not load real-time reviews from Firestore:", err);
        setReviewsError("Unable to load reviews at this time. Please check your connection.");
        setReviewsLoading(false);
      }
    );
    return () => unsubscribe();
  }, [product?.id, product?.slug, product?.name]);

  const totalReviewCount = reviews.length;

  const avgRating = useMemo(() => {
    if (reviews.length === 0) return null;
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  /* --- product not found ----------------------------------- */

  if (!product || product.isRemoved) {
    return (
      <main className="product-detail-page">
        <div className="pdp-not-found">
          <div className="pdp-not-found-mark" aria-hidden="true">
            ❧
          </div>
          <h1>Product Not Found</h1>
          <p>We couldn&apos;t find this product in our catalog.</p>
          <button
            type="button"
            className="pdp-not-found-button"
            onClick={() => navigate(isTeawareRoute ? "/teaware" : isGiftingRoute ? "/gifting" : "/shop")}
          >
            {isTeawareRoute ? "BROWSE ALL TEAWARE" : isGiftingRoute ? "BROWSE GIFT HAMPERS" : "BROWSE ALL TEAS"}
          </button>
        </div>
        <Footer />
      </main>
    );
  }

  /* --- variant pricing & details ---------------------------- */

  const isDeactivated = product.isActive === false;
  const inStock = !isDeactivated && isProductInStock(product);

  const availableVariants = getProductAvailableVariants(product);
  const activeVariant = availableVariants.some((v) => v.key === selectedVariant)
    ? selectedVariant
    : (availableVariants[0]?.key ?? "100g");

  const currentVariantData = availableVariants.find((v) => v.key === activeVariant) ?? {
    weight: activeVariant,
    price: product.price,
    oldPrice: product.oldPrice,
  };

  const currentPrice = currentVariantData.price;
  const currentOldPrice = currentVariantData.oldPrice;
  const currentWeight = currentVariantData.weight;

  const wishlisted = isInWishlist(product.id);

  // Google Analytics 4 (GA4): Track view_item for product / variant view
  const viewItemTrackedRef = useRef<string | null>(null);
  useEffect(() => {
    if (product && product.id) {
      const key = `${product.id}-${activeVariant}`;
      if (viewItemTrackedRef.current !== key) {
        viewItemTrackedRef.current = key;
        trackViewItem({
          item_id: String(product.id),
          item_name: product.name,
          item_category: product.category || "Tea",
          item_variant: activeVariant,
          price: currentPrice,
        });
      }
    }
  }, [product, activeVariant, currentPrice]);

  const handleAddToCart = () => {
    if (addingToCart || !inStock || isDeactivated) return;
    setAddingToCart(true);

    addToCart(
      product,
      quantity,
      activeVariant,
      currentPrice,
      currentOldPrice
    );
    if (wishlisted) {
      removeFromWishlist(product.id);
    }
    setAddingToCart(false);
    setAddedToCart(true);

    window.setTimeout(() => setAddedToCart(false), 1500);
  };

  const handleBuyNow = () => {
    if (!inStock || isDeactivated) return;
    addToCart(
      product,
      quantity,
      activeVariant,
      currentPrice,
      currentOldPrice
    );
    if (wishlisted) {
      removeFromWishlist(product.id);
    }
    navigate("/checkout");
  };

  const handleWishlistToggle = () => {
    if (wishlisted) {
      removeFromWishlist(product.id);
    } else {
      addToWishlist(product);
    }
  };

  const savings = currentOldPrice
    ? Math.round(((currentOldPrice - currentPrice) / currentOldPrice) * 100)
    : null;



  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product || reviewSubmitting) return;

    // Spam honeypot detection
    if (reviewHoneypot.trim()) {
      setReviewSuccessMsg("Thank you! Your tasting review has been published.");
      setIsWritingReview(false);
      return;
    }

    const pIdStr = String(product.id);

    // Duplicate submission prevention in current session
    if (sessionSubmittedProducts[pIdStr]) {
      setReviewErrorMsg("You have already shared your tasting notes for this harvest in this session. Thank you for your feedback!");
      return;
    }

    const trimmedFeedback = reviewFeedback.trim();
    if (trimmedFeedback.length < 5) {
      setReviewErrorMsg("Please share at least a few words describing your tasting notes (minimum 5 characters).");
      return;
    }
    if (trimmedFeedback.length > 2000) {
      setReviewErrorMsg("Review text is too long (maximum 2,000 characters).");
      return;
    }

    const authorName = reviewName.trim() || currentUser?.name || currentUser?.displayName || "Leafly Patron";
    if (authorName.length < 2) {
      setReviewErrorMsg("Please enter your name (minimum 2 characters).");
      return;
    }
    if (authorName.length > 80) {
      setReviewErrorMsg("Name is too long (maximum 80 characters).");
      return;
    }

    setReviewSubmitting(true);
    setReviewSuccessMsg(null);
    setReviewErrorMsg(null);

    const currentUid = firebaseUser?.uid || currentUser?.uid || null;
    const newRevId = `rev-${Date.now()}`;
    const newCreatedAt = new Date().toISOString();

    const reviewPayload = {
      id: newRevId,
      productId: pIdStr,
      productSlug: getProductSlug(product),
      productName: product.name,
      rating: Number(reviewRating) || 5,
      feedback: trimmedFeedback,
      customerName: authorName,
      userId: currentUid || null,
      status: "Approved" as const,
      isVerified: false, // Reviews submitted on product page are not marked as verified buyer without order proof
      createdAt: newCreatedAt,
    };

    // Write directly to Firestore without exposing email or caching to localStorage
    try {
      await setDoc(doc(db, "reviews", newRevId), {
        ...reviewPayload,
        timestamp: serverTimestamp(),
      });
      setReviewSuccessMsg("Thank you! Your tasting review has been published.");
      setReviewFeedback("");
      setReviewName(currentUser?.name || currentUser?.displayName || "");
      setSessionSubmittedProducts((prev) => ({ ...prev, [pIdStr]: true }));
      setIsWritingReview(false);
    } catch (err) {
      try {
        await addDoc(collection(db, "reviews"), {
          ...reviewPayload,
          timestamp: serverTimestamp(),
        });
        setReviewSuccessMsg("Thank you! Your tasting review has been published.");
        setReviewFeedback("");
        setReviewName(currentUser?.name || currentUser?.displayName || "");
        setSessionSubmittedProducts((prev) => ({ ...prev, [pIdStr]: true }));
        setIsWritingReview(false);
      } catch (innerErr) {
        console.error("Firestore review submission error:", innerErr);
        setReviewErrorMsg("Failed to publish review to the server. Please check your connection and try again.");
      }
    } finally {
      setReviewSubmitting(false);
    }
  };

  /* --- render ---------------------------------------------- */

  const isTeaware = isTeawareRoute || Boolean(teawareItem) || product.category === "teaware" || (product.category as string) === "Teaware";
  const isHamper = isGiftingRoute || Boolean(hamperItem) || product.category === "gifting" || (product.category as string) === "Gifting";
  const canonicalPath = isTeaware
    ? `/teaware/${getProductSlug(product)}`
    : isHamper
    ? `/gifting/${getProductSlug(product)}`
    : `/shop/${getProductSlug(product)}`;

  const pageTitle = isTeaware
    ? `${product.name} | Artisan Teaware | Leafly`
    : isHamper
    ? `${product.name} | Luxury Gift Sets | Leafly`
    : `${product.name} | Premium ${product.category} Tea | Leafly`;

  const pageDescription = product.description
    ? product.description
    : isTeaware
    ? `Discover ${product.name}, a handcrafted teaware piece from Leafly. Crafted from ${teawareItem?.material || "artisanal materials"} for mindful tea rituals.`
    : isHamper
    ? `Discover ${product.name}, an exquisite curated gift hamper from Leafly. Handcrafted for unforgettable gifting moments.`
    : `Discover ${product.name}, a premium single-origin ${product.category} tea from ${product.origin} by Leafly. Hand-harvested whole leaves crafted for mindful brewing moments. Available in 100g and 250g tins.`;

  const breadcrumbs = isTeaware
    ? [
        { name: "Home", url: "/" },
        { name: "Teaware", url: "/teaware" },
        { name: product.name, url: canonicalPath },
      ]
    : isHamper
    ? [
        { name: "Home", url: "/" },
        { name: "Gifting", url: "/gifting" },
        { name: product.name, url: canonicalPath },
      ]
    : [
        { name: "Home", url: "/" },
        { name: "Shop", url: "/shop" },
        {
          name: `${product.category} Tea`,
          url: `/collections/${product.category.toLowerCase()}-tea`,
        },
        { name: product.name, url: canonicalPath },
      ];

  const productSchema = isTeaware && teawareItem
    ? generateTeawareSchema(
        {
          ...teawareItem,
          rating: totalReviewCount > 0 && avgRating ? Number(avgRating) : undefined,
          reviewCount: totalReviewCount,
        },
        canonicalPath
      )
    : generateProductSchema(
        {
          ...product,
          rating: totalReviewCount > 0 && avgRating ? Number(avgRating) : undefined,
          reviewCount: totalReviewCount,
        },
        canonicalPath
      );

  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbs);

  return (
    <main className="product-detail-page">
      <SEO
        title={pageTitle}
        description={pageDescription}
        canonicalPath={canonicalPath}
        image={product.image}
        type="product"
        schema={[productSchema, breadcrumbSchema]}
      />
      {/* HEADER / BREADCRUMB */}

      <div className="pdp-header">
        <button
          type="button"
          className="pdp-back"
          onClick={() => navigate(isTeaware ? "/teaware" : isHamper ? "/gifting" : "/shop")}
          aria-label="Back to collection"
        >
          ← BACK TO {isTeaware ? "TEAWARE" : isHamper ? "GIFTING" : "SHOP"}
        </button>

        <div className="pdp-breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span>/</span>
          <Link to={isTeaware ? "/teaware" : isHamper ? "/gifting" : "/shop"}>
            {isTeaware ? "Teaware" : isHamper ? "Gifting" : "Shop"}
          </Link>
          <span>/</span>
          <strong>{product.name}</strong>
        </div>
      </div>

      {/* MAIN CONTENT GRID */}

      <div className="pdp-layout">
        {/* PRODUCT GALLERY */}
        <div className="pdp-gallery-column">
          <ProductGallery
            images={getProductImages(product)}
            productName={product.name}
            badgeText={
              !inStock
                ? null
                : product.customTag?.text || product.badge || "In Stock"
            }
            badgeStyle={{
              background:
                product.customTag?.color ||
                (product.badge === "Bestseller"
                  ? "#0b2b1e"
                  : product.badge === "Popular"
                  ? "#134e38"
                  : "#c9a24b"),
              color:
                product.badge === "Premium" && !product.customTag?.color
                  ? "#0b2b1e"
                  : "#ffffff",
            }}
            inStock={inStock}
            isTeaware={isTeaware}
          />
        </div>

        {/* PRODUCT INFO */}

        <div className="pdp-info">
          <p className="pdp-eyebrow">
            <span aria-hidden="true">✦</span>
            {isTeaware
              ? `${teawareItem?.material} · ${teawareItem?.category}`
              : isHamper
              ? "Luxury Gift Sets · Estate Curations"
              : `${product.origin} · ${product.category.replace(/\s+Tea$/i, '')} Tea`}
          </p>

          <h1 className="pdp-name">{product.name}</h1>

          {/* RATING ROW */}
          <div
            className="pdp-rating-row"
            onClick={() => {
              const el = document.getElementById("pdp-reviews");
              if (el) el.scrollIntoView({ behavior: "smooth" });
            }}
            style={{ cursor: "pointer" }}
            aria-label={totalReviewCount > 0 && avgRating ? `${avgRating} out of 5 stars based on ${totalReviewCount} reviews` : "Reviews (0)"}
          >
            <div className="pdp-stars" aria-hidden="true">
              {totalReviewCount > 0 && avgRating
                ? "★".repeat(Math.max(1, Math.min(5, Math.round(Number(avgRating))))) +
                  "☆".repeat(5 - Math.max(1, Math.min(5, Math.round(Number(avgRating)))))
                : "☆☆☆☆☆"}
            </div>
            {totalReviewCount > 0 && avgRating && (
              <>
                <span className="pdp-rating-score">
                  {avgRating}
                </span>
                <span className="pdp-rating-sep">·</span>
              </>
            )}
            <span className="pdp-review-count">
              Reviews ({totalReviewCount})
            </span>
          </div>

          <p className="pdp-description">
            {product.description ||
              (isTeaware
                ? teawareItem?.description
                : isHamper
                ? hamperItem?.description || hamperItem?.subtitle
                : `A carefully selected ${product.category.toLowerCase()} tea from ${product.origin}, chosen for character, freshness and a memorable tea-drinking ritual.`)}
          </p>

          {inStock ? (
            <div className="pdp-stock-status">
              <span className="pdp-stock-dot">●</span>
              <span>In Stock · {isHamper ? "Artisan Gift Chest & Fast Dispatch" : isTeaware ? "Artisan Equipment & Safe Packaging" : "Handcrafted & Freshly Packed"}</span>
            </div>
          ) : (
            <div className="pdp-stock-status out" style={{ color: "#c53030" }}>
              <span className="pdp-stock-dot" style={{ color: "#e53e3e" }}>●</span>
              <span>Currently Out of Stock · Fresh Batch Arriving Soon</span>
            </div>
          )}

          <div className="pdp-divider" aria-hidden="true">
            <span />
            <b>◈</b>
            <span />
          </div>

          {/* QUANTITY / WEIGHT VARIANT SELECTOR (TEA ONLY) */}
          {!isTeaware && !isHamper && Boolean(product.variants && Object.keys(product.variants).length > 0) && availableVariants.length > 0 && (
            <div className="pdp-variant-section">
              <span className="pdp-variant-title">SELECT WEIGHT / VARIANT</span>
              <div
                className="pdp-variant-buttons"
                role="radiogroup"
                aria-label="Quantity options"
              >
                {availableVariants.map((v) => (
                  <button
                    key={v.key}
                    type="button"
                    className={`pdp-variant-btn ${activeVariant === v.key ? "active" : ""}`}
                    onClick={() => setSelectedVariant(v.key)}
                    role="radio"
                    aria-checked={activeVariant === v.key}
                  >
                    {v.weight}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* HAMPER INCLUDES BOX */}
          {isHamper && hamperItem?.includes && (
            <div style={{ margin: "16px 0", padding: "16px", background: "#ffffff", borderRadius: "12px", border: "1px solid rgba(11,43,30,0.08)" }}>
              <span style={{ fontSize: "11px", fontWeight: 700, letterSpacing: "1px", color: "#b98528", display: "block", marginBottom: "8px" }}>WHAT&apos;S INSIDE THIS CHEST:</span>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "6px" }}>
                {hamperItem.includes.map((inc, i) => (
                  <li key={i} style={{ fontSize: "13px", color: "#0b2b1e", display: "flex", alignItems: "center", gap: "8px" }}>
                    <span style={{ color: "#c9a24b" }}>◈</span>
                    <span>{inc}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* SPECS */}
          <div className="pdp-specs">
            {isTeaware ? (
              <>
                <div className="pdp-spec">
                  <span>MATERIAL</span>
                  <strong>{teawareItem?.material}</strong>
                </div>
                <div className="pdp-spec">
                  <span>CATEGORY</span>
                  <strong>{teawareItem?.category}</strong>
                </div>
                <div className="pdp-spec">
                  <span>CAPACITY</span>
                  <strong>{teawareItem?.capacity || "Standard"}</strong>
                </div>
                <div className="pdp-spec">
                  <span>STATUS</span>
                  <strong style={{ color: isDeactivated ? "#b98428" : inStock ? "#1e824c" : "#c53030" }}>
                    {isDeactivated ? "Coming Soon" : inStock ? "In Stock" : "Out of Stock"}
                  </strong>
                </div>
              </>
            ) : isHamper ? (
              <>
                <div className="pdp-spec">
                  <span>CURATION</span>
                  <strong>{hamperItem?.category || "Luxury Gift Sets"}</strong>
                </div>
                <div className="pdp-spec">
                  <span>PACKAGING</span>
                  <strong>Keepsake Chest</strong>
                </div>
                <div className="pdp-spec">
                  <span>ITEMS INCLUDED</span>
                  <strong>{hamperItem?.includes?.length || 4} Pieces</strong>
                </div>
                <div className="pdp-spec">
                  <span>STATUS</span>
                  <strong style={{ color: inStock ? "#1e824c" : "#c53030" }}>
                    {inStock ? "In Stock" : "Out of Stock"}
                  </strong>
                </div>
              </>
            ) : (
              <>
                <div className="pdp-spec">
                  <span>ORIGIN</span>
                  <strong>{product.origin}</strong>
                </div>
                <div className="pdp-spec">
                  <span>TEA TYPE</span>
                  <strong>{product.category}</strong>
                </div>
                <div className="pdp-spec">
                  <span>WEIGHT</span>
                  <strong>{currentWeight}</strong>
                </div>

                <div className="pdp-spec">
                  <span>STATUS</span>
                  <strong style={{ color: isDeactivated ? "#b98428" : inStock ? "#1e824c" : "#b98428" }}>
                    {isDeactivated ? "Coming Soon" : inStock ? "In Stock" : "Out of Stock"}
                  </strong>
                </div>
                <div className="pdp-spec">
                  <span>BENEFITS</span>
                  <strong style={{ fontSize: "13.5px", lineHeight: "1.35" }}>
                    {Array.isArray(product.benefits) && product.benefits.length > 0
                      ? product.benefits.join(" · ")
                      : "Antioxidant Rich"}
                  </strong>
                </div>
              </>
            )}
          </div>

          {/* PRICE */}
          <div className="pdp-price-row">
            {isDeactivated && currentPrice <= 0 ? (
              <span className="pdp-price" style={{ fontSize: "24px", color: "#87621c" }}>
                Coming Soon — Pricing TBA
              </span>
            ) : (
              <>
                <span className="pdp-price">
                  ₹{(currentPrice * quantity).toLocaleString("en-IN")}
                </span>
                {currentOldPrice && currentOldPrice > currentPrice && (
                  <del className="pdp-old-price">
                    ₹{(currentOldPrice * quantity).toLocaleString("en-IN")}
                  </del>
                )}
                {savings && <span className="pdp-savings">{savings}% OFF</span>}
                {quantity > 1 && (
                  <span className="pdp-unit-price-hint" style={{ fontSize: "12px", color: "rgba(11,43,30,0.6)", marginLeft: "6px" }}>
                    (₹{currentPrice.toLocaleString("en-IN")} × {quantity})
                  </span>
                )}
              </>
            )}
          </div>

          {/* QUANTITY COUNTER */}
          {!(isDeactivated && currentPrice <= 0) && (
            <div className="pdp-qty-row">
              <span className="pdp-qty-label">QUANTITY</span>
              <div className="pdp-qty-selector">
                <button
                  type="button"
                  className="pdp-qty-btn"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1 || !inStock || isDeactivated}
                  aria-label="Decrease quantity"
                >
                  −
                </button>
                <span className="pdp-qty-val">{quantity}</span>
                <button
                  type="button"
                  className="pdp-qty-btn"
                  onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                  disabled={quantity >= 10 || !inStock || isDeactivated}
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>
            </div>
          )}

          {/* ACTIONS */}
          <div className="pdp-actions">
            {isDeactivated ? (
              <button
                type="button"
                className="pdp-cart-button disabled pdp-coming-soon-btn"
                disabled={true}
                aria-label={`${product.name} is coming soon`}
                style={{ opacity: 0.9, cursor: "not-allowed", flex: "1 1 auto", background: "rgba(201, 162, 75, 0.15)", border: "1.5px solid rgba(201, 162, 75, 0.4)", color: "#87621c", fontWeight: 800, letterSpacing: "1px" }}
              >
                COMING SOON ✦
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className={`pdp-cart-button ${addedToCart ? "added" : ""} ${!inStock ? "disabled out-of-stock" : ""}`}
                  disabled={addingToCart || !inStock}
                  onClick={handleAddToCart}
                  aria-label={
                    !inStock
                      ? `${product.name} is out of stock`
                      : addedToCart
                      ? "Added to cart"
                      : `Add ${quantity} of ${product.name} to cart`
                  }
                >
                  {!inStock ? (
                    "OUT OF STOCK"
                  ) : addingToCart ? (
                    <>
                      <span className="pdp-cart-spinner" aria-hidden="true" />
                      ADDING...
                    </>
                  ) : addedToCart ? (
                    <>ADDED ✓</>
                  ) : (
                    <>ADD TO CART 🛒</>
                  )}
                </button>

                <button
                  type="button"
                  className={`pdp-buy-now-button ${!inStock ? "disabled" : ""}`}
                  disabled={!inStock}
                  onClick={handleBuyNow}
                  aria-label={!inStock ? `${product.name} is unavailable` : `Buy ${product.name} now`}
                >
                  {!inStock ? "UNAVAILABLE" : "BUY NOW ❧"}
                </button>
              </>
            )}

            <button
              type="button"
              className={`pdp-wishlist-button ${wishlisted ? "wishlisted" : ""}`}
              onClick={handleWishlistToggle}
              aria-label={
                wishlisted
                  ? `Remove ${product.name} from wishlist`
                  : `Add ${product.name} to wishlist`
              }
              aria-pressed={wishlisted}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill={wishlisted ? "#e53e3e" : "none"}
                stroke={wishlisted ? "#e53e3e" : "#0b2b1e"}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* 3. CONSISTENT TEA PROFILE & SPECIFICATIONS */}
      {!isTeaware && !isHamper && product.productDetails && (
        <section className="pdp-details-section" aria-label="Product Description and Specifications">
          <div className="pdp-details-container">
            <header className="pdp-details-header">
              <p className="pdp-details-eyebrow">TEA PROFILE &amp; SPECIFICATIONS</p>
              <h2 className="pdp-details-title">{product.name}</h2>
              <p className="pdp-details-intro">{product.productDetails.intro}</p>
            </header>

            <div className="pdp-details-grid">
              <div className="pdp-details-card">
                <span className="pdp-details-label">TEA TYPE</span>
                <p className="pdp-details-value">{product.productDetails.teaType}</p>
              </div>
              <div className="pdp-details-card">
                <span className="pdp-details-label">INGREDIENTS</span>
                <p className="pdp-details-value">{product.productDetails.ingredients}</p>
              </div>
              <div className="pdp-details-card pdp-details-card--wide">
                <span className="pdp-details-label">TASTE &amp; FLAVOUR PROFILE</span>
                <p className="pdp-details-value">{product.productDetails.flavorProfile}</p>
              </div>
            </div>

            {product.productDetails.features.length > 0 && (
              <div className="pdp-details-block">
                <h3 className="pdp-details-subheading">Key Product Features</h3>
                <ul className="pdp-details-features">
                  {product.productDetails.features.map((feat, idx) => (
                    <li key={idx}>
                      <span className="pdp-details-bullet" aria-hidden="true">◈</span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {product.productDetails.brewingSteps.length > 0 && (
              <div className="pdp-details-block">
                <h3 className="pdp-details-subheading">How to Prepare a Perfect Cup</h3>
                <div className="pdp-brew-steps">
                  {product.productDetails.brewingSteps.map((st) => (
                    <div key={st.step} className="pdp-brew-step">
                      <span className="pdp-brew-step-num">{st.step}</span>
                      <strong>{st.title}</strong>
                      <p>{st.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(product.productDetails.labelBenefits ||
              (product.productDetails.nutritionPer100g && product.productDetails.nutritionPer100g.length > 0)) && (
              <div className="pdp-details-label-grid">
                {product.productDetails.labelBenefits && (
                  <div className="pdp-details-info-panel">
                    <h3 className="pdp-details-subheading">Benefits (as stated on pack label)</h3>
                    <p className="pdp-details-note-text">{product.productDetails.labelBenefits}</p>
                  </div>
                )}

                {product.productDetails.nutritionPer100g && product.productDetails.nutritionPer100g.length > 0 && (
                  <div className="pdp-details-info-panel">
                    <h3 className="pdp-details-subheading">
                      {product.productDetails.nutritionTitle || "Nutritional Information (per 100g)"}
                    </h3>
                    <div className="pdp-nutrition-table-wrap">
                      <table className="pdp-nutrition-table">
                        <thead>
                          <tr>
                            <th>Component</th>
                            <th>Result per 100g</th>
                          </tr>
                        </thead>
                        <tbody>
                          {product.productDetails.nutritionPer100g.map((row) => (
                            <tr key={row.label}>
                              <td>{row.label}</td>
                              <td>{row.value}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="pdp-details-pack-meta">
              {product.productDetails.itemCode && (
                <div>
                  <span>Item Code</span>
                  <strong>{product.productDetails.itemCode}</strong>
                </div>
              )}
              {product.productDetails.content && (
                <div>
                  <span>Content</span>
                  <strong>{product.productDetails.content}</strong>
                </div>
              )}
              {product.productDetails.netQuantityLabel && (
                <div>
                  <span>Net Quantity</span>
                  <strong>{product.productDetails.netQuantityLabel}</strong>
                </div>
              )}
              {product.productDetails.fssai && (
                <div>
                  <span>FSSAI Lic. No.</span>
                  <strong>{product.productDetails.fssai}</strong>
                </div>
              )}
              {product.productDetails.packedBy && (
                <div>
                  <span>Packed &amp; Marketed By</span>
                  <strong>{product.productDetails.packedBy}</strong>
                </div>
              )}
              {product.productDetails.customerCare && (
                <div>
                  <span>Customer Care</span>
                  <strong>{product.productDetails.customerCare}</strong>
                </div>
              )}
              {product.productDetails.email && (
                <div>
                  <span>Email</span>
                  <strong>{product.productDetails.email}</strong>
                </div>
              )}
              {product.productDetails.website && (
                <div>
                  <span>Website</span>
                  <strong>{product.productDetails.website}</strong>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 4. CUSTOMER REVIEWS & TASTING IMPRESSIONS */}
      <section id="pdp-reviews" className="pdp-reviews-section" aria-label="Customer Reviews">
        <div className="pdp-reviews-container">
          <div className="pdp-reviews-header">
            <div>
              <p className="pdp-reviews-eyebrow">PATRON IMPRESSIONS</p>
              <h2 className="pdp-reviews-title">Customer Reviews &amp; Tasting Notes</h2>
              <div className="pdp-reviews-score-summary">
                <span className="pdp-reviews-stars">
                  {totalReviewCount > 0 && avgRating
                    ? "★".repeat(Math.max(1, Math.min(5, Math.round(Number(avgRating))))) +
                      "☆".repeat(5 - Math.max(1, Math.min(5, Math.round(Number(avgRating)))))
                    : "☆☆☆☆☆"}
                </span>
                <span className="pdp-reviews-avg">
                  {totalReviewCount > 0 && avgRating ? `${avgRating} out of 5` : "Reviews (0)"}
                </span>
                <span className="pdp-reviews-count-badge">
                  {totalReviewCount === 0
                    ? "0 reviews"
                    : `Based on ${totalReviewCount} review${totalReviewCount > 1 ? "s" : ""}`}
                </span>
              </div>
            </div>
            <button
              type="button"
              className="pdp-write-review-btn"
              onClick={() => setIsWritingReview((prev) => !prev)}
            >
              {isWritingReview ? "Cancel Review ✕" : "Write a Review ✎"}
            </button>
          </div>

          {reviewSuccessMsg && (
            <div className="pdp-review-alert success" role="alert">
              <span>✓</span> {reviewSuccessMsg}
            </div>
          )}

          {reviewErrorMsg && (
            <div className="pdp-review-alert error" role="alert" style={{ background: "rgba(239, 68, 68, 0.12)", color: "#991b1b", padding: "12px 16px", borderRadius: "8px", margin: "12px 0", fontSize: "14px", border: "1px solid rgba(239, 68, 68, 0.3)" }}>
              <span>✖</span> {reviewErrorMsg}
            </div>
          )}

          {isWritingReview && (
            <form className="pdp-review-form" onSubmit={handleSubmitReview}>
              <h3 className="pdp-review-form-title">Share Your Experience with {product.name}</h3>

              {/* Honeypot spam bot check */}
              <input
                type="text"
                name="website_url_hp"
                value={reviewHoneypot}
                onChange={(e) => setReviewHoneypot(e.target.value)}
                style={{ display: "none" }}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
              />

              <div className="pdp-form-group">
                <label className="pdp-form-label">Your Rating</label>
                <div className="pdp-star-rating-input">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      className={`pdp-star-btn ${star <= (reviewHoverRating ?? reviewRating) ? "active" : ""}`}
                      onClick={() => setReviewRating(star)}
                      onMouseEnter={() => setReviewHoverRating(star)}
                      onMouseLeave={() => setReviewHoverRating(null)}
                      aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
                    >
                      ★
                    </button>
                  ))}
                  <span className="pdp-star-rating-hint">{reviewRating} of 5 Stars</span>
                </div>
              </div>

              <div className="pdp-form-grid">
                <div className="pdp-form-group">
                  <label htmlFor="reviewName" className="pdp-form-label">Your Name *</label>
                  <input
                    id="reviewName"
                    type="text"
                    className="pdp-form-input"
                    value={reviewName}
                    onChange={(e) => setReviewName(e.target.value)}
                    placeholder="e.g. Maya S."
                    minLength={2}
                    maxLength={80}
                    required
                  />
                </div>
                <div className="pdp-form-group">
                  <label htmlFor="reviewPatronType" className="pdp-form-label">Reviewer Status</label>
                  <input
                    id="reviewPatronType"
                    type="text"
                    className="pdp-form-input"
                    value={
                      currentUser?.name || currentUser?.displayName || currentUser?.email
                        ? `Logged in as ${currentUser?.name || currentUser?.displayName || currentUser?.email}`
                        : "Guest Connoisseur"
                    }
                    disabled
                    readOnly
                    style={{ background: "#f8f9fa", color: "#557065", cursor: "default" }}
                  />
                </div>
              </div>

              <div className="pdp-form-group">
                <label htmlFor="reviewFeedback" className="pdp-form-label">Tasting Notes &amp; Feedback *</label>
                <textarea
                  id="reviewFeedback"
                  className="pdp-form-textarea"
                  rows={4}
                  value={reviewFeedback}
                  onChange={(e) => setReviewFeedback(e.target.value)}
                  placeholder="Describe the liquor color, aroma, flavor notes, mouthfeel, or brewing method..."
                  minLength={5}
                  maxLength={2000}
                  required
                />
              </div>

              <div className="pdp-form-actions">
                <button
                  type="submit"
                  className="pdp-submit-review-btn"
                  disabled={reviewSubmitting || reviewFeedback.trim().length < 5}
                >
                  {reviewSubmitting ? "Submitting..." : "Publish Review ✦"}
                </button>
              </div>
            </form>
          )}

          {/* REVIEWS LIST */}
          <div className="pdp-reviews-list">
            {reviewsLoading ? (
              <div className="pdp-reviews-loading" style={{ textAlign: "center", padding: "40px 20px", color: "rgba(11, 43, 30, 0.6)" }}>
                Loading reviews...
              </div>
            ) : reviewsError ? (
              <div className="pdp-reviews-error" style={{ textAlign: "center", padding: "40px 20px", color: "#991b1b" }}>
                {reviewsError}
              </div>
            ) : reviews.length === 0 ? (
              <div className="pdp-reviews-empty">
                <span className="pdp-empty-icon">☕</span>
                <h4>No reviews yet. Be the first to share your experience.</h4>
                {!isWritingReview && (
                  <button
                    type="button"
                    className="pdp-empty-cta"
                    onClick={() => setIsWritingReview(true)}
                  >
                    Be the First to Review →
                  </button>
                )}
              </div>
            ) : (
              reviews.map((rev) => (
                <article key={rev.id} className="pdp-review-card">
                  <div className="pdp-review-top">
                    <div className="pdp-review-stars">
                      {"★".repeat(Math.max(1, Math.min(5, Math.round(rev.rating || 5))))}{"☆".repeat(5 - Math.max(1, Math.min(5, Math.round(rev.rating || 5))))}
                    </div>
                    <time className="pdp-review-date" dateTime={rev.createdAt}>
                      {new Date(rev.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </time>
                  </div>
                  <p className="pdp-review-feedback">&ldquo;{rev.feedback}&rdquo;</p>
                  <div className="pdp-review-author-row">
                    <span className="pdp-author-name">{rev.customerName}</span>
                    {rev.isVerified ? (
                      <span className="pdp-verified-badge">✓ Verified Buyer</span>
                    ) : (
                      <span className="pdp-patron-badge">Patron Tasting</span>
                    )}
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      </section>

      {/* RITUAL & PAIRING INTERNAL LINKS */}
      <section className="pdp-ritual-links" aria-label="Explore Tea Rituals" style={{
        maxWidth: "1200px",
        margin: "48px auto 24px",
        padding: "24px 20px",
        borderTop: "1px solid rgba(201, 162, 75, 0.25)",
        display: "flex",
        flexWrap: "wrap",
        gap: "20px",
        justifyContent: "space-between",
        alignItems: "center"
      }}>
        <div style={{ display: "flex", gap: "24px", flexWrap: "wrap", fontSize: "14px", fontWeight: 500 }}>
          {!isTeaware && (
            <Link
              to={`/collections/${product.category === "Green Tea" ? "green-tea" : product.category === "Black Tea" ? "black-tea" : "oolong-tea"}`}
              style={{ color: "#0b2b1e", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "6px" }}
            >
              <span>🍃</span> Explore {product.category} Collection →
            </Link>
          )}
          <Link to="/teaware" style={{ color: "#0b2b1e", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span>☕</span> Handcrafted Teaware &amp; Cups →
          </Link>
          <Link to="/gifting" style={{ color: "#0b2b1e", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span>♧</span> Luxury Tea Gift Boxes →
          </Link>
        </div>
      </section>

      <Footer />
    </main>
  );
}
