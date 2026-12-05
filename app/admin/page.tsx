
"use client";

import { useState } from "react";

export default function Admin() {
  const [active, setActive] = useState("Dashboard");

  const menu = [
    "Dashboard",
    "Products",
    "Orders",
    "Customers",
    "Settings",
  ];

  return (
    <main style={{
      minHeight: "100vh",
      background: "#f5f5f5",
      color: "#222",
      fontFamily: "Arial, sans-serif",
      padding: "24px"
    }}>
      <header style={{
        background: "#171717",
        color: "white",
        padding: "35px 20px",
        borderRadius: "16px",
        textAlign: "center"
      }}>
        <h1 style={{
          fontSize: "32px",
          letterSpacing: "3px",
          margin: 0
        }}>
          SRV. OUTFITS
        </h1>
        <p style={{
          color: "#d6b56d",
          letterSpacing: "3px"
        }}>
          OWNER DASHBOARD
        </p>
        <small>Manage Your Fashion Store</small>
      </header>

      <nav style={{
        display: "flex",
        flexWrap: "wrap",
        gap: "10px",
        margin: "24px 0"
      }}>
        {menu.map((item) => (
          <button
            key={item}
            onClick={() => setActive(item)}
            style={{
              padding: "12px 18px",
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
        padding: "25px",
        borderRadius: "14px"
      }}>
        <h2>{active}</h2>
        {active === "Dashboard" ? (
          <p>Welcome to SRV. OUTFITS Owner Dashboard.</p>
        ) : (
          <p>{active} management section coming soon.</p>
        )}
      </section>
    </main>
  );
}
