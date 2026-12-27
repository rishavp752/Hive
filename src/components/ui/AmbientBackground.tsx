"use client";

import React from "react";

export default function AmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
      style={{ contain: "strict" }}
    >
      {/* Subtle architectural hairline grid */}
      <div
        className="absolute inset-0 opacity-[0.025] dark:opacity-[0.05]"
        style={{
          backgroundImage:
            "linear-gradient(to right, var(--primary) 1px, transparent 1px), linear-gradient(to bottom, var(--primary) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          maskImage:
            "radial-gradient(ellipse 90% 70% at 50% 0%, #000 35%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 90% 70% at 50% 0%, #000 35%, transparent 100%)",
        }}
      />

      {/* DAY MODE: Luminous airy pastel sky-cyan, soft blush-peach & mint frosted washes (zero GPU blur) */}
      <div
        className="absolute inset-0 dark:hidden"
        style={{
          background:
            "radial-gradient(ellipse 68% 58% at 16% 18%, rgba(196, 181, 253, 0.40) 0%, transparent 66%), radial-gradient(ellipse 60% 56% at 84% 48%, rgba(252, 212, 210, 0.34) 0%, transparent 64%), radial-gradient(ellipse 52% 48% at 92% 8%, rgba(253, 224, 150, 0.34) 0%, transparent 62%), radial-gradient(ellipse 58% 45% at 24% 88%, rgba(232, 214, 255, 0.38) 0%, transparent 66%)",
        }}
      />

      {/* NIGHT MODE: Untouched original dark radial washes */}
      <div
        className="absolute inset-0 hidden dark:block opacity-80"
        style={{
          background:
            "radial-gradient(ellipse 75% 42% at 50% -6%, rgba(var(--primary-rgb), 0.14) 0%, transparent 70%), radial-gradient(circle 420px at 4% 26%, rgba(255, 194, 75, 0.08) 0%, transparent 72%), radial-gradient(circle 400px at 96% 42%, rgba(var(--coral-rgb), 0.07) 0%, transparent 72%)",
        }}
      />

      {/* Floating honeycomb: a few transform-only shapes */}
      <span className="hive-hex w-24 h-28 left-[6%] top-[22%]" />
      <span className="hive-hex w-16 h-[74px] right-[9%] top-[14%]" style={{ animationDelay: "-5s" }} />
      <span className="hive-hex w-36 h-40 right-[4%] bottom-[10%]" style={{ animationDelay: "-9s" }} />
      <span className="hive-hex w-12 h-14 left-[14%] bottom-[18%]" style={{ animationDelay: "-3s" }} />
    </div>
  );
}
