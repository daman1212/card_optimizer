"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

export default function AuthBar() {
  const router = useRouter();
  const pathname = usePathname();

  const [sessionEmail, setSessionEmail] = useState<string | null>(null);

  // Keep AuthBar updated when session changes (including after magic link)
  useEffect(() => {
    async function init() {
      const { data } = await supabase.auth.getSession();
      setSessionEmail(data.session?.user?.email ?? null);
    }

    init();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSessionEmail(session?.user?.email ?? null);

      // If user lands on "/" after magic link, push them to setup
      if (session && (pathname === "/" || pathname === "")) {
        router.push("/setup");
      }
    });

    return () => subscription.unsubscribe();
  }, [router, pathname]);

  async function signOut() {
    await supabase.auth.signOut();
    setSessionEmail(null);
    router.push("/");
  }

  return (
    <div
      style={{
        position: "sticky",
        top: 0,
        zIndex: 50,
        background: "#0f172a",
        color: "white",
        borderBottom: "1px solid rgba(255,255,255,0.08)",
      }}
    >
      <div
        style={{
          maxWidth: 1000,
          margin: "0 auto",
          padding: "10px 14px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        {/* Left spacer to help center the title */}
        <div style={{ width: 220 }} />

        {/* Center title */}
        <div style={{ flex: 1, textAlign: "center" }}>
          <Link
            href={sessionEmail ? "/setup" : "/"}
            style={{
              color: "white",
              fontWeight: 900,
              textDecoration: "none",
              letterSpacing: 0.2,
            }}
          >
            Card Optimizer
          </Link>
        </div>

        {/* Right side */}
        {!sessionEmail ? (
          // Signed out: keep bar clean (NO email input here)
          <div style={{ width: 220, textAlign: "right", fontSize: 12, opacity: 0.85 }}>
            Sign in on home page
          </div>
        ) : (
          <div style={{ display: "flex", gap: 12, alignItems: "center", justifyContent: "flex-end", width: 220 }}>
            <div style={{ display: "flex", gap: 10, fontSize: 13, opacity: 0.9 }}>
              <Link href="/setup" style={{ color: "white", textDecoration: "none" }}>
                Setup
              </Link>
              <Link href="/checkout" style={{ color: "white", textDecoration: "none" }}>
                Checkout
              </Link>
            </div>

            <button
              onClick={signOut}
              style={{
                padding: "8px 10px",
                borderRadius: 10,
                border: "1px solid rgba(255,255,255,0.2)",
                background: "transparent",
                color: "white",
                cursor: "pointer",
                fontWeight: 800,
              }}
            >
              Sign out
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
