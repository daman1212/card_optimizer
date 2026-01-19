"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";

export default function HomePage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const emailOk = useMemo(() => {
    const e = email.trim();
    // basic validation, not perfect, but stops garbage
    return e.includes("@") && e.includes(".") && e.length >= 6;
  }, [email]);

  // If already logged in, go straight to setup
  useEffect(() => {
    async function check() {
      const { data } = await supabase.auth.getSession();
      if (data.session) router.push("/setup");
    }
    check();
  }, [router]);

  async function signIn() {
    setStatus("");

    const clean = email.trim();
    if (!emailOk) {
      setStatus("Please enter a valid email address.");
      return;
    }

    setLoading(true);

    try {
      const origin = window.location.origin;

      const { error } = await supabase.auth.signInWithOtp({
        email: clean,
        options: {
          emailRedirectTo: `${origin}/setup`,
        },
      });

      if (error) {
        setStatus(error.message);
      } else {
        setStatus("Thank you! Check your email to log in.");
        setEmail(""); // clears input after sending
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      style={{
        minHeight: "calc(100vh - 56px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 460,
          background: "#fff",
          border: "1px solid #eee",
          borderRadius: 16,
          padding: 18,
        }}
      >
        <h1 style={{ marginTop: 0, marginBottom: 8, textAlign: "center" }}>
          Card Optimizer
        </h1>

        <p style={{ textAlign: "center", opacity: 0.8, marginTop: 0 }}>
          Please enter your email to get a secure sign-in link.
        </p>

        <label style={{ fontWeight: 800, display: "block", marginTop: 12 }}>
          Email
        </label>

        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          type="email"
          onKeyDown={(e) => {
            if (e.key === "Enter") signIn();
          }}
          style={{
            marginTop: 8,
            width: "100%",
            padding: 12,
            borderRadius: 12,
            border: "1px solid #ddd",
          }}
        />

        <button
          onClick={signIn}
          disabled={loading || !emailOk}
          style={{
            marginTop: 12,
            width: "100%",
            padding: "12px 14px",
            borderRadius: 12,
            border: "none",
            cursor: loading || !emailOk ? "not-allowed" : "pointer",
            fontWeight: 800,
            background: "#111827",
            color: "#fff",
            opacity: loading || !emailOk ? 0.6 : 1,
          }}
        >
          {loading ? "Sending..." : "Send login link"}
        </button>

        {status && (
          <p
            style={{
              marginTop: 12,
              color: status.includes("Thank you") ? "green" : "#b00020",
              textAlign: "center",
            }}
          >
            {status}
          </p>
        )}
      </div>
    </main>
  );
}
