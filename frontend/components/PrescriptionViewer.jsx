"use client";

import React, { useState } from "react";
import { Contrast, FileText, RotateCw, ScanLine, ZoomIn, ZoomOut } from "lucide-react";

export default function PrescriptionViewer({
  prescription,
  items,
  uploadedPreviewUrl,
  activeItemId,
  onFocusItem,
  lang,
}) {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [highContrast, setHighContrast] = useState(false);

  return (
    <div className="flex flex-col rounded-3xl border border-slate-200/80 bg-white shadow-2xs overflow-hidden">
      {/* Studio Scanner Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-white px-4 py-3.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
            <FileText className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-slate-900 truncate">
              {lang === "hi" ? "Asli Parcha (Scanner View)" : "Original Prescription"}
            </h2>
            <p className="text-[11px] text-slate-500 truncate">
              {prescription?.clinic || "Clinic Capture"} · {prescription?.date || "Today"}
            </p>
          </div>
        </div>

        {/* Floating Pill Scanner Controls */}
        <div className="inline-flex items-center gap-1 rounded-full border border-slate-200/90 bg-[#F8FAFB] p-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.15).toFixed(2))))}
            className="rounded-full p-1.5 text-slate-600 hover:bg-white hover:shadow-2xs transition cursor-pointer"
            title="Zoom out"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-[38px] text-center text-[11px] font-bold tabular-nums text-slate-700">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
            className="rounded-full p-1.5 text-slate-600 hover:bg-white hover:shadow-2xs transition cursor-pointer"
            title="Zoom in"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setRotation((r) => (r + 90) % 360)}
            className="rounded-full p-1.5 text-slate-600 hover:bg-white hover:shadow-2xs transition cursor-pointer"
            title="Rotate 90 degrees"
          >
            <RotateCw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setHighContrast((c) => !c)}
            className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
              highContrast
                ? "bg-[#0F766E] text-white shadow-2xs"
                : "text-slate-700 hover:bg-white"
            }`}
            title="Toggle ink contrast"
          >
            <Contrast className="h-3 w-3" />
            <span className="hidden sm:inline">{lang === "hi" ? "Ink Filter" : "Ink Boost"}</span>
          </button>
        </div>
      </div>

      {/* Dot-Grid Studio Document Viewport */}
      <div className="relative min-h-[410px] max-h-[600px] overflow-auto bg-dot-clinical p-4 sm:p-5 flex items-center justify-center">
        {uploadedPreviewUrl ? (
          <div className="relative p-2">
            {/* Scanner Reticle Corners */}
            <span className="pointer-events-none absolute top-0 left-0 h-5 w-5 border-t-2 border-l-2 border-teal-600/70 rounded-tl-lg" />
            <span className="pointer-events-none absolute top-0 right-0 h-5 w-5 border-t-2 border-r-2 border-teal-600/70 rounded-tr-lg" />
            <span className="pointer-events-none absolute bottom-0 left-0 h-5 w-5 border-b-2 border-l-2 border-teal-600/70 rounded-bl-lg" />
            <span className="pointer-events-none absolute bottom-0 right-0 h-5 w-5 border-b-2 border-r-2 border-teal-600/70 rounded-br-lg" />
            <div
              className="transition-transform duration-200 origin-center"
              style={{
                transform: `scale(${zoom}) rotate(${rotation}deg)`,
                filter: highContrast ? "contrast(1.45) grayscale(1)" : "none",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- local ObjectURL photo transform preview */}
              <img
                src={uploadedPreviewUrl}
                alt="Uploaded medical prescription"
                className="max-h-[470px] rounded-2xl border border-slate-300/90 shadow-md object-contain bg-white"
              />
            </div>
          </div>
        ) : (
          /* Crisp Synthetic OPD Slip with Bidirectional Line Highlight & Reticle Frame */
          <div
            className={`w-full max-w-[440px] rounded-2xl border border-slate-300/80 bg-[#FFFDF9] p-5 shadow-[0_14px_34px_-12px_rgba(15,23,42,0.14)] transition-all duration-200 ${
              highContrast ? "contrast-150 grayscale" : ""
            }`}
            style={{ transform: `scale(${zoom}) rotate(${rotation}deg)` }}
          >
            <div className="border-b-2 border-teal-800/80 pb-3 flex justify-between items-start gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-teal-800 leading-snug">
                  {prescription?.clinic || "Community Health OPD"}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Reg. No: UP-MC-48219 · General Medicine
                </p>
              </div>
              <span className="shrink-0 whitespace-nowrap rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-800 border border-teal-200">
                {prescription?.date || "OPD Rx"}
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap justify-between gap-2 text-xs text-slate-600 border-b border-dashed border-slate-300 pb-2.5">
              <span>
                <strong>Patient:</strong> {prescription?.patient || "OPD Case"}
              </span>
              <span>
                <strong>Dx:</strong> {prescription?.notes || "Consultation"}
              </span>
            </div>

            <div className="mt-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-2xl font-serif italic font-bold text-blue-900">Rx</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                  <ScanLine className="h-3 w-3 text-teal-700" />
                  {lang === "hi" ? "Line par click karein" : "Click row to inspect"}
                </span>
              </div>
              <div className="space-y-2">
                {items.map((item, idx) => {
                  const isFocused = activeItemId === item.id;
                  return (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => onFocusItem?.(item.id)}
                      className={`w-full text-left rounded-xl px-3 py-2 border transition-all cursor-pointer ${
                        isFocused
                          ? "border-amber-500 bg-amber-100/80 ring-2 ring-amber-300/70"
                          : item.needs_review
                          ? "border-amber-300/80 bg-amber-50/70 hover:bg-amber-100/50"
                          : "border-transparent hover:bg-teal-50/50 hover:border-teal-200/70"
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-hand text-xl font-semibold text-blue-950 tracking-wide">
                          {idx + 1}. {item.raw_name}
                        </span>
                        <span className="font-hand text-base font-semibold text-blue-800 shrink-0">
                          {item.frequency} · {item.meal} ({item.days}d)
                        </span>
                      </div>
                      {item.needs_review ? (
                        <p className="text-[11px] font-semibold text-amber-800 mt-0.5">
                          Handwriting check ({Math.round(item.ocr_confidence * 100)}% OCR)
                        </p>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 flex justify-end border-t border-slate-200 pt-2">
              <span className="font-hand text-lg text-blue-900 italic">Dr. R. K. Verma (MBBS)</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
