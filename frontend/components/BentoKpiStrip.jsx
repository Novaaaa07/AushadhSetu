"use client";

import React from "react";
import { Activity, AlertOctagon, CheckCircle2, FileSearch, Pill } from "lucide-react";

function CircularGauge({ percent, strokeColor, trackColor = "#E2E8F0", label }) {
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
      <svg className="h-14 w-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
        <circle
          cx="28"
          cy="28"
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth="5.5"
        />
        <circle
          cx="28"
          cy="28"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <span className="absolute text-[11px] font-extrabold tabular-nums text-slate-900">
        {label}
      </span>
    </div>
  );
}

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

  const safetyScore = Math.max(18, 100 - highRisk * 42 - reviewNeeded * 12);

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 print:hidden">
      {/* KPI 1: Safety Audit Status Gauge */}
      <div
        className={`rounded-3xl border p-4 shadow-2xs transition-all flex items-center justify-between gap-3 ${
          highRisk > 0
            ? "border-rose-200/90 bg-gradient-to-br from-white to-rose-50/80"
            : "border-emerald-200/90 bg-gradient-to-br from-white to-emerald-50/60"
        }`}
      >
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-1.5">
            {highRisk > 0 ? (
              <AlertOctagon className="h-3.5 w-3.5 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5 text-teal-700 shrink-0" />
            )}
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 truncate">
              {lang === "hi" ? "Suraksha Score" : "Clinical Safety"}
            </span>
          </div>
          <p className="text-lg font-extrabold tracking-tight text-slate-900 tabular-nums">
            {highRisk > 0
              ? `${highRisk} ${lang === "hi" ? "High Alert" : "High Risk"}`
              : lang === "hi"
              ? "Safe Schedule"
              : "All Clear"}
          </p>
          <p className="text-[11px] text-slate-500 truncate">
            {alerts.length > 0
              ? `${alerts.length} ${lang === "hi" ? "total checks flagged" : "clinical flags active"}`
              : lang === "hi"
              ? "Koi duplicate salt nahi"
              : "No overlapping salts"}
          </p>
        </div>

        <CircularGauge
          percent={safetyScore}
          strokeColor={highRisk > 0 ? "#E11D48" : "#0F766E"}
          trackColor={highRisk > 0 ? "#FFE4E6" : "#CCFBF1"}
          label={`${safetyScore}%`}
        />
      </div>

      {/* KPI 2: Daily Peak Active Salt Load Bar */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-2xs flex flex-col justify-between gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
            <Activity className="h-3.5 w-3.5 text-teal-700 shrink-0" />
            <span>{lang === "hi" ? "Salt Load" : "Peak Salt"}</span>
          </div>
          {focusSalt ? (
            <span
              className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold ${
                saltOverLimit ? "bg-rose-100 text-rose-700" : "bg-teal-50 text-teal-800"
              }`}
            >
              {focusSalt.salt}
            </span>
          ) : null}
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-lg font-extrabold tracking-tight text-slate-900 tabular-nums">
              {focusSalt ? `${focusSalt.total_mg} mg` : "0 mg"}
            </p>
            <span className="text-[11px] font-medium text-slate-400">
              / {focusLimit}mg ref
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                saltOverLimit ? "bg-rose-500" : "bg-teal-600"
              }`}
              style={{ width: `${saltPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* KPI 3: OCR Verification Progress */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-2xs flex flex-col justify-between gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
            <FileSearch className="h-3.5 w-3.5 text-amber-600 shrink-0" />
            <span>{lang === "hi" ? "Likhai Check" : "OCR Verify"}</span>
          </div>
          <span
            className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold ${
              reviewNeeded > 0 ? "bg-amber-100 text-amber-900" : "bg-emerald-100 text-emerald-800"
            }`}
          >
            {reviewNeeded > 0 ? `${reviewNeeded} Check` : "100% Clear"}
          </span>
        </div>

        <div>
          <div className="flex items-baseline justify-between">
            <p className="text-lg font-extrabold tracking-tight text-slate-900 tabular-nums">
              {verifiedLines} / {totalMeds}{" "}
              <span className="text-xs font-semibold text-slate-500">
                {lang === "hi" ? "Confirmed" : "Verified"}
              </span>
            </p>
            <span className="text-[11px] font-bold text-slate-600 tabular-nums">{verifyPct}%</span>
          </div>
          <div className="mt-2 flex gap-1">
            {items.map((it) => (
              <span
                key={it.id}
                className={`h-2 flex-1 rounded-full ${
                  it.needs_review ? "bg-amber-400" : "bg-emerald-500"
                }`}
                title={it.matched_name}
              />
            ))}
          </div>
        </div>
      </div>

      {/* KPI 4: Daily Dose Adherence Donut */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-2xs flex items-center justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <Pill className="h-3.5 w-3.5 text-teal-700" />
            <span>{lang === "hi" ? "Aaj Ki Dawai" : "Today's Adherence"}</span>
          </div>
          <p className="text-lg font-extrabold tracking-tight text-slate-900 tabular-nums">
            {takenCount} / {allSlots.length}{" "}
            <span className="text-xs font-semibold text-slate-500">
              {lang === "hi" ? "Doses" : "Taken"}
            </span>
          </p>
          <p className="text-[11px] text-slate-500 truncate">
            {lang === "hi" ? "Caregiver tap tracker" : "Live dose checkoff"}
          </p>
        </div>

        <CircularGauge
          percent={adherencePct}
          strokeColor="#0D9488"
          trackColor="#E2E8F0"
          label={`${adherencePct}%`}
        />
      </div>
    </section>
  );
}
