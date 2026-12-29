"use client";

import React from "react";
import { Check, Moon, Printer, Sun, Sunrise, Volume2, VolumeX, Zap } from "lucide-react";

const SLOTS = [
  {
    key: "morning",
    timeCode: "08:00",
    titleEn: "Morning · Breakfast",
    titleHi: "Subah · Nashta",
    icon: Sunrise,
    accent: "bg-amber-600",
  },
  {
    key: "afternoon",
    timeCode: "13:30",
    titleEn: "Afternoon · Lunch",
    titleHi: "Dopahar · Khana",
    icon: Sun,
    accent: "bg-[#1D4ED8]",
  },
  {
    key: "night",
    timeCode: "21:30",
    titleEn: "Night · Bedtime",
    titleHi: "Raat · Sone Pehle",
    icon: Moon,
    accent: "bg-[#161615]",
  },
  {
    key: "sos",
    timeCode: "PRN",
    titleEn: "SOS · When Needed",
    titleHi: "Zaroorat Par (SOS)",
    icon: Zap,
    accent: "bg-[#E13B22]",
  },
];

export default function PillTimeline({
  timeline,
  lang,
  takenMap,
  onToggleTaken,
  onSpeakText,
  speakingId,
  onSpeakAll,
  onPrint,
}) {
  const allEntries = SLOTS.flatMap((slot) =>
    (timeline?.[slot.key] || []).map((item) => ({ ...item, slotKey: slot.key }))
  );
  const takenCount = allEntries.filter((e) => takenMap[`${e.slotKey}:${e.id}`]).length;
  const pct = allEntries.length > 0 ? Math.round((takenCount / allEntries.length) * 100) : 0;

  return (
    <section className="rounded-xl border border-[#161615] bg-[#FFFDF9] overflow-hidden">
      {/* Header Ledger Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4CEC1] bg-[#EAE5DA]/55 px-5 py-4">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-stone-500">
            DAILY CAREGIVER FOLIO // VOICE READY
          </span>
          <h2 className="font-editorial text-xl font-bold text-[#161615]">
            {lang === "hi"
              ? "Aaj Ka Dawai Schedule (Bolne Wala Planner)"
              : "Daily Anchored Pill Schedule"}
          </h2>
          <p className="font-mono text-xs text-stone-600 mt-0.5 tabular-nums">
            {takenCount} / {allEntries.length}{" "}
            {lang === "hi" ? "dawaiyan li jaa chuki hain" : "doses marked taken"} ({pct}%)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={onSpeakAll}
            className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 font-mono text-xs font-bold uppercase transition cursor-pointer ${
              speakingId === "ALL"
                ? "border-[#E13B22] bg-[#E13B22] text-white"
                : "border-[#161615] bg-[#161615] text-[#F4F1EA] hover:bg-stone-800"
            }`}
          >
            {speakingId === "ALL" ? (
              <>
                <VolumeX className="h-4 w-4" />
                <span>{lang === "hi" ? "Stop Audio" : "Stop Audio"}</span>
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4" />
                <span>{lang === "hi" ? "Poora Schedule Sunein" : "Listen Schedule"}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onPrint}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#161615] bg-[#FFFDF9] px-4 py-2 font-mono text-xs font-bold uppercase text-[#161615] hover:bg-[#EAE5DA] transition cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>{lang === "hi" ? "Print Sheet" : "Print Sheet"}</span>
          </button>
        </div>
      </div>

      {/* Hairline Progress Bar */}
      <div className="h-1.5 w-full bg-[#EAE5DA]">
        <div
          className="h-full bg-[#1B5E3F] transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Architectural Grid Buckets */}
      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#D4CEC1]">
        {SLOTS.map((slot) => {
          const items = timeline?.[slot.key] || [];
          if (items.length === 0) return null;
          const Icon = slot.icon;

          return (
            <div key={slot.key} className="p-4 sm:p-5 space-y-3 border-b border-[#D4CEC1]">
              <div className="flex items-center justify-between gap-2 pb-1 border-b border-[#EAE5DA]">
                <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#161615]">
                  <span className={`flex h-5 w-5 items-center justify-center rounded text-white ${slot.accent}`}>
                    <Icon className="h-3 w-3" />
                  </span>
                  {lang === "hi" ? slot.titleHi : slot.titleEn}
                </span>
                <span className="font-mono text-xs font-bold text-stone-500 tabular-nums">
                  {slot.timeCode}
                </span>
              </div>

              <div className="space-y-2.5">
                {items.map((med) => {
                  const key = `${slot.key}:${med.id}`;
                  const isTaken = Boolean(takenMap[key]);
                  const audioKey = `ITEM:${key}`;
                  const isSpeaking = speakingId === audioKey;

                  return (
                    <div
                      key={key}
                      className={`flex items-center justify-between gap-3 rounded-lg border p-3 transition-all ${
                        isTaken
                          ? "border-[#D4CEC1] bg-[#EAE5DA]/60 opacity-75"
                          : "border-[#D4CEC1] bg-white"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Accessible 48x48dp Caregiver Checkbox Stamp */}
                        <button
                          type="button"
                          onClick={() => onToggleTaken(key)}
                          aria-label={`Mark ${med.name} taken`}
                          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border-2 transition cursor-pointer ${
                            isTaken
                              ? "border-[#1B5E3F] bg-[#1B5E3F] text-white"
                              : "border-[#161615] bg-[#FFFDF9] text-transparent hover:bg-[#EAE5DA]"
                          }`}
                        >
                          <Check className="h-6 w-6 stroke-[3]" />
                        </button>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p
                              className={`text-sm font-bold truncate ${
                                isTaken ? "line-through text-stone-400" : "text-[#161615]"
                              }`}
                            >
                              {med.name}
                            </p>
                            <span className="rounded-sm bg-[#EAE5DA] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#161615]">
                              {med.strength}
                            </span>
                          </div>
                          <p className="font-mono text-[11px] font-semibold text-[#1B5E3F] mt-0.5">
                            {lang === "hi" ? med.meal_hi : med.meal_en} · {med.days}{" "}
                            {lang === "hi" ? "din" : "days"}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onSpeakText(audioKey, lang === "hi" ? med.audio_hi : med.audio_en)
                        }
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition cursor-pointer print:hidden ${
                          isSpeaking
                            ? "border-[#E13B22] bg-[#E13B22] text-white animate-pulse"
                            : "border-[#D4CEC1] bg-[#F4F1EA] text-[#161615] hover:border-[#161615]"
                        }`}
                        title="Listen medicine instruction"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
