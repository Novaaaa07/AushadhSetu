"use client";

import React from "react";
import { Check, Moon, Pill, Printer, Sun, Sunrise, Volume2, VolumeX, Zap } from "lucide-react";

const SLOTS = [
  {
    key: "morning",
    timeHint: "08:00 AM",
    titleEn: "Morning (Breakfast)",
    titleHi: "Subah (Nashta)",
    icon: Sunrise,
    tint: "bg-amber-50 text-amber-800 border-amber-200",
    bar: "bg-amber-400",
  },
  {
    key: "afternoon",
    timeHint: "01:30 PM",
    titleEn: "Afternoon (Lunch)",
    titleHi: "Dopahar (Khana)",
    icon: Sun,
    tint: "bg-sky-50 text-sky-800 border-sky-200",
    bar: "bg-sky-400",
  },
  {
    key: "night",
    timeHint: "09:30 PM",
    titleEn: "Night (Bedtime)",
    titleHi: "Raat (Sone Pehle)",
    icon: Moon,
    tint: "bg-indigo-50 text-indigo-800 border-indigo-200",
    bar: "bg-indigo-400",
  },
  {
    key: "sos",
    timeHint: "PRN",
    titleEn: "SOS (As Needed)",
    titleHi: "Zaroorat Par (SOS)",
    icon: Zap,
    tint: "bg-rose-50 text-rose-800 border-rose-200",
    bar: "bg-rose-400",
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
    <section className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xs space-y-5">
      {/* Header + Voice & Caregiver Print Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
            <Pill className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              {lang === "hi"
                ? "Aaj Ka Dawai Schedule (Bilingual & Voice)"
                : "Daily Anchored Pill Flow"}
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              {takenCount} / {allEntries.length}{" "}
              {lang === "hi" ? "dawaiyan aaj li jaa chuki hain" : "doses marked taken today"} ({pct}%)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={onSpeakAll}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition cursor-pointer ${
              speakingId === "ALL"
                ? "border-rose-300 bg-rose-50 text-rose-700"
                : "border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100"
            }`}
          >
            {speakingId === "ALL" ? (
              <>
                <VolumeX className="h-4 w-4" />
                <span>{lang === "hi" ? "Audio Band Karein" : "Stop Audio"}</span>
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4" />
                <span>{lang === "hi" ? "Poora Schedule Sunein (Hindi)" : "Listen Full Schedule"}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onPrint}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            {lang === "hi" ? "Print Sheet" : "Caregiver Print"}
          </button>
        </div>
      </div>

      {/* Progress Track */}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-gradient-to-r from-teal-600 to-emerald-500 transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Bento Slot Buckets */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {SLOTS.map((slot) => {
          const items = timeline?.[slot.key] || [];
          if (items.length === 0) return null;
          const Icon = slot.icon;

          return (
            <div
              key={slot.key}
              className="rounded-3xl border border-slate-200/80 bg-[#F8FAFB] p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${slot.tint}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {lang === "hi" ? slot.titleHi : slot.titleEn}
                </span>
                <span className="text-[11px] font-bold tabular-nums text-slate-400">
                  {slot.timeHint}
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
                      className={`relative overflow-hidden flex items-center justify-between gap-3 rounded-2xl border p-3 transition-all ${
                        isTaken
                          ? "border-emerald-200 bg-emerald-50/50 opacity-80"
                          : "border-slate-200/90 bg-white shadow-2xs"
                      }`}
                    >
                      <span className={`absolute left-0 top-2 bottom-2 w-1 rounded-r-full ${slot.bar}`} />

                      <div className="flex items-center gap-3 min-w-0 pl-1.5">
                        {/* Accessible 48x48dp Caregiver Checkbox */}
                        <button
                          type="button"
                          onClick={() => onToggleTaken(key)}
                          aria-label={`Mark ${med.name} taken`}
                          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 transition cursor-pointer ${
                            isTaken
                              ? "border-teal-600 bg-teal-600 text-white shadow-2xs"
                              : "border-slate-300 bg-white text-transparent hover:border-teal-500"
                          }`}
                        >
                          <Check className="h-6 w-6 stroke-[3]" />
                        </button>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p
                              className={`text-sm font-extrabold truncate ${
                                isTaken ? "line-through text-slate-400" : "text-slate-900"
                              }`}
                            >
                              {med.name}
                            </p>
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                              {med.strength}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-teal-800 mt-0.5">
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
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition cursor-pointer print:hidden ${
                          isSpeaking
                            ? "border-teal-600 bg-teal-600 text-white animate-pulse"
                            : "border-slate-200 bg-[#F8FAFB] text-slate-700 hover:bg-teal-50 hover:text-teal-700"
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
