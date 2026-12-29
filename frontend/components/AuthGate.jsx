"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Globe,
  HeartPulse,
  Info,
  KeyRound,
  Mail,
  Phone,
  ShieldCheck,
  Smartphone,
  UserPlus,
} from "lucide-react";

import {
  checkFirebaseRedirectResult,
  isFirebaseConfigured,
  sendFirebasePhoneOtp,
  signInWithFirebaseEmail,
  signInWithFirebaseGoogle,
  signInWithFirebaseGoogleRedirect,
  signUpWithFirebaseEmail,
} from "../lib/firebaseClient";
import {
  loadUserLangPref,
  normalizeUserKey,
  saveUserLangPref,
} from "../lib/userStorage";

export { saveUserLangPref };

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

function mapFirebaseAuthError(err) {
  const code = err?.code || "";
  const map = {
    "auth/email-already-in-use":
      "This Gmail is already registered. Switch to 'Sign In' to load your saved history.",
    "auth/invalid-credential":
      "Incorrect Gmail or password, or account not found yet — try 'Sign Up'.",
    "auth/wrong-password": "Incorrect password. Please try again.",
    "auth/user-not-found": "No account found with this Gmail. Switch to 'Sign Up' to create one.",
    "auth/weak-password": "Password must be at least 6 characters long.",
    "auth/invalid-email": "Please enter a valid Gmail / email address.",
    "auth/unauthorized-domain":
      "Firebase blocks 127.0.0.1 by default. Please open http://localhost:3000 or add this domain in Firebase Authorised Domains.",
    "auth/popup-closed-by-user":
      "Google sign-in popup was closed. Try again or use full-page redirect below.",
    "auth/billing-not-enabled":
      "Firebase Phone SMS needs a Blaze plan or a configured Test Phone Number in Firebase Console.",
    "auth/too-many-requests":
      "Too many attempts right now. Please wait a bit or use Google / Gmail login.",
    "auth/quota-exceeded":
      "Daily free Firebase SMS quota (10/day) reached. Use Google or Gmail + Password.",
  };
  return map[code] || err?.message || "Authentication failed. Please try again.";
}

