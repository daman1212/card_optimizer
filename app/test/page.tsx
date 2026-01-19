"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

type Store = {
  id: string;
  name: string;
  category: string;
};

export default function TestPage() {
  const [stores, setStores] = useState<Store[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const { data, error } = await supabase
        .from("stores")
        .select("id,name,category");

      if (error) {
        setError(error.message);
        return;
      }
      setStores(data ?? []);
    }
    load();
  }, []);

  return (
    <main style={{ padding: 24 }}>
      <h1>Supabase Test</h1>

      {error && <p style={{ color: "red" }}>Error: {error}</p>}

      {!error && stores.length === 0 && <p>No stores found.</p>}

      <ul>
        {stores.map((s) => (
          <li key={s.id}>
            {s.name} — {s.category}
          </li>
        ))}
      </ul>
    </main>
  );
}
