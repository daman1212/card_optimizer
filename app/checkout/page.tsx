"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

type Store = {
  id: string;
  name: string;
  category: string;
  category_override?: string | null;
};

export default function CheckoutPage() {
  const router = useRouter();

  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");

  const [query, setQuery] = useState("");
  const [selectedStore, setSelectedStore] = useState<Store | null>(null);
  const [amount, setAmount] = useState("100");

  useEffect(() => {
    async function loadStores() {
      setLoading(true);
      setError("");

      const { data, error } = await supabase
        .from("stores")
        .select("id,name,category,category_override")
        .order("name");

      if (error) {
        setError(error.message);
        setStores([]);
      } else {
        setStores((data ?? []) as Store[]);
      }

      setLoading(false);
    }

    loadStores();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return stores.slice(0, 10);
    return stores.filter((s) => s.name.toLowerCase().includes(q)).slice(0, 10);
  }, [query, stores]);

  function pickStore(store: Store) {
    setSelectedStore(store);
    setQuery(store.name);
    setError("");
  }

  function handleSubmit() {
    setError("");

    if (!selectedStore?.id) return setError("Pick a store from the list.");
    const n = Number(amount);
    if (!amount || Number.isNaN(n) || n <= 0) return setError("Enter a valid amount.");

    router.push(`/result?store=${selectedStore.id}&amount=${n}`);
  }

  const shownCategory = selectedStore?.category_override || selectedStore?.category || "";

  return (
    <main>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
        <h1 style={{ marginTop: 0, marginBottom: 6 }}>Checkout</h1>
        <Link href="/setup" style={{ fontSize: 14 }}>
          Edit cards
        </Link>
      </div>

      <p style={{ opacity: 0.8, marginTop: 6 }}>
        Pick a store and amount. We’ll tell you the best card.
      </p>

      <div
        style={{
          background: "#fff",
          border: "1px solid #eee",
          borderRadius: 14,
          padding: 14,
          marginTop: 12,
        }}
      >
        <label style={{ fontWeight: 800, display: "block" }}>Store</label>

        <input
          placeholder={loading ? "Loading stores..." : "Type store name (e.g., Costco)"}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setSelectedStore(null);
          }}
          style={{
            padding: 12,
            width: "100%",
            marginTop: 8,
            borderRadius: 12,
            border: "1px solid #ddd",
          }}
        />

        {!loading && (
          <div
            style={{
              border: "1px solid #eee",
              marginTop: 10,
              borderRadius: 12,
              overflow: "hidden",
              maxHeight: 320,
              overflowY: "auto",
              background: "#fff",
            }}
          >
            {filtered.length === 0 ? (
              <div style={{ padding: 12, color: "#6b7280" }}>No matching stores.</div>
            ) : (
              filtered.map((s, idx) => (
                <button
                  type="button"
                  key={s.id}
                  onClick={() => pickStore(s)}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "#f3f4f6";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "#ffffff";
                  }}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    padding: 12,
                    border: "none",
                    background: "#ffffff",
                    transition: "background 0.15s ease",
                    borderTop: idx === 0 ? "none" : "1px solid #f2f2f2",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ fontWeight: 900, fontSize: 14, color: "#111827" }}>{s.name}</div>
                  <div style={{ fontSize: 12, color: "#6b7280", marginTop: 4 }}>
                    Category: {s.category_override || s.category}
                  </div>
                </button>
              ))
            )}
          </div>
        )}

        {selectedStore && (
          <div
            style={{
              marginTop: 12,
              padding: 12,
              borderRadius: 12,
              background: "#f8fafc",
              border: "1px solid #e6eef7",
              color: "#111827",
            }}
          >
            ✅ Selected: <b>{selectedStore.name}</b>{" "}
            <span style={{ color: "#6b7280" }}>({shownCategory})</span>
          </div>
        )}

        <div style={{ marginTop: 14 }}>
          <label style={{ fontWeight: 800, display: "block" }}>Amount ($)</label>
          <input
            inputMode="decimal"
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            style={{
              padding: 12,
              width: "100%",
              marginTop: 8,
              borderRadius: 12,
              border: "1px solid #ddd",
            }}
          />
        </div>

        {error && <p style={{ color: "#b00020", marginTop: 12 }}>{error}</p>}

        <button
          onClick={handleSubmit}
          style={{
            marginTop: 12,
            width: "100%",
            padding: "12px 14px",
            borderRadius: 12,
            border: "none",
            cursor: "pointer",
            fontWeight: 800,
            background: "#111827",
            color: "#fff",
          }}
        >
          Find best card
        </button>
      </div>
    </main>
  );
}
