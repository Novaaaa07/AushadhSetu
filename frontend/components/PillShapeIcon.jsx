"use client";

import React from "react";

export default function PillShapeIcon({ rawName = "", drugClass = "", repeatAlert = false }) {
  const name = `${rawName} ${drugClass}`.toLowerCase();
  const bg = repeatAlert ? "#FEE2E2" : "#EEF4FF";
  const stroke = repeatAlert ? "#DC2626" : "#1E4FD9";

  if (name.includes("cap") || name.includes("pan-d") || name.includes("ppi")) {
    return (
      <svg className="h-10 w-10 shrink-0" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect width="40" height="40" rx="12" fill={bg} />
        <g transform="rotate(-35 20 20)">
          <rect x="9" y="14" width="22" height="12" rx="6" fill="#FFFFFF" stroke={stroke} strokeWidth="1.6" />
          <path
            d="M9 20a6 6 0 0 1 6-6h5v12h-5a6 6 0 0 1-6-6Z"
            fill={repeatAlert ? "#EF4444" : "#246BFD"}
            stroke={stroke}
            strokeWidth="1.6"
          />
        </g>
      </svg>
    );
  }

  if (name.includes("ors") || name.includes("sachet") || name.includes("rehydration")) {
    return (
      <svg className="h-10 w-10 shrink-0" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect width="40" height="40" rx="12" fill={bg} />
        <rect x="11" y="9" width="18" height="22" rx="3" fill="#FFFFFF" stroke={stroke} strokeWidth="1.6" />
        <line x1="11" y1="13" x2="29" y2="13" stroke={stroke} strokeWidth="1.2" />
        <rect x="15" y="17" width="10" height="8" rx="2" fill="#246BFD" />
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
    return (
      <svg className="h-10 w-10 shrink-0" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect width="40" height="40" rx="12" fill={bg} />
        <rect
          x="8"
          y="15"
          width="24"
          height="10"
          rx="5"
          fill={repeatAlert ? "#FECACA" : "#DBEAFE"}
          stroke={stroke}
          strokeWidth="1.6"
        />
        <line x1="20" y1="15" x2="20" y2="25" stroke={stroke} strokeWidth="1.5" />
      </svg>
    );
  }

  return (
    <svg className="h-10 w-10 shrink-0" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect width="40" height="40" rx="12" fill={bg} />
      <circle cx="20" cy="20" r="10" fill="#FFFFFF" stroke={stroke} strokeWidth="1.6" />
      <line x1="14" y1="24" x2="26" y2="16" stroke={stroke} strokeWidth="1.4" />
    </svg>
  );
}
