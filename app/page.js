"use client";

import dynamic from "next/dynamic";

// Leaflet touches `window`, so it can't render on the server.
const BayAreaMap = dynamic(() => import("@/components/BayAreaMap"), {
  ssr: false,
  loading: () => <div style={{ padding: 40 }}>Loading map…</div>,
});

export default function Home() {
  return <BayAreaMap />;
}
