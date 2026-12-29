"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  BookmarkCheck,
  CalendarClock,
  Camera,
  Database,
  FileWarning,
  HeartPulse,
  Home,
  LogIn,
  ScanLine,
  Settings,
  User,
} from "lucide-react";

import AuthGate, { saveUserLangPref } from "../components/AuthGate";
import BentoKpiStrip from "../components/BentoKpiStrip";
import PillTimeline from "../components/PillTimeline";
import PrescriptionViewer from "../components/PrescriptionViewer";
import SafetyReviewPanel from "../components/SafetyReviewPanel";
import SaltCatalogView from "../components/SaltCatalogView";
import SettingsPanel from "../components/SettingsPanel";
import SmartScanStudio from "../components/SmartScanStudio";
import {
  deleteOfflinePrescription,
  listOfflinePrescriptions,
  savePrescriptionOffline,
} from "../lib/offlineDb";
import { signOutFirebase, subscribeFirebaseAuth } from "../lib/firebaseClient";
import { getAlertCopy, getSpeechLangCode, pickLang } from "../lib/i18n";
import {
  FALLBACK_CATALOG,
  FALLBACK_SAMPLES,
  runClientSafetyAnalysis,
} from "../lib/safetyFallback";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
const USER_STORAGE_KEY = "aushadhsetu_user_v2";

function buildInitialBundle() {
  const sample = FALLBACK_SAMPLES[0];
  const analysis = runClientSafetyAnalysis(sample.items);
  return {
    mode: "client_ready",
    prescription: {
      id: sample.id,
      title: sample.title,
      patient: sample.patient,
      clinic: sample.clinic,
      date: sample.date,
      image_url: sample.image_url || null,
      notes: sample.notes,
    },
    ...analysis,
  };
}

