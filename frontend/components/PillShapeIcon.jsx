"use client";

import React from "react";

export default function PillShapeIcon({ rawName = "", drugClass = "", repeatAlert = false }) {
  const name = `${rawName} ${drugClass}`.toLowerCase();

  if (name.includes("cap") || name.includes("pan-d") || name.includes("ppi")) {
    // Two-tone hard gelatin capsule
    return (
      <svg className="h-9 w-9 shrink-0" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect width="40" height="40" rx="8" fill={repeatAlert ? "#FEE2E2" : "#EAE5DA"} />
        <g transform="rotate(-35 20 20)">
          <rect
            x="9"
            y="14"
            width="22"
            height="12"
            rx="6"
            fill="#FFFDF9"
            stroke="#161615"
            strokeWidth="1.5"
          />
          <path
            d="M9 20a6 6 0 0 1 6-6h5v12h-5a6 6 0 0 1-6-6Z"
            fill={repeatAlert ? "#E13B22" : "#D97706"}
            stroke="#161615"
            strokeWidth="1.5"
          />
        </g>
      </svg>
    );
  }

  if (name.includes("ors") || name.includes("sachet") || name.includes("rehydration")) {
    // Foil ORS Sachet
    return (
      <svg className="h-9 w-9 shrink-0" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect width="40" height="40" rx="8" fill="#EAE5DA" />
        <rect
          x="11"
          y="9"
          width="18"
          height="22"
          rx="2"
          fill="#FFFDF9"
          stroke="#161615"
          strokeWidth="1.5"
        />
        <line x1="11" y1="13" x2="29" y2="13" stroke="#161615" strokeWidth="1.2" />
        <rect x="15" y="17" width="10" height="8" rx="1.5" fill="#1D4ED8" />
      </svg>
    );
  }

  if (
    name.includes("combo") ||
    name.includes("aceclo") ||
    name.includes("combiflam") ||
    name.includes("sinarest") ||
    name.includes("zerodol")
  ) {
    // Oblong bi-layer tablet (visualizes dual salt / combo!)
    return (
      <svg className="h-9 w-9 shrink-0" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect width="40" height="40" rx="8" fill={repeatAlert ? "#FEE2E2" : "#EAE5DA"} />
        <rect
          x="8"
          y="15"
          width="24"
          height="10"
          rx="5"
          fill={repeatAlert ? "#FECACA" : "#FEF3C7"}
          stroke="#161615"
          strokeWidth="1.5"
        />
        <line x1="20" y1="15" x2="20" y2="25" stroke="#161615" strokeWidth="1.5" />
        <circle cx="14" cy="20" r="1.5" fill={repeatAlert ? "#E13B22" : "#161615"} />
      </svg>
    );
  }

  // Scored round pharmaceutical tablet
  return (
    <svg className="h-9 w-9 shrink-0" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect width="40" height="40" rx="8" fill={repeatAlert ? "#FEE2E2" : "#EAE5DA"} />
      <circle
        cx="20"
        cy="20"
        r="10"
        fill="#FFFDF9"
        stroke={repeatAlert ? "#E13B22" : "#161615"}
        strokeWidth="1.6"
      />
      <line
        x1="13"
        y1="25"
        x2="27"
        y2="15"
        stroke={repeatAlert ? "#E13B22" : "#161615"}
        strokeWidth="1.4"
      />
    </svg>
  );
}
