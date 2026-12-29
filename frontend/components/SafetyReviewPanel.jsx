"use client";

import React, { useMemo } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  Pill,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
} from "lucide-react";

import { computeSaltHighlights } from "../lib/saltHighlights";

const FREQ_OPTIONS = [
  { value: "1-0-1", label: "1-0-1" },
  { value: "1-1-1", label: "1-1-1" },
  { value: "1-0-0", label: "1-0-0" },
  { value: "0-1-0", label: "0-1-0" },
  { value: "0-0-1", label: "0-0-1" },
  { value: "SOS", label: "SOS" },
];

const MEAL_OPTIONS = [
  { value: "AC", en: "Before Food (AC)", hi: "Khali Pet (AC)" },
  { value: "PC", en: "After Food (PC)", hi: "Khane Baad (PC)" },
  { value: "HS", en: "Bedtime (HS)", hi: "Sone Pehle (HS)" },
];

export default function SafetyReviewPanel({
  items,
  alerts,
  summary,
  lang,
  activeItemId,
  onFocusItem,
  onUpdateItem,
  onAddItem,
  onRemoveItem,
  onRecheck,
  rechecking,
}) {
  const { repeatedList, repeatedSaltNames } = useMemo(
    () => computeSaltHighlights(items),
    [items]
  );

  // Separate non-duplicate alerts cleanly when the dedicated top Repeat-Salt Warning Card renders
  const remainingAlerts = repeatedList.length > 0
    ? alerts.filter((a) => a.code !== "DUPLICATE_SALT")
    : alerts;

  return (
    <div className="flex flex-col gap-4">
      {/* Deterministic Safety Alerts Bento Card */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-2xs space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-2xl ${
                summary?.high_risk_alerts > 0 || repeatedList.length > 0
                  ? "bg-rose-50 text-rose-600"
                  : "bg-emerald-50 text-[#08B25A]"
              }`}
            >
              {summary?.high_risk_alerts > 0 || repeatedList.length > 0 ? (
                <ShieldAlert className="h-5 w-5" />
              ) : (
                <CheckCircle2 className="h-5 w-5" />
              )}
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                {lang === "hi"
                  ? "Suraksha Jaanch (Active-Salt Check)"
                  : "Deterministic Salt & Safety Audit"}
              </h2>
              <p className="text-xs text-slate-500">
                {summary?.total_medicines || 0}{" "}
                {lang === "hi" ? "dawaiyan · High Risk:" : "medicines · High Risk:"}{" "}
                <strong className={summary?.high_risk_alerts > 0 ? "text-rose-600" : "text-[#08B25A]"}>
                  {summary?.high_risk_alerts || 0}
                </strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onRecheck}
            disabled={rechecking}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0F766E] px-4 py-2 text-xs font-bold text-white shadow-sm shadow-teal-900/15 hover:bg-teal-800 disabled:opacity-60 transition cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${rechecking ? "animate-spin" : ""}`} />
            {lang === "hi" ? "Safety Re-Check" : "Recheck Safety"}
          </button>
        </div>

        {/* Dedicated Red/Amber Repeated Salt Warning Card at Top */}
        {repeatedList.length > 0 ? (
          <div className="rounded-2xl border-2 border-rose-400 bg-gradient-to-r from-rose-50 via-red-50 to-amber-50 p-3.5 shadow-2xs space-y-2.5">
            <div className="flex items-start gap-2.5">
              <AlertOctagon className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                    {lang === "hi" ? "REPEAT SALT WARNING" : "REPEAT SALT OVERLAP"}
                  </span>
                  <span className="text-xs font-extrabold text-rose-950">
                    {repeatedList
                      .map((r) => `${r.salt} (${r.occurrences.length} meds · ${r.totalMg} mg/day)`)
                      .join(", ")}
                  </span>
                </div>
                <p className="text-xs font-bold text-rose-900 leading-relaxed">
                  {lang === "hi"
                    ? `${repeatedList.map((r) => r.salt).join(" & ")} ek se zyada dawaiyon me repeat ho raha hai — accidental double dose se bachein!`
                    : `Duplicate Active Salt Alert: ${repeatedList.map((r) => r.salt).join(", ")} appears in multiple scanned medicines below.`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 pl-0 sm:pl-7">
              {repeatedList.map((rep) =>
                rep.occurrences.map((occ) => (
                  <button
                    key={`${rep.salt}-${occ.itemId}`}
                    type="button"
                    onClick={() => onFocusItem(occ.itemId)}
                    className="inline-flex items-center gap-1 rounded-full border border-rose-300 bg-white px-2.5 py-1 text-[11px] font-bold text-rose-950 hover:bg-rose-50 transition cursor-pointer"
                  >
                    <span>{occ.brand}:</span>
                    <strong className="text-rose-700">
                      {rep.salt} {occ.mgPerDose}mg
                    </strong>
                  </button>
                ))
              )}
            </div>
          </div>
        ) : null}

        {/* Remaining Clinical Alerts List */}
        {alerts.length === 0 && repeatedList.length === 0 ? (
          <div className="rounded-2xl border border-[#08B25A]/25 bg-[#EAF9F0] p-3.5 text-xs font-semibold text-emerald-950">
            {lang === "hi"
              ? "Koi duplicate salt ya khatarnak interaction nahi mila. (Doctor/Pharmacist se final confirm karein.)"
              : "No duplicate salts or major known interactions flagged in this schedule."}
          </div>
        ) : remainingAlerts.length > 0 ? (
          <div className="space-y-2.5">
            {remainingAlerts.map((alert, i) => {
              const isHigh = alert.severity === "HIGH";
              const isMod = alert.severity === "MODERATE";
              return (
                <div
                  key={`${alert.code}-${i}`}
                  className={`rounded-2xl border p-3.5 ${
                    isHigh
                      ? "border-rose-200 bg-gradient-to-r from-rose-50 to-red-50/60 text-rose-950"
                      : isMod
                      ? "border-amber-300 bg-gradient-to-r from-amber-50 to-orange-50/60 text-amber-950"
                      : "border-amber-200/80 bg-amber-50/50 text-slate-900"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {isHigh ? (
                      <AlertOctagon className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-0.5">
                      <p className="text-xs font-extrabold">
                        {lang === "hi" ? alert.title_hi : alert.title_en}
                      </p>
                      <p className="text-xs leading-relaxed opacity-90">
                        {lang === "hi" ? alert.detail_hi : alert.detail_en}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}

        {/* Active Salt Cumulative Pill Chips */}
        {summary?.salt_daily_totals?.length > 0 ? (
          <div className="pt-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              {lang === "hi" ? "Kul Daily Active Salt Load" : "Daily Active Salt Accumulation"}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {summary.salt_daily_totals.map((s) => {
                const isHeavy = (s.salt === "Paracetamol" && s.total_mg > 2000) || repeatedSaltNames.has(s.salt);
                return (
                  <span
                    key={s.salt}
                    className={`rounded-full border px-3 py-1 text-[11px] font-semibold tabular-nums ${
                      isHeavy
                        ? "border-rose-300 bg-rose-50 text-rose-800"
                        : "border-slate-200 bg-[#F8FAFB] text-slate-700"
                    }`}
                  >
                    {s.salt}: <strong>{s.total_mg}mg</strong> ({s.brands.join(" + ")})
                  </span>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>

      {/* Dribbble Card-Based Extracted Medicines List with Dedicated Salt Composition Highlights */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-2xs space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              {lang === "hi"
                ? "Extracted Dawaiyan & Salt Composition"
                : "Extracted Medicines & Salt Composition"}
            </h3>
            <p className="text-[11px] text-slate-500">
              {lang === "hi"
                ? "Har dawai ka Salt alag highlight hai — edit karke Safety Re-Check karein."
                : "Each active Salt Composition is highlighted below; edit any timing chip and Recheck."}
            </p>
          </div>
          <button
            type="button"
            onClick={onAddItem}
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800 hover:bg-teal-100 transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            {lang === "hi" ? "Add Med" : "Add Med"}
          </button>
        </div>

        <div className="space-y-3">
          {items.map((item) => {
            const focused = activeItemId === item.id;
            const hasRepeatSalt = (item.salts || []).some((s) => repeatedSaltNames.has(s.salt));

            return (
              <div
                key={item.id}
                onClick={() => onFocusItem(item.id)}
                className={`rounded-2xl border p-3.5 transition-all cursor-pointer ${
                  focused
                    ? "border-teal-600 ring-2 ring-teal-500/15 bg-teal-50/20"
                    : hasRepeatSalt
                    ? "border-rose-300 bg-rose-50/20 hover:border-rose-400"
                    : item.needs_review
                    ? "border-amber-300 bg-amber-50/35 hover:border-amber-400"
                    : "border-slate-200/90 bg-[#FBFDFC] hover:border-slate-300"
                }`}
              >
                {/* Top Card Metadata Row */}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                        hasRepeatSalt
                          ? "bg-rose-100 text-rose-700"
                          : item.needs_review
                          ? "bg-amber-100 text-amber-800"
                          : "bg-[#EAF9F0] text-[#08B25A]"
                      }`}
                    >
                      <Pill className="h-4 w-4" />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <span className="text-xs font-extrabold text-slate-900">
                        {item.matched_name}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                        {item.drug_class}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold tabular-nums ${
                        item.needs_review
                          ? "bg-amber-100 text-amber-900"
                          : "bg-[#EAF9F0] text-[#08B25A]"
                      }`}
                    >
                      {item.needs_review
                        ? `Verify (${Math.round(item.ocr_confidence * 100)}%)`
                        : `Verified (${Math.round(item.ocr_confidence * 100)}%)`}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveItem(item.id);
                      }}
                      className="rounded-full p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                      title="Remove medicine"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* DEDICATED HIGHLIGHTED SALT COMPOSITION STRIP */}
                <div
                  className={`mb-2.5 rounded-xl border px-3 py-2 ${
                    hasRepeatSalt
                      ? "border-rose-300 bg-rose-50/80"
                      : "border-[#08B25A]/25 bg-[#F4FBF7]"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-600 mr-1">
                      <FlaskConical
                        className={`h-3 w-3 ${
                          hasRepeatSalt ? "text-rose-600" : "text-[#08B25A]"
                        }`}
                      />
                      {lang === "hi" ? "Salt Composition:" : "Salt Composition:"}
                    </span>

                    {(item.salts || []).length > 0 ? (
                      item.salts.map((s) => {
                        const isDup = repeatedSaltNames.has(s.salt);
                        return (
                          <span
                            key={`${item.id}-${s.salt}`}
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                              isDup
                                ? "border-rose-500 bg-rose-600 text-white"
                                : "border-[#08B25A]/30 bg-white text-emerald-950"
                            }`}
                          >
                            <span>
                              {s.salt} {s.mg > 0 ? `${s.mg}mg` : ""}
                            </span>
                            {isDup ? (
                              <span className="rounded-full bg-amber-300 px-1.5 py-0.2 text-[9px] font-extrabold text-rose-950">
                                REPEAT
                              </span>
                            ) : null}
                          </span>
                        );
                      })
                    ) : (
                      <span className="text-[11px] font-semibold text-amber-800">
                        {lang === "hi"
                          ? "Salt verify karein (unknown brand)"
                          : "Unmatched salt — check spelling"}
                      </span>
                    )}
                  </div>
                </div>

                {/* Editable Raw Brand Name Input */}
                <input
                  type="text"
                  value={item.raw_name}
                  onChange={(e) =>
                    onUpdateItem(item.id, { raw_name: e.target.value, ocr_confidence: 1.0 })
                  }
                  onClick={(e) => e.stopPropagation()}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                  placeholder="Medicine name"
                />

                {/* Dribbble Pill-Shaped Segmented Chips for Frequency & Meal Anchor */}
                <div
                  className="mt-2.5 flex flex-wrap items-center justify-between gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="inline-flex flex-wrap items-center gap-1 rounded-2xl bg-slate-100/80 p-1">
                    {FREQ_OPTIONS.map((opt) => {
                      const active = item.frequency === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => onUpdateItem(item.id, { frequency: opt.value })}
                          className={`rounded-xl px-2 py-1 text-[11px] font-bold tabular-nums transition cursor-pointer ${
                            active
                              ? "bg-[#0F766E] text-white shadow-2xs"
                              : "text-slate-600 hover:bg-white hover:text-slate-900"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="inline-flex flex-wrap items-center gap-1 rounded-2xl bg-slate-100/80 p-1">
                    {MEAL_OPTIONS.map((m) => {
                      const active = item.meal === m.value;
                      return (
                        <button
                          key={m.value}
                          type="button"
                          onClick={() => onUpdateItem(item.id, { meal: m.value })}
                          className={`rounded-xl px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                            active
                              ? "bg-slate-900 text-white shadow-2xs"
                              : "text-slate-600 hover:bg-white hover:text-slate-900"
                          }`}
                        >
                          {lang === "hi" ? m.hi : m.en}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <p className="mt-2 text-[11px] text-slate-600 leading-relaxed">
                  {lang === "hi" ? item.info_hi : item.info_en}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
