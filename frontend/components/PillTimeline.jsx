"use client";

import React from "react";
import { Check, Moon, Pill, Printer, Sun, Sunrise, Volume2, VolumeX, Zap } from "lucide-react";

import { getMedField, pickLang } from "../lib/i18n";

const SLOTS = [
  {
    key: "morning",
    timeHint: "08:00 AM",
    en: "Morning · Breakfast",
    hi: "सुबह · नाश्ते के साथ",
    hinglish: "Subah · Nashta",
    icon: Sunrise,
    tint: "bg-amber-50 text-amber-700 border-amber-200",
  },
  {
    key: "afternoon",
    timeHint: "01:30 PM",
    en: "Afternoon · Lunch",
    hi: "दोपहर · खाने के साथ",
    hinglish: "Dopahar · Khana",
    icon: Sun,
    tint: "bg-sky-50 text-sky-700 border-sky-200",
  },
  {
    key: "night",
    timeHint: "09:30 PM",
    en: "Night · Bedtime",
    hi: "रात · सोने से पहले",
    hinglish: "Raat · Sone Pehle",
    icon: Moon,
    tint: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  {
    key: "sos",
    timeHint: "SOS",
    en: "Only When Needed",
    hi: "केवल जरूरत पर (SOS)",
    hinglish: "Zaroorat Par (SOS)",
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
    <section className="figma-card rounded-3xl p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EEF4FF] text-[#246BFD]">
            <Pill className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              {pickLang(lang, {
                en: "Daily Pill Schedule & Voice",
                hi: "दैनिक दवाई शेड्यूल (आवाज़ गाइड)",
                hinglish: "Aaj Ka Dawai Schedule (Bolne Wala)",
              })}
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              {takenCount} / {allEntries.length}{" "}
              {pickLang(lang, {
                en: "doses marked taken",
                hi: "खुराक ली जा चुकी हैं",
                hinglish: "dawaiyan li jaa chuki hain",
              })}{" "}
              ({pct}%)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={onSpeakAll}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer ${
              speakingId === "ALL"
                ? "bg-rose-600 text-white"
                : "bg-[#246BFD] text-white shadow-sm shadow-blue-600/20 hover:bg-[#1B55DB]"
            }`}
          >
            {speakingId === "ALL" ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            <span>
              {speakingId === "ALL"
                ? pickLang(lang, { en: "Stop", hi: "बंद करें", hinglish: "Band Karein" })
                : pickLang(lang, {
                    en: "Listen Schedule",
                    hi: "पूरा शेड्यूल सुनें",
                    hinglish: "Poora Schedule Sunein",
                  })}
            </span>
          </button>

          <button
            type="button"
            onClick={onPrint}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>{pickLang(lang, { en: "Print", hi: "प्रिंट", hinglish: "Print Sheet" })}</span>
          </button>
        </div>
      </div>

      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-[#246BFD] transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {SLOTS.map((slot) => {
          const items = timeline?.[slot.key] || [];
          if (items.length === 0) return null;
          const Icon = slot.icon;

          return (
            <div
              key={slot.key}
              className="rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${slot.tint}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {pickLang(lang, slot)}
                </span>
                <span className="text-[11px] font-bold text-slate-400">{slot.timeHint}</span>
              </div>

              <div className="space-y-2.5">
                {items.map((med) => {
                  const key = `${slot.key}:${med.id}`;
                  const isTaken = Boolean(takenMap[key]);
                  const audioKey = `ITEM:${key}`;

                  return (
                    <div
                      key={key}
                      className={`flex items-center justify-between gap-3 rounded-2xl border p-3 transition ${
                        isTaken ? "border-emerald-200 bg-emerald-50/50 opacity-80" : "border-slate-200 bg-white"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => onToggleTaken(key)}
                          aria-label={`Mark ${med.name} taken`}
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 transition cursor-pointer ${
                            isTaken
                              ? "border-emerald-500 bg-emerald-500 text-white"
                              : "border-slate-300 bg-white text-transparent hover:border-[#246BFD]"
                          }`}
                        >
                          <Check className="h-5 w-5 stroke-[3]" />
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
                            <span className="rounded-full bg-[#EEF4FF] px-2 py-0.5 text-[10px] font-bold text-[#246BFD]">
                              {med.strength}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-slate-600 mt-0.5">
                            {getMedField(med, "meal", lang)} · {med.days}{" "}
                            {pickLang(lang, { en: "days", hi: "दिन", hinglish: "din" })}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSpeakText(audioKey, getMedField(med, "audio", lang))}
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition cursor-pointer print:hidden ${
                          speakingId === audioKey
                            ? "border-[#246BFD] bg-[#246BFD] text-white animate-pulse"
                            : "border-slate-200 bg-[#F8FAFC] text-slate-700 hover:bg-[#EEF4FF] hover:text-[#246BFD]"
                        }`}
                        title="Listen instruction"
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
