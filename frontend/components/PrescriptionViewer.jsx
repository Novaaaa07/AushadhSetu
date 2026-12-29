"use client";

import React, { useState } from "react";
import { Contrast, FileText, RotateCw, ZoomIn, ZoomOut } from "lucide-react";

export default function PrescriptionViewer({
  prescription,
  items,
  uploadedPreviewUrl,
  activeItemId,
  lang,
}) {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [highContrast, setHighContrast] = useState(false);

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <FileText className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              {lang === "hi" ? "Asli Parcha (Source View)" : "Original Prescription"}
            </h2>
            <p className="text-[11px] text-slate-500">
              {prescription?.clinic || "Clinic Capture"} · {prescription?.date || "Today"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.15).toFixed(2))))}
            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100"
            title="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="min-w-[42px] text-center text-xs font-semibold text-slate-600">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100"
            title="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setRotation((r) => (r + 90) % 360)}
            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100"
            title="Rotate 90 degrees"
          >
            <RotateCw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setHighContrast((c) => !c)}
            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              highContrast
                ? "border-teal-700 bg-teal-700 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
            }`}
            title="Toggle ink contrast"
          >
            <Contrast className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{lang === "hi" ? "Ink Filter" : "Ink Boost"}</span>
          </button>
        </div>
      </div>

      {/* Document Viewport */}
      <div className="relative min-h-[370px] max-h-[540px] overflow-auto bg-[#F4F5F2] p-4 flex items-center justify-center">
        {uploadedPreviewUrl ? (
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
              className="max-h-[460px] rounded-xl border border-slate-300 shadow-sm object-contain bg-white"
            />
          </div>
        ) : (
          /* Realistic Synthetic Clinic Pad for Sample Cases with Live Row Highlighting */
          <div
            className={`w-full max-w-[440px] rounded-xl border border-slate-300 bg-[#FFFDF8] p-5 shadow-md transition-all duration-200 ${
              highContrast ? "contrast-150 grayscale" : ""
            }`}
            style={{ transform: `scale(${zoom}) rotate(${rotation}deg)` }}
          >
            <div className="border-b-2 border-teal-800/80 pb-2.5 flex justify-between items-start">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-teal-800">
                  {prescription?.clinic || "Community Health OPD"}
                </p>
                <p className="text-[11px] text-slate-500">Reg. No: UP-MC-48219 · General Medicine</p>
              </div>
              <span className="shrink-0 whitespace-nowrap rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-teal-800 border border-teal-200">
                {prescription?.date || "OPD Rx"}
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap justify-between gap-2 text-xs text-slate-600 border-b border-dashed border-slate-300 pb-2">
              <span>
                <strong>Patient:</strong> {prescription?.patient || "OPD Case"}
              </span>
              <span>
                <strong>Dx:</strong> {prescription?.notes || "Consultation"}
              </span>
            </div>

            <div className="mt-3">
              <div className="text-2xl font-serif italic font-bold text-blue-900 mb-2">Rx</div>
              <div className="space-y-2.5">
                {items.map((item, idx) => {
                  const isFocused = activeItemId === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`rounded-lg px-3 py-2 border transition-all ${
                        isFocused
                          ? "border-amber-500 bg-amber-100/80 ring-2 ring-amber-300"
                          : item.needs_review
                          ? "border-amber-300/80 bg-amber-50/70"
                          : "border-transparent hover:bg-blue-50/40"
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-hand text-xl font-semibold text-blue-950 tracking-wide">
                          {idx + 1}. {item.raw_name}
                        </span>
                        <span className="font-hand text-base font-semibold text-blue-800">
                          {item.frequency} · {item.meal} ({item.days}d)
                        </span>
                      </div>
                      {item.needs_review ? (
                        <p className="text-[11px] font-semibold text-amber-800 mt-0.5">
                          Handwriting check ({Math.round(item.ocr_confidence * 100)}% OCR)
                        </p>
                      ) : null}
                    </div>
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