export default function HomePage() {
  const initialBundle = useMemo(() => buildInitialBundle(), []);

  // Auth & Language Gate State
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState(null);
  const [showAuthScreen, setShowAuthScreen] = useState(false);
  const [guestDismissedAuth, setGuestDismissedAuth] = useState(false);

  const lang = user?.language || "en";

  const [activeTab, setActiveTab] = useState("home"); // home | catalog | scan | schedule | settings
  const [samples, setSamples] = useState(FALLBACK_SAMPLES);
  const [catalog, setCatalog] = useState(FALLBACK_CATALOG);
  const [activeSampleId, setActiveSampleId] = useState(FALLBACK_SAMPLES[0].id);
  const [prescription, setPrescription] = useState(initialBundle.prescription);
  const [items, setItems] = useState(initialBundle.items);
  const [alerts, setAlerts] = useState(initialBundle.alerts);
  const [timeline, setTimeline] = useState(initialBundle.timeline);
  const [summary, setSummary] = useState(initialBundle.summary);

  const [backendOnline, setBackendOnline] = useState(false);
  const [medicinesIndexed, setMedicinesIndexed] = useState(FALLBACK_CATALOG.length);
  const [activeItemId, setActiveItemId] = useState(initialBundle.items[0]?.id || null);

  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState(null);
  const [rechecking, setRechecking] = useState(false);

  const [takenMap, setTakenMap] = useState({});
  const [speakingId, setSpeakingId] = useState(null);
  const [savedRecords, setSavedRecords] = useState([]);
  const [toast, setToast] = useState(null);

  const previewUrlRef = useRef(null);

  const showToast = (msg, tone = "blue") => {
    setToast({ msg, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev));
    }, 3600);
  };

  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    let cancelled = false;

    async function bootstrap() {
      // Load saved local session safely on client mount
      if (typeof window !== "undefined") {
        try {
          const rawUser = window.localStorage.getItem(USER_STORAGE_KEY);
          if (rawUser && !cancelled) {
            const parsed = JSON.parse(rawUser);
            setUser(parsed);
          }
        } catch {
          // Ignore malformed storage
        }
        if (!cancelled) {
          setAuthReady(true);
        }
      }

      const offlineList = await listOfflinePrescriptions();
      if (!cancelled) {
        setSavedRecords(offlineList);
      }

      try {
        const healthRes = await fetch(`${API_BASE}/api/health`);
        if (!healthRes.ok) throw new Error("Health check failed");
        const healthData = await healthRes.json();

        const [samplesRes, firstRes, medsRes] = await Promise.all([
          fetch(`${API_BASE}/api/samples`),
          fetch(`${API_BASE}/api/samples/${FALLBACK_SAMPLES[0].id}`),
          fetch(`${API_BASE}/api/medicines`),
        ]);

        if (cancelled) return;
        setBackendOnline(true);
        setMedicinesIndexed(Number(healthData.medicines_indexed || FALLBACK_CATALOG.length));

        if (samplesRes.ok) {
          const sData = await samplesRes.json();
          if (Array.isArray(sData.samples) && sData.samples.length > 0) {
            setSamples(sData.samples);
          }
        }
        if (medsRes.ok) {
          const mData = await medsRes.json();
          if (Array.isArray(mData.medicines) && mData.medicines.length > 0) {
            setCatalog(mData.medicines);
          }
        }
        if (firstRes.ok) {
          const fData = await firstRes.json();
          setPrescription(fData.prescription);
          setItems(fData.items || []);
          setAlerts(fData.alerts || []);
          setTimeline(fData.timeline || { morning: [], afternoon: [], night: [], sos: [] });
          setSummary(fData.summary || {});
          setActiveItemId(fData.items?.[0]?.id || null);
        }
      } catch {
        if (!cancelled) {
          setBackendOnline(false);
        }
      }
    }

    bootstrap();

    const unsubFirebase = subscribeFirebaseAuth((fbUser) => {
      if (cancelled || !fbUser) return;
      const prefKey = fbUser.uid || fbUser.email || fbUser.phoneNumber;
      let storedLang = "";
      try {
        storedLang = window.localStorage.getItem(`aushadhsetu_lang_${prefKey}`) || "";
      } catch {
        storedLang = "";
      }
      setUser({
        uid: fbUser.uid,
        name: fbUser.displayName || fbUser.email?.split("@")[0] || "Patient User",
        email: fbUser.email || "",
        phone: fbUser.phoneNumber || "",
        photoURL: fbUser.photoURL || "",
        provider: fbUser.providerData?.[0]?.providerId || "firebase",
        language: storedLang,
      });
      setAuthReady(true);
    });

    return () => {
      cancelled = true;
      unsubFirebase();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const persistUser = (u) => {
    setUser(u);
    if (typeof window !== "undefined") {
      if (u) {
        window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(u));
      } else {
        window.localStorage.removeItem(USER_STORAGE_KEY);
      }
    }
  };

  const handleAuthComplete = (authenticatedUser) => {
    persistUser(authenticatedUser);
    setShowAuthScreen(false);
    setGuestDismissedAuth(true);
    setActiveTab("home");
  };

  const handleLogout = async () => {
    try {
      await signOutFirebase();
    } catch {
      // Ignore signout cleanup errors
    }
    persistUser(null);
    setGuestDismissedAuth(false);
    setShowAuthScreen(true);
  };

  const handleSettingsLanguageChange = async (newLang) => {
    const nextUser = { ...(user || { name: "Guest User", provider: "guest" }), language: newLang };
    persistUser(nextUser);
    saveUserLangPref(nextUser.uid || nextUser.email || nextUser.phone, newLang);
    try {
      if (nextUser?.id && typeof nextUser.id === "number" && nextUser.id < 1000000) {
        await fetch(`${API_BASE}/api/auth/language`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ user_id: nextUser.id, language: newLang }),
        });
      }
    } catch {
      // Offline resilient
    }
    showToast(
      pickLang(newLang, {
        en: "App language updated to English",
        hi: "ऐप की भाषा हिन्दी कर दी गई है",
        hinglish: "App ki language Hinglish set ho gayi",
      }),
      "blue"
    );
  };

  const clearPreviewUrl = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setUploadedPreviewUrl(null);
  };

  const stopAudio = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
  };

  const applyBundle = (bundle) => {
    setPrescription(bundle.prescription);
    setItems(bundle.items || []);
    setAlerts(bundle.alerts || []);
    setTimeline(bundle.timeline || { morning: [], afternoon: [], night: [], sos: [] });
    setSummary(bundle.summary || {});
    setActiveItemId(bundle.items?.[0]?.id || null);
    setTakenMap({});
    stopAudio();
  };

  const handleSelectSample = async (sampleId, nextTab = "home") => {
    clearPreviewUrl();
    setActiveSampleId(sampleId);
    setActiveTab(nextTab);

    try {
      const res = await fetch(`${API_BASE}/api/samples/${sampleId}`);
      if (!res.ok) throw new Error("Backend sample unavailable");
      const data = await res.json();
      setBackendOnline(true);
      applyBundle(data);
      return;
    } catch {
      const fallback = FALLBACK_SAMPLES.find((s) => s.id === sampleId) || FALLBACK_SAMPLES[0];
      const analyzed = runClientSafetyAnalysis(fallback.items);
      setBackendOnline(false);
      applyBundle({
        prescription: {
          id: fallback.id,
          title: fallback.title,
          patient: fallback.patient,
          clinic: fallback.clinic,
          date: fallback.date,
          image_url: fallback.image_url || null,
          notes: fallback.notes,
        },
        ...analyzed,
      });
    }
  };

  const handleUploadFile = async (file, nextTab = "home") => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast("Please upload JPG, PNG or WebP image.", "amber");
      return;
    }

    stopAudio();
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    const objUrl = URL.createObjectURL(file);
    previewUrlRef.current = objUrl;
    setUploadedPreviewUrl(objUrl);
    setActiveSampleId("uploaded");
    setActiveTab(nextTab);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("patient_label", file.name.replace(/\.[^.]+$/, "") || "Uploaded Patient Rx");

      const res = await fetch(`${API_BASE}/api/analyze-prescription`, {
        method: "POST",
        body: formData,
      });
      if (!res.ok) throw new Error("Upload API error");
      const data = await res.json();
      setBackendOnline(true);
      applyBundle(data);

      const isFallbackDemo = String(data.mode || "").includes("no_api_key");
      showToast(
        isFallbackDemo
          ? pickLang(lang, {
              en: "Photo loaded! Add GEMINI_API_KEY in backend/.env for automatic OCR, or edit below.",
              hi: "फोटो लोड हो गई! ऑटो OCR के लिए GEMINI_API_KEY जोड़ें या नीचे एडिट करें।",
              hinglish: "Photo load ho gayi! Auto OCR ke liye backend/.env me GEMINI_API_KEY daalein ya neeche edit karein.",
            })
          : "Prescription analyzed!",
        isFallbackDemo ? "amber" : "blue"
      );
    } catch {
      const baseSample = FALLBACK_SAMPLES[0];
      const analyzed = runClientSafetyAnalysis(baseSample.items);
      setBackendOnline(false);
      applyBundle({
        prescription: {
          id: `upload-${Date.now()}`,
          title: file.name,
          patient: "Uploaded Capture (Offline)",
          clinic: "Local Device Scan",
          date: "Today",
          notes: "Edit medicines below to run safety audit",
        },
        ...analyzed,
      });
    }
  };

  const runRecheck = async (customItems = items) => {
    setRechecking(true);
    try {
      const payload = {
        patient_label: prescription?.patient || "Walk-in Patient",
        save_history: true,
        items: customItems.map((it) => ({
          id: it.id,
          raw_name: it.raw_name,
          strength: it.strength || "",
          frequency: it.frequency || "1-0-1",
          meal: it.meal || "PC",
          days: Number(it.days || 5),
          ocr_confidence: Number(it.ocr_confidence ?? 1.0),
          bbox_hint: it.bbox_hint || null,
        })),
      };

      const res = await fetch(`${API_BASE}/api/recheck-safety`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Recheck API error");
      const data = await res.json();
      setBackendOnline(true);
      setItems(data.items || []);
      setAlerts(data.alerts || []);
      setTimeline(data.timeline || { morning: [], afternoon: [], night: [], sos: [] });
      setSummary(data.summary || {});
      showToast(
        pickLang(lang, {
          en: "Safety audit updated!",
          hi: "सुरक्षा जाँच अपडेट हो गई!",
          hinglish: "Suraksha jaanch update ho gayi!",
        }),
        "blue"
      );
    } catch {
      const analyzed = runClientSafetyAnalysis(customItems);
      setBackendOnline(false);
      setItems(analyzed.items);
      setAlerts(analyzed.alerts);
      setTimeline(analyzed.timeline);
      setSummary(analyzed.summary);
    } finally {
      setRechecking(false);
    }
  };

  const handleUpdateItem = (id, patch) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              ...patch,
              needs_review: patch.ocr_confidence === 1.0 ? false : item.needs_review,
            }
          : item
      )
    );
  };

  const handleAddItem = () => {
    const newId = `custom-${Date.now()}`;
    const newMed = {
      id: newId,
      raw_name: "Tab Dolo 650",
      matched_name: "Dolo 650",
      drug_class: "Analgesic",
      ocr_confidence: 1.0,
      needs_review: false,
      strength: "650 mg",
      frequency: "1-0-1",
      meal: "PC",
      days: 5,
    };
    const next = [...items, newMed];
    setItems(next);
    setActiveItemId(newId);
    runRecheck(next);
  };

  const handleRemoveItem = (id) => {
    const next = items.filter((it) => it.id !== id);
    setItems(next);
    if (activeItemId === id) {
      setActiveItemId(next[0]?.id || null);
    }
    runRecheck(next);
  };

  const handleToggleTaken = (slotItemKey) => {
    setTakenMap((prev) => ({
      ...prev,
      [slotItemKey]: !prev[slotItemKey],
    }));
  };

  const handleSpeakText = (audioKey, text) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      showToast("Speech not supported in this browser.", "amber");
      return;
    }

    if (speakingId === audioKey) {
      stopAudio();
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const speechLang = getSpeechLangCode(lang);
    utterance.lang = speechLang;
    utterance.rate = 0.94;

    const voices = window.speechSynthesis.getVoices();
    const prefix = lang === "en" ? "en" : "hi";
    const preferred =
      voices.find((v) => v.lang.toLowerCase().startsWith(speechLang.toLowerCase())) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
    if (preferred) utterance.voice = preferred;

    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);
    setSpeakingId(audioKey);
    window.speechSynthesis.speak(utterance);
  };

  const handleSpeakAll = () => {
    if (speakingId === "ALL") {
      stopAudio();
      return;
    }

    const parts = [];
    const highAlerts = alerts.filter((a) => a.severity === "HIGH");
    if (highAlerts.length > 0) {
      parts.push(highAlerts.map((a) => getAlertCopy(a, lang).title).join(". "));
    }

    ["morning", "afternoon", "night", "sos"].forEach((s) => {
      (timeline?.[s] || []).forEach((m) => {
        const line = lang === "hi" ? m.audio_dev || m.audio_hi : lang === "hinglish" ? m.audio_hi : m.audio_en;
        parts.push(line);
      });
    });

    if (parts.length === 0) return;
    handleSpeakText("ALL", parts.join(" "));
  };

  const handleSaveOffline = async () => {
    const recordId = prescription?.id || `rx-${Date.now()}`;
    const ok = await savePrescriptionOffline({
      recordId,
      prescription: { ...prescription, id: recordId },
      items,
      alerts,
      timeline,
      summary,
      takenMap,
    });
    if (ok) {
      setSavedRecords(await listOfflinePrescriptions());
      showToast(
        pickLang(lang, {
          en: "Saved offline in device IndexedDB!",
          hi: "पर्चा ऑफ़लाइन सेव हो गया!",
          hinglish: "Parcha device me offline save ho gaya!",
        }),
        "blue"
      );
    }
  };

  const handleLoadSaved = (rec) => {
    clearPreviewUrl();
    setActiveSampleId(rec.recordId);
    setPrescription(rec.prescription);
    setItems(rec.items || []);
    setAlerts(rec.alerts || []);
    setTimeline(rec.timeline || { morning: [], afternoon: [], night: [], sos: [] });
    setSummary(rec.summary || {});
    setTakenMap(rec.takenMap || {});
    setActiveTab("home");
    stopAudio();
  };

  // Show Auth / Language Onboarding screen before entering app when not yet signed in or language unset
  if (authReady && (showAuthScreen || (!user && !guestDismissedAuth) || (user && !user.language))) {
    const authStep = user && !user.language ? "language" : "login";
    return (
      <AuthGate
        key={`${user?.uid || "guest"}-${authStep}`}
        apiBase={API_BASE}
        initialStep={authStep}
        pendingUser={user}
        onAuthComplete={handleAuthComplete}
        onCancelToGuest={() => {
          setGuestDismissedAuth(true);
          setShowAuthScreen(false);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-slate-900 pb-32">
      {/* STICKY FLOATING TOP APP BAR (Always keeps Scan, Login & Profile Settings pinned on scroll!) */}
      <header className="sticky top-0 z-40 border-b border-[#E6ECF5] bg-white/95 backdrop-blur-md print:hidden">
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between gap-3">
          {/* App Brand + User Greeting */}
          <button
            type="button"
            onClick={() => setActiveTab("home")}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#246BFD] text-white shadow-sm shadow-blue-600/25">
              <HeartPulse className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-extrabold tracking-tight text-slate-900 block leading-tight">
                AushadhSetu
              </span>
              <span className="text-[11px] font-semibold text-slate-500">
                {user?.name
                  ? pickLang(lang, {
                      en: `Hi, ${user.name.split(" ")[0]}`,
                      hi: `नमस्ते, ${user.name.split(" ")[0]}`,
                      hinglish: `Namaste, ${user.name.split(" ")[0]}`,
                    })
                  : `${medicinesIndexed} Salts Indexed`}{" "}
                ·{" "}
                <span className={backendOnline ? "text-emerald-600" : "text-slate-400"}>
                  {backendOnline ? "Live" : "Local Mode"}
                </span>
              </span>
            </div>
          </button>

          {/* Sticky Right Controls: Scan/Upload + Login/Profile Settings */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("scan")}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#246BFD] px-4 py-2 text-xs font-extrabold text-white shadow-sm shadow-blue-600/25 hover:bg-[#1B55DB] transition cursor-pointer"
            >
              <ScanLine className="h-3.5 w-3.5" />
              <span>
                {pickLang(lang, {
                  en: "Scan / Upload",
                  hi: "स्कैन / अपलोड",
                  hinglish: "Scan / Upload",
                })}
              </span>
            </button>

            {user ? (
              <button
                type="button"
                onClick={() => setActiveTab("settings")}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  activeTab === "settings"
                    ? "border-[#246BFD] bg-[#EEF4FF] text-[#246BFD]"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
                title="Profile & Settings"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#246BFD] text-[11px] font-extrabold text-white">
                  {user.name ? user.name[0].toUpperCase() : <User className="h-3.5 w-3.5" />}
                </span>
                <Settings className="h-3.5 w-3.5 text-slate-500" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuthScreen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:border-[#246BFD] hover:text-[#246BFD] transition cursor-pointer"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Login</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Print-Only Header */}
      <div className="hidden print:block border-b-2 border-slate-800 pb-4 mb-6 px-4 pt-2">
        <h1 className="text-xl font-extrabold text-slate-900">
          AushadhSetu — Caregiver Daily Pill Sheet
        </h1>
        <p className="text-sm text-slate-700 mt-1">
          Patient: {prescription?.patient} · Clinic: {prescription?.clinic} · Date: {prescription?.date}
        </p>
      </div>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-5 space-y-5">
        {toast ? (
          <div
            className={`fixed top-16 right-4 z-50 rounded-2xl border px-4 py-2.5 text-xs font-bold shadow-lg print:hidden ${
              toast.tone === "amber"
                ? "border-amber-300 bg-amber-50 text-amber-950"
                : "border-blue-200 bg-slate-900 text-white"
            }`}
          >
            {toast.msg}
          </div>
        ) : null}

        {/* TAB: SCAN & UPLOAD */}
        {activeTab === "scan" ? (
          <SmartScanStudio
            lang={lang}
            samples={samples}
            activeBundle={{ prescription, items, alerts, timeline, summary }}
            onSelectSampleScan={(sampleId) => handleSelectSample(sampleId, "scan")}
            onUploadFileScan={(file) => handleUploadFile(file, "scan")}
            onGoToAuditWorkspace={() => setActiveTab("home")}
            onGoToManualEdit={() => setActiveTab("home")}
          />
        ) : null}

        {/* TAB: OPEN-SOURCE MEDICINE SEARCH (176+ MEDS + OPENFDA) */}
        {activeTab === "catalog" ? (
          <SaltCatalogView catalog={catalog} lang={lang} apiBase={API_BASE} />
        ) : null}

        {/* TAB: DAILY SCHEDULE */}
        {activeTab === "schedule" ? (
          <PillTimeline
            timeline={timeline}
            lang={lang}
            takenMap={takenMap}
            onToggleTaken={handleToggleTaken}
            onSpeakText={handleSpeakText}
            speakingId={speakingId}
            onSpeakAll={handleSpeakAll}
            onPrint={() => window.print()}
          />
        ) : null}

        {/* TAB: PROFILE & SETTINGS (Language can ONLY change here!) */}
        {activeTab === "settings" ? (
          <SettingsPanel
            user={user}
            lang={lang}
            onChangeLanguage={handleSettingsLanguageChange}
            onOpenLogin={() => setShowAuthScreen(true)}
            onLogout={handleLogout}
          />
        ) : null}

        {/* TAB: HOME / AUDIT WORKSPACE */}
        {activeTab === "home" ? (
          <>
            {/* Quick Upload Prescription Hero Banner (Figma medicine2 pattern) */}
            <div className="rounded-3xl bg-gradient-to-r from-[#246BFD] to-[#1B55DB] p-5 text-white shadow-md shadow-blue-600/20 flex flex-wrap items-center justify-between gap-4 print:hidden">
              <div className="space-y-1">
                <span className="inline-block rounded-full bg-white/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                  {pickLang(lang, {
                    en: "Smart Prescription Check",
                    hi: "स्मार्ट पर्चा जाँच",
                    hinglish: "Smart Parcha Scanner",
                  })}
                </span>
                <h2 className="text-lg sm:text-xl font-extrabold">
                  {pickLang(lang, {
                    en: "Scan Prescription or Lookup Any Medicine",
                    hi: "अपना पर्चा स्कैन करें या किसी भी दवाई का काम जानें",
                    hinglish: "Parcha Scan Karein Ya Kisi Bhi Dawai Ka Kaam Search Karein",
                  })}
                </h2>
                <p className="text-xs text-blue-100">
                  {pickLang(lang, {
                    en: "Includes your uploaded Ayush Shukla prescription + 176+ open-source drug guides.",
                    hi: "आयुष शुक्ला का अपलोड पर्चा व 176+ दवाइयों की जानकारी तैयार है।",
                    hinglish: "Ayush Shukla ka uploaded parcha + 176+ open-source medicines ready hain.",
                  })}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("scan")}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-extrabold text-[#246BFD] shadow-sm hover:bg-blue-50 cursor-pointer"
                >
                  <Camera className="h-4 w-4" />
                  <span>
                    {pickLang(lang, {
                      en: "Open Scanner",
                      hi: "स्कैनर खोलें",
                      hinglish: "Open Scanner",
                    })}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveOffline}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/25 cursor-pointer"
                >
                  <BookmarkCheck className="h-4 w-4" />
                  <span>
                    {pickLang(lang, { en: "Save Offline", hi: "सेव करें", hinglish: "Save Offline" })}
                  </span>
                </button>
              </div>
            </div>

            {/* Prescription Case Selector Pills */}
            <div className="flex gap-2 overflow-x-auto pb-1 print:hidden">
              {samples.map((s) => {
                const active = activeSampleId === s.id && !uploadedPreviewUrl;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSelectSample(s.id, "home")}
                    className={`shrink-0 rounded-2xl border px-3.5 py-2 text-left transition cursor-pointer ${
                      active
                        ? "border-[#246BFD] bg-[#EEF4FF] text-[#1E4FD9] ring-1 ring-[#246BFD]"
                        : "border-slate-200 bg-white text-slate-700 hover:border-blue-200"
                    }`}
                  >
                    <p className="text-xs font-extrabold">{s.patient}</p>
                    <p className="text-[11px] opacity-80">{s.title}</p>
                  </button>
                );
              })}
            </div>

            <BentoKpiStrip
              items={items}
              alerts={alerts}
              summary={summary}
              timeline={timeline}
              takenMap={takenMap}
              lang={lang}
            />

            <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50/75 px-4 py-2.5 text-xs text-amber-950 print:hidden">
              <FileWarning className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <p>
                {pickLang(lang, {
                  en: "Informational safety aid only — always confirm handwritten names & dosage changes with your doctor or pharmacist.",
                  hi: "केवल जानकारी हेतु — किसी भी दवाई की मात्रा बदलने से पहले अपने डॉक्टर या फार्मासिस्ट से पुष्टि अवश्य करें।",
                  hinglish: "Informational help only — dose badalne se pehle doctor ya pharmacist se zaroor confirm karein.",
                })}
              </p>
            </div>

            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start print:hidden">
              <div className="lg:col-span-5">
                <PrescriptionViewer
                  prescription={prescription}
                  items={items}
                  uploadedPreviewUrl={uploadedPreviewUrl}
                  activeItemId={activeItemId}
                  onFocusItem={setActiveItemId}
                  lang={lang}
                />
              </div>
              <div className="lg:col-span-7">
                <SafetyReviewPanel
                  items={items}
                  alerts={alerts}
                  summary={summary}
                  lang={lang}
                  activeItemId={activeItemId}
                  onFocusItem={setActiveItemId}
                  onUpdateItem={handleUpdateItem}
                  onAddItem={handleAddItem}
                  onRemoveItem={handleRemoveItem}
                  onRecheck={() => runRecheck(items)}
                  rechecking={rechecking}
                />
              </div>
            </section>

            <PillTimeline
              timeline={timeline}
              lang={lang}
              takenMap={takenMap}
              onToggleTaken={handleToggleTaken}
              onSpeakText={handleSpeakText}
              speakingId={speakingId}
              onSpeakAll={handleSpeakAll}
              onPrint={() => window.print()}
            />

            {savedRecords.length > 0 ? (
              <div className="figma-card rounded-3xl p-4 space-y-2.5 print:hidden">
                <p className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">
                  Offline Saved Prescriptions ({savedRecords.length})
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {savedRecords.map((rec) => (
                    <div
                      key={rec.recordId}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3"
                    >
                      <button
                        type="button"
                        onClick={() => handleLoadSaved(rec)}
                        className="text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <p className="text-xs font-extrabold text-slate-900 truncate">
                          {rec.prescription?.patient || rec.recordId}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {rec.items?.length || 0} meds
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteOfflinePrescription(rec.recordId);
                          setSavedRecords(await listOfflinePrescriptions());
                        }}
                        className="text-[11px] font-bold text-rose-600 cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </>
        ) : null}
      </main>

      {/* FIGMA REMIO FLOATING CENTER-FAB BOTTOM APP NAVIGATION */}
      <nav className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 w-[min(96%,560px)] rounded-full border border-[#E6ECF5] bg-white/95 backdrop-blur-md px-3 py-1.5 shadow-[0_12px_36px_-8px_rgba(30,79,217,0.22)] print:hidden">
        <div className="grid grid-cols-5 items-center">
          <button
            type="button"
            onClick={() => setActiveTab("home")}
            className={`flex flex-col items-center gap-0.5 py-1.5 text-[10px] font-bold cursor-pointer ${
              activeTab === "home" ? "text-[#246BFD]" : "text-slate-500"
            }`}
          >
            <Home className="h-5 w-5" />
            <span>{pickLang(lang, { en: "Home", hi: "होम", hinglish: "Home" })}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("catalog")}
            className={`flex flex-col items-center gap-0.5 py-1.5 text-[10px] font-bold cursor-pointer ${
              activeTab === "catalog" ? "text-[#246BFD]" : "text-slate-500"
            }`}
          >
            <Database className="h-5 w-5" />
            <span>{pickLang(lang, { en: "Search", hi: "दवाई खोजें", hinglish: "Meds" })}</span>
          </button>

          {/* Raised Center Blue Scan FAB */}
          <div className="flex justify-center -mt-6">
            <button
              type="button"
              onClick={() => setActiveTab("scan")}
              aria-label="Scan Prescription"
              className="flex h-14 w-14 items-center justify-center rounded-full bg-[#246BFD] text-white shadow-lg shadow-blue-600/35 ring-4 ring-[#F7F9FC] hover:bg-[#1B55DB] transition cursor-pointer"
            >
              <ScanLine className="h-6 w-6" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab("schedule")}
            className={`flex flex-col items-center gap-0.5 py-1.5 text-[10px] font-bold cursor-pointer ${
              activeTab === "schedule" ? "text-[#246BFD]" : "text-slate-500"
            }`}
          >
            <CalendarClock className="h-5 w-5" />
            <span>{pickLang(lang, { en: "Schedule", hi: "समय", hinglish: "Schedule" })}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            className={`flex flex-col items-center gap-0.5 py-1.5 text-[10px] font-bold cursor-pointer ${
              activeTab === "settings" ? "text-[#246BFD]" : "text-slate-500"
            }`}
          >
            <Settings className="h-5 w-5" />
            <span>{pickLang(lang, { en: "Settings", hi: "सेटिंग्स", hinglish: "Settings" })}</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
