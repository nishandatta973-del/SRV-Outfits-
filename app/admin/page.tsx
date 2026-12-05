
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type Customer = { id: string; email: string | null; role: string; created_at: string };

type Promo = { id: string; code: string; discount_type: "percent" | "fixed"; discount_value: number; starts_at: string; ends_at: string | null; active: boolean };

type Review = { id: string; product_id: string; reviewer_name: string; rating: number; review_text: string; is_approved: boolean; created_at: string };

type Order = { id: string; product_name: string; unit_price: number; quantity: number; customer_name: string; customer_phone: string; delivery_address: string; status: string; created_at: string; tracking_code?: string; discount_amount?: number; total_amount?: number };

type Product = {
  id: string;
  name: string;

  category: string;
  description: string;
  price: number;
  image_url: string | null;
  image_urls: string[];
  colors: string[];
  size_chart: string;
  fit_notes: string;
  fabric_details: string;
  care_instructions: string;
  model_info: string;
  video_url: string | null;
  sale_price: number | null;
  sale_ends_at: string | null;
  published: boolean;
};

export default function Admin() {
  const [active, setActive] = useState("Dashboard");
  const [user, setUser] = useState<any>(null);
  const [allowed, setAllowed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [promos, setPromos] = useState<Promo[]>([]);
  const [promoCode, setPromoCode] = useState("");
  const [promoType, setPromoType] = useState<"percent" | "fixed">("percent");
  const [promoValue, setPromoValue] = useState("");
  const [promoEndsAt, setPromoEndsAt] = useState("");
  const [storeName, setStoreName] = useState("SRV. OUTFITS");
  const [contactPhone, setContactPhone] = useState("01827668175");
  const [contactEmail, setContactEmail] = useState("");
  const [message, setMessage] = useState("");

  const [name, setName] = useState("");
  const [category, setCategory] = useState("Men's Outfits");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageUrls, setImageUrls] = useState("");
  const [productImageFiles, setProductImageFiles] = useState<File[]>([]);
  const [colors, setColors] = useState("");
  const [sizeChart, setSizeChart] = useState("");
  const [fitNotes, setFitNotes] = useState("");
  const [fabricDetails, setFabricDetails] = useState("");
  const [careInstructions, setCareInstructions] = useState("");
  const [modelInfo, setModelInfo] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [salePrice, setSalePrice] = useState("");
  const [saleEndsAt, setSaleEndsAt] = useState("");
  const [published, setPublished] = useState(true);

  async function loadProducts() {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setMessage(error.message);
      return;
    }

    setProducts(data || []);
  }

  async function loadCustomers() {
    const { data, error } = await supabase
      .from("profiles")
      .select("id,email,role,created_at")
      .order("created_at", { ascending: false });
    if (error) {
      setMessage("Could not load customers: " + error.message);
      return;
    }
    setCustomers(data || []);
  }

  async function loadPromos() {
    const { data, error } = await supabase.from("promo_codes").select("*").order("created_at", { ascending: false });
    if (error) { setMessage("Could not load promo codes: " + error.message); return; }
    setPromos(data || []);
  }

  async function addPromo(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = Number(promoValue);
    if (!Number.isFinite(value) || value <= 0 || (promoType === "percent" && value > 90)) { setMessage("Enter a valid discount value. Percentage must be 1–90."); return; }
    const { error } = await supabase.from("promo_codes").insert({ code: promoCode.trim().toUpperCase(), discount_type: promoType, discount_value: value, ends_at: promoEndsAt ? new Date(promoEndsAt).toISOString() : null, active: true });
    if (error) { setMessage("Could not create promo code: " + error.message); return; }
    setMessage("Promo code created."); setPromoCode(""); setPromoValue(""); setPromoEndsAt(""); await loadPromos();
  }

  async function togglePromo(promo: Promo) {
    const { error } = await supabase.from("promo_codes").update({ active: !promo.active }).eq("id", promo.id);
    if (error) { setMessage("Could not update promo code: " + error.message); return; }
    await loadPromos();
  }

  async function loadReviews() {
    const { data, error } = await supabase.from("customer_reviews").select("*").order("created_at", { ascending: false });
    if (error) { setMessage("Could not load reviews: " + error.message); return; }
    setReviews(data || []);
  }

  async function moderateReview(reviewId: string, isApproved: boolean) {
    const { error } = await supabase.from("customer_reviews").update({ is_approved: isApproved }).eq("id", reviewId);
    if (error) { setMessage("Could not update review: " + error.message); return; }
    setMessage(isApproved ? "Review approved and visible on the store." : "Review hidden from the store.");
    await loadReviews();
  }

  async function deleteReview(reviewId: string) {
    if (!confirm("Delete this customer review?")) return;
    const { error } = await supabase.from("customer_reviews").delete().eq("id", reviewId);
    if (error) { setMessage("Could not delete review: " + error.message); return; }
    setMessage("Review deleted.");
    await loadReviews();
  }

  async function loadOrders() {
    const { data, error } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
    if (error) { setMessage("Could not load orders. Run the orders SQL setup first: " + error.message); return; }
    setOrders(data || []);
  }

  async function updateOrderStatus(orderId: string, status: string) {
    const { error } = await supabase.from("orders").update({ status }).eq("id", orderId);
    if (error) { setMessage("Could not update order: " + error.message); return; }
    setMessage("Order status updated.");
    await loadOrders();
  }

  async function loadSettings() {
    const { data, error } = await supabase.from("site_settings").select("key,value");
    if (error) {
      setMessage("Could not load settings: " + error.message);
      return;
    }
    for (const item of data || []) {
      if (item.key === "store_name") setStoreName(item.value);
      if (item.key === "contact_phone") setContactPhone(item.value);
      if (item.key === "contact_email") setContactEmail(item.value);
    }
  }

  async function saveSettings(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("Saving settings...");
    const { error } = await supabase.from("site_settings").upsert([
      { key: "store_name", value: storeName.trim(), updated_at: new Date().toISOString() },
      { key: "contact_phone", value: contactPhone.trim(), updated_at: new Date().toISOString() },
      { key: "contact_email", value: contactEmail.trim(), updated_at: new Date().toISOString() }
    ], { onConflict: "key" });
    setMessage(error ? "Error: " + error.message : "Store settings saved successfully!");
  }

  async function checkUser(currentUser: any) {
    setUser(currentUser);

    if (!currentUser) {
      setAllowed(false);
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", currentUser.id)
      .single();

    if (!error && data && ["owner", "admin"].includes(data.role)) {
      setAllowed(true);
      await Promise.all([loadProducts(), loadCustomers(), loadSettings(), loadOrders(), loadReviews(), loadPromos()]);
    } else {
      setAllowed(false);
    }

    setLoading(false);
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      checkUser(data.session?.user || null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        checkUser(session?.user || null);
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  async function addProduct(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("Adding product...");
    if (salePrice && (Number(salePrice) <= 0 || Number(salePrice) >= Number(price))) {
      setMessage("Sale price must be greater than 0 and lower than the regular price.");
      return;
    }

    const uploadedImageUrls: string[] = [];
    for (const [index, file] of productImageFiles.entries()) {
      if (!file.type.startsWith("image/") || file.size > 8 * 1024 * 1024) {
        setMessage("Please choose image files under 8 MB each.");
        return;
      }
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
      const path = "products/" + Date.now() + "-" + index + "-" + safeName;
      const { error: uploadError } = await supabase.storage.from("store-assets").upload(path, file, { cacheControl: "3600", upsert: false });
      if (uploadError) { setMessage("Image upload failed: " + uploadError.message); return; }
      const { data: publicImage } = supabase.storage.from("store-assets").getPublicUrl(path);
      uploadedImageUrls.push(publicImage.publicUrl);
    }
    const manualImageUrls = imageUrls.split(",").map((url) => url.trim()).filter(Boolean);
    const allImageUrls = [...uploadedImageUrls, ...manualImageUrls];
    const { error } = await supabase.from("products").insert({
      name,
      category,
      description,
      price: Number(price),
      image_url: uploadedImageUrls[0] || imageUrl || manualImageUrls[0] || null,
      image_urls: allImageUrls,
      colors: colors.split(",").map((c) => c.trim()).filter(Boolean),
      size_chart: sizeChart.trim(), fit_notes: fitNotes.trim(), fabric_details: fabricDetails.trim(), care_instructions: careInstructions.trim(), model_info: modelInfo.trim(), video_url: videoUrl.trim() || null, sale_price: salePrice ? Number(salePrice) : null, sale_ends_at: saleEndsAt ? new Date(saleEndsAt).toISOString() : null,
      published,
    });

    if (error) {
      setMessage("Error: " + error.message);
      return;
    }

    setMessage("Product added successfully!");

    setName("");
    setDescription("");
    setPrice("");
    setImageUrl("");
    setImageUrls("");
    setProductImageFiles([]);
    setColors(""); setSizeChart(""); setFitNotes(""); setFabricDetails(""); setCareInstructions(""); setModelInfo(""); setVideoUrl(""); setSalePrice(""); setSaleEndsAt("");
    setPublished(true);

    await loadProducts();
  }

  async function togglePublished(product: Product) {
    const { error } = await supabase.from("products").update({ published: !product.published }).eq("id", product.id);
    if (error) { setMessage("Could not update product: " + error.message); return; }
    setMessage(product.published ? "Product hidden from the storefront." : "Product published on the storefront.");
    await loadProducts();
  }

  async function deleteProduct(id: string) {
    if (!confirm("Are you sure you want to delete this product?")) return;

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", id);

    if (error) {
      setMessage(error.message);
      return;
    }

    setMessage("Product deleted!");
    await loadProducts();
  }

  if (loading) {
    return <main style={{ padding: 30 }}>Loading...</main>;
  }

  if (!user) {
    return (
      <main style={{ padding: 30 }}>
        <h2>Please sign in first</h2>
        <a href="/">Go to Login</a>
      </main>
    );
  }

  if (!allowed) {
    return (
      <main style={{ padding: 30 }}>
        <h2>Access denied</h2>
        <p>Owner account is not authorized.</p>
      </main>
    );
  }

  const menu = ["Dashboard", "Products", "Orders", "Reviews", "Promotions", "Customers", "Settings"];

  return (
    <main style={{
      minHeight: "100vh",
      background: "#f5f5f5",
      color: "#222",
      fontFamily: "Arial, sans-serif",
      padding: "20px"
    }}>
      <header style={{
        background: "#171717",
        color: "white",
        padding: "30px 15px",
        borderRadius: "14px",
        textAlign: "center"
      }}>
        <h1 style={{ fontSize: "30px", letterSpacing: "3px", margin: 0 }}>
          SRV. OUTFITS
        </h1>
        <p style={{ color: "#d6b56d", letterSpacing: "3px" }}>
          OWNER DASHBOARD
        </p>
        <small>Manage Your Fashion Store</small>
      </header>

      <nav style={{
        display: "flex",
        flexWrap: "wrap",
        gap: "10px",
        margin: "22px 0"
      }}>
        {menu.map((item) => (
          <button
            key={item}
            onClick={() => {
              setActive(item);
              setMessage("");
            }}
            style={{
              padding: "12px 16px",
              border: "none",
              borderRadius: "8px",
              background: active === item ? "#171717" : "white",
              color: active === item ? "white" : "#222",
              cursor: "pointer"
            }}
          >
            {item}
          </button>
        ))}
      </nav>

      <section style={{
        background: "white",
        padding: "22px",
        borderRadius: "14px"
      }}>
        {active === "Dashboard" && (
          <>
            <h2>Welcome to SRV. OUTFITS</h2>
            <p>Your owner dashboard is ready.</p>
            <p>Total Products: {products.length}</p>
            <p>Published Products: {products.filter((product) => product.published).length}</p>
            <p>Hidden Products: {products.filter((product) => !product.published).length}</p>
            <p>Registered Accounts: {customers.length}</p>
            <button onClick={() => Promise.all([loadProducts(), loadCustomers(), loadSettings(), loadOrders()])} style={buttonStyle}>Refresh Dashboard</button>
          </>
        )}

        {active === "Products" && (
          <>
            <h2>Product Management</h2>

            <form onSubmit={addProduct} style={{
              display: "grid",
              gap: "12px",
              maxWidth: "500px"
            }}>
              <input
                required
                placeholder="Product Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={inputStyle}
              />

              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                style={inputStyle}
              >
                <option>Men's Outfits</option>
                <option>Women's Outfits</option>
              </select>

              <textarea
                placeholder="Product Description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                style={inputStyle}
              />

              <input
                required
                type="number"
                min="0"
                step="0.01"
                placeholder="Price"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                style={inputStyle}
              />

              <label style={{ display: "grid", gap: 6 }}>Upload product photos (select multiple images)
                <input type="file" accept="image/*" multiple onChange={(e) => setProductImageFiles(Array.from(e.target.files || []))} style={inputStyle} />
                <small>{productImageFiles.length} image(s) selected · Maximum 8 MB per image</small>
              </label>
              <input
                placeholder="Or paste main image URL (optional)"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                style={inputStyle}
              />

              <textarea placeholder="Extra image URLs (comma-separated, optional)" value={imageUrls} onChange={e => setImageUrls(e.target.value)} style={inputStyle} />
              <textarea placeholder="Exact size chart in cm or inches. Example: M — Chest 102 cm, Length 70 cm, Sleeve 60 cm. Measure the actual garment; do not guess." value={sizeChart} onChange={e => setSizeChart(e.target.value)} style={inputStyle} />
              <small style={{ color: "#666" }}>Add real measurements for each available size (S/M/L/XL), state cm or inches, and say whether chest is measured around the body or flat across the garment.</small>
              <input placeholder="Fit notes" value={fitNotes} onChange={e => setFitNotes(e.target.value)} style={inputStyle} />
              <input placeholder="Fabric details" value={fabricDetails} onChange={e => setFabricDetails(e.target.value)} style={inputStyle} />
              <textarea placeholder="Wash / care instructions" value={careInstructions} onChange={e => setCareInstructions(e.target.value)} style={inputStyle} />
              <input placeholder="Model height and worn size (optional)" value={modelInfo} onChange={e => setModelInfo(e.target.value)} style={inputStyle} />
              <input type="url" placeholder="Product video URL (optional)" value={videoUrl} onChange={e => setVideoUrl(e.target.value)} style={inputStyle} />
              <input type="number" min="0" step="0.01" placeholder="Sale price (optional)" value={salePrice} onChange={e => setSalePrice(e.target.value)} style={inputStyle} />
              <label>Sale end date/time (optional)<input type="datetime-local" value={saleEndsAt} onChange={e => setSaleEndsAt(e.target.value)} style={inputStyle} /></label>
              <input
                placeholder="Colors (e.g. Black, White)"
                value={colors}
                onChange={(e) => setColors(e.target.value)}
                style={inputStyle}
              />

              <label>
                <input
                  type="checkbox"
                  checked={published}
                  onChange={(e) => setPublished(e.target.checked)}
                />
                {" "}Publish product
              </label>

              <button type="submit" style={buttonStyle}>
                Add Product
              </button>
            </form>

            {message && <p>{message}</p>}

            <h3>All Products ({products.length})</h3>

            {products.map((product) => (
              <div key={product.id} style={{
                border: "1px solid #ddd",
                padding: "14px",
                borderRadius: "10px",
                marginBottom: "12px"
              }}>
                <strong>{product.name}</strong>
                <p>Category: {product.category}</p>
                <p>Price: ৳{product.price}</p>
                <p>Status: {product.published ? "Published" : "Hidden"}</p>
                <button onClick={() => togglePublished(product)} style={{ ...buttonStyle, background: product.published ? "#8a5a16" : "#176b45", marginTop: "8px" }}>{product.published ? "Hide from Store" : "Publish on Store"}</button>

                {product.image_url && (
                  <img
                    src={product.image_url}
                    alt={product.name}
                    style={{ width: "100px", borderRadius: "8px" }}
                  />
                )}

                <br />

                <button
                  onClick={() => deleteProduct(product.id)}
                  style={{
                    ...buttonStyle,
                    background: "#b42318",
                    marginTop: "10px"
                  }}
                >
                  Delete
                </button>
              </div>
            ))}
          </>
        )}

        {active === "Reviews" && (
          <>
            <h2>Customer Reviews</h2>
            <p>Total reviews: {reviews.length} · Waiting for approval: {reviews.filter((r) => !r.is_approved).length}</p>
            <button onClick={loadReviews} style={buttonStyle}>Refresh Reviews</button>
            {message && <p>{message}</p>}
            {reviews.length === 0 ? <p>No customer reviews submitted yet.</p> : <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
              {reviews.map((review) => {
                const product = products.find((p) => p.id === review.product_id);
                return <article key={review.id} style={{ border: "1px solid #ddd", borderRadius: 10, padding: 14 }}>
                  <strong>{product?.name || "Product"}</strong>
                  <p>Customer: {review.reviewer_name}</p>
                  <p>Rating: {"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)} ({review.rating}/5)</p>
                  <p style={{ whiteSpace: "pre-wrap" }}>{review.review_text}</p>
                  <small>{new Date(review.created_at).toLocaleString()} · {review.is_approved ? "Approved" : "Pending approval"}</small>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                    <button onClick={() => moderateReview(review.id, !review.is_approved)} style={{ ...buttonStyle, background: review.is_approved ? "#8a5a16" : "#176b45" }}>{review.is_approved ? "Hide Review" : "Approve Review"}</button>
                    <button onClick={() => deleteReview(review.id)} style={{ ...buttonStyle, background: "#b42318" }}>Delete</button>
                  </div>
                </article>;
              })}
            </div>}
          </>
        )}

        {active === "Promotions" && (
          <>
            <h2>Promo Codes & Offers</h2>
            <form onSubmit={addPromo} style={{ display: "grid", gap: 10, maxWidth: 460 }}>
              <input required minLength={3} maxLength={30} placeholder="Promo code (e.g. WELCOME10)" value={promoCode} onChange={e => setPromoCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))} style={inputStyle} />
              <select value={promoType} onChange={e => setPromoType(e.target.value as "percent" | "fixed")} style={inputStyle}><option value="percent">Percentage discount</option><option value="fixed">Fixed amount (৳)</option></select>
              <input required type="number" min="1" max={promoType === "percent" ? "90" : undefined} step="0.01" placeholder={promoType === "percent" ? "Discount percent" : "Discount amount in BDT"} value={promoValue} onChange={e => setPromoValue(e.target.value)} style={inputStyle} />
              <label>Expiry (optional)<input type="datetime-local" value={promoEndsAt} onChange={e => setPromoEndsAt(e.target.value)} style={inputStyle} /></label>
              <button type="submit" style={buttonStyle}>Create Promo Code</button>
            </form>
            {message && <p>{message}</p>}
            <h3>Existing codes</h3>
            {promos.length === 0 ? <p>No promo codes yet.</p> : promos.map(promo => <article key={promo.id} style={{ border: "1px solid #ddd", borderRadius: 8, padding: 12, marginBottom: 10 }}><strong>{promo.code}</strong><p>{promo.discount_type === "percent" ? `${promo.discount_value}% off` : `৳${promo.discount_value} off`} · {promo.active ? "Active" : "Disabled"}</p><p>Expires: {promo.ends_at ? new Date(promo.ends_at).toLocaleString() : "No expiry"}</p><button onClick={() => togglePromo(promo)} style={buttonStyle}>{promo.active ? "Disable" : "Enable"}</button></article>)}
          </>
        )}

        {active === "Customers" && (
          <>
            <h2>Customer Management</h2>
            <p>Registered accounts: {customers.length}</p>
            {message && <p>{message}</p>}
            {customers.length === 0 ? <p>No registered customers found yet.</p> : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                  <thead><tr><th style={cellStyle}>Email</th><th style={cellStyle}>Role</th><th style={cellStyle}>Joined</th></tr></thead>
                  <tbody>{customers.map((customer) => (
                    <tr key={customer.id}>
                      <td style={cellStyle}>{customer.email || "No email"}</td>
                      <td style={cellStyle}>{customer.role}</td>
                      <td style={cellStyle}>{new Date(customer.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </>
        )}

        {active === "Orders" && (
          <>
            <h2>Order Management</h2>
            <p>Total order requests: {orders.length}</p>
            <button onClick={loadOrders} style={buttonStyle}>Refresh Orders</button>
            {message && <p>{message}</p>}
            {orders.length === 0 ? <p>No order requests yet.</p> : (
              <div style={{ display: "grid", gap: 14, marginTop: 16 }}>
                {orders.map((order) => (
                  <article key={order.id} style={{ border: "1px solid #ddd", borderRadius: 10, padding: 14 }}>
                    <strong>{order.product_name}</strong>
                    <p>Order date: {new Date(order.created_at).toLocaleString()}</p>
                    <p>Customer: {order.customer_name}</p>
                    <p>Phone: <a href={"tel:" + order.customer_phone}>{order.customer_phone}</a></p>
                    <p>Address: {order.delivery_address}</p>
                    <p>Quantity: {order.quantity}</p>
                    <p>Tracking code: <strong>{order.tracking_code || "Not generated"}</strong></p><p>Subtotal: ৳{(Number(order.unit_price) * order.quantity).toLocaleString("en-BD")}</p>{Number(order.discount_amount || 0) > 0 && <p>Discount: −৳{Number(order.discount_amount).toLocaleString("en-BD")}</p>}<p><strong>Total: ৳{Number(order.total_amount ?? (Number(order.unit_price) * order.quantity)).toLocaleString("en-BD")}</strong></p>
                    <label style={{ display: "grid", gap: 6, maxWidth: 260 }}>Order status
                      <select value={order.status} onChange={(e) => updateOrderStatus(order.id, e.target.value)} style={inputStyle}>
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="processing">Processing</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </label>
                  </article>
                ))}
              </div>
            )}
          </>
        )}

        {active === "Settings" && (
          <>
            <h2>Store Settings</h2>
            <form onSubmit={saveSettings} style={{ display: "grid", gap: "12px", maxWidth: "500px" }}>
              <label>Store Name
                <input required value={storeName} onChange={(e) => setStoreName(e.target.value)} style={inputStyle} />
              </label>
              <label>Customer Care Phone
                <input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} style={inputStyle} />
              </label>
              <label>Customer Care Email
                <input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} style={inputStyle} placeholder="support@example.com" />
              </label>
              <button type="submit" style={buttonStyle}>Save Settings</button>
            </form>
            {message && <p>{message}</p>}
          </>
        )}
      </section>
    </main>
  );
}

const cellStyle = { padding: "10px", borderBottom: "1px solid #ddd", wordBreak: "break-word" as const };

const inputStyle = {
  padding: "12px",
  border: "1px solid #ccc",
  borderRadius: "7px",
  width: "100%",
  boxSizing: "border-box" as const,
};

const buttonStyle = {
  padding: "12px 18px",
  background: "#171717",
  color: "white",
  border: "none",
  borderRadius: "7px",
  cursor: "pointer",
};