export default function AuthGate({
  apiBase,
  initialStep = "login",
  pendingUser = null,
  onAuthComplete,
  onCancelToGuest,
}) {
  const [step, setStep] = useState(initialStep);
  const [authMode, setAuthMode] = useState("signin"); // signin | signup
  const [method, setMethod] = useState("google"); // google | email | otp

  const [fullName, setFullName] = useState("");
  const [gmail, setGmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [demoOtpBanner, setDemoOtpBanner] = useState("");
  const [firebaseConfirmResult, setFirebaseConfirmResult] = useState(null);
  const [otpInput, setOtpInput] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [redirectInfo, setRedirectInfo] = useState("");
  const [signedUser, setSignedUser] = useState(pendingUser);
  const [chosenLang, setChosenLang] = useState(pendingUser?.language || "en");

  const loopbackUrl = useSyncExternalStore(noopSubscribe, getLoopbackUrl, () => "");
  const onAuthCompleteRef = useRef(onAuthComplete);
  onAuthCompleteRef.current = onAuthComplete;

  const finalizeSignedInUser = (u) => {
    const ukey = normalizeUserKey(u);
    const savedLang = u.language || loadUserLangPref(ukey);
    const isFreshUser = Boolean(u.isNewUser) || !savedLang;
    const enriched = { ...u, userKey: ukey, language: isFreshUser && u.isNewUser ? "" : savedLang };
    setSignedUser(enriched);
    if (!isFreshUser && savedLang) {
      onAuthCompleteRef.current(enriched);
    } else {
      setStep("language");
    }
  };

  useEffect(() => {
    if (typeof window === "undefined" || !isFirebaseConfigured) return;

    let active = true;
    checkFirebaseRedirectResult()
      .then((res) => {
        if (!active || !res?.user) return;
        const fbUser = res.user;
        const ukey = normalizeUserKey({ uid: fbUser.uid, email: fbUser.email, phone: fbUser.phoneNumber });
        const savedLang = res.isNewUser ? "" : loadUserLangPref(ukey);
        const enriched = {
          uid: fbUser.uid,
          userKey: ukey,
          name: fbUser.displayName || fbUser.email?.split("@")[0] || "Google User",
          email: fbUser.email || "",
          phone: fbUser.phoneNumber || "",
          photoURL: fbUser.photoURL || "",
          provider: "firebase_google",
          isNewUser: res.isNewUser,
          language: savedLang,
        };
        setSignedUser(enriched);
        if (savedLang && !res.isNewUser) {
          onAuthCompleteRef.current(enriched);
        } else {
          setStep("language");
        }
      })
      .catch((err) => {
        if (active && err) {
          setErrorMsg(mapFirebaseAuthError(err));
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleFirebaseGoogleRedirect = async () => {
    setErrorMsg("");
    setRedirectInfo("Redirecting to Google Sign-In...");
    setLoading(true);
    try {
      await signInWithFirebaseGoogleRedirect();
    } catch (err) {
      setRedirectInfo("");
      setErrorMsg(mapFirebaseAuthError(err));
      setLoading(false);
    }
  };

  const handleFirebaseGooglePopup = async () => {
    setErrorMsg("");
    setRedirectInfo("");
    setLoading(true);
    try {
      const { user: fbUser, isNewUser } = await signInWithFirebaseGoogle();
      finalizeSignedInUser({
        uid: fbUser.uid,
        name: fbUser.displayName || fbUser.email?.split("@")[0] || "Google User",
        email: fbUser.email || "",
        phone: fbUser.phoneNumber || "",
        photoURL: fbUser.photoURL || "",
        provider: "firebase_google",
        isNewUser,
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
          setErrorMsg(mapFirebaseAuthError(redirErr));
        }
      } else {
        setErrorMsg(mapFirebaseAuthError(err));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEmailPasswordSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    const cleanEmail = gmail.trim().toLowerCase();
    if (!cleanEmail.includes("@")) {
      setErrorMsg("Please enter a valid Gmail / email address.");
      return;
    }

    if (isFirebaseConfigured) {
      if (password.length < 6) {
        setErrorMsg("Please enter a password (minimum 6 characters).");
        return;
      }
      if (authMode === "signup" && !fullName.trim()) {
        setErrorMsg("Please enter your Full Name to create your account.");
        return;
      }

      setLoading(true);
      try {
        if (authMode === "signup") {
          const { user: fbUser, displayName } = await signUpWithFirebaseEmail(
            fullName,
            cleanEmail,
            password
          );
          finalizeSignedInUser({
            uid: fbUser.uid,
            name: displayName,
            email: fbUser.email || cleanEmail,
            phone: "",
            provider: "firebase_email",
            isNewUser: true,
            language: "",
          });
        } else {
          const { user: fbUser } = await signInWithFirebaseEmail(cleanEmail, password);
          finalizeSignedInUser({
            uid: fbUser.uid,
            name: fbUser.displayName || cleanEmail.split("@")[0],
            email: fbUser.email || cleanEmail,
            phone: "",
            provider: "firebase_email",
            isNewUser: false,
            language: "",
          });
        }
      } catch (err) {
        setErrorMsg(mapFirebaseAuthError(err));
      } finally {
        setLoading(false);
      }
      return;
    }

    // Demo backend fallback when Firebase env keys are not present
    setLoading(true);
    try {
      const existingLang = loadUserLangPref(cleanEmail);
      if (authMode === "signup" && existingLang) {
        setErrorMsg("This Gmail already exists on this device. Switch to 'Sign In' tab.");
        setLoading(false);
        return;
      }
      const res = await fetch(`${apiBase}/api/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          name: fullName.trim() || cleanEmail.split("@")[0],
        }),
      });
      if (!res.ok) throw new Error("Sign in failed");
      const data = await res.json();
      finalizeSignedInUser({ ...data.user, isNewUser: authMode === "signup" });
    } catch {
      finalizeSignedInUser({
        id: Date.now(),
        name: fullName.trim() || cleanEmail.split("@")[0],
        email: cleanEmail,
        phone: "",
        provider: "email_demo",
        isNewUser: authMode === "signup",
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
        setErrorMsg(mapFirebaseAuthError(err));
      } finally {
        setLoading(false);
      }
      return;
    }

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
          isNewUser: authMode === "signup",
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
      finalizeSignedInUser({ ...data.user, isNewUser: authMode === "signup" });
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
        isNewUser: authMode === "signup",
        language: "",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleFinishLanguage = async () => {
    const baseUser = signedUser || { id: 1, name: "Patient User" };
    const ukey = normalizeUserKey(baseUser);
    const finalUser = { ...baseUser, userKey: ukey, language: chosenLang };
    saveUserLangPref(ukey, chosenLang);
    try {
      if (baseUser?.id && typeof baseUser.id === "number" && baseUser.id < 1000000) {
        await fetch(`${apiBase}/api/auth/language`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ user_id: baseUser.id, language: chosenLang }),
        });
      }
    } catch {
      // Offline resilient
    }
    onAuthCompleteRef.current(finalUser);
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] flex flex-col justify-center items-center p-4 sm:p-6">
      <div id="firebase-recaptcha-container" />
      <div className="w-full max-w-[460px] rounded-[28px] overflow-hidden bg-white border border-[#E6ECF5] shadow-[0_20px_50px_-12px_rgba(36,107,253,0.18)]">
        {/* Top Blue Hero Header */}
        <div className="bg-gradient-to-br from-[#246BFD] via-[#2F75FF] to-[#1D54D4] px-6 pt-7 pb-6 text-white relative">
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

          <h1 className="mt-4 text-2xl font-extrabold tracking-tight">
            {step === "login"
              ? authMode === "signup"
                ? "Create Your Account"
                : "Sign In to AushadhSetu"
              : "Choose App Language"}
          </h1>
          <p className="mt-1 text-xs text-blue-100 leading-relaxed">
            {step === "login"
              ? authMode === "signup"
                ? "Start fresh with your own private prescriptions & searched medicines history."
                : "Welcome back! Sign in to view your saved prescriptions & recent medicine searches."
              : `Welcome${signedUser?.name ? `, ${signedUser.name.split(" ")[0]}` : ""}! Pick your preferred language once — change anytime in Settings.`}
          </p>
        </div>

        {/* Bottom White Sheet Body */}
        <div className="p-6 space-y-4">
          {step === "login" ? (
            <>
              {/* Sign In vs Sign Up Switcher */}
              <div className="grid grid-cols-2 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("signin");
                    setErrorMsg("");
                  }}
                  className={`rounded-xl py-2 text-xs font-extrabold transition cursor-pointer ${
                    authMode === "signin"
                      ? "bg-[#246BFD] text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Sign In (Returning)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("signup");
                    setErrorMsg("");
                  }}
                  className={`flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-extrabold transition cursor-pointer ${
                    authMode === "signup"
                      ? "bg-[#246BFD] text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Sign Up (New User)
                </button>
              </div>

              {/* Auth Status Strip */}
              <div
                className={`flex items-start gap-2 rounded-2xl border px-3.5 py-2 text-[11px] font-semibold ${
                  isFirebaseConfigured
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : "border-amber-200 bg-amber-50/80 text-amber-950"
                }`}
              >
                <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>
                  {isFirebaseConfigured
                    ? "Firebase Auth Live — Google, Gmail+Password & Mobile OTP enabled."
                    : "Local Auth Mode — Create or open an isolated local account."}
                </span>
              </div>

              {/* Auth Method Tabs */}
              <div className="grid grid-cols-3 rounded-2xl bg-[#F1F5F9] p-1 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setMethod("google");
                    setErrorMsg("");
                  }}
                  className={`flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-bold transition cursor-pointer ${
                    method === "google"
                      ? "bg-white text-[#246BFD] shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Mail className="h-3.5 w-3.5" />
                  Google
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMethod("email");
                    setErrorMsg("");
                  }}
                  className={`flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-bold transition cursor-pointer ${
                    method === "email"
                      ? "bg-white text-[#246BFD] shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  Gmail + Pass
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMethod("otp");
                    setErrorMsg("");
                  }}
                  className={`flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-bold transition cursor-pointer ${
                    method === "otp"
                      ? "bg-white text-[#246BFD] shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  Mobile OTP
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
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 space-y-1">
                  <p>{errorMsg}</p>
                  {errorMsg.includes("Switch to 'Sign In'") ? (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("signin");
                        setErrorMsg("");
                      }}
                      className="font-extrabold text-[#246BFD] hover:underline cursor-pointer"
                    >
                      Switch to Sign In tab →
                    </button>
                  ) : null}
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
                      <span>
                        {loading
                          ? "Connecting Google..."
                          : authMode === "signup"
                          ? "Sign Up with Google Account"
                          : "Continue with Google"}
                      </span>
                    </button>
                    <p className="text-[11px] text-center text-slate-500">
                      {authMode === "signup"
                        ? "New Gmail opens a clean, empty personal workspace."
                        : "Returning Gmail restores your saved prescriptions & searches."}
                    </p>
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
                  <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 text-center space-y-2">
                    <p className="text-xs text-slate-600">
                      Use <strong>Gmail + Pass</strong> tab beside this for instant per-user accounts in local mode.
                    </p>
                    <button
                      type="button"
                      onClick={() => setMethod("email")}
                      className="rounded-full bg-[#246BFD] px-4 py-2 text-xs font-bold text-white cursor-pointer"
                    >
                      Go to Gmail + Pass →
                    </button>
                  </div>
                )
              ) : method === "email" ? (
                <form onSubmit={handleEmailPasswordSubmit} className="space-y-3">
                  {authMode === "signup" ? (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Priyanshu Shukla"
                        required
                        className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-[#246BFD] focus:bg-white focus:outline-none"
                      />
                    </div>
                  ) : null}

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

                  {isFirebaseConfigured ? (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Password
                      </label>
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={
                          authMode === "signup"
                            ? "Create password (min 6 characters)"
                            : "Enter your password"
                        }
                        minLength={6}
                        required
                        className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-[#246BFD] focus:bg-white focus:outline-none"
                      />
                    </div>
                  ) : null}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 rounded-full bg-[#246BFD] px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-blue-600/20 hover:bg-[#1B55DB] disabled:opacity-60 transition cursor-pointer"
                  >
                    <Mail className="h-4 w-4" />
                    <span>
                      {loading
                        ? authMode === "signup"
                          ? "Creating Account..."
                          : "Signing In..."
                        : authMode === "signup"
                        ? "Create Free Account"
                        : "Sign In with Gmail"}
                    </span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-3">
                  {authMode === "signup" ? (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Your Name
                      </label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Ayush Shukla"
                        className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-[#246BFD] focus:bg-white focus:outline-none"
                      />
                    </div>
                  ) : null}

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
                        placeholder="10-digit mobile number"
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
                  Isolated per-user history & privacy
                </span>
                {onCancelToGuest ? (
                  <button
                    type="button"
                    onClick={onCancelToGuest}
                    className="font-bold text-[#246BFD] hover:underline cursor-pointer"
                  >
                    Try Demo Preview →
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
