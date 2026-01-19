"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";

type Store = {
  id: string;
  name: string;
  category: string;
  category_override: string | null;
  accepts_visa: boolean;
  accepts_mastercard: boolean;
  accepts_amex: boolean;
  network_rule: string | null;
};

type Card = {
  id: string;
  name: string;
  network: "visa" | "mastercard" | "amex";
  rate_grocery: number;
  rate_dining: number;
  rate_gas: number;
  rate_travel: number;
  rate_drugstore: number;
  rate_transit: number;
  rate_other: number;
  reward_type: "points" | "cashback";
  point_value: number | null;
};

function getRateForCategory(card: Card, category: string): number {
  const categoryMap: Record<string, number | null | undefined> = {
    grocery: card.rate_grocery,
    dining: card.rate_dining,
    gas: card.rate_gas,
    travel: card.rate_travel,
    drugstore: card.rate_drugstore,
    transit: card.rate_transit,
    other: card.rate_other,
  };
  return categoryMap[category] ?? card.rate_other ?? 0;
}

function rejectionReason(store: Store, card: Card): string | null {
  // Store acceptance flags
  if (card.network === "amex" && store.accepts_amex === false)
    return "Store does not accept Amex";
  if (card.network === "visa" && store.accepts_visa === false)
    return "Store does not accept Visa";
  if (card.network === "mastercard" && store.accepts_mastercard === false)
    return "Store does not accept Mastercard";

  // Special rules
  if (store.network_rule === "mastercard_only" && card.network !== "mastercard")
    return "Store is Mastercard-only";
  if (store.network_rule === "visa_only" && card.network !== "visa")
    return "Store is Visa-only";
  if (store.network_rule === "amex_only" && card.network !== "amex")
    return "Store is Amex-only";

  return null;
}

function formatMoney(n: number) {
  return n.toLocaleString(undefined, { style: "currency", currency: "CAD" });
}

function formatRateText(rate: number, rewardType: Card["reward_type"]) {
  if (rewardType === "cashback") return `${(rate * 100).toFixed(1)}% cashback`;
  return `${rate}x points`;
}

