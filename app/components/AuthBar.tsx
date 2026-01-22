"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

export default function AuthBar() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  async function signOut() {
    await supabase.auth.signOut();
    router.push("/");
  }

  return (
    <header
      style={{
        height: 56,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 16px",
        borderBottom: "1px solid #eee",
        background: "#fff",
      }}
    >
      <b>Card Optimizer</b>

      {user ? (
        <div style={{ display: "flex", gap: 12 }}>
          <Link href="/setup">Setup</Link>
          <Link href="/checkout">Checkout</Link>
          <button onClick={signOut} style={{ background: "none", color: "#111827" }}>
            Sign out
          </button>
        </div>
      ) : (
        <span style={{ fontSize: 14, color: "#6b7280" }}>Not signed in</span>
      )}
    </header>
  );
}
