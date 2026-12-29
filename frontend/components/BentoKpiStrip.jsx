"use client";

import React from "react";
import { Activity, AlertOctagon, CheckCircle2, FileSearch, Pill } from "lucide-react";

import { pickLang } from "../lib/i18n";

function RingGauge({ percent, strokeColor, trackColor = "#E6ECF5", label }) {
  const r = 21;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = c - (clamped / 100) * c;

  return (
    <div className="relative flex h-13 w-13 shrink-0 items-center justify-center">
      <svg className="h-13 w-13 -rotate-90" viewBox="0 0 52 52" aria-hidden="true">
        <circle cx="26" cy="26" r={r} fill="none" stroke={trackColor} strokeWidth="5" />
        <circle
          cx="26"
          cy="26"
          r={r}
          fill="none"
          stroke={strokeColor}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className="transition-all duration-500"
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
  const safetyScore = Math.max(20, 100 - highRisk * 40 - reviewNeeded * 12);

  return (
    <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 print:hidden">
      {/* 1. Safety Status Ring */}
      <div className="figma-card rounded-2xl p-4 flex items-center justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
            {highRisk > 0 ? (
              <AlertOctagon className="h-3.5 w-3.5 text-rose-500 shrink-0" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
            )}
            <span className="truncate">
              {pickLang(lang, { en: "Safety Audit", hi: "सुरक्षा जाँच", hinglish: "Suraksha Check" })}
            </span>
          </div>
          <p className="text-base sm:text-lg font-extrabold text-slate-900 truncate">
            {highRisk > 0
              ? `${highRisk} ${pickLang(lang, { en: "High Risk", hi: "गंभीर खतरा", hinglish: "High Alert" })}`
              : pickLang(lang, { en: "Safe", hi: "सुरक्षित", hinglish: "Safe" })}
          </p>
          <p className="text-[11px] text-slate-400 truncate">
            {alerts.length} {pickLang(lang, { en: "active flags", hi: "अलर्ट", hinglish: "flags" })}
          </p>
        </div>

        <RingGauge
          percent={safetyScore}
          strokeColor={highRisk > 0 ? "#EF4444" : "#10B981"}
          trackColor={highRisk > 0 ? "#FEE2E2" : "#D1FAE5"}
          label={`${safetyScore}%`}
        />
      </div>

      {/* 2. Peak Salt Load */}
      <div className="figma-card rounded-2xl p-4 flex flex-col justify-between gap-2">
        <div className="flex items-center justify-between gap-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 truncate">
            <Activity className="h-3.5 w-3.5 text-[#246BFD] shrink-0" />
            {pickLang(lang, { en: "Peak Salt", hi: "दैनिक सॉल्ट", hinglish: "Peak Salt" })}
          </span>
          {focusSalt ? (
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold shrink-0 ${
                saltOverLimit ? "bg-rose-100 text-rose-700" : "bg-[#EEF4FF] text-[#246BFD]"
              }`}
            >
              {focusSalt.salt}
            </span>
          ) : null}
        </div>

        <div>
          <p className="text-base sm:text-lg font-extrabold tabular-nums text-slate-900">
            {focusSalt ? `${focusSalt.total_mg} mg` : "0 mg"}{" "}
            <span className="text-[11px] font-medium text-slate-400">/ {focusLimit}mg</span>
          </p>
          <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                saltOverLimit ? "bg-rose-500" : "bg-[#246BFD]"
              }`}
              style={{ width: `${saltPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* 3. OCR Handwriting Check */}
      <div className="figma-card rounded-2xl p-4 flex flex-col justify-between gap-2">
        <div className="flex items-center justify-between gap-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 truncate">
            <FileSearch className="h-3.5 w-3.5 text-amber-500 shrink-0" />
            {pickLang(lang, { en: "Handwriting", hi: "लिखाई जाँच", hinglish: "OCR Check" })}
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold whitespace-nowrap shrink-0 ${
              reviewNeeded > 0 ? "bg-amber-100 text-amber-900" : "bg-emerald-100 text-emerald-800"
            }`}
          >
            {reviewNeeded > 0 ? `${reviewNeeded} Verify` : "Clear"}
          </span>
        </div>

        <div>
          <p className="text-base sm:text-lg font-extrabold tabular-nums text-slate-900">
            {verifiedLines} / {totalMeds}{" "}
            <span className="text-xs font-semibold text-slate-500">
              {pickLang(lang, { en: "Verified", hi: "सत्यापित", hinglish: "Verified" })}
            </span>
          </p>
          <div className="mt-2 flex gap-1">
            {items.map((it) => (
              <span
                key={it.id}
                className={`h-2 flex-1 rounded-full ${
                  it.needs_review ? "bg-amber-400" : "bg-emerald-500"
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* 4. Today's Adherence Donut (Remio Signature Card!) */}
      <div className="figma-card rounded-2xl p-4 flex items-center justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
            <Pill className="h-3.5 w-3.5 text-[#246BFD] shrink-0" />
            <span className="truncate">
              {pickLang(lang, { en: "Adherence", hi: "दवाई प्रगति", hinglish: "Aaj Ki Dose" })}
            </span>
          </div>
          <p className="text-base sm:text-lg font-extrabold tabular-nums text-slate-900">
            {takenCount} / {allSlots.length}{" "}
            <span className="text-xs font-semibold text-slate-500">
              {pickLang(lang, { en: "Taken", hi: "ली गई", hinglish: "Taken" })}
            </span>
          </p>
          <p className="text-[11px] text-slate-400 truncate">
            {pickLang(lang, { en: "On track today", hi: "आज का ट्रैक", hinglish: "Daily tracker" })}
          </p>
        </div>

        <RingGauge
          percent={adherencePct}
          strokeColor="#246BFD"
          trackColor="#E2E8F0"
          label={`${adherencePct}%`}
        />
      </div>
    </section>
  );
}