export default function ResultClient() {
  const params = useSearchParams();
  const storeId = params.get("store") || "";
  const amount = params.get("amount") || "";

  const [store, setStore] = useState<Store | null>(null);
  const [cards, setCards] = useState<Card[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  const [showRejected, setShowRejected] = useState(false);

  const amountNumber = useMemo(() => Number(amount), [amount]);

  // Guard invalid amount
  if (Number.isNaN(amountNumber) || amountNumber <= 0) {
    return (
      <main>
        <h1 style={{ marginTop: 0 }}>Result</h1>
        <div
          style={{
            background: "#fff",
            border: "1px solid #eee",
            borderRadius: 14,
            padding: 14,
            marginTop: 12,
          }}
        >
          <p style={{ marginTop: 0 }}>Invalid amount.</p>
          <Link href="/checkout">Go back to Checkout</Link>
        </div>
      </main>
    );
  }

  // Load user
  useEffect(() => {
    async function loadUser() {
      const { data, error } = await supabase.auth.getUser();
      if (error) {
        setError(error.message);
        return;
      }
      setUserId(data.user?.id ?? null);
    }
    loadUser();
  }, []);

  // Load store
  useEffect(() => {
    async function loadStore() {
      if (!storeId) return;

      const { data, error } = await supabase
        .from("stores")
        .select(
          "id,name,category,category_override,accepts_visa,accepts_mastercard,accepts_amex,network_rule"
        )
        .eq("id", storeId)
        .single();

      if (error) {
        setError(error.message);
        return;
      }

      setStore(data);
    }

    loadStore();
  }, [storeId]);

  // Load user's selected cards
  useEffect(() => {
    async function loadUserCards() {
      if (!userId) {
        setCards([]);
        return;
      }

      const { data, error } = await supabase
        .from("user_cards")
        .select(
          "card_id, cards(id,name,network,reward_type,point_value,rate_grocery,rate_dining,rate_gas,rate_travel,rate_drugstore,rate_transit,rate_other)"
        );

      if (error) {
        setError(error.message);
        return;
      }

      const cardRows = (data ?? [])
        .map((row: any) => row.cards)
        .filter(Boolean) as Card[];

      setCards(cardRows);
    }

    loadUserCards();
  }, [userId]);

  const { ranked, rejected, effectiveCategory } = useMemo(() => {
    if (!store) {
      return {
        ranked: [] as Array<{ card: Card; rate: number; value: number; reason: string }>,
        rejected: [] as Array<{ card: Card; reason: string }>,
        effectiveCategory: "",
      };
    }

    const effective = store.category_override || store.category;

    const rejectedList: Array<{ card: Card; reason: string }> = [];
    const acceptedCards: Card[] = [];

    for (const c of cards) {
      const reason = rejectionReason(store, c);
      if (reason) rejectedList.push({ card: c, reason });
      else acceptedCards.push(c);
    }

    const scored = acceptedCards.map((c) => {
      const rate = getRateForCategory(c, effective);

      let valueDollars = 0;
      if (c.reward_type === "cashback") {
        valueDollars = amountNumber * rate;
      } else {
        const points = amountNumber * rate;
        const pointValue = c.point_value ?? 0; // keep it honest
        valueDollars = points * pointValue;
      }

      const rateText = formatRateText(rate, c.reward_type);
      const reasonText = `${rateText} on ${effective}`;

      return { card: c, rate, value: valueDollars, reason: reasonText };
    });

    scored.sort((a, b) => b.value - a.value);

    return {
      ranked: scored.slice(0, 3),
      rejected: rejectedList,
      effectiveCategory: effective,
    };
  }, [store, cards, amountNumber]);

  const best = ranked[0] ?? null;

  return (
    <main>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
        <h1 style={{ marginTop: 0, marginBottom: 6 }}>Result</h1>
        <Link href="/checkout" style={{ fontSize: 14 }}>
          Change store
        </Link>
      </div>

      {error && (
        <div
          style={{
            background: "#fff",
            border: "1px solid #f0c3c3",
            borderRadius: 14,
            padding: 12,
            color: "#b00020",
            marginBottom: 12,
          }}
        >
          Error: {error}
        </div>
      )}

      {!storeId && (
        <div
          style={{
            background: "#fff",
            border: "1px solid #eee",
            borderRadius: 14,
            padding: 14,
            marginTop: 12,
          }}
        >
          <p style={{ marginTop: 0 }}>No store selected.</p>
          <Link href="/checkout">Go to Checkout</Link>
        </div>
      )}

      {store && (
        <>
          {/* Summary card */}
          <div
            style={{
              background: "#fff",
              border: "1px solid #eee",
              borderRadius: 14,
              padding: 14,
              marginTop: 12,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
              <div>
                <div style={{ fontSize: 12, color: "#6b7280" }}>Store</div>
                <div style={{ fontWeight: 800, fontSize: 16 }}>{store.name}</div>
                <div style={{ fontSize: 12, color: "#6b7280" }}>
                  Category: {effectiveCategory}
                </div>
              </div>

              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 12, color: "#6b7280" }}>Amount</div>
                <div style={{ fontWeight: 800, fontSize: 16 }}>{formatMoney(amountNumber)}</div>
              </div>
            </div>
          </div>

          {/* Auth / setup guards */}
          {!userId && (
            <div
              style={{
                background: "#fff",
                border: "1px solid #eee",
                borderRadius: 14,
                padding: 14,
                marginTop: 12,
              }}
            >
              <b>Sign in required.</b>
              <p style={{ marginTop: 6 }}>
                Please sign in, then select your cards in <Link href="/setup">Setup</Link>.
              </p>
            </div>
          )}

          {userId && cards.length === 0 && (
            <div
              style={{
                background: "#fff",
                border: "1px solid #eee",
                borderRadius: 14,
                padding: 14,
                marginTop: 12,
              }}
            >
              <b>No cards selected.</b>
              <p style={{ marginTop: 6 }}>
                Go to <Link href="/setup">Setup</Link> and select your cards.
              </p>
            </div>
          )}

          {/* Best pick */}
          {userId && cards.length > 0 && best && (
            <div
              style={{
                background: "#111827",
                color: "white",
                borderRadius: 16,
                padding: 16,
                marginTop: 12,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                <div>
                  <div style={{ fontSize: 12, opacity: 0.8 }}>Best pick</div>
                  <div style={{ fontSize: 18, fontWeight: 900, marginTop: 4 }}>
                    {best.card.name}
                  </div>
                  <div style={{ fontSize: 13, opacity: 0.85, marginTop: 6 }}>
                    {best.reason} • Network: {best.card.network.toUpperCase()}
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 12, opacity: 0.8 }}>Estimated value</div>
                  <div style={{ fontSize: 20, fontWeight: 900, marginTop: 4 }}>
                    {formatMoney(best.value)}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Top 3 list */}
          {userId && cards.length > 0 && ranked.length === 0 && (
            <div
              style={{
                background: "#fff",
                border: "1px solid #eee",
                borderRadius: 14,
                padding: 14,
                marginTop: 12,
              }}
            >
              No selected cards are accepted at this store.
            </div>
          )}

          {userId && ranked.length > 0 && (
            <>
              <h2 style={{ marginTop: 16, marginBottom: 8 }}>Top picks</h2>

              <div style={{ display: "grid", gap: 10 }}>
                {ranked.map((r, idx) => (
                  <div
                    key={r.card.id}
                    style={{
                      background: "#fff",
                      border: "1px solid #eee",
                      borderRadius: 14,
                      padding: 14,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                      <div>
                        <div style={{ fontWeight: 900, fontSize: 15 }}>
                          #{idx + 1} {r.card.name}
                        </div>
                        <div style={{ fontSize: 13, color: "#6b7280", marginTop: 4 }}>
                          {r.reason} • {r.card.network.toUpperCase()}
                        </div>
                      </div>

                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: 12, color: "#6b7280" }}>Value</div>
                        <div style={{ fontWeight: 900, fontSize: 16 }}>
                          {formatMoney(r.value)}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Rejected cards */}
          {userId && cards.length > 0 && (
            <div
              style={{
                background: "#fff",
                border: "1px solid #eee",
                borderRadius: 14,
                padding: 14,
                marginTop: 14,
              }}
            >
              <button
                type="button"
                onClick={() => setShowRejected((v) => !v)}
                style={{
                  width: "100%",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: 12,
                  borderRadius: 12,
                  border: "1px solid #e5e7eb",
                  background: "#fff",
                  color: "#111827",
                  cursor: "pointer",
                }}
              >
                <b>Rejected cards</b>
                <span style={{ fontSize: 12, color: "#6b7280" }}>
                  {rejected.length} {showRejected ? "▲" : "▼"}
                </span>
              </button>

              {showRejected && (
                <div style={{ marginTop: 12 }}>
                  {rejected.length === 0 ? (
                    <p style={{ margin: 0 }}>None rejected — all selected cards are accepted.</p>
                  ) : (
                    <div style={{ display: "grid", gap: 10 }}>
                      {rejected.map((r) => (
                        <div
                          key={r.card.id}
                          style={{
                            border: "1px solid #f1f5f9",
                            background: "#f8fafc",
                            borderRadius: 12,
                            padding: 12,
                          }}
                        >
                          <div style={{ fontWeight: 800 }}>
                            {r.card.name}{" "}
                            <span style={{ fontWeight: 600, color: "#6b7280" }}>
                              ({r.card.network.toUpperCase()})
                            </span>
                          </div>
                          <div style={{ color: "#b00020", fontSize: 13, marginTop: 6 }}>
                            {r.reason}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </main>
  );
}
