"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Globe,
  HeartPulse,
  Info,
  Mail,
  Phone,
  ShieldCheck,
  Smartphone,
} from "lucide-react";

import {
  checkFirebaseRedirectResult,
  isFirebaseConfigured,
  sendFirebasePhoneOtp,
  signInWithFirebaseGoogle,
  signInWithFirebaseGoogleRedirect,
} from "../lib/firebaseClient";

const LANGUAGE_CHOICES = [
  {
    id: "en",
    title: "English",
    desc: "Clear medical terms, salt breakdown & audio alerts",
  },
  {
    id: "hi",
    title: "हिन्दी (Hindi)",
    desc: "सरल देवनागरी हिंदी में दवाई की जानकारी और आवाज़",
  },
  {
    id: "hinglish",
    title: "Hinglish",
    desc: "Rozana bolchal wali aasan Hindi + English",
  },
];

const noopSubscribe = () => () => {};

function getLoopbackUrl() {
  if (typeof window === "undefined" || !isFirebaseConfigured) return "";
  return window.location.hostname === "127.0.0.1"
    ? window.location.href.replace("127.0.0.1", "localhost")
    : "";
}
function loadSavedLang(userKey) {
  if (typeof window === "undefined" || !userKey) return "";
  try {
    return window.localStorage.getItem(`aushadhsetu_lang_${userKey}`) || "";
  } catch {
    return "";
  }
}

export function saveUserLangPref(userKey, language) {
  if (typeof window === "undefined" || !userKey || !language) return;
  try {
    window.localStorage.setItem(`aushadhsetu_lang_${userKey}`, language);
  } catch {
    // Ignore storage quota issues
  }
}

