"use client";

import { useEffect, useMemo, useState } from "react";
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
  reward_type: "cashback" | "points";
  point_value: number | null;
  rate_grocery: number;
  rate_dining: number;
  rate_gas: number;
  rate_travel: number;
  rate_drugstore: number;
  rate_transit: number;
  rate_other: number;
};

const ALLOWED_CATEGORIES = new Set([
  "grocery",
  "dining",
  "gas",
  "travel",
  "drugstore",
  "transit",
  "other",
]);

function getRate(card: Card, category: string) {
  const map: Record<string, number | null | undefined> = {
    grocery: card.rate_grocery,
    dining: card.rate_dining,
    gas: card.rate_gas,
    travel: card.rate_travel,
    drugstore: card.rate_drugstore,
    transit: card.rate_transit,
    other: card.rate_other,
  };
  return map[category] ?? card.rate_other ?? 0;
}

function rejectionReason(store: Store, card: Card): string | null {
  if (card.network === "amex" && !store.accepts_amex) return "Store does not accept Amex";
  if (card.network === "visa" && !store.accepts_visa) return "Store does not accept Visa";
  if (card.network === "mastercard" && !store.accepts_mastercard)
    return "Store does not accept Mastercard";

  if (store.network_rule === "mastercard_only" && card.network !== "mastercard")
    return "Mastercard-only store";
  if (store.network_rule === "visa_only" && card.network !== "visa") return "Visa-only store";
  if (store.network_rule === "amex_only" && card.network !== "amex") return "Amex-only store";

  return null;
}

function rateTooHigh(card: Card): boolean {
  // For cashback cards, any rate > 0.25 is suspicious (25% cashback is basically never real)
  if (card.reward_type !== "cashback") return false;
  return (
    card.rate_grocery > 0.25 ||
    card.rate_dining > 0.25 ||
    card.rate_gas > 0.25 ||
    card.rate_travel > 0.25 ||
    card.rate_drugstore > 0.25 ||
    card.rate_transit > 0.25 ||
    card.rate_other > 0.25
  );
}

function storeFlagsContradictRule(store: Store): string | null {
  if (store.network_rule === "mastercard_only") {
    if (store.accepts_mastercard !== true) return "Rule says Mastercard-only but accepts_mastercard is false";
    if (store.accepts_visa !== false) return "Rule says Mastercard-only but accepts_visa is true";
    if (store.accepts_amex !== false) return "Rule says Mastercard-only but accepts_amex is true";
  }
  if (store.network_rule === "visa_only") {
    if (store.accepts_visa !== true) return "Rule says Visa-only but accepts_visa is false";
    if (store.accepts_mastercard !== false) return "Rule says Visa-only but accepts_mastercard is true";
    if (store.accepts_amex !== false) return "Rule says Visa-only but accepts_amex is true";
  }
  if (store.network_rule === "amex_only") {
    if (store.accepts_amex !== true) return "Rule says Amex-only but accepts_amex is false";
    if (store.accepts_visa !== false) return "Rule says Amex-only but accepts_visa is true";
    if (store.accepts_mastercard !== false) return "Rule says Amex-only but accepts_mastercard is true";
  }
  return null;
}

