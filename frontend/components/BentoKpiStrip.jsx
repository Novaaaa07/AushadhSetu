"use client";

import React from "react";

export default function BentoKpiStrip({ items, alerts, summary, timeline, takenMap, lang }) {
  const highRisk = summary?.high_risk_alerts || 0;
  const reviewNeeded = summary?.review_needed_count || 0;
  const totalMeds = summary?.total_medicines || items.length || 0;
  const verifiedLines = Math.max(0, totalMeds - reviewNeeded);
  const verifyPct = totalMeds > 0 ? Math.round((verifiedLines / totalMeds) * 100) : 100;

  const saltTotals = summary?.salt_daily_totals || [];
  const topSalt = [...saltTotals].sort((a, b) => b.total_mg - a.total_mg)[0];
  const paracetamolEntry = saltTotals.find((s) => s.salt === "Paracetamol");
  const focusSalt = paracetamolEntry || topSalt;
  const focusLimit = focusSalt?.salt === "Paracetamol" ? 2000 : 1200;
  const saltPct = focusSalt ? Math.min(100, Math.round((focusSalt.total_mg / focusLimit) * 100)) : 0;
  const saltOverLimit = focusSalt?.salt === "Paracetamol" && focusSalt.total_mg > 2000;

  const allSlots = ["morning", "afternoon", "night", "sos"].flatMap((slot) =>
    (timeline?.[slot] || []).map((entry) => `${slot}:${entry.id}`)
  );
  const takenCount = allSlots.filter((key) => takenMap[key]).length;
  const adherencePct = allSlots.length > 0 ? Math.round((takenCount / allSlots.length) * 100) : 0;

  return (
    <section className="overflow-hidden rounded-xl border border-[#161615] bg-[#FFFDF9] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#D4CEC1] print:hidden">
      {/* Cell 1: High-Contrast Carbon Anchor Block */}
      <div className="bg-[#161615] p-4 text-[#F4F1EA] flex flex-col justify-between gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-widest text-stone-400">
            {lang === "hi" ? "01 // SURAKSHA STATUS" : "01 // SAFETY STATUS"}
          </span>
          <span
            className={`h-2 w-2 rounded-full ${
              highRisk > 0 ? "bg-[#E13B22]" : "bg-[#22C55E]"
            }`}
          />
        </div>

        <div>
          <p
            className={`font-editorial text-2xl font-bold tracking-tight ${
              highRisk > 0 ? "text-[#FF6B52]" : "text-[#4ADE80]"
            }`}
          >
            {highRisk > 0
              ? `${highRisk} ${lang === "hi" ? "High Alert" : "High Risk"}`
              : lang === "hi"
              ? "Safe Schedule"
              : "All Clear"}
          </p>
          <p className="font-mono text-[11px] text-stone-300 mt-0.5">
            {alerts.length > 0
              ? `${alerts.length} ${lang === "hi" ? "clinical flags active" : "active audit flags"}`
              : lang === "hi"
              ? "Zero overlapping salts"
              : "Zero duplicate salts"}
          </p>
        </div>
      </div>

      {/* Cell 2: Peak Active Salt Daily Load Bar */}
      <div className="p-4 flex flex-col justify-between gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-widest text-stone-500">
            {lang === "hi" ? "02 // SALT LOAD" : "02 // PEAK SALT"}
          </span>
          {focusSalt ? (
            <span
              className={`rounded-sm px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                saltOverLimit
                  ? "bg-[#E13B22] text-white"
                  : "bg-[#EAE5DA] text-[#161615]"
              }`}
            >
              {focusSalt.salt}
            </span>
          ) : null}
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-mono text-2xl font-bold tracking-tight text-[#161615] tabular-nums">
              {focusSalt ? `${focusSalt.total_mg}` : "0"}
              <span className="text-xs font-semibold text-stone-500 ml-1">mg/day</span>
            </p>
            <span className="font-mono text-[10px] text-stone-500">
              ref {focusLimit}mg
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full bg-[#EAE5DA] overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${
                saltOverLimit ? "bg-[#E13B22]" : "bg-[#161615]"
              }`}
              style={{ width: `${saltPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Cell 3: Handwriting OCR Verification */}
      <div className="p-4 flex flex-col justify-between gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-widest text-stone-500">
            {lang === "hi" ? "03 // LIKHAI CHECK" : "03 // OCR VERIFY"}
          </span>
          <span
            className={`rounded-sm px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase whitespace-nowrap ${
              reviewNeeded > 0
                ? "bg-amber-200 text-[#161615]"
                : "bg-[#1B5E3F] text-white"
            }`}
          >
            {reviewNeeded > 0 ? `${reviewNeeded} CHECK` : "VERIFIED"}
          </span>
        </div>

        <div>
          <div className="flex items-baseline justify-between">
            <p className="font-mono text-2xl font-bold text-[#161615] tabular-nums">
              {verifiedLines}/{totalMeds}
              <span className="text-xs font-sans font-semibold text-stone-500 ml-1.5">
                {lang === "hi" ? "Confirmed" : "Clear"}
              </span>
            </p>
            <span className="font-mono text-xs font-bold text-stone-600">{verifyPct}%</span>
          </div>
          <div className="mt-2.5 flex gap-1">
            {items.map((it) => (
              <span
                key={it.id}
                className={`h-1.5 flex-1 ${
                  it.needs_review ? "bg-amber-500" : "bg-[#1B5E3F]"
                }`}
                title={it.matched_name}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Cell 4: Today's Dose Adherence */}
      <div className="p-4 flex flex-col justify-between gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-widest text-stone-500">
            {lang === "hi" ? "04 // AAJ KI DAWAI" : "04 // ADHERENCE"}
          </span>
          <span className="font-mono text-xs font-bold text-[#1B5E3F] tabular-nums">
            {adherencePct}%
          </span>
        </div>

        <div>
          <p className="font-mono text-2xl font-bold text-[#161615] tabular-nums">
            {takenCount}/{allSlots.length}
            <span className="text-xs font-sans font-semibold text-stone-500 ml-1.5">
              {lang === "hi" ? "Doses Done" : "Doses Taken"}
            </span>
          </p>
          <div className="mt-2.5 h-1.5 w-full bg-[#EAE5DA] overflow-hidden">
            <div
              className="h-full bg-[#1B5E3F] transition-all duration-300"
              style={{ width: `${adherencePct}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
