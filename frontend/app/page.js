"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  BookmarkCheck,
  CalendarClock,
  Camera,
  Clock,
  Database,
  FileWarning,
  HeartPulse,
  Home,
  LogIn,
  Plus,
  ScanLine,
  Settings,
  Sparkles,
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
import {
  appendUserScanLocal,
  appendUserSearch,
  clearUserSearchesLocal,
  createLocalId,
  loadUserLangPref,
  loadUserScansLocal,
  loadUserSearches,
  loadUserWorkspace,
  normalizeUserKey,
  saveUserWorkspace,
  todayIsoDate,
} from "../lib/userStorage";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
const USER_STORAGE_KEY = "aushadhsetu_user_v2";

const EMPTY_PERSONAL_BUNDLE = {
  prescription: null,
  items: [],
  alerts: [],
  timeline: { morning: [], afternoon: [], night: [], sos: [] },
  summary: {},
};

function buildDemoBundle(sampleIndex = 0) {
  const sample = FALLBACK_SAMPLES[sampleIndex] || FALLBACK_SAMPLES[0];
  const analysis = runClientSafetyAnalysis(sample.items);
  return {
    mode: "sample_demo",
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
  // Auth & Language Gate State
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState(null);
  const userRef = useRef(null);
  useEffect(() => {
    userRef.current = user;
  }, [user]);
  const [showAuthScreen, setShowAuthScreen] = useState(false);
  const [guestDismissedAuth, setGuestDismissedAuth] = useState(false);

  const lang = user?.language || "en";
  const activeUserKey = normalizeUserKey(user);

  const [activeTab, setActiveTab] = useState("home"); // home | catalog | scan | schedule | settings
  const [samples, setSamples] = useState(FALLBACK_SAMPLES);
  const [catalog, setCatalog] = useState(FALLBACK_CATALOG);
  const [activeSampleId, setActiveSampleId] = useState(null);
  const [viewingDemoSample, setViewingDemoSample] = useState(false);
  const [prescription, setPrescription] = useState(EMPTY_PERSONAL_BUNDLE.prescription);
  const [items, setItems] = useState(EMPTY_PERSONAL_BUNDLE.items);
  const [alerts, setAlerts] = useState(EMPTY_PERSONAL_BUNDLE.alerts);
  const [timeline, setTimeline] = useState(EMPTY_PERSONAL_BUNDLE.timeline);
  const [summary, setSummary] = useState(EMPTY_PERSONAL_BUNDLE.summary);

  const [backendOnline, setBackendOnline] = useState(false);
  const [medicinesIndexed, setMedicinesIndexed] = useState(FALLBACK_CATALOG.length);
  const [activeItemId, setActiveItemId] = useState(null);

  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState(null);
  const [rechecking, setRechecking] = useState(false);

  const [takenMap, setTakenMap] = useState({});
  const [speakingId, setSpeakingId] = useState(null);
  const [savedRecords, setSavedRecords] = useState([]);
  const [searchHistory, setSearchHistory] = useState([]);
  const [personalScans, setPersonalScans] = useState([]);
  const [catalogQuerySeed, setCatalogQuerySeed] = useState("");
  const [searchJumpNonce, setSearchJumpNonce] = useState(0);
  const [toast, setToast] = useState(null);

  const previewUrlRef = useRef(null);

  const showToast = (msg, tone = "blue") => {
    setToast({ msg, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev));
    }, 3600);
  };

  const applyBundle = useCallback((bundle, { demoMode = false, nextSampleId = null, nextTaken = {} } = {}) => {
    setViewingDemoSample(demoMode);
    setActiveSampleId(nextSampleId);
    setPrescription(bundle?.prescription || null);
    setItems(bundle?.items || []);
    setAlerts(bundle?.alerts || []);
    setTimeline(bundle?.timeline || { morning: [], afternoon: [], night: [], sos: [] });
    setSummary(bundle?.summary || {});
    setActiveItemId(bundle?.items?.[0]?.id || null);
    setTakenMap(nextTaken);
  }, []);

  const hydrateUserSession = useCallback(
    async (targetUser) => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
      setUploadedPreviewUrl(null);

      if (!targetUser) {
        // Preview mode (unauthenticated guest) loads showcase demo cleanly
        const demo = buildDemoBundle(0);
        applyBundle(demo, { demoMode: true, nextSampleId: FALLBACK_SAMPLES[0].id, nextTaken: {} });
        setSearchHistory(loadUserSearches("guest"));
        setPersonalScans([]);
        setSavedRecords(await listOfflinePrescriptions("guest"));
        return;
      }

      const ukey = normalizeUserKey(targetUser);
      const ws = loadUserWorkspace(ukey);
      if (ws && !ws.isDemoSample && Array.isArray(ws.items) && ws.items.length > 0) {
        applyBundle(ws, {
          demoMode: false,
          nextSampleId: "personal",
          nextTaken: ws.takenMap || {},
        });
      } else {
        // Clean fresh start for brand-new user or user with no saved personal prescription yet
        applyBundle(EMPTY_PERSONAL_BUNDLE, { demoMode: false, nextSampleId: null, nextTaken: {} });
      }

      const localSearches = loadUserSearches(ukey);
      const localScans = loadUserScansLocal(ukey);
      setSearchHistory(localSearches);
      setPersonalScans(localScans);
      setSavedRecords(await listOfflinePrescriptions(ukey));

      try {
        const histRes = await fetch(`${API_BASE}/api/history?user_key=${encodeURIComponent(ukey)}`);
        if (histRes.ok) {
          const histData = await histRes.json();
          if (Array.isArray(histData.searches) && histData.searches.length > 0) {
            const seen = new Set(localSearches.map((s) => String(s.query_text || "").toLowerCase()));
            const merged = [...localSearches];
            histData.searches.forEach((s) => {
              const key = String(s.query_text || "").toLowerCase();
              if (key && !seen.has(key)) {
                seen.add(key);
                merged.push(s);
              }
            });
            setSearchHistory(merged.slice(0, 15));
          }
          if (Array.isArray(histData.scans) && histData.scans.length > 0) {
            const localIds = new Set(localScans.map((s) => s.id));
            const remoteMapped = histData.scans
              .filter((r) => !localIds.has(`srv-${r.id}`))
              .map((r) => ({
                id: `srv-${r.id}`,
                patient_label: r.patient_label,
                source_mode: r.source_mode,
                prescription: {
                  id: `srv-${r.id}`,
                  title: r.patient_label,
                  patient: r.patient_label,
                  clinic: "Cloud Saved Audit",
                  date: String(r.created_at || "").slice(0, 10) || "Saved",
                  notes: r.source_mode,
                },
                items: r.items || [],
                alerts: r.safety?.alerts || [],
                summary: r.safety?.summary || {},
                timeline: runClientSafetyAnalysis(r.items || []).timeline,
                created_at: r.created_at,
              }));
            setPersonalScans([...localScans, ...remoteMapped].slice(0, 12));
          }
        }
      } catch {
        // Offline / Render sleeping resilient
      }
    },
    [applyBundle]
  );

  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    let cancelled = false;

    async function bootstrap() {
      let hydratedFromStorage = null;
      if (typeof window !== "undefined") {
        try {
          const rawUser = window.localStorage.getItem(USER_STORAGE_KEY);
          if (rawUser && !cancelled) {
            hydratedFromStorage = JSON.parse(rawUser);
            setUser(hydratedFromStorage);
          }
        } catch {
          // Ignore malformed storage
        }
        if (hydratedFromStorage) {
          await hydrateUserSession(hydratedFromStorage);
        }
        if (!cancelled) {
          setAuthReady(true);
        }
      }

      try {
        const healthRes = await fetch(`${API_BASE}/api/health`);
        if (!healthRes.ok) throw new Error("Health check failed");
        const healthData = await healthRes.json();

        const [samplesRes, medsRes] = await Promise.all([
          fetch(`${API_BASE}/api/samples`),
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
      } catch {
        if (!cancelled) {
          setBackendOnline(false);
        }
      }
    }

    bootstrap();

    const unsubFirebase = subscribeFirebaseAuth((fbUser) => {
      if (cancelled || !fbUser || userRef.current) return;
      const ukey = normalizeUserKey({
        uid: fbUser.uid,
        email: fbUser.email,
        phone: fbUser.phoneNumber,
      });
      const storedLang = loadUserLangPref(ukey);
      if (!storedLang) return;
      const restored = {
        uid: fbUser.uid,
        userKey: ukey,
        name: fbUser.displayName || fbUser.email?.split("@")[0] || "Patient User",
        email: fbUser.email || "",
        phone: fbUser.phoneNumber || "",
        photoURL: fbUser.photoURL || "",
        provider: fbUser.providerData?.[0]?.providerId || "firebase",
        language: storedLang,
      };
      setUser(restored);
      window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(restored));
      hydrateUserSession(restored);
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
  }, [hydrateUserSession]);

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
    hydrateUserSession(authenticatedUser);
  };

  const handleLogout = async () => {
    try {
      await signOutFirebase();
    } catch {
      // Ignore signout cleanup errors
    }
    clearPreviewUrl();
    persistUser(null);
    applyBundle(EMPTY_PERSONAL_BUNDLE, { demoMode: false, nextSampleId: null, nextTaken: {} });
    setSavedRecords([]);
    setSearchHistory([]);
    setPersonalScans([]);
    setGuestDismissedAuth(false);
    setShowAuthScreen(true);
  };

  const handleSettingsLanguageChange = async (newLang) => {
    const nextUser = { ...(user || { name: "Guest User", provider: "guest" }), language: newLang };
    persistUser(nextUser);
    saveUserLangPref(normalizeUserKey(nextUser), newLang);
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

  const handleSelectSample = async (sampleId, nextTab = "home") => {
    clearPreviewUrl();
    setActiveTab(nextTab);
    stopAudio();

    try {
      const res = await fetch(`${API_BASE}/api/samples/${sampleId}`);
      if (!res.ok) throw new Error("Backend sample unavailable");
      const data = await res.json();
      setBackendOnline(true);
      applyBundle(data, { demoMode: true, nextSampleId: sampleId, nextTaken: {} });
      return;
    } catch {
      const idx = FALLBACK_SAMPLES.findIndex((s) => s.id === sampleId);
      setBackendOnline(false);
      applyBundle(buildDemoBundle(idx >= 0 ? idx : 0), {
        demoMode: true,
        nextSampleId: sampleId,
        nextTaken: {},
      });
    }
  };

  const handleReturnToMyWorkspace = () => {
    stopAudio();
    if (user) {
      hydrateUserSession(user);
    } else {
      setShowAuthScreen(true);
    }
  };

  const persistPersonalSnapshot = (bundle, sourceMode = "personal_audit", nextTaken = takenMap) => {
    if (!user) return;
    saveUserWorkspace(activeUserKey, {
      prescription: bundle.prescription,
      items: bundle.items || [],
      alerts: bundle.alerts || [],
      timeline: bundle.timeline || {},
      summary: bundle.summary || {},
      isDemoSample: false,
      takenMap: nextTaken,
    });
    setPersonalScans(
      appendUserScanLocal(activeUserKey, {
        id: bundle.prescription?.id || createLocalId("rx"),
        source_mode: sourceMode,
        ...bundle,
      })
    );
  };

  const handleStartManualRx = () => {
    clearPreviewUrl();
    stopAudio();
    const starterItem = {
      id: createLocalId("med"),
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
    const analyzed = runClientSafetyAnalysis([starterItem]);
    const newRx = {
      id: createLocalId("personal"),
      title: "My Personal Prescription",
      patient: user?.name || "Personal Prescription",
      clinic: "Manual Entry",
      date: todayIsoDate(),
      notes: "Edit, add, or remove medicines below to run active-salt checks.",
    };
    const bundle = { prescription: newRx, ...analyzed };
    applyBundle(bundle, { demoMode: false, nextSampleId: "personal", nextTaken: {} });
    setActiveTab("home");
    if (user) {
      saveUserWorkspace(activeUserKey, { ...bundle, isDemoSample: false, takenMap: {} });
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
    setActiveTab(nextTab);

    const patientName =
      file.name.replace(/\.[^.]+$/, "") || user?.name || "Uploaded Patient Rx";

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("patient_label", patientName);
      formData.append("user_key", activeUserKey);

      const res = await fetch(`${API_BASE}/api/analyze-prescription`, {
        method: "POST",
        body: formData,
      });
      if (!res.ok) throw new Error("Upload API error");
      const data = await res.json();
      setBackendOnline(true);
      applyBundle(data, { demoMode: false, nextSampleId: "personal", nextTaken: {} });

      persistPersonalSnapshot(
        {
          prescription: {
            ...(data.prescription || {}),
            id: data.prescription?.id || createLocalId("scan"),
          },
          items: data.items || [],
          alerts: data.alerts || [],
          timeline: data.timeline || {},
          summary: data.summary || {},
        },
        data.mode || "upload_scan",
        {}
      );

      const isFallbackDemo = String(data.mode || "").includes("no_api_key");
      showToast(
        isFallbackDemo
          ? pickLang(lang, {
              en: "Photo loaded! Edit medicines below to verify salts.",
              hi: "फोटो लोड हो गई! सॉल्ट जाँचने के लिए नीचे दवाइयाँ एडिट करें।",
              hinglish: "Photo load ho gayi! Neeche dawaiyan edit karke salt check karein.",
            })
          : "Prescription analyzed & saved to your history!",
        isFallbackDemo ? "amber" : "blue"
      );
    } catch {
      const starterItems = [
        {
          id: createLocalId("up"),
          raw_name: "Tab PCM 500",
          strength: "500 mg",
          frequency: "1-0-1",
          meal: "PC",
          days: 5,
          ocr_confidence: 1.0,
        },
      ];
      const analyzed = runClientSafetyAnalysis(starterItems);
      setBackendOnline(false);
      const offlineBundle = {
        prescription: {
          id: createLocalId("upload"),
          title: file.name,
          patient: patientName,
          clinic: "Device Photo Scan",
          date: todayIsoDate(),
          notes: "Edit or add medicines below to check salt overlaps",
        },
        ...analyzed,
      };
      applyBundle(offlineBundle, { demoMode: false, nextSampleId: "personal", nextTaken: {} });
      persistPersonalSnapshot(offlineBundle, "device_upload", {});
    }
  };

  const runRecheck = async (customItems = items) => {
    setRechecking(true);
    const shouldSavePersonal = Boolean(user && !viewingDemoSample);
    try {
      const payload = {
        patient_label: prescription?.patient || user?.name || "My Prescription",
        user_key: activeUserKey,
        save_history: shouldSavePersonal,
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

      if (shouldSavePersonal) {
        persistPersonalSnapshot(
          {
            prescription,
            items: data.items || [],
            alerts: data.alerts || [],
            timeline: data.timeline || {},
            summary: data.summary || {},
          },
          "personal_audit"
        );
      }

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

      if (shouldSavePersonal) {
        persistPersonalSnapshot({ prescription, ...analyzed }, "personal_audit");
      }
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
    const newId = createLocalId("custom");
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
    setTakenMap((prev) => {
      const next = {
        ...prev,
        [slotItemKey]: !prev[slotItemKey],
      };
      if (user && !viewingDemoSample && items.length > 0) {
        saveUserWorkspace(activeUserKey, {
          prescription,
          items,
          alerts,
          timeline,
          summary,
          isDemoSample: false,
          takenMap: next,
        });
      }
      return next;
    });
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
    if (!prescription || items.length === 0) {
      showToast("Scan or add medicines first before saving.", "amber");
      return;
    }
    const recordId = `${activeUserKey}__${prescription?.id || createLocalId("rx")}`;
    const ok = await savePrescriptionOffline({
      recordId,
      userKey: activeUserKey,
      prescription: { ...prescription, id: recordId },
      items,
      alerts,
      timeline,
      summary,
      takenMap,
    });
    if (ok) {
      setSavedRecords(await listOfflinePrescriptions(activeUserKey));
      if (user) {
        setPersonalScans(
          appendUserScanLocal(activeUserKey, {
            id: recordId,
            source_mode: "saved_offline",
            prescription: { ...prescription, id: recordId },
            items,
            alerts,
            timeline,
            summary,
          })
        );
      }
      showToast(
        pickLang(lang, {
          en: "Saved to your private offline history!",
          hi: "आपके निजी इतिहास में ऑफ़लाइन सेव हो गया!",
          hinglish: "Aapke personal history me offline save ho gaya!",
        }),
        "blue"
      );
    }
  };

  const handleLoadSaved = (rec) => {
    clearPreviewUrl();
    stopAudio();
    const loadedBundle = {
      prescription: rec.prescription || {
        id: rec.id,
        title: rec.patient_label || "Saved Prescription",
        patient: rec.patient_label || user?.name || "Saved Prescription",
        clinic: "Saved History",
        date: "Saved",
      },
      items: rec.items || [],
      alerts: rec.alerts || [],
      timeline: rec.timeline || runClientSafetyAnalysis(rec.items || []).timeline,
      summary: rec.summary || runClientSafetyAnalysis(rec.items || []).summary,
    };
    applyBundle(loadedBundle, {
      demoMode: false,
      nextSampleId: "personal",
      nextTaken: rec.takenMap || {},
    });
    if (user) {
      saveUserWorkspace(activeUserKey, {
        ...loadedBundle,
        isDemoSample: false,
        takenMap: rec.takenMap || {},
      });
    }
    setActiveTab("home");
  };

  const handleRecordSearch = async (queryText, matchedBrand = "", sourceMode = "catalog") => {
    const clean = (queryText || "").trim();
    if (!clean) return;
    setSearchHistory(appendUserSearch(activeUserKey, clean, matchedBrand, sourceMode));
    try {
      await fetch(`${API_BASE}/api/search-history`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_key: activeUserKey,
          query_text: clean,
          matched_brand: matchedBrand,
          source_mode: sourceMode,
        }),
      });
    } catch {
      // Offline / sleeping backend resilient
    }
  };

  const handleClearSearchHistory = async () => {
    setSearchHistory(clearUserSearchesLocal(activeUserKey));
    try {
      await fetch(
        `${API_BASE}/api/search-history?user_key=${encodeURIComponent(activeUserKey)}`,
        { method: "DELETE" }
      );
    } catch {
      // Ignore offline error
    }
  };

  const handleJumpToSearch = (term) => {
    setCatalogQuerySeed(term);
    setSearchJumpNonce((n) => n + 1);
    setActiveTab("catalog");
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
          hydrateUserSession(null);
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
          <SaltCatalogView
            key={`catalog-${searchJumpNonce}`}
            catalog={catalog}
            lang={lang}
            apiBase={API_BASE}
            initialQuery={catalogQuerySeed}
            recentSearches={searchHistory}
            onRecordSearch={handleRecordSearch}
            onClearSearchHistory={handleClearSearchHistory}
          />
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

        {/* TAB: HOME / PERSONAL WORKSPACE + HISTORY + SAMPLE DEMOS */}
        {activeTab === "home" ? (
          <>
            {/* Clear Demo Sample Banner whenever viewing sample data */}
            {viewingDemoSample ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 print:hidden">
                <div className="flex items-center gap-2 font-bold">
                  <Sparkles className="h-4 w-4 text-amber-600 shrink-0" />
                  <span>
                    {pickLang(lang, {
                      en: `Viewing Demo Sample (${prescription?.patient || "Example"}) — Practice preview only, not your personal history.`,
                      hi: `डेमो उदाहरण (${prescription?.patient || "Sample"}) — यह केवल अभ्यास के लिए है, आपका निजी पर्चा नहीं।`,
                      hinglish: `Demo Sample (${prescription?.patient || "Example"}) — Sirf practice example hai, aapki personal history me save nahi.`,
                    })}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleReturnToMyWorkspace}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white border border-amber-300 px-3.5 py-1.5 text-xs font-extrabold text-amber-950 hover:bg-amber-100 transition cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>
                    {user
                      ? pickLang(lang, {
                          en: "Back to My Workspace",
                          hi: "मेरे डैशबोर्ड पर वापस जाएँ",
                          hinglish: "My Workspace Par Wapas",
                        })
                      : "Sign In / Sign Up"}
                  </span>
                </button>
              </div>
            ) : null}

            {/* Quick Upload Prescription Hero Banner */}
            <div className="rounded-3xl bg-gradient-to-r from-[#246BFD] to-[#1B55DB] p-5 text-white shadow-md shadow-blue-600/20 flex flex-wrap items-center justify-between gap-4 print:hidden">
              <div className="space-y-1">
                <span className="inline-block rounded-full bg-white/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                  {user
                    ? pickLang(lang, {
                        en: `${user.name.split(" ")[0]}'s Private Folio`,
                        hi: `${user.name.split(" ")[0]} का निजी पर्चा फ़ोलियो`,
                        hinglish: `${user.name.split(" ")[0]}'s Private Pill Folio`,
                      })
                    : pickLang(lang, {
                        en: "Demo Showcase Mode",
                        hi: "डेमो प्रीव्यू मोड",
                        hinglish: "Demo Preview Mode",
                      })}
                </span>
                <h2 className="text-lg sm:text-xl font-extrabold">
                  {items.length === 0 && !viewingDemoSample
                    ? pickLang(lang, {
                        en: `Welcome, ${user?.name?.split(" ")[0] || "Friend"}! Start Your Own Pill Folio`,
                        hi: `स्वागत है, ${user?.name?.split(" ")[0] || ""}! अपना निजी पर्चा या दवाई जाँच शुरू करें`,
                        hinglish: `Swagat hai, ${user?.name?.split(" ")[0] || "Dost"}! Apna Parcha Scan Ya Dawai Check Shuru Karein`,
                      })
                    : pickLang(lang, {
                        en: "Scan Prescription or Lookup Any Medicine",
                        hi: "अपना पर्चा स्कैन करें या किसी भी दवाई का काम जानें",
                        hinglish: "Parcha Scan Karein Ya Kisi Bhi Dawai Ka Kaam Search Karein",
                      })}
                </h2>
                <p className="text-xs text-blue-100">
                  {items.length === 0 && !viewingDemoSample
                    ? pickLang(lang, {
                        en: "Your account is clean & isolated — upload your Rx, add medicines manually, or search 176+ drug guides.",
                        hi: "आपका खाता बिल्कुल नया व सुरक्षित है — अपना पर्चा अपलोड करें, दवाई जोड़ें या 176+ दवाइयाँ खोजें।",
                        hinglish: "Aapka account bilkul fresh aur private hai — apna parcha upload karein ya 176+ dawaiyan search karein.",
                      })
                    : pickLang(lang, {
                        en: "Check active Salt Composition, repeated salt risks & medicine working guides.",
                        hi: "सक्रिय सॉल्ट, दोहराई गई दवाइयों की चेतावनी और कार्यप्रणाली देखें।",
                        hinglish: "Active Salt Composition, repeat warnings aur medicine working dekhein.",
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
                      en: "Scan / Upload Rx",
                      hi: "पर्चा स्कैन करें",
                      hinglish: "Scan / Upload Rx",
                    })}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleStartManualRx}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/25 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>
                    {pickLang(lang, { en: "Add Medicines", hi: "दवाई जोड़ें", hinglish: "Add Meds Manually" })}
                  </span>
                </button>
                {items.length > 0 ? (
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
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveTab("catalog")}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/25 cursor-pointer"
                  >
                    <Database className="h-4 w-4" />
                    <span>176+ Meds</span>
                  </button>
                )}
              </div>
            </div>

            {/* Active Prescription Audit & Timeline (Shown ONLY once user scans/adds meds OR opens a Demo Sample) */}
            {items.length > 0 ? (
              <>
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
              </>
            ) : null}

            {/* Signed-in User Personal History (Searches + Scans + Offline Saved) */}
            {user ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 print:hidden">
                <div className="figma-card rounded-3xl p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                      <Clock className="h-3.5 w-3.5 text-[#246BFD]" />
                      {pickLang(lang, {
                        en: `My Prescription History (${personalScans.length + savedRecords.length})`,
                        hi: `मेरे पर्चे व इतिहास (${personalScans.length + savedRecords.length})`,
                        hinglish: `Meri Prescription History (${personalScans.length + savedRecords.length})`,
                      })}
                    </p>
                  </div>

                  {personalScans.length === 0 && savedRecords.length === 0 ? (
                    <p className="text-xs text-slate-500 rounded-2xl border border-dashed border-slate-200 p-4 text-center">
                      {pickLang(lang, {
                        en: "No personal prescriptions saved yet. Scan a slip or click 'Add Meds Manually' above!",
                        hi: "अभी तक कोई निजी पर्चा सेव नहीं है। ऊपर से नया पर्चा स्कैन करें या दवाई जोड़ें।",
                        hinglish: "Abhi aapki personal history khali hai — upar se apna parcha scan karein ya dawai add karein!",
                      })}
                    </p>
                  ) : (
                    <div className="space-y-2">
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
                              Saved Offline · {rec.items?.length || 0} meds
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteOfflinePrescription(rec.recordId);
                              setSavedRecords(await listOfflinePrescriptions(activeUserKey));
                            }}
                            className="text-[11px] font-bold text-rose-600 cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      ))}

                      {personalScans.slice(0, 5).map((scan) => (
                        <button
                          key={scan.id}
                          type="button"
                          onClick={() => handleLoadSaved(scan)}
                          className="w-full flex items-center justify-between gap-2 rounded-2xl border border-blue-100 bg-[#F4F8FF] p-3 text-left hover:border-[#246BFD] transition cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-slate-900 truncate">
                              {scan.patient_label || scan.prescription?.patient || "My Scan"}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {scan.items?.length || 0} meds · {String(scan.created_at || "").slice(0, 10) || "Recent"}
                            </p>
                          </div>
                          <span className="text-[11px] font-bold text-[#246BFD] shrink-0">Open →</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="figma-card rounded-3xl p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                      <Database className="h-3.5 w-3.5 text-[#246BFD]" />
                      {pickLang(lang, {
                        en: `My Medicine Search History (${searchHistory.length})`,
                        hi: `मेरी दवाई खोज इतिहास (${searchHistory.length})`,
                        hinglish: `Meri Medicine Search History (${searchHistory.length})`,
                      })}
                    </p>
                    {searchHistory.length > 0 ? (
                      <button
                        type="button"
                        onClick={handleClearSearchHistory}
                        className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    ) : null}
                  </div>

                  {searchHistory.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 p-4 text-center space-y-2">
                      <p className="text-xs text-slate-500">
                        {pickLang(lang, {
                          en: "Medicines you search in 'Meds' tab will appear here for quick access.",
                          hi: "आप जो दवाइयाँ 'दवाई खोजें' में खोजेंगे, वे यहाँ सेव रहेंगी।",
                          hinglish: "Jo bhi dawai aap 'Meds' tab me search karoge, wo aapke liye yahan saved rahegi.",
                        })}
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab("catalog")}
                        className="rounded-full bg-[#EEF4FF] px-3.5 py-1.5 text-[11px] font-extrabold text-[#246BFD] hover:bg-blue-100 cursor-pointer"
                      >
                        Search Medicines →
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {searchHistory.map((item) => (
                        <button
                          key={`${item.id}-${item.query_text}`}
                          type="button"
                          onClick={() => handleJumpToSearch(item.query_text)}
                          className="rounded-2xl border border-blue-200 bg-[#F4F8FF] px-3 py-1.5 text-left hover:border-[#246BFD] transition cursor-pointer"
                        >
                          <p className="text-xs font-extrabold text-slate-900">{item.query_text}</p>
                          {item.matched_brand && item.matched_brand !== item.query_text ? (
                            <p className="text-[10px] text-slate-500">{item.matched_brand}</p>
                          ) : null}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : null}

            {/* Clearly Separated Sample Demo Cases (For Practice / Exploration Only) */}
            <div className="figma-card rounded-3xl p-4 sm:p-5 space-y-3 print:hidden">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                    <Sparkles className="h-3.5 w-3.5 text-[#246BFD]" />
                    {pickLang(lang, {
                      en: "Sample Demo Prescriptions (Practice Examples)",
                      hi: "डेमो सैंपल पर्चे (केवल अभ्यास उदाहरण)",
                      hinglish: "Sample Demo Prescriptions (Practice Only)",
                    })}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {pickLang(lang, {
                      en: "Try these sample clinical cases anytime without affecting your private saved history.",
                      hi: "आप इन उदाहरण पर्चों को कभी भी टेस्ट कर सकते हैं — ये आपके निजी डेटा में नहीं जुड़ेंगे।",
                      hinglish: "In sample examples par scanner test karein — ye aapki personal history me save nahi hote.",
                    })}
                  </p>
                </div>
              </div>

              <div className="flex gap-2 overflow-x-auto pb-1">
                {samples.map((s) => {
                  const active = viewingDemoSample && activeSampleId === s.id && !uploadedPreviewUrl;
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
                      <span className="inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-extrabold uppercase text-slate-600 mb-1">
                        Demo Sample
                      </span>
                      <p className="text-xs font-extrabold">{s.patient}</p>
                      <p className="text-[11px] opacity-80">{s.title}</p>
                    </button>
                  );
                })}
              </div>
            </div>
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