export default function DebugPage() {
  const [stores, setStores] = useState<Store[]>([]);
  const [cards, setCards] = useState<Card[]>([]);
  const [storeId, setStoreId] = useState<string>("");
  const [amount, setAmount] = useState<number>(100);
  const [loadErr, setLoadErr] = useState<string>("");

  const store = useMemo(() => stores.find((s) => s.id === storeId) ?? null, [stores, storeId]);

  useEffect(() => {
    async function loadData() {
      setLoadErr("");

      const { data: s, error: sErr } = await supabase.from("stores").select("*").order("name");
      if (sErr) {
        setLoadErr(sErr.message);
        return;
      }

      const { data: c, error: cErr } = await supabase.from("cards").select("*").order("name");
      if (cErr) {
        setLoadErr(cErr.message);
        return;
      }

      setStores((s ?? []) as Store[]);
      setCards((c ?? []) as Card[]);
    }

    loadData();
  }, []);

  const dataHealth = useMemo(() => {
    const warnings: string[] = [];

    // Cards checks
    const badCashback = cards.filter(rateTooHigh);
    if (badCashback.length > 0) {
      warnings.push(`⚠️ ${badCashback.length} cashback card(s) have rate > 0.25 (likely wrong decimals).`);
    }

    const pointsMissingValue = cards.filter(
      (c) => c.reward_type === "points" && (c.point_value === null || c.point_value === undefined)
    );
    if (pointsMissingValue.length > 0) {
      warnings.push(`⚠️ ${pointsMissingValue.length} points card(s) have NULL point_value.`);
    }

    // Stores checks
    const badCategory = stores.filter((s) => !ALLOWED_CATEGORIES.has(s.category));
    if (badCategory.length > 0) {
      warnings.push(`⚠️ ${badCategory.length} store(s) have invalid category (not in allowed list).`);
    }

    const ruleConflicts = stores
      .map((s) => ({ store: s, issue: storeFlagsContradictRule(s) }))
      .filter((x) => x.issue);

    if (ruleConflicts.length > 0) {
      warnings.push(`⚠️ ${ruleConflicts.length} store(s) have network_rule that conflicts with acceptance flags.`);
    }

    return {
      warnings,
      badCashback,
      pointsMissingValue,
      badCategory,
      ruleConflicts,
    };
  }, [cards, stores]);

  const result = useMemo(() => {
    if (!store) return null;

    const category = store.category_override || store.category;

    const accepted: Array<{ card: Card; rate: number; value: number }> = [];
    const rejected: Array<{ card: Card; reason: string }> = [];

    for (const c of cards) {
      const reason = rejectionReason(store, c);
      if (reason) {
        rejected.push({ card: c, reason });
      } else {
        const rate = getRate(c, category);
        let value = 0;

        if (c.reward_type === "cashback") {
          value = amount * rate;
        } else {
          value = amount * rate * (c.point_value ?? 0);
        }

        accepted.push({ card: c, rate, value });
      }
    }

    accepted.sort((a, b) => b.value - a.value);
    return { category, accepted, rejected };
  }, [store, cards, amount]);

  return (
    <main style={{ padding: 24, maxWidth: 980 }}>
      <h1>Debug / Test Harness</h1>
      <p style={{ opacity: 0.7 }}>Internal testing page. Not for users.</p>

      <hr />

      {loadErr && <p style={{ color: "red" }}>Load error: {loadErr}</p>}

      {/* Data Health */}
      <section style={{ marginBottom: 18, padding: 12, border: "1px solid #eee", borderRadius: 12 }}>
        <h2 style={{ marginTop: 0 }}>Data Health</h2>

        {dataHealth.warnings.length === 0 ? (
          <p style={{ color: "green" }}>All checks passed ✅</p>
        ) : (
          <>
            <ul>
              {dataHealth.warnings.map((w, i) => (
                <li key={i} style={{ color: "#b00020" }}>
                  {w}
                </li>
              ))}
            </ul>

            {/* Details for fast fixing */}
            {dataHealth.badCashback.length > 0 && (
              <>
                <h3>Cashback cards with suspicious rates</h3>
                <ul>
                  {dataHealth.badCashback.map((c) => (
                    <li key={c.id}>
                      {c.name} — grocery:{c.rate_grocery} dining:{c.rate_dining} gas:{c.rate_gas} other:
                      {c.rate_other}
                    </li>
                  ))}
                </ul>
              </>
            )}

            {dataHealth.pointsMissingValue.length > 0 && (
              <>
                <h3>Points cards missing point_value</h3>
                <ul>
                  {dataHealth.pointsMissingValue.map((c) => (
                    <li key={c.id}>{c.name}</li>
                  ))}
                </ul>
              </>
            )}

            {dataHealth.badCategory.length > 0 && (
              <>
                <h3>Stores with invalid category</h3>
                <ul>
                  {dataHealth.badCategory.map((s) => (
                    <li key={s.id}>
                      {s.name} — category: {s.category}
                    </li>
                  ))}
                </ul>
              </>
            )}

            {dataHealth.ruleConflicts.length > 0 && (
              <>
                <h3>Stores with network_rule conflicts</h3>
                <ul>
                  {dataHealth.ruleConflicts.map((x: any) => (
                    <li key={x.store.id}>
                      {x.store.name} — {x.issue}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </section>

      {/* Controls */}
      <div style={{ display: "flex", gap: 12, marginBottom: 12 }}>
        <select value={storeId} onChange={(e) => setStoreId(e.target.value)}>
          <option value="">Select store</option>
          {stores.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>

        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(Number(e.target.value))}
          placeholder="Amount"
        />
      </div>

      {!store && <p>Select a store to begin.</p>}

      {store && result && (
        <>
          <h2>Summary</h2>
          <p>
            <b>Store:</b> {store.name}
          </p>
          <p>
            <b>Effective category:</b> {result.category}
          </p>
          <p>
            <b>Amount:</b> ${amount}
          </p>
          <p>
            <b>Accepted:</b> {result.accepted.length} cards
          </p>
          <p>
            <b>Rejected:</b> {result.rejected.length} cards
          </p>

          <hr />

          <h2>Top 5 Accepted (with rate)</h2>
          <ol>
            {result.accepted.slice(0, 5).map((r) => (
              <li key={r.card.id}>
                {r.card.name} — rate: {r.rate} — value: ${r.value.toFixed(2)}
              </li>
            ))}
          </ol>

          <h2>Rejected (with reasons)</h2>
          <ul>
            {result.rejected.map((r) => (
              <li key={r.card.id}>
                {r.card.name}: {r.reason}
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
