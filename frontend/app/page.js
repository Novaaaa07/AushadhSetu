"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Archive,
  BookmarkCheck,
  CalendarClock,
  Database,
  FileWarning,
  HeartPulse,
  Languages,
  LayoutDashboard,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Wifi,
  WifiOff,
} from "lucide-react";

import BentoKpiStrip from "../components/BentoKpiStrip";
import PillTimeline from "../components/PillTimeline";
import PrescriptionViewer from "../components/PrescriptionViewer";
import SafetyReviewPanel from "../components/SafetyReviewPanel";
import SaltCatalogView from "../components/SaltCatalogView";
import SmartScanStudio from "../components/SmartScanStudio";
import {
  deleteOfflinePrescription,
  listOfflinePrescriptions,
  savePrescriptionOffline,
} from "../lib/offlineDb";
import {
  FALLBACK_CATALOG,
  FALLBACK_SAMPLES,
  runClientSafetyAnalysis,
} from "../lib/safetyFallback";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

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
      notes: sample.notes,
    },
    ...analysis,
  };
}

export default function HomePage() {
  const initialBundle = useMemo(() => buildInitialBundle(), []);

  const [activeTab, setActiveTab] = useState("audit");
  const [lang, setLang] = useState("en");
  const [samples, setSamples] = useState(FALLBACK_SAMPLES);
  const [catalog, setCatalog] = useState(FALLBACK_CATALOG);
  const [activeSampleId, setActiveSampleId] = useState(FALLBACK_SAMPLES[0].id);
  const [prescription, setPrescription] = useState(initialBundle.prescription);
  const [items, setItems] = useState(initialBundle.items);
  const [alerts, setAlerts] = useState(initialBundle.alerts);
  const [timeline, setTimeline] = useState(initialBundle.timeline);
  const [summary, setSummary] = useState(initialBundle.summary);
  const [engineMode, setEngineMode] = useState("checking");

  const [backendOnline, setBackendOnline] = useState(false);
  const [medicinesIndexed, setMedicinesIndexed] = useState(FALLBACK_CATALOG.length);
  const [activeItemId, setActiveItemId] = useState(initialBundle.items[0]?.id || null);

  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [rechecking, setRechecking] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const [takenMap, setTakenMap] = useState({});
  const [speakingId, setSpeakingId] = useState(null);
  const [savedRecords, setSavedRecords] = useState([]);
  const [toast, setToast] = useState(null);

  const fileInputRef = useRef(null);
  const previewUrlRef = useRef(null);

  const showToast = (msg, tone = "teal") => {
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
        setMedicinesIndexed(Number(healthData.medicines_indexed || 31));
        setEngineMode("fastapi_live");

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
          setEngineMode("offline_pwa");
        }
      }
    }

    bootstrap();

    return () => {
      cancelled = true;
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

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

  const handleSelectSample = async (sampleId, nextTab = "audit") => {
    clearPreviewUrl();
    setActiveSampleId(sampleId);
    setActiveTab(nextTab);

    try {
      const res = await fetch(`${API_BASE}/api/samples/${sampleId}`);
      if (!res.ok) throw new Error("Backend sample unavailable");
      const data = await res.json();
      setBackendOnline(true);
      setEngineMode("fastapi_live");
      applyBundle(data);
      return;
    } catch {
      const fallback = FALLBACK_SAMPLES.find((s) => s.id === sampleId) || FALLBACK_SAMPLES[0];
      const analyzed = runClientSafetyAnalysis(fallback.items);
      setBackendOnline(false);
      setEngineMode("offline_pwa");
      applyBundle({
        prescription: {
          id: fallback.id,
          title: fallback.title,
          patient: fallback.patient,
          clinic: fallback.clinic,
          date: fallback.date,
          notes: fallback.notes,
        },
        ...analyzed,
      });
    }
  };

  const handleUploadFile = async (file, nextTab = "audit") => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast(
        lang === "hi"
          ? "Kripya prescription ki photo (JPG/PNG/WebP) upload karein."
          : "Please upload an image file (JPG, PNG, or WebP).",
        "amber"
      );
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
    setUploading(true);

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
      setEngineMode(data.mode || "fastapi_live");
      applyBundle(data);
      const isFallbackDemo = String(data.mode || "").includes("no_api_key") || String(data.mode || "").includes("offline");
      showToast(
        isFallbackDemo
          ? lang === "hi"
            ? "Photo load ho gayi! Auto AI OCR ke liye backend/.env me GEMINI_API_KEY daalein ya neeche edit karein."
            : "Photo loaded! Add GEMINI_API_KEY in backend/.env for automatic handwriting OCR, or edit lines below."
          : lang === "hi"
          ? "Parcha scan ho gaya! Kripya highlight ki gayi dawaiyan check karein."
          : "Prescription analyzed! Verify any amber highlighted lines below.",
        isFallbackDemo ? "amber" : "teal"
      );
    } catch {
      const baseSample = FALLBACK_SAMPLES[0];
      const analyzed = runClientSafetyAnalysis(baseSample.items);
      setBackendOnline(false);
      setEngineMode("offline_upload_fallback");
      applyBundle({
        prescription: {
          id: `upload-${Date.now()}`,
          title: file.name,
          patient: "Uploaded Capture (Offline Engine)",
          clinic: "Local Device Scan",
          date: "Today",
          notes: "Edit medicines on the right to verify against your photo",
        },
        ...analyzed,
      });
      showToast(
        lang === "hi"
          ? "Offline mode me photo load ho gayi. Aap dawaiyan edit karke check kar sakte hain."
          : "Photo loaded in Offline PWA mode — edit items on the right to run safety checks.",
        "amber"
      );
    } finally {
      setUploading(false);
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
      setEngineMode(data.mode || "verified_live");
      setItems(data.items || []);
      setAlerts(data.alerts || []);
      setTimeline(data.timeline || { morning: [], afternoon: [], night: [], sos: [] });
      setSummary(data.summary || {});
      showToast(
        lang === "hi" ? "Suraksha jaanch update ho gayi." : "Safety audit updated with latest changes.",
        "teal"
      );
    } catch {
      const analyzed = runClientSafetyAnalysis(customItems);
      setBackendOnline(false);
      setEngineMode("offline_pwa");
      setItems(analyzed.items);
      setAlerts(analyzed.alerts);
      setTimeline(analyzed.timeline);
      setSummary(analyzed.summary);
      showToast(
        lang === "hi" ? "Offline safety engine se re-check complete." : "Re-checked using offline safety engine.",
        "teal"
      );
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
      drug_class: "Pending Recheck",
      ocr_confidence: 1.0,
      needs_review: false,
      strength: "650 mg",
      frequency: "1-0-1",
      meal: "PC",
      days: 5,
      info_en: "Added manually — click Recheck Safety to audit active salts.",
      info_hi: "Nayi dawai jodi gayi — safety check karne ke liye button dabayein.",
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
      showToast("Text-to-Speech is not supported in this browser.", "amber");
      return;
    }

    if (speakingId === audioKey) {
      stopAudio();
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const targetLang = lang === "hi" ? "hi-IN" : "en-IN";
    utterance.lang = targetLang;
    utterance.rate = 0.94;

    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => v.lang.toLowerCase().startsWith(lang === "hi" ? "hi" : "en-in")) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(lang === "hi" ? "hi" : "en"));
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

    const slotMeta = [
      { key: "morning", labelEn: "Morning doses.", labelHi: "Subah ki dawaiyan." },
      { key: "afternoon", labelEn: "Afternoon doses.", labelHi: "Dopahar ki dawaiyan." },
      { key: "night", labelEn: "Night doses.", labelHi: "Raat ki dawaiyan." },
      { key: "sos", labelEn: "Only when needed.", labelHi: "Sirf zaroorat padne par." },
    ];

    const parts = [];
    const highAlerts = alerts.filter((a) => a.severity === "HIGH");
    if (highAlerts.length > 0) {
      parts.push(
        lang === "hi"
          ? `Savdhan! ${highAlerts.map((a) => a.title_hi).join(". ")}`
          : `Safety Warning! ${highAlerts.map((a) => a.title_en).join(". ")}`
      );
    }

    slotMeta.forEach((s) => {
      const slotItems = timeline?.[s.key] || [];
      if (slotItems.length > 0) {
        parts.push(lang === "hi" ? s.labelHi : s.labelEn);
        slotItems.forEach((m) => {
          parts.push(lang === "hi" ? m.audio_hi : m.audio_en);
        });
      }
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
      const updated = await listOfflinePrescriptions();
      setSavedRecords(updated);
      showToast(
        lang === "hi"
          ? "Parcha phone/browser me offline save ho gaya!"
          : "Prescription saved offline in device IndexedDB!",
        "teal"
      );
    } else {
      showToast("Could not access IndexedDB storage in this browser.", "amber");
    }
  };

  const handleLoadSaved = (record) => {
    clearPreviewUrl();
    setActiveSampleId(record.recordId);
    setPrescription(record.prescription);
    setItems(record.items || []);
    setAlerts(record.alerts || []);
    setTimeline(record.timeline || { morning: [], afternoon: [], night: [], sos: [] });
    setSummary(record.summary || {});
    setTakenMap(record.takenMap || {});
    setActiveItemId(record.items?.[0]?.id || null);
    setActiveTab("audit");
    stopAudio();
    showToast(
      lang === "hi" ? "Saved parcha load ho gaya." : "Loaded offline saved prescription.",
      "teal"
    );
  };

  const handleDeleteSaved = async (recordId) => {
    await deleteOfflinePrescription(recordId);
    const updated = await listOfflinePrescriptions();
    setSavedRecords(updated);
  };

  const navItems = [
    {
      id: "audit",
      labelEn: "Audit Workspace",
      labelHi: "Parcha Audit",
      icon: LayoutDashboard,
    },
    {
      id: "scan",
      labelEn: "Smart Scan Rx",
      labelHi: "Smart Scan Parcha",
      icon: ScanLine,
    },
    {
      id: "schedule",
      labelEn: "Daily Pill Flow",
      labelHi: "Dawai Schedule",
      icon: CalendarClock,
    },
    {
      id: "catalog",
      labelEn: `Salt Safety DB (${catalog.length})`,
      labelHi: `Salt Database (${catalog.length})`,
      icon: Database,
    },
    {
      id: "vault",
      labelEn: `Offline Vault (${savedRecords.length})`,
      labelHi: `Offline Saved (${savedRecords.length})`,
      icon: Archive,
    },
  ];

  return (
    <div className="min-h-screen lg:p-5">
      {/* Hidden shared file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleUploadFile(f);
          e.target.value = "";
        }}
      />

      {/* Dribbble Studio App Shell Container */}
      <div className="print-clean-shell mx-auto flex min-h-[calc(100vh-2.5rem)] max-w-[1440px] flex-col lg:flex-row overflow-clip bg-[#F7FAF9]/95 lg:rounded-[30px] border border-white/90 shadow-[0_24px_65px_-16px_rgba(15,23,42,0.10)]">
        {/* Persistent Desktop Left Navigation Rail */}
        <aside className="hidden lg:flex lg:sticky lg:top-5 lg:h-[calc(100vh-2.5rem)] w-[268px] shrink-0 flex-col justify-between overflow-y-auto border-r border-slate-200/75 bg-white p-4 print:hidden">
          <div className="space-y-4">
            {/* Brand Lockup */}
            <div className="flex items-center gap-3 px-1">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0F766E] to-[#14B8A6] text-white shadow-sm shadow-teal-900/20">
                <HeartPulse className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-base font-extrabold tracking-tight text-slate-900">
                    AushadhiScan
                  </span>
                  <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-teal-800">
                    PWA
                  </span>
                </div>
                <p className="text-[11px] font-medium text-slate-400">
                  Clinical Safety Copilot
                </p>
              </div>
            </div>

            {/* Primary Navigation */}
            <nav className="space-y-1">
              <p className="px-3 pb-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                {lang === "hi" ? "Workspace Views" : "Clinical Views"}
              </p>
              {navItems.map((nav) => {
                const Icon = nav.icon;
                const active = activeTab === nav.id;
                return (
                  <button
                    key={nav.id}
                    type="button"
                    onClick={() => setActiveTab(nav.id)}
                    className={`w-full flex items-center gap-2.5 rounded-2xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                      active
                        ? "bg-[#0F766E] text-white shadow-sm shadow-teal-900/15"
                        : "text-slate-600 hover:bg-[#F3F8F7] hover:text-slate-900"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{lang === "hi" ? nav.labelHi : nav.labelEn}</span>
                  </button>
                );
              })}
            </nav>

            {/* Quick Clinical Case Switcher inside Sidebar */}
            <div className="space-y-1.5">
              <p className="px-3 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                {lang === "hi" ? "OPD Demo Cases" : "Patient Case Presets"}
              </p>
              <div className="space-y-1.5">
                {samples.map((sample) => {
                  const isActive =
                    activeSampleId === sample.id && !uploadedPreviewUrl && activeTab === "audit";
                  return (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => handleSelectSample(sample.id)}
                      className={`w-full rounded-2xl border p-2.5 text-left transition cursor-pointer ${
                        isActive
                          ? "border-teal-300 bg-teal-50/75 shadow-2xs"
                          : "border-slate-200/75 bg-[#F9FBFA] hover:border-teal-200 hover:bg-white"
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <span
                          className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
                            sample.id === "sample-infection-gap" ? "bg-amber-400" : "bg-rose-500"
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold leading-snug text-slate-900">
                            {sample.title}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            {sample.patient}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom Sidebar Dropzone CTA Card -> Opens Guided Dribbble 27883058 Smart Scanner */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const f = e.dataTransfer.files?.[0];
              if (f) handleUploadFile(f, "audit");
            }}
            onClick={() => setActiveTab("scan")}
            className={`mt-4 rounded-3xl border-2 border-dashed p-3 text-center transition cursor-pointer ${
              dragActive
                ? "border-[#08B25A] bg-[#EAF9F0]"
                : "border-[#08B25A]/35 bg-gradient-to-b from-[#EAF9F0]/80 to-white hover:border-[#08B25A]"
            }`}
          >
            <div className="mx-auto mb-1.5 flex h-9 w-9 items-center justify-center rounded-2xl bg-[#08B25A] text-white shadow-xs">
              <ScanLine className={`h-4 w-4 ${uploading ? "animate-bounce" : ""}`} />
            </div>
            <p className="text-xs font-extrabold text-slate-900">
              {uploading
                ? lang === "hi"
                  ? "Scanning..."
                  : "Scanning Rx..."
                : lang === "hi"
                ? "Smart Scan Parcha"
                : "Smart Scan / Upload Rx"}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {lang === "hi" ? "Camera frame ya photo upload" : "Camera reticle or gallery"}
            </p>
          </div>
        </aside>

        {/* Main Dribbble Bento Workspace Canvas */}
        <div className="flex flex-1 flex-col min-w-0">
          {/* Top Workspace Toolbar */}
          <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/85 backdrop-blur-md px-4 py-3.5 sm:px-6 print:hidden">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Active Context / Mobile Brand */}
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <div className="flex lg:hidden h-8 w-8 items-center justify-center rounded-xl bg-[#0F766E] text-white">
                    <HeartPulse className="h-4 w-4" />
                  </div>
                  <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 truncate">
                    {prescription?.patient || "OPD Case"}
                  </h1>
                  <span className="hidden sm:inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                    {prescription?.date || "Today"}
                  </span>
                </div>
                <p className="text-xs text-slate-500 truncate mt-0.5">
                  {prescription?.clinic || "AushadhiScan Clinical Workspace"}
                  {prescription?.notes ? ` · ${prescription.notes}` : ""}
                </p>
              </div>

              {/* Action Controls */}
              <div className="flex flex-wrap items-center gap-2">
                <div
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${
                    backendOnline
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-slate-200 bg-white text-slate-600"
                  }`}
                  title={`Engine mode: ${engineMode}`}
                >
                  {backendOnline ? (
                    <>
                      <Wifi className="h-3.5 w-3.5 text-emerald-600" />
                      <span>FastAPI Live ({medicinesIndexed} Salts)</span>
                    </>
                  ) : (
                    <>
                      <WifiOff className="h-3.5 w-3.5 text-slate-500" />
                      <span>Offline PWA Engine</span>
                    </>
                  )}
                </div>

                {/* Segmented Language Pill */}
                <div className="inline-flex items-center rounded-full border border-slate-200 bg-[#F8FAFB] p-0.5">
                  <span className="pl-2 pr-1 text-slate-400">
                    <Languages className="h-3.5 w-3.5" />
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      stopAudio();
                      setLang("en");
                    }}
                    className={`rounded-full px-3 py-1 text-xs font-bold transition cursor-pointer ${
                      lang === "en" ? "bg-[#0F766E] text-white" : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      stopAudio();
                      setLang("hi");
                    }}
                    className={`rounded-full px-3 py-1 text-xs font-bold transition cursor-pointer ${
                      lang === "hi" ? "bg-[#0F766E] text-white" : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    हिंदी / Hinglish
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab("scan")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#08B25A] px-3.5 py-2 text-xs font-extrabold text-white shadow-sm shadow-emerald-900/15 hover:bg-[#07994D] transition cursor-pointer"
                >
                  <ScanLine className="h-3.5 w-3.5" />
                  <span>{lang === "hi" ? "Scan Parcha" : "Smart Scan"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSaveOffline}
                  className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 transition cursor-pointer"
                >
                  <BookmarkCheck className="h-3.5 w-3.5" />
                  <span>{lang === "hi" ? "Offline Save Karein" : "Save Offline"}</span>
                  {savedRecords.length > 0 ? (
                    <span className="rounded-full bg-teal-500 px-1.5 py-0.2 text-[10px]">
                      {savedRecords.length}
                    </span>
                  ) : null}
                </button>
              </div>
            </div>

            {/* Responsive Mobile Navigation + Quick Presets */}
            <div className="mt-3 flex lg:hidden flex-wrap items-center gap-2">
              {navItems.map((nav) => {
                const active = activeTab === nav.id;
                return (
                  <button
                    key={nav.id}
                    type="button"
                    onClick={() => setActiveTab(nav.id)}
                    className={`rounded-full px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                      active
                        ? "bg-[#0F766E] text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {lang === "hi" ? nav.labelHi : nav.labelEn}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-full border border-teal-300 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                {lang === "hi" ? "Upload Parcha" : "Upload Rx"}
              </button>
            </div>
          </header>

          {/* Print-Only Header */}
          <div className="hidden print:block border-b-2 border-slate-800 pb-4 mb-6 px-4 pt-2">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-xl font-extrabold text-slate-900">
                  AushadhiScan — Caregiver Daily Pill Sheet
                </h1>
                <p className="text-sm text-slate-700 mt-0.5">
                  <strong>Patient:</strong> {prescription?.patient} · <strong>Clinic:</strong>{" "}
                  {prescription?.clinic} · <strong>Date:</strong> {prescription?.date}
                </p>
              </div>
              <span className="text-xs font-bold uppercase border border-slate-400 px-2 py-1 rounded">
                Verify With Doctor / Pharmacist
              </span>
            </div>
            {alerts.length > 0 ? (
              <div className="mt-3 rounded-lg border border-red-400 bg-red-50 p-2.5 text-xs text-red-900">
                <strong>Safety Flags ({alerts.length}): </strong>
                {alerts.map((a) => (lang === "hi" ? a.title_hi : a.title_en)).join(" | ")}
              </div>
            ) : null}
          </div>

          {/* Workspace Body */}
          <main className="flex-1 space-y-5 p-4 sm:p-6">
            {/* Toast Notification */}
            {toast ? (
              <div
                className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-bold shadow-lg print:hidden ${
                  toast.tone === "amber"
                    ? "border-amber-300 bg-amber-50 text-amber-950"
                    : "border-teal-300 bg-slate-900 text-white"
                }`}
              >
                <Sparkles className="h-4 w-4 text-teal-400 shrink-0" />
                <span>{toast.msg}</span>
              </div>
            ) : null}

            {/* Mobile Scenario Switcher Strip */}
            {activeTab === "audit" ? (
              <div className="grid lg:hidden grid-cols-1 sm:grid-cols-3 gap-2 print:hidden">
                {samples.map((sample) => {
                  const isActive = activeSampleId === sample.id && !uploadedPreviewUrl;
                  return (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => handleSelectSample(sample.id)}
                      className={`rounded-2xl border px-3 py-2 text-left cursor-pointer ${
                        isActive
                          ? "border-[#0F766E] bg-teal-50/70"
                          : "border-slate-200 bg-white"
                      }`}
                    >
                      <p className="text-xs font-bold text-slate-900 leading-snug">
                        {sample.title}
                      </p>
                      <p className="text-[11px] text-slate-500">{sample.patient}</p>
                    </button>
                  );
                })}
              </div>
            ) : null}

            {/* VIEW 0: Dribbble Shot 27883058 Smart Prescription Scanner Studio */}
            {activeTab === "scan" ? (
              <SmartScanStudio
                lang={lang}
                samples={samples}
                activeBundle={{ prescription, items, alerts, timeline, summary }}
                onSelectSampleScan={(sampleId) => handleSelectSample(sampleId, "scan")}
                onUploadFileScan={(file) => handleUploadFile(file, "scan")}
                onGoToAuditWorkspace={() => setActiveTab("audit")}
                onGoToManualEdit={() => setActiveTab("audit")}
              />
            ) : null}

            {/* VIEW 1: Main Audit Bento Workspace */}
            {activeTab === "audit" ? (
              <>
                <BentoKpiStrip
                  items={items}
                  alerts={alerts}
                  summary={summary}
                  timeline={timeline}
                  takenMap={takenMap}
                  lang={lang}
                />

                {/* Clinical Disclaimer Pill Banner */}
                <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200/80 bg-amber-50/75 px-4 py-2.5 text-xs text-amber-950 print:hidden">
                  <FileWarning className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    <strong>
                      {lang === "hi" ? "Medical Disclaimer:" : "Clinical Safety Aid Only:"}
                    </strong>{" "}
                    {lang === "hi"
                      ? "AushadhiScan parcha samajhne aur duplicate salt pakadne me madad karta hai. Kisi bhi dawai ko band karne ya dose badalne se pehle apne doctor ya pharmacist se zaroor confirm karein."
                      : "AushadhiScan assists patients and caregivers in catching active-salt overlaps and organizing schedules. Always confirm unclear handwriting and final dosage changes with your doctor or licensed pharmacist."}
                  </p>
                </div>

                {/* Split-Screen Scanner + Active Salt Card Inspector */}
                <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start print:hidden">
                  <div className="xl:col-span-5">
                    <PrescriptionViewer
                      prescription={prescription}
                      items={items}
                      uploadedPreviewUrl={uploadedPreviewUrl}
                      activeItemId={activeItemId}
                      onFocusItem={setActiveItemId}
                      lang={lang}
                    />
                  </div>

                  <div className="xl:col-span-7">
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
              </>
            ) : null}

            {/* VIEW 2: Focused Daily Pill Schedule */}
            {activeTab === "schedule" ? (
              <div className="space-y-5">
                <BentoKpiStrip
                  items={items}
                  alerts={alerts}
                  summary={summary}
                  timeline={timeline}
                  takenMap={takenMap}
                  lang={lang}
                />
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
              </div>
            ) : null}

            {/* VIEW 3: Verified Active Salt Registry */}
            {activeTab === "catalog" ? (
              <SaltCatalogView catalog={catalog} lang={lang} />
            ) : null}

            {/* VIEW 4: Offline Vault (IndexedDB) */}
            {activeTab === "vault" || activeTab === "audit" ? (
              <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-3.5 print:hidden">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
                      <Archive className="h-4 w-4" />
                    </div>
                    <div>
                      <h2 className="text-sm font-extrabold text-slate-900">
                        {lang === "hi"
                          ? "Offline Saved Parche (IndexedDB Vault)"
                          : "Offline Prescription Vault (IndexedDB)"}
                      </h2>
                      <p className="text-[11px] text-slate-500">
                        {lang === "hi"
                          ? "Internet na hone par bhi saved parcha aur schedule device se khulega."
                          : "Stored locally inside your browser — available even completely offline."}
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-3 py-1 text-[11px] font-bold text-teal-800">
                    <ShieldCheck className="h-3.5 w-3.5 text-teal-700" />
                    {savedRecords.length} {lang === "hi" ? "Saved" : "Stored Locally"}
                  </span>
                </div>

                {savedRecords.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-[#F8FAFB] p-4 text-xs text-slate-500">
                    {lang === "hi"
                      ? 'Abhi koi parcha offline save nahi hai. Upar "Offline Save Karein" button dabayein.'
                      : 'No prescriptions saved locally yet. Click "Save Offline" in the top bar to store this schedule.'}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {savedRecords.map((rec) => (
                      <div
                        key={rec.recordId}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200/90 bg-[#F8FAFB] p-3.5 hover:border-teal-300 transition"
                      >
                        <button
                          type="button"
                          onClick={() => handleLoadSaved(rec)}
                          className="min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <p className="text-xs font-extrabold text-slate-900 truncate">
                            {rec.prescription?.title || rec.prescription?.patient || rec.recordId}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            {rec.items?.length || 0} meds · High Alerts:{" "}
                            <span
                              className={
                                rec.summary?.high_risk_alerts > 0
                                  ? "text-rose-600 font-bold"
                                  : "text-teal-700 font-semibold"
                              }
                            >
                              {rec.summary?.high_risk_alerts || 0}
                            </span>
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteSaved(rec.recordId)}
                          className="rounded-full p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                          title="Delete offline copy"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            ) : null}
          </main>
        </div>
      </div>
    </div>
  );
}
