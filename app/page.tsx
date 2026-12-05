"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";

type Product = {
  id: string;
  name: string;
  category: string;
  description: string | null;
  price: number;
  image_url: string | null;
  colors: string[] | null;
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

  useEffect(() => {
    async function loadStore() {
      const [{ data: productData }, { data: settings }] = await Promise.all([
        supabase.from("products").select("id,name,category,description,price,image_url,colors").eq("published", true).order("created_at", { ascending: false }),
        supabase.from("site_settings").select("key,value")
      ]);
      setProducts(productData || []);
      for (const item of settings || []) {
        if (item.key === "store_name" && item.value) setStoreName(item.value);
        if (item.key === "contact_phone" && item.value) setPhone(item.value);
        if (item.key === "contact_email" && item.value) setContactEmail(item.value);
      }
      setLoading(false);
    }
    loadStore();
  }, []);

  const categories = useMemo(() => ["All", ...Array.from(new Set(products.map((p) => p.category).filter(Boolean)))], [products]);
  const shown = products.filter((p) => (category === "All" || p.category === category) && (p.name.toLowerCase().includes(search.toLowerCase()) || (p.description || "").toLowerCase().includes(search.toLowerCase())));

  return (
    <main style={{ minHeight: "100vh", background: "#f7f5f0", color: "#191919", fontFamily: "Arial, sans-serif" }}>
      <header style={{ background: "#171717", color: "white", padding: "18px 5%", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        <a href="/" style={{ display: "flex", alignItems: "center", gap: 12, color: "white", textDecoration: "none" }}>
          <img src="https://raw.githubusercontent.com/nishandatta973-del/SRV-Outfits-/main/srv-outfits-logo.webp" alt="SRV Outfits" style={{ width: 54, height: 54, objectFit: "contain", borderRadius: 8 }} />
          <strong style={{ letterSpacing: 2, fontSize: 20 }}>{storeName}</strong>
        </a>
        <a href={`tel:${phone}`} style={{ color: "#e4c47b", textDecoration: "none", fontWeight: 700 }}>Call: {phone}</a>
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
                {product.image_url ? <img src={product.image_url} alt={product.name} style={{ width: "100%", height: 250, objectFit: "cover", background: "#eee" }} /> : <div style={{ height: 250, display: "grid", placeItems: "center", background: "#eee", color: "#777" }}>SRV. OUTFITS</div>}
                <div style={{ padding: 16 }}>
                  <small style={{ color: "#98783c" }}>{product.category}</small>
                  <h3 style={{ margin: "8px 0" }}>{product.name}</h3>
                  {product.description && <p style={{ color: "#666", fontSize: 14, lineHeight: 1.5 }}>{product.description}</p>}
                  <strong style={{ fontSize: 19 }}>৳{Number(product.price).toLocaleString("en-BD")}</strong>
                  {product.colors?.length ? <p style={{ color: "#666", fontSize: 13 }}>Colors: {product.colors.join(", ")}</p> : null}
                  <a href={`https://wa.me/88${phone.replace(/\D/g, "")}?text=${encodeURIComponent("Hello, I am interested in " + product.name)}`} target="_blank" rel="noreferrer" style={{ display: "block", textAlign: "center", marginTop: 14, background: "#171717", color: "white", padding: 11, borderRadius: 5, textDecoration: "none" }}>Order on WhatsApp</a>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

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
