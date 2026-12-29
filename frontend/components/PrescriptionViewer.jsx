"use client";

import React, { useState } from "react";
import { Contrast, FileText, Image as ImageIcon, RotateCw, ZoomIn, ZoomOut } from "lucide-react";

import { pickLang } from "../lib/i18n";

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
  const [viewMode, setViewMode] = useState("auto"); // auto | transcript

  const activePhotoUrl = uploadedPreviewUrl || prescription?.image_url || null;
  const showingPhoto = Boolean(activePhotoUrl) && viewMode !== "transcript";

  return (
    <div className="figma-card rounded-3xl overflow-hidden flex flex-col">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3.5 bg-white">
        <div className="min-w-0">
          <h2 className="text-sm font-extrabold text-slate-900 truncate">
            {pickLang(lang, {
              en: "Original Prescription",
              hi: "असली पर्चा (फोटो व लाइनें)",
              hinglish: "Asli Parcha View",
            })}
          </h2>
          <p className="text-[11px] text-slate-500 truncate">
            {prescription?.clinic || "Clinic Capture"} · {prescription?.date || "Today"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {activePhotoUrl ? (
            <div className="inline-flex rounded-full bg-[#F1F5F9] p-0.5 mr-1">
              <button
                type="button"
                onClick={() => setViewMode("auto")}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                  showingPhoto ? "bg-[#246BFD] text-white" : "text-slate-600"
                }`}
              >
                <ImageIcon className="h-3 w-3" />
                Photo
              </button>
              <button
                type="button"
                onClick={() => setViewMode("transcript")}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                  !showingPhoto ? "bg-[#246BFD] text-white" : "text-slate-600"
                }`}
              >
                <FileText className="h-3 w-3" />
                Lines
              </button>
            </div>
          ) : null}

          <div className="inline-flex items-center gap-0.5 rounded-full bg-[#F1F5F9] p-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.15).toFixed(2))))}
              className="rounded-full p-1 text-slate-600 hover:bg-white cursor-pointer"
              title="Zoom out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-[34px] text-center text-[11px] font-bold tabular-nums text-slate-700">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
              className="rounded-full p-1 text-slate-600 hover:bg-white cursor-pointer"
              title="Zoom in"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setRotation((r) => (r + 90) % 360)}
              className="rounded-full p-1 text-slate-600 hover:bg-white cursor-pointer"
              title="Rotate 90 degrees"
            >
              <RotateCw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setHighContrast((c) => !c)}
              className={`rounded-full p-1 transition cursor-pointer ${
                highContrast ? "bg-[#246BFD] text-white" : "text-slate-600 hover:bg-white"
              }`}
              title="Contrast ink boost"
            >
              <Contrast className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Viewport */}
      <div className="relative min-h-[380px] max-h-[540px] overflow-auto bg-[#F1F5F9] p-4 flex items-center justify-center">
        {showingPhoto ? (
          <div
            className="transition-transform duration-200 origin-center"
            style={{
              transform: `scale(${zoom}) rotate(${rotation}deg)`,
              filter: highContrast ? "contrast(1.4) grayscale(1)" : "none",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- dynamic user upload or bundled sample Rx photo with transform controls */}
            <img
              src={activePhotoUrl}
              alt="Prescription document"
              className="max-h-[450px] rounded-2xl border border-slate-200 shadow-md object-contain bg-white"
            />
          </div>
        ) : (
          <div
            className={`w-full max-w-[440px] rounded-2xl border border-slate-200 bg-white p-5 shadow-md transition-all duration-200 ${
              highContrast ? "contrast-150 grayscale" : ""
            }`}
            style={{ transform: `scale(${zoom}) rotate(${rotation}deg)` }}
          >
            <div className="border-b border-blue-200 pb-2.5 flex justify-between items-start gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#246BFD]">
                  {prescription?.clinic || "Community Health OPD"}
                </p>
                <p className="text-[11px] text-slate-400">
                  {prescription?.patient || "OPD Case"} · {prescription?.notes || ""}
                </p>
              </div>
              <span className="shrink-0 whitespace-nowrap rounded-full bg-[#EEF4FF] px-2.5 py-0.5 text-[11px] font-bold text-[#246BFD]">
                {prescription?.date || "Rx"}
              </span>
            </div>

            <div className="mt-3">
              <span className="text-xl font-serif italic font-bold text-[#246BFD]">Rx</span>
              <div className="mt-2 space-y-2">
                {items.map((item, idx) => {
                  const isFocused = activeItemId === item.id;
                  return (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => onFocusItem?.(item.id)}
                      className={`w-full text-left rounded-xl px-3 py-2 border transition cursor-pointer ${
                        isFocused
                          ? "border-[#246BFD] bg-[#EEF4FF]"
                          : item.needs_review
                          ? "border-amber-300 bg-amber-50/70"
                          : "border-transparent hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-hand text-xl font-semibold text-slate-900">
                          {idx + 1}. {item.raw_name}
                        </span>
                        <span className="font-hand text-base font-semibold text-[#246BFD] shrink-0">
                          {item.frequency} · {item.meal} ({item.days}d)
                        </span>
                      </div>
                      {item.needs_review ? (
                        <p className="text-[10px] font-bold text-amber-800 mt-0.5">
                          Handwriting check ({Math.round(item.ocr_confidence * 100)}%)
                        </p>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
