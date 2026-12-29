"use client";

import React, { useMemo, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  Check,
  Edit3,
  FlaskConical,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";

import PillShapeIcon from "./PillShapeIcon";
import { computeSaltHighlights } from "../lib/saltHighlights";

const FREQ_OPTIONS = ["1-0-1", "1-1-1", "1-0-0", "0-1-0", "0-0-1", "SOS"];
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
  const [editingId, setEditingId] = useState(null);

  const { repeatedList, repeatedSaltNames } = useMemo(
    () => computeSaltHighlights(items),
    [items]
  );

  const remainingAlerts =
    repeatedList.length > 0 ? alerts.filter((a) => a.code !== "DUPLICATE_SALT") : alerts;

  return (
    <div className="flex flex-col gap-4">
      {/* Top Safety Audit Panel */}
      <div className="rounded-xl border border-[#161615] bg-[#FFFDF9] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4CEC1] bg-[#EAE5DA]/55 px-4 py-3">
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-stone-500">
              ACTIVE-SALT DETERMINISTIC ENGINE
            </span>
            <h2 className="font-editorial text-lg font-bold text-[#161615]">
              {lang === "hi"
                ? "Suraksha Jaanch & Salt Audit"
                : "Safety & Active-Salt Audit"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onRecheck}
            disabled={rechecking}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#161615] bg-[#161615] px-3.5 py-2 font-mono text-xs font-bold uppercase text-[#F4F1EA] hover:bg-stone-800 disabled:opacity-60 transition cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${rechecking ? "animate-spin" : ""}`} />
            <span>{lang === "hi" ? "Re-Check" : "Recheck Safety"}</span>
          </button>
        </div>

        <div className="p-4 space-y-3">
          {/* Top Hazard Banner: Prominent Carbon + Vermilion Repeat-Salt Alert */}
          {repeatedList.length > 0 ? (
            <div className="overflow-hidden rounded-lg border-2 border-[#E13B22] bg-[#FFF5F3]">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#161615] px-3.5 py-2 text-[#F4F1EA]">
                <div className="flex items-center gap-2">
                  <AlertOctagon className="h-4 w-4 text-[#FF5A3D] shrink-0" />
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#FF5A3D]">
                    {lang === "hi" ? "REPEAT SALT WARNING" : "REPEAT SALT OVERLAP"}
                  </span>
                </div>
                <span className="font-mono text-xs font-bold text-white">
                  {repeatedList
                    .map((r) => `${r.salt} · ${r.occurrences.length} meds · ${r.totalMg} mg/day`)
                    .join(" | ")}
                </span>
              </div>

              <div className="p-3.5 space-y-2.5">
                <p className="text-xs sm:text-sm font-bold text-[#161615] leading-snug">
                  {lang === "hi"
                    ? `Savdhan! ${repeatedList.map((r) => r.salt).join(" & ")} ek se zyada dawaiyon me repeat ho raha hai — double dose se bachein.`
                    : `Duplicate Active Salt detected: ${repeatedList.map((r) => r.salt).join(", ")} repeats across multiple prescribed medicines.`}
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {repeatedList.map((rep) =>
                    rep.occurrences.map((occ) => (
                      <button
                        key={`${rep.salt}-${occ.itemId}`}
                        type="button"
                        onClick={() => onFocusItem(occ.itemId)}
                        className="inline-flex items-center gap-1.5 rounded border border-[#E13B22]/40 bg-white px-2.5 py-1 font-mono text-[11px] font-bold text-[#161615] hover:border-[#161615] transition cursor-pointer"
                      >
                        <span>{occ.brand}:</span>
                        <span className="text-[#E13B22]">
                          {rep.salt} {occ.mgPerDose}mg
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          ) : null}

          {/* Secondary Clinical Alerts (Interactions / Handwriting Verify) */}
          {alerts.length === 0 && repeatedList.length === 0 ? (
            <div className="rounded-lg border border-[#1B5E3F] bg-[#EEF6F1] p-3 font-mono text-xs font-semibold text-[#1B5E3F]">
              {lang === "hi"
                ? "ALL CLEAR // Koi duplicate salt ya interaction nahi mila."
                : "ALL CLEAR // Zero duplicate active salts or major interactions detected."}
            </div>
          ) : remainingAlerts.length > 0 ? (
            <div className="space-y-2">
              {remainingAlerts.map((alert, i) => {
                const isHigh = alert.severity === "HIGH";
                return (
                  <div
                    key={`${alert.code}-${i}`}
                    className={`rounded-lg border border-[#D4CEC1] border-l-4 bg-white p-3 ${
                      isHigh ? "border-l-[#E13B22]" : "border-l-amber-500"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {isHigh ? (
                        <AlertOctagon className="h-4 w-4 text-[#E13B22] shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="text-xs font-bold text-[#161615]">
                          {lang === "hi" ? alert.title_hi : alert.title_en}
                        </p>
                        <p className="text-xs text-stone-600 mt-0.5 leading-relaxed">
                          {lang === "hi" ? alert.detail_hi : alert.detail_en}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}

          {/* Cumulative Salt Daily Strip */}
          {summary?.salt_daily_totals?.length > 0 ? (
            <div className="border-t border-[#EAE5DA] pt-3">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-stone-500 mb-2">
                {lang === "hi" ? "DAILY SALT TOTALS" : "CUMULATIVE DAILY ACTIVE SALTS"}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {summary.salt_daily_totals.map((s) => {
                  const isFlag =
                    (s.salt === "Paracetamol" && s.total_mg > 2000) ||
                    repeatedSaltNames.has(s.salt);
                  return (
                    <span
                      key={s.salt}
                      className={`rounded border px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                        isFlag
                          ? "border-[#E13B22] bg-[#FFF5F3] text-[#E13B22] font-bold"
                          : "border-[#D4CEC1] bg-[#F4F1EA] text-[#161615]"
                      }`}
                    >
                      {s.salt}: {s.total_mg}mg ({s.brands.join(" + ")})
                    </span>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Extracted Medicines Editorial Ledger (Compact Cards + Click-to-Edit Drawer) */}
      <div className="rounded-xl border border-[#161615] bg-[#FFFDF9] overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-[#D4CEC1] bg-[#EAE5DA]/55 px-4 py-3">
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-stone-500">
              {items.length} PRESCRIBED ITEMS
            </span>
            <h3 className="font-editorial text-lg font-bold text-[#161615]">
              {lang === "hi"
                ? "Dawaiyan & Salt Composition"
                : "Medicine & Salt Breakdown"}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              onAddItem();
            }}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#161615] bg-[#FFFDF9] px-3 py-1.5 font-mono text-xs font-bold uppercase text-[#161615] hover:bg-[#161615] hover:text-[#F4F1EA] transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{lang === "hi" ? "Add Med" : "Add Med"}</span>
          </button>
        </div>

        <div className="divide-y divide-[#D4CEC1]">
          {items.map((item) => {
            const focused = activeItemId === item.id;
            const isEditing = editingId === item.id;
            const hasRepeatSalt = (item.salts || []).some((s) =>
              repeatedSaltNames.has(s.salt)
            );

            return (
              <div
                key={item.id}
                onClick={() => onFocusItem(item.id)}
                className={`p-4 transition-colors cursor-pointer ${
                  focused
                    ? "bg-amber-50/70"
                    : hasRepeatSalt
                    ? "bg-[#FFF8F6]"
                    : "bg-[#FFFDF9] hover:bg-[#F4F1EA]/50"
                }`}
              >
                {/* Top Row: Authentic SVG Tablet/Capsule + Name + Status + Edit Trigger */}
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-3 min-w-0">
                    <PillShapeIcon
                      rawName={item.raw_name || item.matched_name}
                      drugClass={item.drug_class}
                      repeatAlert={hasRepeatSalt}
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#161615]">
                          {item.matched_name}
                        </span>
                        {item.raw_name && item.raw_name !== item.matched_name ? (
                          <span className="font-mono text-[10px] text-stone-500">
                            Rx: {item.raw_name}
                          </span>
                        ) : null}
                      </div>
                      <p className="font-mono text-[11px] font-semibold text-stone-600 mt-0.5">
                        {item.frequency} · {item.meal} · {item.days}d ·{" "}
                        <span className="text-stone-500">{item.drug_class}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        item.needs_review
                          ? "bg-amber-200 text-[#161615]"
                          : "bg-[#EEF6F1] text-[#1B5E3F]"
                      }`}
                    >
                      {item.needs_review
                        ? `VERIFY ${Math.round(item.ocr_confidence * 100)}%`
                        : `OK ${Math.round(item.ocr_confidence * 100)}%`}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingId(isEditing ? null : item.id);
                      }}
                      className={`inline-flex items-center gap-1 rounded border px-2 py-1 font-mono text-[10px] font-bold uppercase transition cursor-pointer ${
                        isEditing
                          ? "border-[#161615] bg-[#161615] text-white"
                          : "border-[#D4CEC1] bg-white text-[#161615] hover:border-[#161615]"
                      }`}
                    >
                      {isEditing ? <Check className="h-3 w-3" /> : <Edit3 className="h-3 w-3" />}
                      <span>{isEditing ? "Done" : "Edit"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveItem(item.id);
                      }}
                      className="rounded border border-transparent p-1 text-stone-400 hover:border-[#E13B22]/30 hover:text-[#E13B22] transition cursor-pointer"
                      title="Remove medicine"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Highlighted Salt Composition Bar (Always Visible, Zero Clutter!) */}
                <div
                  className={`mt-2.5 flex flex-wrap items-center gap-1.5 rounded-lg border px-2.5 py-2 ${
                    hasRepeatSalt
                      ? "border-[#E13B22] bg-[#FFF5F3]"
                      : "border-[#D4CEC1] bg-[#F4F1EA]"
                  }`}
                >
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-stone-600 mr-1">
                    <FlaskConical
                      className={`h-3 w-3 ${
                        hasRepeatSalt ? "text-[#E13B22]" : "text-[#1B5E3F]"
                      }`}
                    />
                    {lang === "hi" ? "Salt:" : "Salt Composition:"}
                  </span>

                  {(item.salts || []).length > 0 ? (
                    item.salts.map((s) => {
                      const isDup = repeatedSaltNames.has(s.salt);
                      return (
                        <span
                          key={`${item.id}-${s.salt}`}
                          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[11px] font-bold ${
                            isDup
                              ? "bg-[#E13B22] text-white"
                              : "border border-[#1B5E3F]/30 bg-white text-[#161615]"
                          }`}
                        >
                          <span>
                            {s.salt} {s.mg > 0 ? `${s.mg}mg` : ""}
                          </span>
                          {isDup ? (
                            <span className="rounded-sm bg-[#161615] px-1 text-[9px] text-amber-300">
                              REPEAT
                            </span>
                          ) : null}
                        </span>
                      );
                    })
                  ) : (
                    <span className="font-mono text-[11px] font-semibold text-[#B45309]">
                      Verify spelling to map active salts
                    </span>
                  )}
                </div>

                {/* Concise Instruction Line */}
                <p className="mt-2 text-xs text-stone-600">
                  {lang === "hi" ? item.info_hi : item.info_en}
                </p>

                {/* Clean Expandable Editor Drawer (Only Opens When User Clicks Edit) */}
                {isEditing ? (
                  <div
                    className="mt-3 rounded-lg border border-[#161615] bg-[#EAE5DA]/60 p-3 space-y-2.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={item.raw_name}
                        onChange={(e) =>
                          onUpdateItem(item.id, { raw_name: e.target.value, ocr_confidence: 1.0 })
                        }
                        className="flex-1 min-w-[180px] rounded border border-[#161615] bg-white px-2.5 py-1.5 font-mono text-xs font-bold text-[#161615] focus:outline-none"
                        placeholder="Medicine name"
                      />
                      <button
                        type="button"
                        onClick={() => onRecheck()}
                        className="rounded border border-[#161615] bg-[#161615] px-3 py-1.5 font-mono text-[11px] font-bold uppercase text-white hover:bg-stone-800 cursor-pointer"
                      >
                        Apply & Re-Audit
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <div className="inline-flex flex-wrap gap-1">
                        {FREQ_OPTIONS.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => onUpdateItem(item.id, { frequency: opt })}
                            className={`rounded border px-2 py-1 font-mono text-[11px] font-bold transition cursor-pointer ${
                              item.frequency === opt
                                ? "border-[#161615] bg-[#161615] text-white"
                                : "border-[#D4CEC1] bg-white text-[#161615]"
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>

                      <div className="inline-flex flex-wrap gap-1">
                        {MEAL_OPTIONS.map((m) => (
                          <button
                            key={m.value}
                            type="button"
                            onClick={() => onUpdateItem(item.id, { meal: m.value })}
                            className={`rounded border px-2 py-1 font-mono text-[11px] font-bold transition cursor-pointer ${
                              item.meal === m.value
                                ? "border-[#1B5E3F] bg-[#1B5E3F] text-white"
                                : "border-[#D4CEC1] bg-white text-[#161615]"
                            }`}
                          >
                            {lang === "hi" ? m.hi : m.en}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
