"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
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

function isAccepted(store: Store, card: Card): boolean {
  if (card.network === "amex" && store.accepts_amex === false) return false;
  if (card.network === "visa" && store.accepts_visa === false) return false;
  if (card.network === "mastercard" && store.accepts_mastercard === false) return false;

  if (store.network_rule === "mastercard_only" && card.network !== "mastercard") {
    return false;
  }

  if (store.network_rule === "visa_only" && card.network !== "visa") {
    return false;
  }

  if (store.network_rule === "amex_only" && card.network !== "amex") {
    return false;
  }

  return true;
}

export default function ResultPage() {
  const params = useSearchParams();
  const storeId = params.get("store") || "";
  const amount = params.get("amount") || "";

  const [store, setStore] = useState<Store | null>(null);
  const [cards, setCards] = useState<Card[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  const amountNumber = useMemo(() => Number(amount), [amount]);

  // Guard invalid amount
  if (Number.isNaN(amountNumber) || amountNumber <= 0) {
    return (
      <main style={{ padding: 24 }}>
        <p>Invalid amount.</p>
        <a href="/checkout">Go back</a>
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

  const ranked = useMemo(() => {
    if (!store) return [];

    const effectiveCategory = store.category_override || store.category;

    const acceptedCards = cards.filter((c) => isAccepted(store, c));

    const scored = acceptedCards.map((c) => {
      const rate = getRateForCategory(c, effectiveCategory);
      let valueDollars = 0;

      if (c.reward_type === "cashback") {
        valueDollars = amountNumber * rate;
      } else {
        const points = amountNumber * rate;
        const pointValue = c.point_value ?? 0;
        valueDollars = points * pointValue;
      }

      const rateText =
        c.reward_type === "cashback"
          ? `${(rate * 100).toFixed(1)}% cashback`
          : `${rate}x points`;

      const reason = `${rateText} on ${effectiveCategory}, accepted at ${store.name}`;

      return { card: c, rate, value: valueDollars, reason };
    });

    scored.sort((a, b) => b.value - a.value);
    return scored.slice(0, 3);
  }, [store, cards, amountNumber]);

  return (
    <main style={{ padding: 24 }}>
      <h1>Result</h1>

      <p>
        <a href="/setup">Setup</a> | <a href="/checkout">Checkout</a>
      </p>

      <hr />

      {error && <p style={{ color: "red" }}>Error: {error}</p>}

      {store && (
        <>
          <p>
            <b>Store:</b> {store.name} ({store.category_override || store.category})
          </p>
          <p>
            <b>Amount:</b> ${amountNumber.toFixed(2)}
          </p>

          <hr />

          <h2>Top cards</h2>

          {!userId && (
            <p>
              Please sign in first, then select your cards in{" "}
              <a href="/setup">/setup</a>.
            </p>
          )}

          {userId && cards.length === 0 && (
            <p>
              You haven’t selected any cards yet. Go to{" "}
              <a href="/setup">/setup</a>.
            </p>
          )}

          {userId && cards.length > 0 && ranked.length === 0 && (
            <p>No selected cards are accepted at this store.</p>
          )}

          <ol>
            {ranked.map((r) => (
              <li key={r.card.id} style={{ marginBottom: 12 }}>
                <div>
                  <b>{r.card.name}</b> ({r.card.network})
                </div>
                <div>Reason: {r.reason}</div>
                <div>Estimated value: ${r.value.toFixed(2)}</div>
              </li>
            ))}
          </ol>
        </>
      )}
    </main>
  );
}
