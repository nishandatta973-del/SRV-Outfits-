"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";

type Review = { id: string; product_id: string; reviewer_name: string; rating: number; review_text: string; created_at: string };

type Product = {
  id: string;
  name: string;
  category: string;
  description: string | null;
  price: number;
  image_url: string | null;
  image_urls?: string[] | null;
  colors: string[] | null;
  size_chart?: string | null; fit_notes?: string | null; fabric_details?: string | null; care_instructions?: string | null; model_info?: string | null; video_url?: string | null; sale_price?: number | null; sale_ends_at?: string | null;
};

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function Storefront() {
  const [products, setProducts] = useState<Product[]>([]);
  const [storeName, setStoreName] = useState("SRV. OUTFITS");
  const [phone, setPhone] = useState("01827668175");
  const [contactEmail, setContactEmail] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [checkoutCart, setCheckoutCart] = useState(false);
  const [orderName, setOrderName] = useState("");
  const [orderPhone, setOrderPhone] = useState("");
  const [orderAddress, setOrderAddress] = useState("");
  const [orderQuantity, setOrderQuantity] = useState("1");
  const [orderMessage, setOrderMessage] = useState("");
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [cart, setCart] = useState<string[]>([]);
  const [savedItemsLoaded, setSavedItemsLoaded] = useState(false);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [showCart, setShowCart] = useState(false);
  const [showWishlist, setShowWishlist] = useState(false);
  const [zoomImage, setZoomImage] = useState<string | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewProduct, setReviewProduct] = useState<Product | null>(null);
  const [reviewName, setReviewName] = useState("");
  const [reviewRating, setReviewRating] = useState("5");
  const [reviewText, setReviewText] = useState("");
  const [reviewMessage, setReviewMessage] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterMessage, setNewsletterMessage] = useState("");
  const [trackingCode, setTrackingCode] = useState("");
  const [trackingPhone, setTrackingPhone] = useState("");
  const [trackingResult, setTrackingResult] = useState<any>(null);
  const [trackingMessage, setTrackingMessage] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<any>(null);
  const [couponMessage, setCouponMessage] = useState("");
  const [currentTime, setCurrentTime] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      setCart(JSON.parse(localStorage.getItem("srv-cart") || "[]"));
      setWishlist(JSON.parse(localStorage.getItem("srv-wishlist") || "[]"));
    } catch { setCart([]); setWishlist([]); }
    setSavedItemsLoaded(true);
  }, []);

  useEffect(() => { if (savedItemsLoaded) localStorage.setItem("srv-cart", JSON.stringify(cart)); }, [cart, savedItemsLoaded]);
  useEffect(() => { if (savedItemsLoaded) localStorage.setItem("srv-wishlist", JSON.stringify(wishlist)); }, [wishlist, savedItemsLoaded]);

  function addToCart(id: string) { setCart((old) => old.filter((itemId) => itemId === id).length >= 20 ? old : [...old, id]); }
  function getCurrentPrice(product: Product) {
    const regularPrice = Number(product.price);
    const salePrice = Number(product.sale_price);
    const saleIsActive = product.sale_price !== null && product.sale_price !== undefined && salePrice > 0 && salePrice < regularPrice && (!product.sale_ends_at || new Date(product.sale_ends_at).getTime() > Date.now());
    return saleIsActive ? salePrice : regularPrice;
  }
  function toggleWishlist(id: string) {
    setWishlist((old) => old.includes(id) ? old.filter((item) => item !== id) : [...old, id]);
  }

  useEffect(() => {
    async function loadStore() {
      const [{ data: productData }, { data: settings }] = await Promise.all([
        supabase.from("products").select("id,name,category,description,price,image_url,image_urls,colors,size_chart,fit_notes,fabric_details,care_instructions,model_info,video_url,sale_price,sale_ends_at").eq("published", true).order("created_at", { ascending: false }),
        supabase.from("site_settings").select("key,value")
      ]);
      setProducts(productData || []);
      if (productData?.length) {
        const { data: reviewData } = await supabase.from("customer_reviews").select("id,product_id,reviewer_name,rating,review_text,created_at").in("product_id", productData.map((p: Product) => p.id)).eq("is_approved", true).order("created_at", { ascending: false });
        setReviews(reviewData || []);
      }
      for (const item of settings || []) {
        if (item.key === "store_name" && item.value) setStoreName(item.value);
        if (item.key === "contact_phone" && item.value) setPhone(item.value);
        if (item.key === "contact_email" && item.value) setContactEmail(item.value);
      }
      setLoading(false);
    }
    loadStore();
  }, []);

  async function subscribeNewsletter(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = newsletterEmail.trim().toLowerCase();
    if (!email) return;
    const { error } = await supabase.from("newsletter_subscribers").insert({ email });
    setNewsletterMessage(error ? (error.code === "23505" ? "This email is already subscribed." : "Could not subscribe right now.") : "Thanks for subscribing!");
    if (!error) setNewsletterEmail("");
  }

  async function submitReview(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!reviewProduct) return;
    setSubmittingReview(true);
    setReviewMessage("Submitting review...");
    const { error } = await supabase.from("customer_reviews").insert({ product_id: reviewProduct.id, reviewer_name: reviewName.trim(), rating: Number(reviewRating), review_text: reviewText.trim(), is_approved: false });
    setSubmittingReview(false);
    setReviewMessage(error ? "Could not submit review. Please try again." : "Thank you! Your review was submitted and will appear after approval.");
    if (!error) { setReviewName(""); setReviewText(""); setReviewRating("5"); }
  }

  async function applyPromoCode() {
    const code = couponCode.trim().toUpperCase();
    if (!code) { setCouponMessage("Enter a promo code first."); return; }
    const { data, error } = await supabase.from("promo_codes").select("code,discount_type,discount_value,starts_at,ends_at").eq("code", code).eq("active", true).maybeSingle();
    const now = Date.now();
    if (error || !data || new Date(data.starts_at).getTime() > now || (data.ends_at && new Date(data.ends_at).getTime() <= now)) { setAppliedPromo(null); setCouponMessage("This promo code is invalid or expired."); return; }
    setAppliedPromo(data); setCouponMessage("Promo code applied. The final discount is verified securely when you submit the order.");
  }

  async function trackOrder(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setTrackingMessage("Checking order..."); setTrackingResult(null);
    const { data, error } = await supabase.rpc("track_store_order", { p_tracking_code: trackingCode.trim(), p_phone: trackingPhone.trim() });
    if (error) { setTrackingMessage("Tracking is not available yet. Please contact customer care."); return; }
    if (!data?.length) { setTrackingMessage("No matching order found. Check the tracking code and phone number."); return; }
    setTrackingResult(data[0]); setTrackingMessage("");
  }

  async function submitOrder(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedProduct) return;
    const quantity = Number(orderQuantity);
    if (!checkoutCart && (!Number.isInteger(quantity) || quantity < 1 || quantity > 20)) {
      setOrderMessage("Please choose a quantity from 1 to 20.");
      return;
    }
    setSubmittingOrder(true);
    setOrderMessage("Submitting your order request...");
    const cartItems = checkoutCart ? Array.from(new Set(cart)).map((id) => ({ product_id: id, quantity: cart.filter((itemId) => itemId === id).length })) : [{ product_id: selectedProduct.id, quantity }];
    const { data: trackingCodeResult, error } = checkoutCart
      ? await supabase.rpc("submit_store_cart", { p_items: cartItems, p_customer_name: orderName.trim(), p_customer_phone: orderPhone.trim(), p_delivery_address: orderAddress.trim(), p_coupon_code: appliedPromo?.code || null })
      : await supabase.rpc("submit_store_order", { p_product_id: selectedProduct.id, p_quantity: quantity, p_customer_name: orderName.trim(), p_customer_phone: orderPhone.trim(), p_delivery_address: orderAddress.trim(), p_coupon_code: appliedPromo?.code || null });
    setSubmittingOrder(false);
    if (error) {
      setOrderMessage("Order could not be submitted. Please contact us by phone or WhatsApp.");
      return;
    }
    setOrderMessage("Your order request has been received. Tracking code(s): " + (trackingCodeResult || "Please contact customer care for your code.") + (checkoutCart ? ". This cart has separate codes for its items; track each code separately." : ". Save this code to track your order."));
    setAppliedPromo(null); setCouponCode(""); setCouponMessage("");
    if (checkoutCart) { setCart([]); setShowCart(false); }
    setCheckoutCart(false);
    setOrderName("");
    setOrderPhone("");
    setOrderAddress("");
    setOrderQuantity("1");
  }

  const categories = useMemo(() => ["All", ...Array.from(new Set(products.map((p) => p.category).filter(Boolean)))], [products]);
  const shown = products.filter((p) => (category === "All" || p.category === category) && (p.name.toLowerCase().includes(search.toLowerCase()) || (p.description || "").toLowerCase().includes(search.toLowerCase())));

  return (
    <main style={{ minHeight: "100vh", background: "#f7f5f0", color: "#191919", fontFamily: "Arial, sans-serif" }}>
      <header style={{ background: "#171717", color: "white", padding: "18px 5%", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        <a href="/" style={{ display: "flex", alignItems: "center", gap: 12, color: "white", textDecoration: "none" }}>
          <img src="https://raw.githubusercontent.com/nishandatta973-del/SRV-Outfits-/main/srv-outfits-logo.webp" alt="SRV Outfits" style={{ width: 54, height: 54, objectFit: "contain", borderRadius: 8 }} />
          <strong style={{ letterSpacing: 2, fontSize: 20 }}>{storeName}</strong>
        </a>
        <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}><button onClick={() => { setShowWishlist(true); setShowCart(false); }} style={headerButtonStyle}>♡ Wishlist ({wishlist.length})</button><button onClick={() => { setShowCart(true); setShowWishlist(false); }} style={headerButtonStyle}>🛒 Cart ({cart.length})</button><a href={`tel:${phone}`} style={{ color: "#e4c47b", textDecoration: "none", fontWeight: 700 }}>Call: {phone}</a></div>
      </header>

      <section style={{ background: "linear-gradient(120deg,#171717,#393126)", color: "white", padding: "70px 7%", textAlign: "center" }}>
        <p style={{ color: "#e4c47b", letterSpacing: 4, fontSize: 12 }}>STYLE • COMFORT • CONFIDENCE</p>
        <h1 style={{ fontSize: "clamp(32px,6vw,58px)", margin: "12px 0" }}>Dress Your Way</h1>
        <p style={{ color: "#e6e1d8", maxWidth: 560, margin: "0 auto", lineHeight: 1.7 }}>Discover outfits made to bring confidence to every day.</p>
        <a href="#products" style={{ display: "inline-block", marginTop: 26, background: "#d7b66e", color: "#171717", padding: "13px 24px", borderRadius: 5, textDecoration: "none", fontWeight: 700 }}>Explore Collection</a>
      </section>

      <section id="products" style={{ padding: "42px 5%", maxWidth: 1200, margin: "auto" }}>
        <div style={{ textAlign: "center", marginBottom: 25 }}>
          <p style={{ color: "#9b7936", letterSpacing: 3, fontSize: 12 }}>OUR COLLECTION</p>
          <h2 style={{ fontSize: 30, margin: "8px 0" }}>Featured Products</h2>
        </div>
        <div style={{ maxWidth: 480, margin: "0 auto 18px" }}><input aria-label="Search products" placeholder="Search products..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: "100%", padding: 13, border: "1px solid #c9b98f", borderRadius: 7, boxSizing: "border-box" }} /></div>
        <div style={{ display: "flex", justifyContent: "center", gap: 9, flexWrap: "wrap", marginBottom: 28 }}>
          {categories.map((item) => <button key={item} onClick={() => setCategory(item)} style={{ padding: "9px 16px", border: "1px solid #c9b98f", borderRadius: 20, background: category === item ? "#171717" : "white", color: category === item ? "white" : "#222", cursor: "pointer" }}>{item}</button>)}
        </div>
        {loading ? <p style={{ textAlign: "center" }}>Loading collection...</p> : shown.length === 0 ? (
          <p style={{ textAlign: "center", color: "#666", padding: 35 }}>Our collection is being updated. Please check back soon.</p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 22 }}>
            {shown.map((product) => (
              <article key={product.id} style={{ background: "white", borderRadius: 10, overflow: "hidden", boxShadow: "0 5px 20px #0000000d" }}>
                {(product.image_url || product.image_urls?.length) ? <><img onClick={() => setZoomImage(product.image_url || product.image_urls?.[0] || null)} src={product.image_url || product.image_urls?.[0] || ""} alt={product.name} style={{ width: "100%", height: 250, objectFit: "cover", background: "#eee", cursor: "zoom-in" }} />{product.image_urls?.length ? <div style={{ display: "flex", gap: 6, padding: 8, overflowX: "auto" }}>{product.image_urls.map((url, i) => <img key={url + i} src={url} alt={`${product.name} view ${i + 1}`} onClick={() => setZoomImage(url)} style={{ width: 54, height: 54, objectFit: "cover", borderRadius: 5, cursor: "zoom-in", border: "1px solid #ddd" }} />)}</div> : null}</> : <div style={{ height: 250, display: "grid", placeItems: "center", background: "#eee", color: "#777" }}>SRV. OUTFITS</div>}
                <div style={{ padding: 16 }}>
                  <small style={{ color: "#98783c" }}>{product.category}</small>
                  <h3 style={{ margin: "8px 0" }}>{product.name}</h3>
                  {product.description && <p style={{ color: "#666", fontSize: 14, lineHeight: 1.5 }}>{product.description}</p>}
                  <strong style={{ fontSize: 19 }}>৳{Number(product.sale_price && (!product.sale_ends_at || new Date(product.sale_ends_at).getTime() > Date.now()) ? product.sale_price : product.price).toLocaleString("en-BD")}</strong>{product.sale_price && (!product.sale_ends_at || new Date(product.sale_ends_at).getTime() > Date.now()) && <span style={{ marginLeft: 8, color: "#9b2c20", textDecoration: "line-through", fontSize: 13 }}>৳{Number(product.price).toLocaleString("en-BD")}</span>}{product.sale_price && (!product.sale_ends_at || new Date(product.sale_ends_at).getTime() > Date.now()) && <small style={{ display: "block", color: "#9b2c20", marginTop: 4 }}>Limited-time offer{product.sale_ends_at ? ` · ${Math.max(0, Math.floor((new Date(product.sale_ends_at).getTime() - currentTime) / 86400000))}d ${Math.max(0, Math.floor(((new Date(product.sale_ends_at).getTime() - currentTime) % 86400000) / 3600000))}h ${Math.max(0, Math.floor(((new Date(product.sale_ends_at).getTime() - currentTime) % 3600000) / 60000))}m left` : ""}</small>}
                  {(product.size_chart || product.fit_notes || product.fabric_details || product.care_instructions || product.model_info) && <details style={{ marginTop: 10, fontSize: 13, color: "#555" }}><summary style={{ cursor: "pointer", fontWeight: 700 }}>Size & Product Details</summary>{product.size_chart && <p><strong>Size guide:</strong> {product.size_chart}</p>}{product.fit_notes && <p><strong>Fit:</strong> {product.fit_notes}</p>}{product.fabric_details && <p><strong>Fabric:</strong> {product.fabric_details}</p>}{product.care_instructions && <p><strong>Care:</strong> {product.care_instructions}</p>}{product.model_info && <p><strong>Model info:</strong> {product.model_info}</p>}</details>}
                  {product.video_url && <a href={product.video_url} target="_blank" rel="noreferrer" style={{ display: "inline-block", marginTop: 8, color: "#755b2c" }}>▶ Watch product video</a>}
                  {products.filter((other) => other.id !== product.id && other.category === product.category).length > 0 && <details style={{ marginTop: 8, fontSize: 13 }}><summary style={{ cursor: "pointer" }}>You may also like</summary>{products.filter((other) => other.id !== product.id && other.category === product.category).slice(0, 3).map((other) => <p key={other.id} style={{ margin: "6px 0" }}>{other.name} — ৳{Number(other.price).toLocaleString("en-BD")}</p>)}</details>}

                  {product.colors?.length ? <div style={{ display: "flex", gap: 7, alignItems: "center", flexWrap: "wrap", marginTop: 8 }}><small>Colors:</small>{product.colors.map((color) => <span key={color} title={color} style={{ width: 18, height: 18, borderRadius: "50%", border: "1px solid #aaa", backgroundColor: color.toLowerCase(), display: "inline-block" }} />)}<small>{product.colors.join(", ")}</small></div> : null}
                  <div style={{ marginTop: 10, fontSize: 13, color: "#755b2c" }}>{(() => { const list = reviews.filter((r) => r.product_id === product.id); const avg = list.length ? (list.reduce((sum, r) => sum + r.rating, 0) / list.length).toFixed(1) : null; return avg ? `★ ${avg}/5 · ${list.length} review${list.length === 1 ? "" : "s"}` : "No reviews yet"; })()}</div>
                  <button type="button" onClick={() => { setReviewProduct(product); setReviewMessage(""); }} style={{ marginTop: 8, padding: "8px 10px", border: "1px solid #c9b98f", borderRadius: 5, background: "white", cursor: "pointer" }}>Write a Review</button>
                  <div style={{ display: "flex", gap: 8, marginTop: 14 }}><button type="button" onClick={() => addToCart(product.id)} style={{ ...actionButtonStyle, flex: 1 }}>Add to Cart</button><button type="button" aria-label="Add to wishlist" onClick={() => setWishlist((old) => old.includes(product.id) ? old.filter((id) => id !== product.id) : [...old, product.id])} style={{ ...actionButtonStyle, background: wishlist.includes(product.id) ? "#ead8ad" : "#f3f0e8", color: "#171717" }}>{wishlist.includes(product.id) ? "♥" : "♡"}</button></div><button type="button" onClick={() => { setSelectedProduct(product); setCheckoutCart(false); setOrderMessage(""); }} style={{ display: "block", width: "100%", textAlign: "center", marginTop: 9, background: "#171717", color: "white", padding: 11, border: 0, borderRadius: 5, cursor: "pointer" }}>Order Now</button>
                  <a href={`https://wa.me/88${phone.replace(/\D/g, "")}?text=${encodeURIComponent("Hello, I am interested in " + product.name)}`} target="_blank" rel="noreferrer" style={{ display: "block", textAlign: "center", marginTop: 9, background: "#eee", color: "#171717", padding: 10, borderRadius: 5, textDecoration: "none" }}>Ask on WhatsApp</a>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {zoomImage && <div onClick={() => setZoomImage(null)} role="dialog" aria-label="Product image zoom" style={{ position: "fixed", inset: 0, zIndex: 40, background: "#000e", display: "grid", placeItems: "center", padding: 18, cursor: "zoom-out" }}><button onClick={() => setZoomImage(null)} style={{ position: "absolute", top: 18, right: 18, fontSize: 26, background: "white", border: 0, borderRadius: 30, width: 42, height: 42 }}>×</button><img src={zoomImage} alt="Zoomed product" style={{ maxWidth: "100%", maxHeight: "90vh", objectFit: "contain" }} /></div>}
      {(showCart || showWishlist) && <div role="dialog" aria-modal="true" style={{ position: "fixed", inset: 0, zIndex: 30, background: "#0009", display: "flex", justifyContent: "flex-end" }}><section style={{ background: "white", color: "#171717", width: "min(420px, 94vw)", height: "100%", overflowY: "auto", padding: 22, boxSizing: "border-box" }}><button onClick={() => { setShowCart(false); setShowWishlist(false); }} style={{ float: "right", padding: 8 }}>Close ×</button><h2>{showCart ? "Your Shopping Cart" : "Your Wishlist"}</h2>{(showCart ? cart : wishlist).length === 0 ? <p>No items yet.</p> : (showCart ? cart : wishlist).map((id, index) => { const item = products.find((p) => p.id === id); return item ? <article key={id + index} style={{ borderBottom: "1px solid #ddd", padding: "12px 0" }}><strong>{item.name}</strong><p>৳{getCurrentPrice(item).toLocaleString("en-BD")}</p>{showCart && <button onClick={() => { setSelectedProduct(item); setCheckoutCart(false); setShowCart(false); setOrderMessage(""); }} style={actionButtonStyle}>Checkout this item</button>}<button onClick={() => showCart ? setCart((old) => old.filter((_, i) => i !== index)) : setWishlist((old) => old.filter((x) => x !== id))} style={{ marginLeft: 8, padding: 8 }}>Remove</button></article> : null; })}{showCart && cart.length > 0 && <button onClick={() => { const first = products.find((p) => p.id === cart[0]); if (first) { setSelectedProduct(first); setCheckoutCart(true); setShowCart(false); setOrderQuantity("1"); setOrderMessage(""); } }} style={{ ...actionButtonStyle, width: "100%", marginTop: 18 }}>Checkout all items ({cart.length})</button>}</section></div>}
      {reviewProduct && <div role="dialog" aria-modal="true" aria-label="Write a product review" style={{ position: "fixed", inset: 0, zIndex: 25, background: "#0009", display: "grid", placeItems: "center", padding: 16 }}><form onSubmit={submitReview} style={{ background: "white", color: "#191919", width: "100%", maxWidth: 440, borderRadius: 12, padding: 22, boxSizing: "border-box" }}><h2 style={{ marginTop: 0 }}>Review: {reviewProduct.name}</h2><label style={{ display: "grid", gap: 6, marginBottom: 12 }}>Your name<input required minLength={2} maxLength={80} value={reviewName} onChange={e => setReviewName(e.target.value)} style={formInputStyle} /></label><label style={{ display: "grid", gap: 6, marginBottom: 12 }}>Rating<select value={reviewRating} onChange={e => setReviewRating(e.target.value)} style={formInputStyle}><option value="5">5 - Excellent</option><option value="4">4 - Very good</option><option value="3">3 - Good</option><option value="2">2 - Fair</option><option value="1">1 - Poor</option></select></label><label style={{ display: "grid", gap: 6, marginBottom: 12 }}>Your review<textarea required minLength={5} maxLength={1000} rows={4} value={reviewText} onChange={e => setReviewText(e.target.value)} style={formInputStyle} /></label><p style={{ fontSize: 13, color: "#666" }}>Reviews are checked by the store before appearing publicly.</p>{reviewMessage && <p role="status">{reviewMessage}</p>}{!reviewMessage.startsWith("Thank you!") && <button disabled={submittingReview} type="submit" style={{ ...actionButtonStyle, width: "100%" }}>{submittingReview ? "Submitting..." : "Submit Review"}</button>}<button type="button" onClick={() => setReviewProduct(null)} style={{ ...actionButtonStyle, width: "100%", marginTop: 8, background: "#eee", color: "#171717" }}>Close</button></form></div>}
      {selectedProduct && <div role="dialog" aria-modal="true" aria-label="Place order" style={{ position: "fixed", inset: 0, zIndex: 20, background: "#0009", display: "grid", placeItems: "center", padding: 16 }}>
        <form onSubmit={submitOrder} style={{ background: "white", color: "#191919", width: "100%", maxWidth: 460, maxHeight: "90vh", overflowY: "auto", borderRadius: 12, padding: 22, boxSizing: "border-box" }}>
          <h2 style={{ marginTop: 0 }}>{checkoutCart ? "Checkout Your Cart" : "Place Your Order"}</h2>
          {checkoutCart ? <div>{Array.from(new Set(cart)).map((id) => { const item = products.find((p) => p.id === id); const qty = cart.filter((cartId) => cartId === id).length; return item ? <p key={id}><strong>{item.name}</strong> × {qty} — ৳{(getCurrentPrice(item) * qty).toLocaleString("en-BD")}</p> : null; })}</div> : <><p><strong>{selectedProduct.name}</strong></p><p>Price: ৳{getCurrentPrice(selectedProduct).toLocaleString("en-BD")}</p></>}
          <label style={{ display: "grid", gap: 6, marginBottom: 12 }}>Your name<input required maxLength={80} value={orderName} onChange={e => setOrderName(e.target.value)} style={formInputStyle} /></label>
          <label style={{ display: "grid", gap: 6, marginBottom: 12 }}>Phone number<input required type="tel" maxLength={20} value={orderPhone} onChange={e => setOrderPhone(e.target.value)} style={formInputStyle} placeholder="01XXXXXXXXX" /></label>
          <label style={{ display: "grid", gap: 6, marginBottom: 12 }}>Delivery address<textarea required maxLength={500} value={orderAddress} onChange={e => setOrderAddress(e.target.value)} style={formInputStyle} rows={3} /></label>
          {!checkoutCart && <label style={{ display: "grid", gap: 6, marginBottom: 12 }}>Quantity<input required type="number" min="1" max="20" value={orderQuantity} onChange={e => setOrderQuantity(e.target.value)} style={formInputStyle} /></label>
          <div style={{ display: "flex", gap: 8, marginBottom: 8 }}><input value={couponCode} onChange={e => { setCouponCode(e.target.value); setAppliedPromo(null); }} placeholder="Promo code (optional)" style={{ ...formInputStyle, flex: 1 }} /><button type="button" onClick={applyPromoCode} style={actionButtonStyle}>Apply</button></div>{couponMessage && <p role="status" style={{ fontSize: 13 }}>{couponMessage}</p>}{appliedPromo && <p style={{ fontSize: 13, color: "#176b45" }}>Applied: {appliedPromo.code} ({appliedPromo.discount_type === "percent" ? `${appliedPromo.discount_value}% off` : `৳${appliedPromo.discount_value} off`})</p>}

          <p style={{ fontSize: 13, color: "#666" }}>This is an order request, not a confirmed order. We will contact you to confirm availability and delivery charges. No online payment is collected on this website.</p>
          {orderMessage && <p role="status" style={{ fontSize: 14 }}>{orderMessage}</p>}
          {!orderMessage.startsWith("Your order request has been received") && <button disabled={submittingOrder} type="submit" style={{ width: "100%", padding: 13, border: 0, borderRadius: 6, background: "#171717", color: "white", cursor: "pointer" }}>{submittingOrder ? "Submitting..." : "Submit Order Request"}</button>}
          <button type="button" onClick={() => { setSelectedProduct(null); setCheckoutCart(false); }} style={{ width: "100%", padding: 12, marginTop: 8, border: "1px solid #ccc", borderRadius: 6, background: "white", cursor: "pointer" }}>Close</button>
        </form>
      </div>}
      <section style={{ background: "#fff", padding: "30px 5%", textAlign: "center" }}><h2>Track Your Order</h2><p>Enter your tracking code and the phone number used when ordering.</p><form onSubmit={trackOrder} style={{ display: "grid", gap: 8, maxWidth: 420, margin: "auto" }}><input required value={trackingCode} onChange={e => setTrackingCode(e.target.value)} placeholder="Tracking code" style={formInputStyle} /><input required type="tel" value={trackingPhone} onChange={e => setTrackingPhone(e.target.value)} placeholder="Order phone number" style={formInputStyle} /><button type="submit" style={actionButtonStyle}>Track Order</button></form>{trackingMessage && <p role="status">{trackingMessage}</p>}{trackingResult && <div style={{ margin: "16px auto", maxWidth: 420, padding: 14, background: "#f7f5f0", borderRadius: 8 }}><strong>{trackingResult.product_name}</strong><p>Quantity: {trackingResult.quantity}</p><p>Status: {trackingResult.status.toUpperCase()}</p><small>Placed: {new Date(trackingResult.created_at).toLocaleString()}</small></div>}</section>
      <section style={{ background: "#fff", padding: "30px 5%", textAlign: "center" }}><h2>Return Policy — Cash on Delivery</h2><p>If you receive your order and the product does not meet your expectations, you may refuse to accept the product at the time of delivery. In that case, you only need to pay the delivery charge; you do not have to pay for the product.</p><p>The product will be returned to SRV. OUTFITS through the delivery person. Please check the item before accepting it. Once an order is accepted, contact customer care for any later return or exchange request; approval and arrangements will be confirmed by our team.</p><p>Customer Care: {phone}</p></section>
      <section style={{ background: "#eee8d9", padding: "32px 5%", textAlign: "center" }}>
        <h2>Join Our Newsletter</h2>
        <p>Get updates about new arrivals and offers.</p>
        <form onSubmit={subscribeNewsletter} style={{ display: "flex", gap: 8, maxWidth: 440, margin: "auto", flexWrap: "wrap" }}>
          <input required type="email" value={newsletterEmail} onChange={e => setNewsletterEmail(e.target.value)} placeholder="Your email address" style={{ flex: "1 1 220px", padding: 12, border: "1px solid #c9b98f", borderRadius: 6 }} />
          <button type="submit" style={actionButtonStyle}>Subscribe</button>
        </form>
        {newsletterMessage && <p role="status">{newsletterMessage}</p>}
      </section>
      <a href={`https://wa.me/88${phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp" style={{ position: "fixed", right: 18, bottom: 18, zIndex: 10, background: "#176b45", color: "white", padding: "13px 17px", borderRadius: 30, textDecoration: "none", boxShadow: "0 4px 16px #0003", fontWeight: 700 }}>WhatsApp Chat</a>
      <footer style={{ background: "#171717", color: "#ddd", textAlign: "center", padding: "28px 15px", marginTop: 35 }}>
        <strong style={{ color: "#e4c47b", letterSpacing: 2 }}>{storeName}</strong>
        <p style={{ margin: "10px 0" }}>Customer Care: {phone}</p>
        <a href={`tel:${phone}`} style={{ color: "#e4c47b" }}>Call Us</a>
        {contactEmail && <p><a href={`mailto:${contactEmail}`} style={{ color: "#e4c47b" }}>{contactEmail}</a></p>}
        <p style={{ fontSize: 12, color: "#999", marginTop: 18 }}>© {new Date().getFullYear()} {storeName}. All rights reserved.</p>
        <a href="/admin" style={{ color: "#aaa", fontSize: 11 }}>Owner Login</a>
      </footer>
    </main>
  );
}

const formInputStyle = { width: "100%", padding: 11, border: "1px solid #ccc", borderRadius: 6, boxSizing: "border-box" as const, font: "inherit" };

const headerButtonStyle = { background: "transparent", border: "1px solid #d7b66e", color: "#fff", padding: "9px 12px", borderRadius: 6, cursor: "pointer" };
const actionButtonStyle = { background: "#171717", color: "white", border: 0, padding: "10px 12px", borderRadius: 6, cursor: "pointer" };
