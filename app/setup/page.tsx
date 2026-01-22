"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";

type Card = {
  id: string;
  name: string;
  network: "visa" | "mastercard" | "amex";
};

function normalizeNetwork(n: string): Card["network"] {
  if (n === "visa" || n === "mastercard" || n === "amex") return n;
  return "visa";
}

export default function SetupPage() {
  const [userId, setUserId] = useState<string | null>(null);

  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);

  // DB truth (what's currently saved)
  const [savedSelected, setSavedSelected] = useState<Set<string>>(new Set());

  // UI state (what user is currently selecting)
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const [query, setQuery] = useState("");
  const [msg, setMsg] = useState<string>("");
  const [saving, setSaving] = useState(false);

  // 1) Load user
  useEffect(() => {
    async function loadUser() {
      const { data, error } = await supabase.auth.getUser();
      if (error) {
        setMsg(error.message);
        setLoading(false);
        return;
      }
      setUserId(data.user?.id ?? null);
    }
    loadUser();
  }, []);

  // 2) Load all cards + user's selected cards
  useEffect(() => {
    async function loadData() {
      if (!userId) return;

      setLoading(true);
      setMsg("");

      const { data: allCards, error: cardsErr } = await supabase
        .from("cards")
        .select("id,name,network")
        .order("name");

      if (cardsErr) {
        setMsg(cardsErr.message);
        setLoading(false);
        return;
      }

      const { data: userRows, error: userErr } = await supabase
        .from("user_cards")
        .select("card_id");

      if (userErr) {
        setMsg(userErr.message);
        setLoading(false);
        return;
      }

      const normalizedCards: Card[] = (allCards ?? []).map((c: any) => ({
        id: c.id,
        name: c.name,
        network: normalizeNetwork(c.network),
      }));

      const picked = new Set<string>((userRows ?? []).map((r: any) => r.card_id));

      setCards(normalizedCards);
      setSavedSelected(picked);
      setSelected(new Set(picked));
      setLoading(false);
    }

    loadData();
  }, [userId]);

  // Toggle local only
  function toggleCardLocal(cardId: string) {
    const next = new Set(selected);
    if (next.has(cardId)) next.delete(cardId);
    else next.add(cardId);
    setSelected(next);
    setMsg("");
  }

  // Dirty state
  const hasChanges = useMemo(() => {
    if (selected.size !== savedSelected.size) return true;
    for (const id of selected) {
      if (!savedSelected.has(id)) return true;
    }
    return false;
  }, [selected, savedSelected]);

  // Filter + grouping
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return cards;
    return cards.filter((c) => c.name.toLowerCase().includes(q));
  }, [cards, query]);

  const grouped = useMemo(() => {
    const groups: Record<Card["network"], Card[]> = {
      visa: [],
      mastercard: [],
      amex: [],
    };
    for (const c of filtered) groups[c.network].push(c);
    return groups;
  }, [filtered]);

  // Quick actions (operate only on currently filtered items)
  function selectAllFiltered() {
    const next = new Set(selected);
    for (const c of filtered) next.add(c.id);
    setSelected(next);
    setMsg("");
  }

  function clearFiltered() {
    const next = new Set(selected);
    for (const c of filtered) next.delete(c.id);
    setSelected(next);
    setMsg("");
  }

  // Save diff
  async function saveSelection() {
    if (!userId) {
      setMsg("Please sign in first.");
      return;
    }

    setSaving(true);
    setMsg("");

    const toInsert: string[] = [];
    const toDelete: string[] = [];

    for (const id of selected) {
      if (!savedSelected.has(id)) toInsert.push(id);
    }
    for (const id of savedSelected) {
      if (!selected.has(id)) toDelete.push(id);
    }

    try {
      if (toInsert.length > 0) {
        const rows = toInsert.map((cardId) => ({ user_id: userId, card_id: cardId }));
        const { error } = await supabase
          .from("user_cards")
          .upsert(rows, { onConflict: "user_id,card_id" });

        if (error) throw new Error(error.message);
      }

      if (toDelete.length > 0) {
        const { error } = await supabase
          .from("user_cards")
          .delete()
          .eq("user_id", userId)
          .in("card_id", toDelete);

        if (error) throw new Error(error.message);
      }

      setSavedSelected(new Set(selected));
      setMsg("Saved ✅");
    } catch (e: any) {
      setMsg(e?.message ?? "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  // ✅ signed-out state should guide to login page, not "auth missing"
  if (!userId) {
    return (
      <main>
        <h1 style={{ marginTop: 0 }}>Setup</h1>
        <div
          style={{
            background: "#fff",
            border: "1px solid #eee",
            borderRadius: 14,
            padding: 14,
            marginTop: 12,
          }}
        >
          <p style={{ marginTop: 0, opacity: 0.85 }}>
            You’re signed out. Please go to the{" "}
            <a href="/" style={{ fontWeight: 800 }}>
              login page
            </a>
            .
          </p>
          {msg && <p style={{ color: "#b00020", marginBottom: 0 }}>{msg}</p>}
        </div>
      </main>
    );
  }

  return (
    <main>
      <h1 style={{ marginTop: 0, marginBottom: 6 }}>Select your cards</h1>

      <p style={{ opacity: 0.8, marginTop: 6 }}>
        Select the cards you own. We’ll only rank those cards on the Result page.
      </p>

      {/* Top controls card */}
      <div
        style={{
          background: "#fff",
          border: "1px solid #eee",
          borderRadius: 14,
          padding: 14,
          marginTop: 12,
        }}
      >
        <label style={{ fontWeight: 800, display: "block" }}>Search</label>

        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search cards (e.g., cobalt, rogers, cibc)"
          style={{
            width: "100%",
            marginTop: 8,
            padding: "12px 12px",
            borderRadius: 12,
            border: "1px solid #ddd",
          }}
        />

        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: 13, color: "#6b7280", textAlign: "center" }}>
            <b style={{ color: "#111827" }}>Selected:</b> {selected.size}{" "}
            {hasChanges && <span style={{ color: "#b00020" }}>• Unsaved changes</span>}
            {!hasChanges && savedSelected.size > 0 && <span> • Up to date</span>}
          </div>

          {/* Buttons row — centered */}
          <div style={{ display: "flex", justifyContent: "center", marginTop: 10 }}>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
              {/* ~10% smaller */}
              <button
                type="button"
                onClick={selectAllFiltered}
                style={{
                  padding: "9px 11px",
                  borderRadius: 12,
                  border: "1px solid #e5e7eb",
                  background: "#fff",
                  color: "#111827",
                  cursor: "pointer",
                  fontSize: 13,
                }}
              >
                Select all (filtered)
              </button>

              {/* ~10% smaller */}
              <button
                type="button"
                onClick={clearFiltered}
                style={{
                  padding: "9px 11px",
                  borderRadius: 12,
                  border: "1px solid #e5e7eb",
                  background: "#fff",
                  color: "#111827",
                  cursor: "pointer",
                  fontSize: 13,
                }}
              >
                Clear (filtered)
              </button>

              {/* ~10% smaller */}
              <button
                type="button"
                onClick={saveSelection}
                disabled={!hasChanges || saving}
                style={{
                  padding: "9px 13px",
                  borderRadius: 12,
                  border: "none",
                  background: !hasChanges || saving ? "#e5e7eb" : "#111827",
                  color: !hasChanges || saving ? "#6b7280" : "#fff",
                  cursor: !hasChanges || saving ? "not-allowed" : "pointer",
                  fontWeight: 800,
                  fontSize: 13,
                }}
              >
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>

          {/* Go to Checkout — centered + button style, SAME size as old Save (10px 14px) */}
          <div style={{ display: "flex", justifyContent: "center", marginTop: 10 }}>
            <Link
              href="/checkout"
              style={{
                display: "inline-block",
                padding: "10px 14px",
                borderRadius: 12,
                border: "1px solid #e5e7eb",
                background: "#fff",
                color: "#111827",
                fontWeight: 800,
                textDecoration: "none",
                opacity: savedSelected.size > 0 ? 1 : 0.45,
                pointerEvents: savedSelected.size > 0 ? "auto" : "none",
                fontSize: 13,
              }}
            >
              Go to Checkout →
            </Link>
          </div>
        </div>

        {msg && (
          <div
            style={{
              marginTop: 12,
              fontSize: 13,
              color: msg.includes("Saved") ? "green" : "#b00020",
              textAlign: "center",
            }}
          >
            {msg}
          </div>
        )}
      </div>

      {loading && (
        <div
          style={{
            background: "#fff",
            border: "1px solid #eee",
            borderRadius: 14,
            padding: 14,
            marginTop: 12,
          }}
        >
          Loading...
        </div>
      )}

      {!loading && (
        <>
          {(["amex", "mastercard", "visa"] as const).map((network) => (
            <section key={network} style={{ marginTop: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <h2 style={{ margin: 0, fontSize: 14, letterSpacing: 0.5, color: "#6b7280" }}>
                  {network.toUpperCase()}
                </h2>
                <div style={{ fontSize: 12, color: "#9ca3af" }}>
                  {grouped[network].length} card(s)
                </div>
              </div>

              {grouped[network].length === 0 ? (
                <div
                  style={{
                    background: "#fff",
                    border: "1px solid #eee",
                    borderRadius: 14,
                    padding: 14,
                    marginTop: 10,
                    color: "#6b7280",
                  }}
                >
                  No cards in this group.
                </div>
              ) : (
                <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
                  {grouped[network].map((c) => (
                    <div
                      key={c.id}
                      onClick={() => toggleCardLocal(c.id)}
                      role="button"
                      style={{
                        background: "#fff",
                        border: selected.has(c.id) ? "2px solid #111827" : "1px solid #eee",
                        borderRadius: 14,
                        padding: 14,
                        cursor: "pointer",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                        <div>
                          <div style={{ fontWeight: 900, fontSize: 14 }}>{c.name}</div>
                          <div style={{ fontSize: 12, color: "#6b7280", marginTop: 4 }}>
                            Network: {c.network.toUpperCase()}
                          </div>
                        </div>

                        <input
                          type="checkbox"
                          checked={selected.has(c.id)}
                          onChange={() => toggleCardLocal(c.id)}
                          style={{ transform: "scale(1.2)" }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ))}
        </>
      )}
    </main>
  );
}
