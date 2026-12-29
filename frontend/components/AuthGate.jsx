"use client";

import React, { useState } from "react";
import { ArrowRight, CheckCircle2, Globe, HeartPulse, Mail, Phone, ShieldCheck, Smartphone } from "lucide-react";

const LANGUAGE_CHOICES = [
  {
    id: "en",
    title: "English",
    nativeLabel: "English",
    desc: "Clear medical terms, salt breakdown & audio alerts",
  },
  {
    id: "hi",
    title: "हिन्दी (Hindi)",
    nativeLabel: "हिन्दी",
    desc: "सरल देवनागरी हिंदी में दवाई की जानकारी और आवाज़",
  },
  {
    id: "hinglish",
    title: "Hinglish",
    nativeLabel: "Hinglish",
    desc: "Rozana bolchal wali aasan Hindi + English",
  },
];

export default function AuthGate({
  apiBase,
  initialStep = "login", // login | language
  pendingUser = null,
  onAuthComplete,
  onCancelToGuest,
}) {
  const [step, setStep] = useState(initialStep);
  const [method, setMethod] = useState("google"); // google | otp
  const [gmail, setGmail] = useState("priyanshushukla@gmail.com");
  const [fullName, setFullName] = useState("Priyanshu Shukla");
  const [phone, setPhone] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [demoOtpBanner, setDemoOtpBanner] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [signedUser, setSignedUser] = useState(pendingUser);
  const [chosenLang, setChosenLang] = useState(pendingUser?.language || "en");

  const handleGoogleSignIn = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    if (!gmail.includes("@")) {
      setErrorMsg("Please enter a valid Gmail / email address.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: gmail.trim(), name: fullName.trim() }),
      });
      if (!res.ok) throw new Error("Google sign-in failed");
      const data = await res.json();
      setSignedUser(data.user);
      if (data.user?.language) {
        onAuthComplete(data.user);
      } else {
        setStep("language");
      }
    } catch {
      // Seamless local auth session when offline/standalone
      const localUser = {
        id: Date.now(),
        name: fullName.trim() || gmail.split("@")[0],
        email: gmail.trim().toLowerCase(),
        phone: "",
        provider: "google",
        language: "",
      };
      setSignedUser(localUser);
      setStep("language");
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async () => {
    setErrorMsg("");
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10) {
      setErrorMsg("Please enter a valid 10-digit mobile number.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/auth/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: digits }),
      });
      if (!res.ok) throw new Error("OTP send failed");
      const data = await res.json();
      setDemoOtpBanner(data.demo_otp);
      setOtpInput(data.demo_otp);
      setOtpSent(true);
    } catch {
      const offlineOtp = String(Math.floor(100000 + Math.random() * 900000));
      setDemoOtpBanner(offlineOtp);
      setOtpInput(offlineOtp);
      setOtpSent(true);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    if (otpInput.trim().length < 4) {
      setErrorMsg("Enter the 6-digit OTP shown above.");
      return;
    }
    setLoading(true);
    const digits = phone.replace(/\D/g, "").slice(-10);
    try {
      const res = await fetch(`${apiBase}/api/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: digits, otp: otpInput.trim(), name: fullName.trim() }),
      });
      if (res.status === 401) {
        setErrorMsg("Invalid OTP code. Please match the 6-digit code shown.");
        setLoading(false);
        return;
      }
      if (!res.ok) throw new Error("Verify error");
      const data = await res.json();
      setSignedUser(data.user);
      if (data.user?.language) {
        onAuthComplete(data.user);
      } else {
        setStep("language");
      }
    } catch {
      if (demoOtpBanner && otpInput.trim() !== demoOtpBanner) {
        setErrorMsg("Incorrect OTP code.");
        setLoading(false);
        return;
      }
      const localUser = {
        id: Date.now(),
        name: fullName.trim() || `User ${digits.slice(-4)}`,
        email: "",
        phone: digits,
        provider: "mobile_otp",
        language: "",
      };
      setSignedUser(localUser);
      setStep("language");
    } finally {
      setLoading(false);
    }
  };

  const handleFinishLanguage = async () => {
    const finalUser = { ...(signedUser || { id: 1, name: "Patient User" }), language: chosenLang };
    try {
      if (signedUser?.id && typeof signedUser.id === "number" && signedUser.id < 1000000) {
        await fetch(`${apiBase}/api/auth/language`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ user_id: signedUser.id, language: chosenLang }),
        });
      }
    } catch {
      // Keep local choice gracefully
    }
    onAuthComplete(finalUser);
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] flex flex-col justify-center items-center p-4 sm:p-6">
      <div className="w-full max-w-[440px] rounded-[28px] overflow-hidden bg-white border border-[#E6ECF5] shadow-[0_20px_50px_-12px_rgba(36,107,253,0.18)]">
        {/* Figma Remio Top Blue Hero Header */}
        <div className="bg-gradient-to-br from-[#246BFD] via-[#2F75FF] to-[#1D54D4] px-6 pt-8 pb-7 text-white relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-md">
                <HeartPulse className="h-5 w-5 text-white" />
              </div>
              <div>
                <span className="text-lg font-extrabold tracking-tight block leading-none">
                  AushadhiScan
                </span>
                <span className="text-[11px] font-medium text-blue-100">
                  Smart Medicine Companion
                </span>
              </div>
            </div>
            <span className="rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider">
              {step === "login" ? "Step 1 of 2" : "Step 2 of 2"}
            </span>
          </div>

          <h1 className="mt-5 text-2xl font-extrabold tracking-tight">
            {step === "login" ? "Sign in to your Pill Folio" : "Choose App Language"}
          </h1>
          <p className="mt-1 text-xs text-blue-100 leading-relaxed">
            {step === "login"
              ? "Scan prescriptions, check salt composition overlaps & look up 176+ medicines."
              : "Pick your preferred language once — you can change it later inside Settings."}
          </p>
        </div>

        {/* Bottom White Sheet Body */}
        <div className="p-6 space-y-5">
          {step === "login" ? (
            <>
              {/* Auth Mode Toggle Pills */}
              <div className="grid grid-cols-2 rounded-2xl bg-[#F1F5F9] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMethod("google");
                    setErrorMsg("");
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition cursor-pointer ${
                    method === "google"
                      ? "bg-white text-[#246BFD] shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Mail className="h-3.5 w-3.5" />
                  Google / Gmail
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMethod("otp");
                    setErrorMsg("");
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition cursor-pointer ${
                    method === "otp"
                      ? "bg-white text-[#246BFD] shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  Mobile + OTP
                </button>
              </div>

              {errorMsg ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                  {errorMsg}
                </div>
              ) : null}

              {method === "google" ? (
                <form onSubmit={handleGoogleSignIn} className="space-y-3.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Priyanshu Shukla"
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-[#246BFD] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Gmail Address
                    </label>
                    <input
                      type="email"
                      value={gmail}
                      onChange={(e) => setGmail(e.target.value)}
                      placeholder="yourname@gmail.com"
                      required
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-[#246BFD] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2.5 rounded-full bg-[#246BFD] px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-blue-600/20 hover:bg-[#1B55DB] disabled:opacity-60 transition cursor-pointer"
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-[11px] font-extrabold text-[#246BFD]">
                      G
                    </span>
                    <span>{loading ? "Signing in..." : "Continue with Google"}</span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-3.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Your Name (Optional)
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ayush Shukla"
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-[#246BFD] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Mobile Number (+91)
                    </label>
                    <div className="flex gap-2">
                      <span className="inline-flex items-center rounded-xl border border-slate-200 bg-[#F1F5F9] px-3 text-xs font-bold text-slate-700">
                        +91
                      </span>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="9305639073"
                        maxLength={10}
                        className="flex-1 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-[#246BFD] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  {!otpSent ? (
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={loading}
                      className="w-full flex items-center justify-center gap-2 rounded-full bg-[#246BFD] px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-blue-600/20 hover:bg-[#1B55DB] disabled:opacity-60 transition cursor-pointer"
                    >
                      <Phone className="h-4 w-4" />
                      <span>{loading ? "Sending OTP..." : "Send Verification OTP"}</span>
                    </button>
                  ) : (
                    <>
                      {demoOtpBanner ? (
                        <div className="rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs text-blue-900">
                          <strong>Demo Local OTP:</strong>{" "}
                          <span className="font-mono text-sm font-extrabold">{demoOtpBanner}</span>{" "}
                          (auto-filled for quick local sign-in)
                        </div>
                      ) : null}

                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Enter 6-Digit OTP
                        </label>
                        <input
                          type="text"
                          value={otpInput}
                          onChange={(e) => setOtpInput(e.target.value)}
                          placeholder="6-digit OTP"
                          maxLength={6}
                          className="w-full rounded-xl border border-[#246BFD] bg-white px-3.5 py-2.5 text-center font-mono text-base font-extrabold tracking-widest text-slate-900 focus:outline-none"
                        />
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={handleSendOtp}
                          className="rounded-full border border-slate-200 px-4 py-3 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                          Resend
                        </button>
                        <button
                          type="submit"
                          disabled={loading}
                          className="flex-1 rounded-full bg-[#246BFD] px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/20 hover:bg-[#1B55DB] transition cursor-pointer"
                        >
                          {loading ? "Verifying..." : "Verify & Continue"}
                        </button>
                      </div>
                    </>
                  )}
                </form>
              )}

              <div className="pt-1 flex items-center justify-between border-t border-slate-100 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1 font-medium">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Saved safely on device
                </span>
                {onCancelToGuest ? (
                  <button
                    type="button"
                    onClick={onCancelToGuest}
                    className="font-bold text-[#246BFD] hover:underline cursor-pointer"
                  >
                    Skip for now →
                  </button>
                ) : null}
              </div>
            </>
          ) : (
            /* STEP 2: 3-Language Onboarding Picker (English / Hindi / Hinglish) */
            <div className="space-y-4">
              <div className="space-y-2.5">
                {LANGUAGE_CHOICES.map((opt) => {
                  const active = chosenLang === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setChosenLang(opt.id)}
                      className={`w-full flex items-center justify-between gap-3 rounded-2xl border p-4 text-left transition cursor-pointer ${
                        active
                          ? "border-[#246BFD] bg-[#EEF4FF] ring-2 ring-[#246BFD]/20"
                          : "border-slate-200 bg-white hover:border-blue-300"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-10 w-10 items-center justify-center rounded-xl font-extrabold text-sm ${
                            active
                              ? "bg-[#246BFD] text-white"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          <Globe className="h-5 w-5" />
                        </span>
                        <div>
                          <p className="text-sm font-extrabold text-slate-900">{opt.title}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{opt.desc}</p>
                        </div>
                      </div>
                      {active ? (
                        <CheckCircle2 className="h-5 w-5 text-[#246BFD] shrink-0" />
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <p className="text-[11px] text-center text-slate-500">
                Note: After setup, you can switch between English, हिन्दी & Hinglish inside{" "}
                <strong>Profile → Settings</strong>.
              </p>

              <button
                type="button"
                onClick={handleFinishLanguage}
                className="w-full flex items-center justify-center gap-2 rounded-full bg-[#246BFD] px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-blue-600/20 hover:bg-[#1B55DB] transition cursor-pointer"
              >
                <span>Open AushadhiScan App</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
