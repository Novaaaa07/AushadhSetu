"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Archive,
  BookmarkCheck,
  FileWarning,
  ScanLine,
  Trash2,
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

  const [takenMap, setTakenMap] = useState({});
  const [speakingId, setSpeakingId] = useState(null);
  const [savedRecords, setSavedRecords] = useState([]);
  const [toast, setToast] = useState(null);

  const fileInputRef = useRef(null);
  const previewUrlRef = useRef(null);

  const showToast = (msg, tone = "ink") => {
    setToast({ msg, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev));
    }, 3800);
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
        setMedicinesIndexed(Number(healthData.medicines_indexed || 38));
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

      const isFallbackDemo =
        String(data.mode || "").includes("no_api_key") ||
        String(data.mode || "").includes("offline");
      showToast(
        isFallbackDemo
          ? lang === "hi"
            ? "Photo load ho gayi! Auto AI OCR ke liye backend/.env me GEMINI_API_KEY daalein ya neeche edit karein."
            : "Photo loaded! Add GEMINI_API_KEY in backend/.env for automatic handwriting OCR, or edit lines below."
          : lang === "hi"
          ? "Parcha scan ho gaya! Kripya highlight ki gayi dawaiyan check karein."
          : "Prescription analyzed! Verify any amber highlighted lines below.",
        isFallbackDemo ? "amber" : "ink"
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
          ? "Offline mode me photo load ho gayi — aap dawaiyan edit karke check kar sakte hain."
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
        "ink"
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
        "ink"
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
        "ink"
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
      "ink"
    );
  };

  const handleDeleteSaved = async (recordId) => {
    await deleteOfflinePrescription(recordId);
    const updated = await listOfflinePrescriptions();
    setSavedRecords(updated);
  };

  const navItems = [
    { id: "audit", num: "01", en: "Audit Folio", hi: "Parcha Audit" },
    { id: "scan", num: "02", en: "Smart Scan", hi: "Smart Scan" },
    { id: "schedule", num: "03", en: "Pill Schedule", hi: "Dawai Schedule" },
    { id: "catalog", num: "04", en: `Salt Index (${catalog.length})`, hi: `Salt DB (${catalog.length})` },
    { id: "vault", num: "05", en: `Vault (${savedRecords.length})`, hi: `Saved (${savedRecords.length})` },
  ];

  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#161615]">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleUploadFile(f, "audit");
          e.target.value = "";
        }}
      />

      {/* Editorial Top Masthead */}
      <header className="border-b-2 border-[#161615] bg-[#FFFDF9] print:hidden">
        <div className="mx-auto max-w-[1400px] px-4 py-3.5 sm:px-6 flex flex-wrap items-center justify-between gap-4">
          {/* Expressive Serif Masthead Title */}
          <div className="flex items-baseline gap-3">
            <h1 className="font-editorial text-2xl sm:text-3xl font-bold tracking-tight text-[#161615]">
              AushadhiScan<span className="text-[#E13B22]">.</span>
            </h1>
            <span className="hidden md:inline-block font-mono text-[10px] font-bold uppercase tracking-widest text-stone-500 border-l border-[#D4CEC1] pl-3">
              PRESCRIPTION SALT AUDITOR // OFFLINE FOLIO
            </span>
          </div>

          {/* Right Controls: Live Engine + Language + Save + Scan Action */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex items-center gap-2 rounded border border-[#D4CEC1] bg-[#F4F1EA] px-2.5 py-1.5 font-mono text-[11px] font-bold text-[#161615]"
              title={`Engine mode: ${engineMode}`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  backendOnline ? "bg-[#1B5E3F]" : "bg-amber-600"
                }`}
              />
              <span>
                {backendOnline ? `FastAPI Live · ${medicinesIndexed} Salts` : "Offline PWA Engine"}
              </span>
            </div>

            <div className="inline-flex rounded border border-[#161615] bg-[#F4F1EA] p-0.5">
              <button
                type="button"
                onClick={() => {
                  stopAudio();
                  setLang("en");
                }}
                className={`rounded-sm px-2.5 py-1 font-mono text-[11px] font-bold uppercase transition cursor-pointer ${
                  lang === "en" ? "bg-[#161615] text-[#F4F1EA]" : "text-stone-600"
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
                className={`rounded-sm px-2.5 py-1 font-mono text-[11px] font-bold transition cursor-pointer ${
                  lang === "hi" ? "bg-[#161615] text-[#F4F1EA]" : "text-stone-600"
                }`}
              >
                हिंदी / Hinglish
              </button>
            </div>

            <button
              type="button"
              onClick={handleSaveOffline}
              className="inline-flex items-center gap-1.5 rounded border border-[#161615] bg-[#FFFDF9] px-3 py-1.5 font-mono text-[11px] font-bold uppercase text-[#161615] hover:bg-[#EAE5DA] transition cursor-pointer"
            >
              <BookmarkCheck className="h-3.5 w-3.5" />
              <span>{lang === "hi" ? "Save" : "Save"}</span>
              {savedRecords.length > 0 ? (
                <span className="rounded-sm bg-[#161615] px-1.5 text-[10px] text-white">
                  {savedRecords.length}
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("scan")}
              className="inline-flex items-center gap-1.5 rounded bg-[#E13B22] px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase text-white hover:bg-[#C8321B] transition cursor-pointer"
            >
              <ScanLine className="h-3.5 w-3.5" />
              <span>{lang === "hi" ? "Scan Parcha" : "Smart Scan"}</span>
              {uploading ? "..." : ""}
            </button>
          </div>
        </div>

        {/* Clean Architectural Sub-Nav Strip */}
        <div className="border-t border-[#D4CEC1] bg-[#EAE5DA]/55">
          <div className="mx-auto max-w-[1400px] px-4 sm:px-6 flex flex-wrap items-center gap-1.5 py-2">
            {navItems.map((nav) => {
              const active = activeTab === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => setActiveTab(nav.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-mono text-xs font-bold uppercase transition cursor-pointer ${
                    active
                      ? "bg-[#161615] text-[#F4F1EA]"
                      : "text-stone-700 hover:bg-[#D4CEC1]/50 hover:text-[#161615]"
                  }`}
                >
                  <span className={active ? "text-[#FF6B52]" : "text-stone-400"}>{nav.num}</span>
                  <span>{lang === "hi" ? nav.hi : nav.en}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Print-Only Header */}
      <div className="hidden print:block border-b-2 border-[#161615] pb-4 mb-6 px-4 pt-2">
        <h1 className="font-editorial text-2xl font-bold text-[#161615]">
          AushadhiScan — Caregiver Daily Pill Folio
        </h1>
        <p className="font-mono text-xs text-stone-700 mt-1">
          PATIENT: {prescription?.patient} · CLINIC: {prescription?.clinic} · DATE: {prescription?.date}
        </p>
        {alerts.length > 0 ? (
          <div className="mt-3 border border-[#E13B22] p-2.5 font-mono text-xs text-[#E13B22]">
            <strong>SAFETY FLAGS ({alerts.length}): </strong>
            {alerts.map((a) => (lang === "hi" ? a.title_hi : a.title_en)).join(" | ")}
          </div>
        ) : null}
      </div>

      {/* Main Content Canvas */}
      <main className="mx-auto max-w-[1400px] px-4 py-5 sm:px-6 space-y-5">
        {toast ? (
          <div
            className={`fixed bottom-5 right-5 z-50 rounded border-2 px-4 py-2.5 font-mono text-xs font-bold shadow-lg print:hidden ${
              toast.tone === "amber"
                ? "border-[#161615] bg-amber-100 text-[#161615]"
                : "border-[#E13B22] bg-[#161615] text-[#F4F1EA]"
            }`}
          >
            {toast.msg}
          </div>
        ) : null}

        {/* Physical File-Folder Patient Case Strip (Shown in Audit Workspace) */}
        {activeTab === "audit" ? (
          <section className="space-y-2 print:hidden">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-stone-500">
                PATIENT CASE FOLDERS // SELECT RECORD TO AUDIT
              </span>
              <span className="font-mono text-[11px] font-bold text-[#161615]">
                ACTIVE: {prescription?.patient} ({prescription?.date})
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {samples.map((sample, idx) => {
                const isActive = activeSampleId === sample.id && !uploadedPreviewUrl;
                return (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => handleSelectSample(sample.id, "audit")}
                    className={`rounded-lg border px-3.5 py-2.5 text-left transition cursor-pointer ${
                      isActive
                        ? "border-[#161615] bg-[#161615] text-[#F4F1EA] shadow-[3px_3px_0px_#E13B22]"
                        : "border-[#161615]/40 bg-[#FFFDF9] text-[#161615] hover:border-[#161615]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-mono text-[10px] font-bold uppercase ${
                          isActive ? "text-stone-400" : "text-stone-500"
                        }`}
                      >
                        CASE 0{idx + 1} · {sample.patient}
                      </span>
                      <span
                        className={`h-2 w-2 rounded-full ${
                          sample.id === "sample-infection-gap" ? "bg-amber-500" : "bg-[#E13B22]"
                        }`}
                      />
                    </div>
                    <p className="text-xs font-bold leading-snug mt-1 truncate">{sample.title}</p>
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}

        {/* VIEW 02: Optical Smart Scanner */}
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

        {/* VIEW 01: Audit Folio Workspace */}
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

            {/* Architectural Safety Disclaimer Strip */}
            <div className="flex items-start gap-2.5 rounded-lg border border-[#161615]/40 bg-[#EAE5DA]/80 px-4 py-2.5 text-xs text-[#161615] print:hidden">
              <FileWarning className="h-4 w-4 text-[#B45309] shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong className="font-mono uppercase text-[11px]">
                  {lang === "hi" ? "DISCLAIMER:" : "CLINICAL SAFETY AID:"}
                </strong>{" "}
                {lang === "hi"
                  ? "AushadhiScan parcha samajhne aur repeat salt pakadne me madad karta hai — kisi bhi dawai ka dose badalne se pehle doctor ya pharmacist se zaroor confirm karein."
                  : "AushadhiScan assists caregivers in spotting salt overlaps and organizing pill schedules. Always verify handwriting and final dosage changes with your doctor or licensed pharmacist."}
              </p>
            </div>

            {/* Split-Screen Source Folio + Salt Composition Ledger */}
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

        {/* VIEW 03: Daily Pill Schedule */}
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

        {/* VIEW 04: Salt Index */}
        {activeTab === "catalog" ? <SaltCatalogView catalog={catalog} lang={lang} /> : null}

        {/* VIEW 05: Offline Vault */}
        {activeTab === "vault" || activeTab === "audit" ? (
          <section className="rounded-xl border border-[#161615] bg-[#FFFDF9] overflow-hidden print:hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4CEC1] bg-[#EAE5DA]/55 px-5 py-3">
              <div className="flex items-center gap-2">
                <Archive className="h-4 w-4 text-[#161615]" />
                <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[#161615]">
                  {lang === "hi"
                    ? "OFFLINE DEVICE VAULT (INDEXEDDB)"
                    : "OFFLINE PRESCRIPTION VAULT (INDEXEDDB)"}
                </h2>
              </div>
              <span className="font-mono text-xs font-bold text-[#1B5E3F]">
                {savedRecords.length} STORED
              </span>
            </div>

            <div className="p-4">
              {savedRecords.length === 0 ? (
                <p className="font-mono text-xs text-stone-500">
                  {lang === "hi"
                    ? 'Abhi koi parcha save nahi hai. Upar "Save" button dabayein.'
                    : 'No saved records yet. Click "Save" in the masthead to store offline.'}
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {savedRecords.map((rec) => (
                    <div
                      key={rec.recordId}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#D4CEC1] bg-[#F4F1EA]/70 p-3 hover:border-[#161615] transition"
                    >
                      <button
                        type="button"
                        onClick={() => handleLoadSaved(rec)}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <p className="text-xs font-bold text-[#161615] truncate">
                          {rec.prescription?.title || rec.prescription?.patient || rec.recordId}
                        </p>
                        <p className="font-mono text-[10px] text-stone-600 mt-0.5">
                          {rec.items?.length || 0} MEDS · HIGH ALERTS:{" "}
                          <span
                            className={
                              rec.summary?.high_risk_alerts > 0
                                ? "text-[#E13B22] font-bold"
                                : "text-[#1B5E3F] font-bold"
                            }
                          >
                            {rec.summary?.high_risk_alerts || 0}
                          </span>
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteSaved(rec.recordId)}
                        className="rounded p-1.5 text-stone-500 hover:text-[#E13B22] cursor-pointer"
                        title="Delete offline copy"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        ) : null}
      </main>
    </div>
  );
}
