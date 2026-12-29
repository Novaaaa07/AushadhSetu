"use client";

import React from "react";
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
} from "lucide-react";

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
  return (
    <div className="flex flex-col gap-4">
      {/* Deterministic Safety Alerts Card */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                summary?.high_risk_alerts > 0
                  ? "bg-red-50 text-red-600"
                  : "bg-emerald-50 text-emerald-700"
              }`}
            >
              {summary?.high_risk_alerts > 0 ? (
                <ShieldAlert className="h-4 w-4" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                {lang === "hi" ? "Suraksha Jaanch (Active-Salt Check)" : "Deterministic Salt & Safety Audit"}
              </h2>
              <p className="text-[11px] text-slate-500">
                {summary?.total_medicines || 0}{" "}
                {lang === "hi" ? "dawaiyan · High Risk:" : "medicines · High Risk:"}{" "}
                <strong className={summary?.high_risk_alerts > 0 ? "text-red-600" : "text-emerald-700"}>
                  {summary?.high_risk_alerts || 0}
                </strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onRecheck}
            disabled={rechecking}
            className="flex items-center gap-1.5 rounded-xl bg-teal-700 px-3 py-2 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${rechecking ? "animate-spin" : ""}`} />
            {lang === "hi" ? "Safety Re-Check" : "Recheck Safety"}
          </button>
        </div>

        {/* Alerts List */}
        {alerts.length === 0 ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs font-medium text-emerald-900">
            {lang === "hi"
              ? "Koi duplicate salt ya khatarnak interaction nahi mila. (Doctor/Pharmacist se final confirm karein.)"
              : "No duplicate salts or major known interactions flagged in this schedule."}
          </div>
        ) : (
          <div className="space-y-2">
            {alerts.map((alert, i) => {
              const isHigh = alert.severity === "HIGH";
              const isMod = alert.severity === "MODERATE";
              return (
                <div
                  key={`${alert.code}-${i}`}
                  className={`rounded-xl border p-3 ${
                    isHigh
                      ? "border-red-300 bg-red-50 text-red-950"
                      : isMod
                      ? "border-amber-300 bg-amber-50 text-amber-950"
                      : "border-amber-200 bg-amber-50/60 text-slate-900"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {isHigh ? (
                      <AlertOctagon className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold">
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
        )}

        {/* Active Salt Cumulative Totals */}
        {summary?.salt_daily_totals?.length > 0 ? (
          <div className="pt-1">
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1.5">
              {lang === "hi" ? "Kul Daily Active Salt Load" : "Daily Active Salt Accumulation"}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {summary.salt_daily_totals.map((s) => {
                const isHeavy = s.salt === "Paracetamol" && s.total_mg > 2000;
                return (
                  <span
                    key={s.salt}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                      isHeavy
                        ? "border-red-300 bg-red-50 text-red-800"
                        : "border-slate-200 bg-slate-50 text-slate-700"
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

      {/* Editable Extracted Medicines List */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            {lang === "hi" ? "Extracted Dawaiyan (Click karke Edit/Verify karein)" : "Extracted Medicines (Human-in-the-Loop Verify)"}
          </h3>
          <button
            type="button"
            onClick={onAddItem}
            className="flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-800 hover:bg-teal-100 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            {lang === "hi" ? "Add" : "Add Med"}
          </button>
        </div>

        <div className="space-y-2.5">
          {items.map((item) => {
            const focused = activeItemId === item.id;
            return (
              <div
                key={item.id}
                onClick={() => onFocusItem(item.id)}
                className={`rounded-xl border p-3 transition-all cursor-pointer ${
                  focused
                    ? "border-teal-600 ring-2 ring-teal-100 bg-teal-50/20"
                    : item.needs_review
                    ? "border-amber-300 bg-amber-50/40"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-teal-800">
                      {item.matched_name}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      {item.drug_class}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        item.needs_review
                          ? "bg-amber-100 text-amber-900"
                          : "bg-emerald-100 text-emerald-800"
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
                      className="rounded-md p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      title="Remove medicine"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <input
                    type="text"
                    value={item.raw_name}
                    onChange={(e) =>
                      onUpdateItem(item.id, { raw_name: e.target.value, ocr_confidence: 1.0 })
                    }
                    className="sm:col-span-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                    placeholder="Medicine name"
                  />
                  <select
                    value={item.frequency}
                    onChange={(e) => onUpdateItem(item.id, { frequency: e.target.value })}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-800 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="1-0-1">1-0-1 (Subah-Raat)</option>
                    <option value="1-1-1">1-1-1 (3 Times)</option>
                    <option value="1-0-0">1-0-0 (Subah OD)</option>
                    <option value="0-1-0">0-1-0 (Dopahar)</option>
                    <option value="0-0-1">0-0-1 (Raat HS)</option>
                    <option value="SOS">SOS (Zaroorat par)</option>
                  </select>
                  <select
                    value={item.meal}
                    onChange={(e) => onUpdateItem(item.id, { meal: e.target.value })}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-800 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="PC">PC (Khane ke baad)</option>
                    <option value="AC">AC (Khali pet)</option>
                    <option value="HS">HS (Sone se pehle)</option>
                  </select>
                </div>

                <p className="mt-1.5 text-[11px] text-slate-600">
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