export default function AuthGate({
  apiBase,
  initialStep = "login",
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
  const [firebaseConfirmResult, setFirebaseConfirmResult] = useState(null);
  const [otpInput, setOtpInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [signedUser, setSignedUser] = useState(pendingUser);
  const [chosenLang, setChosenLang] = useState(pendingUser?.language || "en");
  const [redirectInfo, setRedirectInfo] = useState("");
  const loopbackUrl = useSyncExternalStore(noopSubscribe, getLoopbackUrl, () => "");
  const onAuthCompleteRef = useRef(onAuthComplete);
  onAuthCompleteRef.current = onAuthComplete;

  useEffect(() => {
    if (typeof window === "undefined" || !isFirebaseConfigured) return;

    let active = true;
    checkFirebaseRedirectResult()
      .then((fbUser) => {
        if (!active || !fbUser) return;
        const prefKey = fbUser.uid || fbUser.email || fbUser.phoneNumber;
        const savedLang = loadSavedLang(prefKey);
        const enriched = {
          uid: fbUser.uid,
          name: fbUser.displayName || fbUser.email?.split("@")[0] || "Google User",
          email: fbUser.email || "",
          phone: fbUser.phoneNumber || "",
          photoURL: fbUser.photoURL || "",
          provider: "firebase_google",
          language: savedLang,
        };
        setSignedUser(enriched);
        if (savedLang) {
          onAuthCompleteRef.current(enriched);
        } else {
          setStep("language");
        }
      })
      .catch((err) => {
        if (active && err?.message) {
          setErrorMsg(err.message);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const finalizeSignedInUser = (u) => {
    const prefKey = u.uid || u.email || u.phone;
    const savedLang = u.language || loadSavedLang(prefKey);
    const enriched = { ...u, language: savedLang };
    setSignedUser(enriched);
    if (savedLang) {
      onAuthComplete(enriched);
    } else {
      setStep("language");
    }
  };

  const handleFirebaseGoogleRedirect = async () => {
    setErrorMsg("");
    setRedirectInfo("Redirecting to Google Sign-In...");
    setLoading(true);
    try {
      await signInWithFirebaseGoogleRedirect();
    } catch (err) {
      setRedirectInfo("");
      setErrorMsg(
        err?.code === "auth/unauthorized-domain"
          ? "This URL is not in Firebase Authorised Domains. Open http://localhost:3000 instead."
          : err?.message || "Google redirect sign-in failed."
      );
      setLoading(false);
    }
  };

  // Real Google OAuth Popup when Firebase configured (with Redirect fallback when popups are blocked)
  const handleFirebaseGooglePopup = async () => {
    setErrorMsg("");
    setRedirectInfo("");
    setLoading(true);
    try {
      const fbUser = await signInWithFirebaseGoogle();
      finalizeSignedInUser({
        uid: fbUser.uid,
        name: fbUser.displayName || fbUser.email?.split("@")[0] || "Google User",
        email: fbUser.email || "",
        phone: fbUser.phoneNumber || "",
        photoURL: fbUser.photoURL || "",
        provider: "firebase_google",
        language: "",
      });
    } catch (err) {
      if (
        err?.code === "auth/popup-blocked" ||
        err?.code === "auth/operation-not-supported-in-this-environment"
      ) {
        setRedirectInfo("Popup was blocked in this browser — switching to full-page Google Sign-In...");
        try {
          await signInWithFirebaseGoogleRedirect();
          return;
        } catch (redirErr) {
          setRedirectInfo("");
          setErrorMsg(redirErr?.message || "Google sign-in redirect failed.");
        }
      } else if (err?.code === "auth/unauthorized-domain") {
        setErrorMsg(
          "Firebase blocks 127.0.0.1 by default. Please open http://localhost:3000 or add this domain in Firebase Authorised Domains."
        );
      } else if (err?.code === "auth/popup-closed-by-user") {
        setErrorMsg("Google sign-in popup was closed. Try again or use full-page redirect below.");
      } else {
        setErrorMsg(err?.message || "Google sign-in failed. Check Firebase Authorised Domains.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDemoGoogleSignIn = async (e) => {
    e.preventDefault();
    if (isFirebaseConfigured) {
      await handleFirebaseGooglePopup();
      return;
    }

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
      finalizeSignedInUser(data.user);
    } catch {
      finalizeSignedInUser({
        id: Date.now(),
        name: fullName.trim() || gmail.split("@")[0],
        email: gmail.trim().toLowerCase(),
        phone: "",
        provider: "google_demo",
        language: "",
      });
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
    if (isFirebaseConfigured) {
      try {
        const confirmation = await sendFirebasePhoneOtp(digits, "firebase-recaptcha-container");
        setFirebaseConfirmResult(confirmation);
        setOtpSent(true);
        setDemoOtpBanner("");
      } catch (err) {
        const msgByCode = {
          "auth/billing-not-enabled":
            "Firebase Phone SMS needs a Blaze plan or a configured Test Phone Number in Firebase Console.",
          "auth/unauthorized-domain":
            "Open http://localhost:3000 so Firebase Authorised Domains allows reCAPTCHA.",
          "auth/too-many-requests":
            "Too many OTP attempts from this device/number. Wait a little while or use Google Sign-In.",
          "auth/quota-exceeded":
            "Daily free Firebase SMS quota (10/day) reached. Use Google Sign-In or add a Test Phone Number.",
        };
        setErrorMsg(msgByCode[err?.code] || err?.message || "Could not send Firebase OTP.");
      } finally {
        setLoading(false);
      }
      return;
    }

    // Local Demo OTP mode before Firebase keys are configured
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
    if (otpInput.trim().length < 6) {
      setErrorMsg("Enter the 6-digit OTP code.");
      return;
    }

    setLoading(true);
    if (isFirebaseConfigured && firebaseConfirmResult) {
      try {
        const cred = await firebaseConfirmResult.confirm(otpInput.trim());
        const fbUser = cred.user;
        finalizeSignedInUser({
          uid: fbUser.uid,
          name: fullName.trim() || `User ${fbUser.phoneNumber?.slice(-4) || ""}`,
          email: fbUser.email || "",
          phone: fbUser.phoneNumber || `+91${phone.replace(/\D/g, "").slice(-10)}`,
          provider: "firebase_phone",
          language: "",
        });
      } catch {
        setErrorMsg("Incorrect OTP code. Please verify and try again.");
      } finally {
        setLoading(false);
      }
      return;
    }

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
      finalizeSignedInUser(data.user);
    } catch {
      if (demoOtpBanner && otpInput.trim() !== demoOtpBanner) {
        setErrorMsg("Incorrect OTP code.");
        setLoading(false);
        return;
      }
      finalizeSignedInUser({
        id: Date.now(),
        name: fullName.trim() || `User ${digits.slice(-4)}`,
        email: "",
        phone: digits,
        provider: "mobile_otp_demo",
        language: "",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleFinishLanguage = async () => {
    const finalUser = { ...(signedUser || { id: 1, name: "Patient User" }), language: chosenLang };
    const prefKey = finalUser.uid || finalUser.email || finalUser.phone;
    saveUserLangPref(prefKey, chosenLang);
    try {
      if (signedUser?.id && typeof signedUser.id === "number" && signedUser.id < 1000000) {
        await fetch(`${apiBase}/api/auth/language`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ user_id: signedUser.id, language: chosenLang }),
        });
      }
    } catch {
      // Offline resilient
    }
    onAuthComplete(finalUser);
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] flex flex-col justify-center items-center p-4 sm:p-6">
      <div id="firebase-recaptcha-container" />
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
                  AushadhSetu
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
        <div className="p-6 space-y-4">
          {step === "login" ? (
            <>
              {/* Live Firebase Mode vs Setup Pending Banner */}
              <div
                className={`flex items-start gap-2 rounded-2xl border px-3.5 py-2.5 text-[11px] font-semibold ${
                  isFirebaseConfigured
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : "border-amber-200 bg-amber-50/80 text-amber-950"
                }`}
              >
                <Info className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  {isFirebaseConfigured
                    ? "Firebase Auth Live — Real Google Sign-In Popup & Phone OTP enabled."
                    : "Demo Auth Active — Add your Firebase Web keys to frontend/.env.local to activate real Google OAuth."}
                </span>
              </div>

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

              {loopbackUrl ? (
                <a
                  href={loopbackUrl}
                  className="block rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-950 hover:bg-amber-100 transition"
                >
                  Open on localhost:3000 for Firebase Auth →
                </a>
              ) : null}

              {redirectInfo ? (
                <div className="rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs font-semibold text-blue-800">
                  {redirectInfo}
                </div>
              ) : null}

              {errorMsg ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                  {errorMsg}
                </div>
              ) : null}

              {method === "google" ? (
                isFirebaseConfigured ? (
                  <div className="space-y-3 pt-1">
                    <button
                      type="button"
                      onClick={handleFirebaseGooglePopup}
                      disabled={loading}
                      className="w-full flex items-center justify-center gap-2.5 rounded-full bg-[#246BFD] px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-blue-600/20 hover:bg-[#1B55DB] disabled:opacity-60 transition cursor-pointer"
                    >
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-[11px] font-extrabold text-[#246BFD]">
                        G
                      </span>
                      <span>{loading ? "Signing in..." : "Continue with Google"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleFirebaseGoogleRedirect}
                      disabled={loading}
                      className="w-full text-[11px] font-bold text-[#246BFD] hover:underline disabled:opacity-50 cursor-pointer"
                    >
                      Popup blocked? Use full-page Google Sign-In →
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleDemoGoogleSignIn} className="space-y-3.5">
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
                      <span>{loading ? "Signing in..." : "Continue with Google (Demo)"}</span>
                    </button>
                  </form>
                )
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
                          <span className="font-mono text-sm font-extrabold">{demoOtpBanner}</span>
                        </div>
                      ) : (
                        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
                          OTP sent via Firebase! Enter your 6-digit verification code.
                        </div>
                      )}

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
                  Privacy-first local & Firebase Auth
                </span>
                {onCancelToGuest ? (
                  <button
                    type="button"
                    onClick={onCancelToGuest}
                    className="font-bold text-[#246BFD] hover:underline cursor-pointer"
                  >
                    Preview Mode →
                  </button>
                ) : null}
              </div>
            </>
          ) : (
            /* STEP 2: 3-Language Onboarding Picker */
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
                            active ? "bg-[#246BFD] text-white" : "bg-slate-100 text-slate-700"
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
                You can change your language anytime inside <strong>Profile → Settings</strong>.
              </p>

              <button
                type="button"
                onClick={handleFinishLanguage}
                className="w-full flex items-center justify-center gap-2 rounded-full bg-[#246BFD] px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-blue-600/20 hover:bg-[#1B55DB] transition cursor-pointer"
              >
                <span>Open AushadhSetu App</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
