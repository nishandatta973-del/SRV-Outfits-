
"use client";

import { useState } from "react";
import { createClient } from "@supabase/supabase-js";

export default function Login() {
  const [msg, setMsg] = useState("");

  async function login() {
    const u = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const k = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!u || !k) {
      setMsg("Owner login is not configured. Follow README setup first.");
      return;
    }

    const db = createClient(u, k);
    const { error } = await db.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: location.origin + "/admin" }
    });

    if (error) setMsg(error.message);
  }

  return (
    <main className="login">
      <a className="logo" href="/">
        <img src="/srv-outfits-logo.webp" alt="SRV. OUTFITS logo" />
      </a>
      <section>
        <small>RESTRICTED ACCESS</small>
        <h1>Owner sign in</h1>
        <p>Only authorized owner accounts can manage the store.</p>
        <button className="gold" onClick={login}>Continue with Google</button>
        {msg && <p>{msg}</p>}
        <a href="/">← Back to store</a>
      </section>
    </main>
  );
}
