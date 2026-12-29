"use client";

import React, { useMemo, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  Check,
  CheckCircle2,
  Edit3,
  FlaskConical,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";

import PillShapeIcon from "./PillShapeIcon";
import { getAlertCopy, getMedField, pickLang } from "../lib/i18n";
import { computeSaltHighlights } from "../lib/saltHighlights";

const FREQ_OPTIONS = ["1-0-1", "1-1-1", "1-0-0", "0-1-0", "0-0-1", "SOS"];
const MEAL_OPTIONS = [
  { value: "AC", en: "Before Food (AC)", hi: "खाली पेट (AC)", hinglish: "Khali Pet (AC)" },
  { value: "PC", en: "After Food (PC)", hi: "खाने के बाद (PC)", hinglish: "Khane Baad (PC)" },
  { value: "HS", en: "Bedtime (HS)", hi: "सोने से पहले (HS)", hinglish: "Sone Pehle (HS)" },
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
      {/* Safety Warnings & Salt Overlap Banner */}
      <div className="figma-card rounded-3xl p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              {pickLang(lang, {
                en: "Safety & Active-Salt Audit",
                hi: "दवाई सुरक्षा और सॉल्ट जाँच",
                hinglish: "Suraksha & Salt Composition Check",
              })}
            </h2>
            <p className="text-xs text-slate-500">
              {summary?.total_medicines || items.length}{" "}
              {pickLang(lang, {
                en: "medicines scanned",
                hi: "दवाइयाँ स्कैन की गईं",
                hinglish: "dawaiyan check ki gayi",
              })}
            </p>
          </div>

          <button
            type="button"
            onClick={onRecheck}
            disabled={rechecking}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#246BFD] px-4 py-2 text-xs font-bold text-white shadow-sm shadow-blue-600/20 hover:bg-[#1B55DB] disabled:opacity-60 transition cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${rechecking ? "animate-spin" : ""}`} />
            <span>
              {pickLang(lang, {
                en: "Recheck Safety",
                hi: "फिर से जाँचें",
                hinglish: "Safety Re-Check",
              })}
            </span>
          </button>
        </div>

        {/* PROMINENT TOP RED / AMBER REPEAT SALT WARNING CARD */}
        {repeatedList.length > 0 ? (
          <div className="rounded-2xl border-2 border-rose-400 bg-gradient-to-r from-rose-50 via-red-50 to-amber-50 p-4 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white">
                <AlertOctagon className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <span className="inline-block rounded-full bg-rose-600 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                  {pickLang(lang, {
                    en: "REPEATED SALT WARNING",
                    hi: "चेतावनी: सॉल्ट दोहराया गया",
                    hinglish: "REPEAT SALT WARNING",
                  })}
                </span>
                <p className="text-sm font-extrabold text-rose-950">
                  {pickLang(lang, {
                    en: `Duplicate Active Salt: ${repeatedList.map((r) => `${r.salt} (${r.totalMg} mg/day)`).join(", ")}`,
                    hi: `सावधान! ${repeatedList.map((r) => r.salt).join(" और ")} एक से ज्यादा दवाइयों में दोहराया जा रहा है (${repeatedList.map((r) => r.totalMg).join(", ")} mg/दिन)!`,
                    hinglish: `Savdhan! ${repeatedList.map((r) => r.salt).join(" & ")} ek se zyada dawaiyon me repeat ho raha hai (${repeatedList.map((r) => r.totalMg).join(", ")} mg/day)!`,
                  })}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 pl-0 sm:pl-11">
              {repeatedList.map((rep) =>
                rep.occurrences.map((occ) => (
                  <button
                    key={`${rep.salt}-${occ.itemId}`}
                    type="button"
                    onClick={() => onFocusItem(occ.itemId)}
                    className="inline-flex items-center gap-1 rounded-full border border-rose-300 bg-white px-3 py-1 text-xs font-bold text-rose-950 shadow-2xs hover:bg-rose-50 cursor-pointer"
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

        {/* Secondary Warnings */}
        {alerts.length === 0 && repeatedList.length === 0 ? (
          <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs font-bold text-emerald-900">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>
              {pickLang(lang, {
                en: "No overlapping active salts or major interactions found.",
                hi: "कोई दोहराया सॉल्ट या बड़ा खतरा नहीं मिला।",
                hinglish: "Koi duplicate salt ya interaction nahi mila.",
              })}
            </span>
          </div>
        ) : remainingAlerts.length > 0 ? (
          <div className="space-y-2">
            {remainingAlerts.map((alert, i) => {
              const isHigh = alert.severity === "HIGH";
              const copy = getAlertCopy(alert, lang);
              return (
                <div
                  key={`${alert.code}-${i}`}
                  className={`rounded-2xl border p-3.5 ${
                    isHigh
                      ? "border-rose-200 bg-rose-50 text-rose-950"
                      : "border-amber-200 bg-amber-50/80 text-amber-950"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {isHigh ? (
                      <AlertOctagon className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="text-xs font-extrabold">{copy.title}</p>
                      <p className="text-xs opacity-90 mt-0.5 leading-relaxed">{copy.detail}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}

        {/* Daily Salt Load Pills */}
        {summary?.salt_daily_totals?.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {summary.salt_daily_totals.map((s) => {
              const flagged =
                (s.salt === "Paracetamol" && s.total_mg > 2000) ||
                repeatedSaltNames.has(s.salt);
              return (
                <span
                  key={s.salt}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-bold tabular-nums ${
                    flagged
                      ? "border-rose-300 bg-rose-50 text-rose-800"
                      : "border-slate-200 bg-[#F8FAFC] text-slate-700"
                  }`}
                >
                  {s.salt}: {s.total_mg}mg
                </span>
              );
            })}
          </div>
        ) : null}
      </div>

      {/* Remio-Style Medicine Cards with Highlighted Salt Composition & Working/Uses */}
      <div className="figma-card rounded-3xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-extrabold text-slate-900">
            {pickLang(lang, {
              en: "Scanned Medicines & Salt Composition",
              hi: "स्कैन की गई दवाइयाँ व सॉल्ट विवरण",
              hinglish: "Scanned Dawaiyan & Salt Composition",
            })}
          </h3>
          <button
            type="button"
            onClick={onAddItem}
            className="inline-flex items-center gap-1 rounded-full bg-[#EEF4FF] px-3 py-1.5 text-xs font-bold text-[#246BFD] hover:bg-blue-100 transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{pickLang(lang, { en: "Add", hi: "जोड़ें", hinglish: "Add" })}</span>
          </button>
        </div>

        <div className="space-y-3">
          {items.map((item) => {
            const focused = activeItemId === item.id;
            const isEditing = editingId === item.id;
            const hasRepeatSalt = (item.salts || []).some((s) =>
              repeatedSaltNames.has(s.salt)
            );
            const workingText = getMedField(item, "working", lang);
            const usesText = getMedField(item, "uses", lang) || getMedField(item, "info", lang);

            return (
              <div
                key={item.id}
                onClick={() => onFocusItem(item.id)}
                className={`rounded-2xl border p-4 transition cursor-pointer ${
                  focused
                    ? "border-[#246BFD] ring-2 ring-[#246BFD]/15 bg-[#F8FBFF]"
                    : hasRepeatSalt
                    ? "border-rose-300 bg-rose-50/25"
                    : "border-slate-200 bg-white hover:border-blue-200"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-3 min-w-0">
                    <PillShapeIcon
                      rawName={item.raw_name || item.matched_name}
                      drugClass={item.drug_class}
                      repeatAlert={hasRepeatSalt}
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold text-slate-900">
                          {item.matched_name}
                        </span>
                        <span className="rounded-full bg-[#EEF4FF] px-2.5 py-0.5 text-[10px] font-bold text-[#246BFD]">
                          {item.drug_class}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-500 mt-0.5">
                        {item.frequency} · {item.meal} · {item.days}d
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        item.needs_review
                          ? "bg-amber-100 text-amber-900"
                          : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {item.needs_review
                        ? `OCR ${Math.round(item.ocr_confidence * 100)}%`
                        : "Verified"}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingId(isEditing ? null : item.id);
                      }}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                        isEditing
                          ? "border-[#246BFD] bg-[#246BFD] text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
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
                      className="rounded-full p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                      title="Delete medicine"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Highlighted Salt Composition Pill Bar */}
                <div
                  className={`mt-3 rounded-xl border px-3 py-2 flex flex-wrap items-center gap-1.5 ${
                    hasRepeatSalt
                      ? "border-rose-300 bg-rose-50/75"
                      : "border-blue-100 bg-[#F4F8FF]"
                  }`}
                >
                  <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-slate-600 mr-1">
                    <FlaskConical
                      className={`h-3.5 w-3.5 ${
                        hasRepeatSalt ? "text-rose-600" : "text-[#246BFD]"
                      }`}
                    />
                    {pickLang(lang, {
                      en: "Salt Composition:",
                      hi: "सॉल्ट घटक:",
                      hinglish: "Salt Composition:",
                    })}
                  </span>
                  {(item.salts || []).map((s) => {
                    const dup = repeatedSaltNames.has(s.salt);
                    return (
                      <span
                        key={`${item.id}-${s.salt}`}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                          dup
                            ? "bg-rose-600 text-white"
                            : "bg-white border border-blue-200 text-slate-900"
                        }`}
                      >
                        <span>
                          {s.salt} {s.mg > 0 ? `${s.mg}mg` : ""}
                        </span>
                        {dup ? (
                          <span className="rounded-full bg-amber-300 px-1.5 text-[9px] text-rose-950">
                            REPEAT
                          </span>
                        ) : null}
                      </span>
                    );
                  })}
                </div>

                {/* Clear Uses + Working Summary in Selected Language */}
                <div className="mt-2.5 space-y-1 text-xs text-slate-600 leading-relaxed">
                  {usesText ? (
                    <p>
                      <strong className="text-slate-800">
                        {pickLang(lang, { en: "Use:", hi: "उपयोग:", hinglish: "Kisliye Use:" })}
                      </strong>{" "}
                      {usesText}
                    </p>
                  ) : null}
                  {workingText ? (
                    <p className="text-[11px] text-slate-500">
                      <strong className="text-slate-700">
                        {pickLang(lang, {
                          en: "How it works:",
                          hi: "कैसे काम करती है:",
                          hinglish: "Kaise Kaam Karti Hai:",
                        })}
                      </strong>{" "}
                      {workingText}
                    </p>
                  ) : null}
                </div>

                {isEditing ? (
                  <div
                    className="mt-3 rounded-2xl bg-[#F8FAFC] border border-blue-100 p-3 space-y-2.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex flex-wrap gap-2">
                      <input
                        type="text"
                        value={item.raw_name}
                        onChange={(e) =>
                          onUpdateItem(item.id, { raw_name: e.target.value, ocr_confidence: 1.0 })
                        }
                        className="flex-1 min-w-[170px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-[#246BFD] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => onRecheck()}
                        className="rounded-full bg-[#246BFD] px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        Apply & Recheck
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <div className="inline-flex flex-wrap gap-1">
                        {FREQ_OPTIONS.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => onUpdateItem(item.id, { frequency: opt })}
                            className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                              item.frequency === opt
                                ? "bg-[#246BFD] text-white"
                                : "bg-white border border-slate-200 text-slate-700"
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
                            className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                              item.meal === m.value
                                ? "bg-slate-900 text-white"
                                : "bg-white border border-slate-200 text-slate-700"
                            }`}
                          >
                            {pickLang(lang, m)}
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
