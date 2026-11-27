"use client";
import { useEffect } from "react";
export default function Page() {
  useEffect(() => {
    const script = document.createElement("script");
    script.type = "module";
    script.src = "/dispatch.js";
    document.body.appendChild(script);
    return () => {
      script.remove();
    };
  }, []);
  return (
    <div id="app">
      <p role="status">Logistics & Mobility yuklanmoqda…</p>
    </div>
  );
}
