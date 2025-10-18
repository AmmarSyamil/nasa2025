// app/dashboard/page.jsx
"use client"; // page will be client too; optional if you use dynamic import below

import dynamic from "next/dynamic";
import React from "react";

const ThreeScene = dynamic(() => import("@/components/ThreeScene"), {
  ssr: false,
});

export default function Page() {
  return (
    <div className="p-4">
      <h2 className="text-2xl mb-4">test</h2>
      {/* Make sure public/models/gltf/LittlestTokyo.glb exists */}
      <div style={{ height: 600, borderRadius: 8, overflow: "hidden" }}>
        <ThreeScene modelUrl="earth.glb" />
      </div>
    </div>
  );
}
