"use client";

import React from "react";
import { Check, Moon, Pill, Printer, Sun, Sunrise, Volume2, VolumeX, Zap } from "lucide-react";

const SLOTS = [
  {
    key: "morning",
    titleEn: "Morning (Breakfast Anchor)",
    titleHi: "Subah (Nashte ke sath / pehle)",
    icon: Sunrise,
    tint: "bg-amber-50 text-amber-700 border-amber-200",
  },
  {
    key: "afternoon",
    titleEn: "Afternoon (Lunch Anchor)",
    titleHi: "Dopahar (Khane ke baad)",
    icon: Sun,
    tint: "bg-sky-50 text-sky-700 border-sky-200",
  },
  {
    key: "night",
    titleEn: "Night (Dinner / Bedtime)",
    titleHi: "Raat (Khane ke baad / Sone se pehle)",
    icon: Moon,
    tint: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  {
    key: "sos",
    titleEn: "SOS (Only When Needed)",
    titleHi: "Zaroorat Padne Par (SOS)",
    icon: Zap,
    tint: "bg-rose-50 text-rose-700 border-rose-200",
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
    <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-5">
      {/* Header + Progress */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Pill className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                {lang === "hi" ? "Aaj Ka Dawai Schedule (Bilingual & Voice)" : "Daily Anchored Pill Timeline"}
              </h2>
              <p className="text-xs text-slate-500">
                {takenCount} / {allEntries.length}{" "}
                {lang === "hi" ? "dawaiyan aaj li jaa chuki hain" : "doses marked taken today"} ({pct}%)
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={onSpeakAll}
            className="flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-bold text-teal-800 hover:bg-teal-100 cursor-pointer"
          >
            {speakingId === "ALL" ? (
              <VolumeX className="h-4 w-4 text-rose-600" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
            {speakingId === "ALL"
              ? lang === "hi"
                ? "Band Karein"
                : "Stop Audio"
              : lang === "hi"
              ? "Poora Schedule Sunein (Hindi)"
              : "Listen Full Schedule"}
          </button>

          <button
            type="button"
            onClick={onPrint}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            {lang === "hi" ? "Print Sheet" : "Caregiver Print"}
          </button>
        </div>
      </div>

      {/* Progress Track */}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-teal-600 transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Anchor Buckets */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {SLOTS.map((slot) => {
          const items = timeline?.[slot.key] || [];
          if (items.length === 0) return null;
          const Icon = slot.icon;

          return (
            <div
              key={slot.key}
              className="rounded-2xl border border-slate-200/80 bg-[#FBFBF8] p-4 space-y-3"
            >
              <div className="flex items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-bold ${slot.tint}`}>
                  <Icon className="h-3.5 w-3.5" />
                  {lang === "hi" ? slot.titleHi : slot.titleEn}
                </span>
              </div>

              <div className="space-y-2.5">
                {items.map((med) => {
                  const key = `${slot.key}:${med.id}`;
                  const isTaken = Boolean(takenMap[key]);
                  const audioKey = `ITEM:${key}`;

                  return (
                    <div
                      key={key}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition-all ${
                        isTaken
                          ? "border-emerald-200 bg-emerald-50/50 opacity-80"
                          : "border-slate-200 bg-white shadow-2xs"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Accessible 48x48dp touch target */}
                        <button
                          type="button"
                          onClick={() => onToggleTaken(key)}
                          aria-label={`Mark ${med.name} taken`}
                          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 transition cursor-pointer ${
                            isTaken
                              ? "border-teal-600 bg-teal-600 text-white"
                              : "border-slate-300 bg-white text-transparent hover:border-teal-500"
                          }`}
                        >
                          <Check className="h-6 w-6 stroke-[3]" />
                        </button>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p
                              className={`text-sm font-bold truncate ${
                                isTaken ? "line-through text-slate-400" : "text-slate-900"
                              }`}
                            >
                              {med.name}
                            </p>
                            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                              {med.strength}
                            </span>
                          </div>
                          <p className="text-xs font-medium text-teal-800 mt-0.5">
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
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition cursor-pointer print:hidden ${
                          speakingId === audioKey
                            ? "border-teal-600 bg-teal-600 text-white"
                            : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-teal-50 hover:text-teal-700"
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
