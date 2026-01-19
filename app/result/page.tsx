import { Suspense } from "react";
import ResultClient from "./ResultClient";

export default function ResultPage() {
  return (
    <Suspense fallback={<main style={{ padding: 24 }}>Loading results…</main>}>
      <ResultClient />
    </Suspense>
  );
}
