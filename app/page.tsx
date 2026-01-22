"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";

export default function HomePage() {
  const router = useRouter();

  // STEP control: "email" -> "otp"
  const [step, setStep] = useState<"email" | "otp">("email");

  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<string>("");
  const [loading, setLoading] = useState(false);

  // OTP state (6 boxes)
  const [otp, setOtp] = useState<string[]>(["", "", "", "", "", ""]);
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);

  // Resend cooldown
  const [cooldown, setCooldown] = useState(0);

  const emailOk = useMemo(() => {
    const e = email.trim();
    return e.includes("@") && e.includes(".") && e.length >= 6;
  }, [email]);

  const otpJoined = useMemo(() => otp.join(""), [otp]);
  const otpOk = useMemo(
    () => otpJoined.length === 6 && /^\d{6}$/.test(otpJoined),
    [otpJoined]
  );

  // If already logged in, go straight to setup
  useEffect(() => {
    async function check() {
      const { data } = await supabase.auth.getSession();
      if (data.session) router.push("/setup");
    }
    check();
  }, [router]);

  // cooldown timer tick
  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setInterval(() => setCooldown((c) => c - 1), 1000);
    return () => clearInterval(id);
  }, [cooldown]);

  async function sendOtp() {
    setStatus("");

    const clean = email.trim();
    if (!emailOk) {
      setStatus("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      // IMPORTANT: do NOT set emailRedirectTo for OTP-in-app flow.
      const { error } = await supabase.auth.signInWithOtp({
        email: clean,
      });

      if (error) {
        setStatus(error.message);
        return;
      }

      setStep("otp");
      setStatus("We sent a 6-digit code to your email.");
      setCooldown(30);

      setOtp(["", "", "", "", "", ""]);
      setTimeout(() => inputsRef.current[0]?.focus(), 50);
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp() {
    setStatus("");

    const clean = email.trim();
    if (!emailOk) {
      setStatus("Email looks invalid. Go back and re-enter your email.");
      setStep("email");
      return;
    }
    if (!otpOk) {
      setStatus("Enter the full 6-digit code.");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        email: clean,
        token: otpJoined,
        type: "email",
      });

      if (error) {
        setStatus("Invalid code. Try again.");
        return;
      }

      router.push("/setup");
    } finally {
      setLoading(false);
    }
  }

  async function resendOtp() {
    if (cooldown > 0) return;
    setStatus("");
    setLoading(true);

    try {
      const clean = email.trim();
      const { error } = await supabase.auth.signInWithOtp({ email: clean });
      if (error) {
        setStatus(error.message);
        return;
      }
      setStatus("New code sent. Check your email.");
      setCooldown(30);
      setOtp(["", "", "", "", "", ""]);
      setTimeout(() => inputsRef.current[0]?.focus(), 50);
    } finally {
      setLoading(false);
    }
  }

  function setOtpDigit(index: number, value: string) {
    const digit = value.replace(/\D/g, "").slice(0, 1);

    const next = [...otp];
    next[index] = digit;
    setOtp(next);

    if (digit && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  }

  function handleOtpKeyDown(index: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace") {
      if (otp[index]) {
        const next = [...otp];
        next[index] = "";
        setOtp(next);
        return;
      }
      if (index > 0) {
        inputsRef.current[index - 1]?.focus();
        const next = [...otp];
        next[index - 1] = "";
        setOtp(next);
      }
    }

    if (e.key === "Enter") {
      if (step === "email") sendOtp();
      else verifyOtp();
    }
  }

  function handleOtpPaste(e: React.ClipboardEvent<HTMLInputElement>) {
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!text) return;

    e.preventDefault();
    const chars = text.split("");
    const next = ["", "", "", "", "", ""];
    for (let i = 0; i < 6; i++) next[i] = chars[i] ?? "";
    setOtp(next);

    const lastFilled = Math.min(chars.length, 6) - 1;
    setTimeout(() => inputsRef.current[Math.max(lastFilled, 0)]?.focus(), 30);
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

        {step === "email" && (
          <>
            <p style={{ textAlign: "center", opacity: 0.8, marginTop: 0 }}>
              Enter your email. We’ll send you a 6-digit sign-in code.
            </p>

            <label style={{ fontWeight: 800, display: "block", marginTop: 12 }}>
              Email
            </label>

            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              type="email"
              onKeyDown={(e) => handleOtpKeyDown(0, e as any)}
              style={{
                marginTop: 8,
                width: "100%",
                padding: 12,
                borderRadius: 12,
                border: "1px solid #ddd",
              }}
            />

            <button
              onClick={sendOtp}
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
              {loading ? "Sending..." : "Send code"}
            </button>
          </>
        )}

        {step === "otp" && (
          <>
            <p style={{ textAlign: "center", opacity: 0.8, marginTop: 0 }}>
              Enter the 6-digit code we sent to:
              <br />
              <b style={{ color: "#111827" }}>{email.trim()}</b>
            </p>

            <div style={{ marginTop: 14 }}>
              <label style={{ fontWeight: 800, display: "block" }}>Code</label>

              <div
                style={{
                  display: "flex",
                  gap: 8,
                  marginTop: 10,
                  justifyContent: "center",
                }}
              >
                {otp.map((d, i) => (
                  <input
                    key={i}
                    ref={(el) => {
                      inputsRef.current[i] = el;
                    }}
                    value={d}
                    onChange={(e) => setOtpDigit(i, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(i, e)}
                    onPaste={i === 0 ? handleOtpPaste : undefined}
                    inputMode="numeric"
                    type="text"
                    maxLength={1}
                    style={{
                      width: 46,
                      height: 52,
                      textAlign: "center",
                      fontSize: 20,
                      fontWeight: 900,
                      borderRadius: 12,
                      border: "1px solid #ddd",
                      outline: "none",
                    }}
                  />
                ))}
              </div>

              <button
                onClick={verifyOtp}
                disabled={loading || !otpOk}
                style={{
                  marginTop: 12,
                  width: "100%",
                  padding: "12px 14px",
                  borderRadius: 12,
                  border: "none",
                  cursor: loading || !otpOk ? "not-allowed" : "pointer",
                  fontWeight: 800,
                  background: "#111827",
                  color: "#fff",
                  opacity: loading || !otpOk ? 0.6 : 1,
                }}
              >
                {loading ? "Verifying..." : "Verify & sign in"}
              </button>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginTop: 12,
                  gap: 12,
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setStep("email");
                    setStatus("");
                    setOtp(["", "", "", "", "", ""]);
                  }}
                  style={{
                    padding: "10px 12px",
                    borderRadius: 12,
                    border: "1px solid #e5e7eb",
                    background: "#fff",
                    color: "#111827",
                    cursor: "pointer",
                    fontWeight: 800,
                    width: "48%",
                  }}
                >
                  Change email
                </button>

                <button
                  type="button"
                  onClick={resendOtp}
                  disabled={loading || cooldown > 0}
                  style={{
                    padding: "10px 12px",
                    borderRadius: 12,
                    border: "1px solid #e5e7eb",
                    background: "#fff",
                    color: "#111827",
                    cursor: loading || cooldown > 0 ? "not-allowed" : "pointer",
                    fontWeight: 800,
                    width: "48%",
                    opacity: loading || cooldown > 0 ? 0.6 : 1,
                  }}
                >
                  {cooldown > 0 ? `Resend (${cooldown}s)` : "Resend code"}
                </button>
              </div>
            </div>
          </>
        )}

        {status && (
          <p
            style={{
              marginTop: 12,
              color: status.toLowerCase().includes("sent") ? "green" : "#b00020",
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
