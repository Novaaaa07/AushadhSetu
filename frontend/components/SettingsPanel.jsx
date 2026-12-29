"use client";

import React from "react";
import { CheckCircle2, Globe, LogIn, LogOut, Mail, ShieldCheck, Smartphone, User } from "lucide-react";

import { pickLang } from "../lib/i18n";

const LANG_OPTIONS = [
  { id: "en", title: "English", sub: "Clear medical English" },
  { id: "hi", title: "हिन्दी (Hindi)", sub: "शुद्ध देवनागरी हिंदी भाषा" },
  { id: "hinglish", title: "Hinglish", sub: "Aasan bolchal Hindi + English" },
];

export default function SettingsPanel({
  user,
  lang,
  onChangeLanguage,
  onOpenLogin,
  onLogout,
}) {
  return (
    <section className="mx-auto max-w-2xl space-y-4">
      {/* User Profile Card */}
      <div className="figma-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEF4FF] text-[#246BFD] font-extrabold text-xl">
              {user?.name ? user.name[0].toUpperCase() : <User className="h-6 w-6" />}
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                {user ? user.name : "Guest Mode"}
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-0.5">
                {user?.email ? (
                  <span className="inline-flex items-center gap-1">
                    <Mail className="h-3.5 w-3.5 text-[#246BFD]" />
                    {user.email}
                  </span>
                ) : user?.phone ? (
                  <span className="inline-flex items-center gap-1">
                    <Smartphone className="h-3.5 w-3.5 text-emerald-600" />
                    +91 {user.phone}
                  </span>
                ) : (
                  <span>
                    {pickLang(lang, {
                      en: "Sign in with Google or Mobile OTP to sync profile",
                      hi: "प्रोफ़ाइल सेव करने के लिए Google या मोबाइल OTP से साइन-इन करें",
                      hinglish: "Profile save karne ke liye Google ya Mobile OTP se login karein",
                    })}
                  </span>
                )}
              </div>
            </div>
          </div>

          {user ? (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              {pickLang(lang, { en: "Sign Out", hi: "लॉग आउट", hinglish: "Logout" })}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#246BFD] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#1B55DB] transition cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5" />
              {pickLang(lang, { en: "Sign In", hi: "साइन-इन करें", hinglish: "Sign In" })}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 rounded-2xl bg-[#EEF4FF] px-3.5 py-2.5 text-xs font-semibold text-[#1E4FD9]">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>
            {pickLang(lang, {
              en: "Your prescriptions & preferences stay stored locally and privately.",
              hi: "आपके पर्चे और सेटिंग्स आपके डिवाइस पर सुरक्षित रहते हैं।",
              hinglish: "Aapke parche aur settings aapke device me safe rehte hain.",
            })}
          </span>
        </div>
      </div>

      {/* App Language Setting (The ONLY place to switch language post-onboarding!) */}
      <div className="figma-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EEF4FF] text-[#246BFD]">
            <Globe className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              {pickLang(lang, {
                en: "App Language",
                hi: "ऐप की भाषा चुनें",
                hinglish: "App Language Settings",
              })}
            </h3>
            <p className="text-xs text-slate-500">
              {pickLang(lang, {
                en: "Changes UI labels, medicine explanations, safety warnings, and voice schedule.",
                hi: "दवाई की जानकारी, चेतावनियाँ और बोलने वाला शेड्यूल इसी भाषा में दिखेगा।",
                hinglish: "Yahan se aap English, हिन्दी ya Hinglish kabhi bhi badal sakte hain.",
              })}
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          {LANG_OPTIONS.map((opt) => {
            const active = lang === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeLanguage(opt.id)}
                className={`w-full flex items-center justify-between gap-3 rounded-2xl border p-4 text-left transition cursor-pointer ${
                  active
                    ? "border-[#246BFD] bg-[#EEF4FF] ring-2 ring-[#246BFD]/15"
                    : "border-slate-200 bg-white hover:border-blue-300"
                }`}
              >
                <div>
                  <p className="text-sm font-extrabold text-slate-900">{opt.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{opt.sub}</p>
                </div>
                {active ? (
                  <CheckCircle2 className="h-5 w-5 text-[#246BFD] shrink-0" />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
