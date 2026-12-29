"use client";

import React, { useState } from "react";
import { Contrast, RotateCw, ZoomIn, ZoomOut } from "lucide-react";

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
    <div className="flex flex-col rounded-xl border border-[#161615] bg-[#FFFDF9] overflow-hidden">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4CEC1] bg-[#EAE5DA]/55 px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-stone-500">
              SOURCE DOCUMENT
            </span>
          </div>
          <h2 className="font-editorial text-lg font-bold text-[#161615] truncate">
            {lang === "hi" ? "Asli Parcha (Folio View)" : "Original Prescription"}
          </h2>
        </div>

        {/* Hardware Optical Controls */}
        <div className="inline-flex items-center gap-1 rounded-lg border border-[#D4CEC1] bg-[#FFFDF9] p-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.15).toFixed(2))))}
            className="rounded p-1.5 text-[#161615] hover:bg-[#EAE5DA] transition cursor-pointer"
            title="Zoom out"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-[38px] text-center font-mono text-[11px] font-bold tabular-nums text-[#161615]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
            className="rounded p-1.5 text-[#161615] hover:bg-[#EAE5DA] transition cursor-pointer"
            title="Zoom in"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setRotation((r) => (r + 90) % 360)}
            className="rounded p-1.5 text-[#161615] hover:bg-[#EAE5DA] transition cursor-pointer"
            title="Rotate 90 degrees"
          >
            <RotateCw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setHighContrast((c) => !c)}
            className={`flex items-center gap-1 rounded px-2 py-1 font-mono text-[10px] font-bold uppercase transition cursor-pointer ${
              highContrast
                ? "bg-[#161615] text-[#F4F1EA]"
                : "text-[#161615] hover:bg-[#EAE5DA]"
            }`}
            title="Toggle ink contrast"
          >
            <Contrast className="h-3 w-3" />
            <span>{lang === "hi" ? "Ink" : "Boost"}</span>
          </button>
        </div>
      </div>

      {/* Architectural Drafting Table Viewport */}
      <div className="relative min-h-[430px] max-h-[620px] overflow-auto bg-folio-grid p-4 sm:p-5 flex items-center justify-center">
        {uploadedPreviewUrl ? (
          <div className="relative p-2.5 bg-[#161615] rounded-lg shadow-md">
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
                className="max-h-[460px] rounded object-contain bg-white"
              />
            </div>
          </div>
        ) : (
          /* Authentic Clinic Slip Ledger Sheet with Interactive Line Selection */
          <div
            className={`w-full max-w-[440px] rounded-md border border-[#161615] bg-[#FFFDF9] p-5 shadow-[6px_6px_0px_#D4CEC1] transition-all duration-200 ${
              highContrast ? "contrast-150 grayscale" : ""
            }`}
            style={{ transform: `scale(${zoom}) rotate(${rotation}deg)` }}
          >
            <div className="border-b-2 border-[#161615] pb-3 flex justify-between items-start gap-2">
              <div className="min-w-0">
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#161615] leading-snug">
                  {prescription?.clinic || "Community Health OPD"}
                </p>
                <p className="font-mono text-[10px] text-stone-500 mt-0.5">
                  REG. UP-MC-48219 // GENERAL MEDICINE
                </p>
              </div>
              <span className="shrink-0 whitespace-nowrap border border-[#161615] bg-[#EAE5DA] px-2 py-0.5 font-mono text-[10px] font-bold text-[#161615]">
                {prescription?.date || "OPD RX"}
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap justify-between gap-2 font-mono text-[11px] text-stone-700 border-b border-dashed border-[#D4CEC1] pb-2.5">
              <span>
                <strong>PT:</strong> {prescription?.patient || "OPD Case"}
              </span>
              <span>
                <strong>DX:</strong> {prescription?.notes || "Consultation"}
              </span>
            </div>

            <div className="mt-3">
              <div className="flex items-center justify-between mb-2">
                <span className="font-editorial text-2xl italic font-bold text-[#1D4ED8]">Rx</span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-stone-500">
                  {lang === "hi" ? "Click row -> focus" : "Tap line to inspect"}
                </span>
              </div>
              <div className="space-y-1.5">
                {items.map((item, idx) => {
                  const isFocused = activeItemId === item.id;
                  return (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => onFocusItem?.(item.id)}
                      className={`w-full text-left rounded-md px-3 py-2 border transition-all cursor-pointer ${
                        isFocused
                          ? "border-[#161615] bg-amber-100/90 shadow-[2px_2px_0px_#161615]"
                          : item.needs_review
                          ? "border-amber-400 bg-amber-50/70 hover:bg-amber-100/60"
                          : "border-transparent hover:border-[#D4CEC1] hover:bg-[#F4F1EA]/70"
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-hand text-xl font-semibold text-[#1E3A8A] tracking-wide">
                          {idx + 1}. {item.raw_name}
                        </span>
                        <span className="font-hand text-base font-semibold text-[#1D4ED8] shrink-0">
                          {item.frequency} · {item.meal} ({item.days}d)
                        </span>
                      </div>
                      {item.needs_review ? (
                        <p className="font-mono text-[10px] font-bold text-[#B45309] mt-0.5 uppercase">
                          VERIFY HANDWRITING ({Math.round(item.ocr_confidence * 100)}% OCR)
                        </p>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 flex justify-end border-t border-[#D4CEC1] pt-2">
              <span className="font-hand text-lg text-[#1E3A8A] italic">Dr. R. K. Verma (MBBS)</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
