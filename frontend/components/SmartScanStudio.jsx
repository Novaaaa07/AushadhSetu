"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  ClipboardEdit,
  FlaskConical,
  ImagePlus,
  ScanLine,
  ShieldCheck,
  Sun,
} from "lucide-react";

import PillShapeIcon from "./PillShapeIcon";
import { getAlertCopy, pickLang } from "../lib/i18n";
import { computeSaltHighlights } from "../lib/saltHighlights";

const ANALYZING_STEPS = [
  {
    en: "Image uploaded & glare normalized",
    hi: "पर्चा फोटो अपलोड और साफ हो गई",
    hinglish: "Parcha photo upload aur clean ho gayi",
  },
  {
    en: "Reading handwritten names & strengths",
    hi: "हाथ से लिखी दवाइयाँ पढ़ी जा रही हैं",
    hinglish: "Dawaiyon ke naam aur likhai padhi ja rahi hai",
  },
  {
    en: "Extracting per-medicine Salt Composition",
    hi: "हर दवाई का सक्रिय सॉल्ट अलग किया जा रहा है",
    hinglish: "Har dawai ka Salt Composition alag kiya ja raha hai",
  },
  {
    en: "Checking repeated salts & dose limits",
    hi: "दोहराए गए सॉल्ट और मात्रा की जाँच",
    hinglish: "Repeat salt aur daily dose jaanch chal rahi hai",
  },
  {
    en: "Verifying interactions with drug catalog",
    hi: "176+ दवाई डेटाबेस से मिलान पूरा",
    hinglish: "176+ drug safety database se verify ho raha hai",
  },
];

export default function SmartScanStudio({
  lang,
  samples,
  activeBundle,
  onSelectSampleScan,
  onUploadFileScan,
  onGoToAuditWorkspace,
  onGoToManualEdit,
}) {
  const [stage, setStage] = useState("intake"); // intake | camera | analyzing | results
  const [completedStep, setCompletedStep] = useState(0);
  const [cameraStreamActive, setCameraStreamActive] = useState(false);
  const [pendingActionLabel, setPendingActionLabel] = useState("");
  const [dragActive, setDragActive] = useState(false);

  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const stopCameraTracks = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    if (stage !== "camera") {
      stopCameraTracks();
      return;
    }

    let cancelled = false;
    async function startWebcam() {
      await Promise.resolve();
      if (cancelled) return;
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        setCameraStreamActive(false);
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setCameraStreamActive(true);
      } catch {
        if (!cancelled) {
          setCameraStreamActive(false);
        }
      }
    }

    startWebcam();
    return () => {
      cancelled = true;
      stopCameraTracks();
    };
  }, [stage]);

  const runProcessingSequence = async (asyncTask, label) => {
    setPendingActionLabel(label);
    setStage("analyzing");
    setCompletedStep(1);

    const stepTimers = [
      setTimeout(() => setCompletedStep(2), 280),
      setTimeout(() => setCompletedStep(3), 620),
      setTimeout(() => setCompletedStep(4), 980),
    ];

    try {
      await Promise.all([
        asyncTask(),
        new Promise((resolve) => setTimeout(resolve, 1380)),
      ]);
      setCompletedStep(5);
      setTimeout(() => {
        setStage("results");
      }, 260);
    } finally {
      stepTimers.forEach((id) => clearTimeout(id));
    }
  };

  const handleGalleryFile = (file) => {
    if (!file) return;
    runProcessingSequence(() => onUploadFileScan(file), file.name);
  };

  const handleCameraShutterCapture = () => {
    if (cameraStreamActive && videoRef.current && videoRef.current.videoWidth > 0) {
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(videoRef.current, 0, 0);
      canvas.toBlob(
        (blob) => {
          if (blob) {
            const file = new File([blob], "camera-parcha-scan.jpg", { type: "image/jpeg" });
            handleGalleryFile(file);
          } else {
            runProcessingSequence(
              () => onSelectSampleScan(samples[0]?.id || "sample-ayush-phc-real"),
              "Ayush Real Prescription Scan"
            );
          }
        },
        "image/jpeg",
        0.9
      );
      return;
    }

    runProcessingSequence(
      () => onSelectSampleScan(samples[0]?.id || "sample-ayush-phc-real"),
      "Ayush Uploaded Prescription Frame"
    );
  };

  const handleDemoPresetScan = (sampleId, title) => {
    runProcessingSequence(() => onSelectSampleScan(sampleId), title);
  };

  const items = useMemo(() => activeBundle?.items || [], [activeBundle]);
  const alerts = activeBundle?.alerts || [];
  const { repeatedList, repeatedSaltNames } = useMemo(
    () => computeSaltHighlights(items),
    [items]
  );

  const highAlerts = alerts.filter((a) => a.severity === "HIGH");
  const modAlerts = alerts.filter((a) => a.severity !== "HIGH");

  return (
    <section className="space-y-5">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleGalleryFile(f);
          e.target.value = "";
        }}
      />

      {/* STAGE 1: Figma Remio Clean Scan/Upload Intake */}
      {stage === "intake" ? (
        <div className="mx-auto max-w-3xl figma-card rounded-[28px] p-5 sm:p-8 space-y-6">
          <div className="rounded-3xl bg-[#EEF4FF] p-6 text-center space-y-3 border border-blue-100">
            <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-white shadow-sm border border-blue-200">
              <span className="text-2xl font-serif italic font-extrabold text-[#246BFD]">Rx</span>
              <span className="absolute -bottom-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#246BFD] text-white shadow-sm">
                <ScanLine className="h-3.5 w-3.5" />
              </span>
            </div>

            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                {pickLang(lang, {
                  en: "Scan or Upload Prescription",
                  hi: "पर्चा स्कैन या अपलोड करें",
                  hinglish: "Parcha Scan Ya Upload Karein",
                })}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
                {pickLang(lang, {
                  en: "Inspect Salt Composition on every medicine and catch overlapping active salts instantly.",
                  hi: "हर दवाई का सॉल्ट अलग देखें और एक जैसे सॉल्ट का अलर्ट तुरंत पाएँ।",
                  hinglish: "Har dawai ka Salt Composition alag dekhein aur duplicate salt warning turant pakdein.",
                })}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setStage("camera")}
              className="group rounded-2xl border border-blue-100 bg-white p-5 text-left shadow-xs hover:border-[#246BFD] hover:shadow-md transition cursor-pointer"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF4FF] text-[#246BFD]">
                <Camera className="h-6 w-6" />
              </div>
              <h3 className="mt-3.5 text-base font-extrabold text-slate-900">
                {pickLang(lang, {
                  en: "Scan Prescription",
                  hi: "कैमरे से स्कैन करें",
                  hinglish: "Scan With Camera",
                })}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {pickLang(lang, {
                  en: "Live camera viewfinder with edge detection & scan beam",
                  hi: "लाइव कैमरा फ्रेम में पर्चा रखकर स्कैन करें",
                  hinglish: "Camera frame aur optical laser reticle se capture karein",
                })}
              </p>
            </button>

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
                if (f) handleGalleryFile(f);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`group rounded-2xl border p-5 text-left transition cursor-pointer ${
                dragActive
                  ? "border-[#246BFD] bg-[#EEF4FF]"
                  : "border-slate-200 bg-white hover:border-[#246BFD] hover:shadow-md"
              }`}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <ImagePlus className="h-6 w-6" />
              </div>
              <h3 className="mt-3.5 text-base font-extrabold text-slate-900">
                {pickLang(lang, {
                  en: "Upload Image",
                  hi: "फोटो अपलोड करें",
                  hinglish: "Upload Photo",
                })}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {pickLang(lang, {
                  en: "Select JPG/PNG from gallery or drag & drop file",
                  hi: "गैलरी से JPG या PNG फोटो चुनें",
                  hinglish: "Phone gallery se JPG/PNG parcha photo chunein",
                })}
              </p>
            </div>
          </div>

          {/* 1-Tap Quick Demo Including Ayush's Real Uploaded Rx Photo */}
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <p className="text-xs font-bold text-slate-500">
              {pickLang(lang, {
                en: "Quick Scan Cases (Includes Your Uploaded Ayush Prescription)",
                hi: "तुरंत टेस्ट केस (आपका अपलोड किया पर्चा भी शामिल है)",
                hinglish: "Instant Scan Presets (Aapka Bheja Parcha Bhi Shamil Hai)",
              })}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {samples.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleDemoPresetScan(s.id, s.title)}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5 text-left hover:border-[#246BFD] hover:bg-[#EEF4FF]/60 transition cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-slate-900 truncate">{s.title}</p>
                    <p className="text-[11px] text-slate-500 truncate">{s.patient}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#246BFD]" />
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={onGoToManualEdit}
            className="w-full flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left hover:bg-slate-50 cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-700">
              <ClipboardEdit className="h-4 w-4 text-[#246BFD]" />
              {pickLang(lang, {
                en: "Enter Medicines Manually -> Audit Screen",
                hi: "दवाइयाँ हाथ से दर्ज करें",
                hinglish: "Dawaiyan Manually Add Karein",
              })}
            </span>
            <ArrowRight className="h-4 w-4 text-slate-400" />
          </button>

          <div className="flex items-center justify-center gap-2 rounded-full bg-[#EEF4FF] px-4 py-2 text-xs font-bold text-[#246BFD]">
            <ShieldCheck className="h-4 w-4" />
            <span>
              {pickLang(lang, {
                en: "100% Private · Stored locally on your device",
                hi: "100% सुरक्षित व निजी",
                hinglish: "100% Safe & Private",
              })}
            </span>
          </div>
        </div>
      ) : null}

      {/* STAGE 2: Camera Viewfinder Framing Real Ayush Prescription When Webcam Unavailable */}
      {stage === "camera" ? (
        <div className="mx-auto max-w-3xl overflow-hidden rounded-[28px] border border-slate-800 bg-[#0F172A] text-white shadow-xl">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
            <button
              type="button"
              onClick={() => setStage("intake")}
              className="rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold hover:bg-white/20 cursor-pointer"
            >
              ← Back
            </button>
            <span className="rounded-full bg-white px-4 py-1 text-xs font-extrabold text-slate-900">
              {pickLang(lang, {
                en: "Position Prescription Within Frame",
                hi: "पर्चे को फ्रेम के बीच में रखें",
                hinglish: "Parcha Frame Ke Beech Rakhein",
              })}
            </span>
            <span className="rounded-full bg-[#246BFD]/30 px-3 py-1 text-[11px] font-bold text-blue-200">
              Auto Scan
            </span>
          </div>

          <div className="relative min-h-[380px] flex items-center justify-center p-6 sm:p-8 bg-slate-950">
            <div className="relative w-full max-w-[440px] min-h-[290px] rounded-2xl border border-white/15 bg-black/40 p-3 flex items-center justify-center overflow-hidden">
              <span className="pointer-events-none absolute top-2 left-2 h-7 w-7 border-t-[4px] border-l-[4px] border-[#246BFD] rounded-tl-xl" />
              <span className="pointer-events-none absolute top-2 right-2 h-7 w-7 border-t-[4px] border-r-[4px] border-[#246BFD] rounded-tr-xl" />
              <span className="pointer-events-none absolute bottom-2 left-2 h-7 w-7 border-b-[4px] border-l-[4px] border-[#246BFD] rounded-bl-xl" />
              <span className="pointer-events-none absolute bottom-2 right-2 h-7 w-7 border-b-[4px] border-r-[4px] border-[#246BFD] rounded-br-xl" />

              <div className="animate-scan-laser pointer-events-none absolute left-3 right-3 h-0.5 bg-[#60A5FA] shadow-[0_0_14px_3px_rgba(36,107,253,0.75)] z-20" />

              {cameraStreamActive ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-[280px] w-full rounded-xl object-cover"
                />
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element -- local sample preview inside camera reticle frame */
                <img
                  src="/samples/ayush-prescription.jpg"
                  alt="Sample prescription frame inside scanner"
                  className="max-h-[280px] w-full rounded-xl object-contain bg-white"
                />
              )}
            </div>
          </div>

          <div className="bg-slate-900 px-5 py-4 space-y-4 border-t border-white/10">
            <div className="flex items-center justify-center gap-6">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
                title="Upload from gallery"
              >
                <ImagePlus className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={handleCameraShutterCapture}
                aria-label="Capture prescription photo"
                className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-[#246BFD] text-white shadow-lg hover:scale-105 transition cursor-pointer"
              >
                <Camera className="h-6 w-6" />
              </button>

              <button
                type="button"
                onClick={() =>
                  handleDemoPresetScan("sample-fever-overlap", "Fever Rx (Duplicate Salt Trap)")
                }
                className="rounded-full bg-white/10 px-3.5 py-2 text-[11px] font-bold text-blue-200 hover:bg-white/20 cursor-pointer"
              >
                Fever Rx Demo
              </button>
            </div>

            <div className="flex flex-wrap justify-center gap-5 text-[11px] font-semibold text-slate-300">
              <span className="inline-flex items-center gap-1">
                <Sun className="h-3.5 w-3.5 text-amber-400" />
                {pickLang(lang, { en: "Good Lighting", hi: "अच्छी रोशनी", hinglish: "Achi Roshni" })}
              </span>
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                {pickLang(lang, { en: "All Corners", hi: "चारों कोने", hinglish: "Chaaro Kone" })}
              </span>
              <span className="inline-flex items-center gap-1">
                <ScanLine className="h-3.5 w-3.5 text-blue-400" />
                {pickLang(lang, { en: "Clear Text", hi: "साफ लिखाई", hinglish: "Saaf Likhai" })}
              </span>
            </div>
          </div>
        </div>
      ) : null}

      {/* STAGE 3: Analyzing Steps */}
      {stage === "analyzing" ? (
        <div className="mx-auto max-w-xl figma-card rounded-[28px] p-6 sm:p-8 space-y-5">
          <div className="rounded-3xl bg-[#EEF4FF] p-6 text-center space-y-2">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#246BFD] text-white animate-pulse">
              <ScanLine className="h-7 w-7" />
            </div>
            <h2 className="text-xl font-extrabold text-slate-900">
              {pickLang(lang, {
                en: "Analyzing Prescription...",
                hi: "पर्चा स्कैन हो रहा है...",
                hinglish: "Parcha Analyze Ho Raha Hai...",
              })}
            </h2>
            {pendingActionLabel ? (
              <p className="text-xs font-bold text-[#246BFD]">{pendingActionLabel}</p>
            ) : null}
          </div>

          <div className="space-y-2.5">
            {ANALYZING_STEPS.map((step, i) => {
              const stepNum = i + 1;
              const isDone = completedStep > stepNum;
              const isActive = completedStep === stepNum;
              return (
                <div
                  key={step.en}
                  className={`flex items-center gap-3 rounded-2xl border px-4 py-3 ${
                    isDone
                      ? "border-emerald-200 bg-emerald-50/70"
                      : isActive
                      ? "border-[#246BFD] bg-[#EEF4FF]"
                      : "border-slate-100 bg-slate-50 opacity-55"
                  }`}
                >
                  {isDone ? (
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </span>
                  ) : (
                    <span className="h-6 w-6 shrink-0 rounded-full border-2 border-[#246BFD] bg-white" />
                  )}
                  <span className="text-xs sm:text-sm font-bold text-slate-800">
                    {pickLang(lang, step)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* STAGE 4: Results Reveal with Highlighted Salt Composition & Top Warning */}
      {stage === "results" ? (
        <div className="mx-auto max-w-4xl figma-card rounded-[28px] p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                {pickLang(lang, {
                  en: "Medicines Found",
                  hi: "मिली हुई दवाइयाँ व सॉल्ट",
                  hinglish: "Medicines Found",
                })}
              </h2>
              <p className="text-xs text-slate-500">
                {activeBundle?.prescription?.patient} · {items.length}{" "}
                {pickLang(lang, { en: "medicines", hi: "दवाइयाँ", hinglish: "dawaiyan" })}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStage("intake")}
                className="rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {pickLang(lang, { en: "Scan Another", hi: "दूसरा स्कैन", hinglish: "Scan Another" })}
              </button>
              <button
                type="button"
                onClick={onGoToAuditWorkspace}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#246BFD] px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#1B55DB] cursor-pointer"
              >
                <span>
                  {pickLang(lang, {
                    en: "Full Workspace & Voice",
                    hi: "पूरा ऑडिट व आवाज़ खोलें",
                    hinglish: "Full Audit & Voice Kholein",
                  })}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Top Red / Amber Warning Card */}
          {repeatedList.length > 0 || highAlerts.length > 0 ? (
            <div className="rounded-2xl border-2 border-rose-400 bg-gradient-to-r from-rose-50 via-red-50 to-amber-50 p-4 space-y-2.5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white">
                  <AlertOctagon className="h-5 w-5" />
                </div>
                <div>
                  <span className="inline-block rounded-full bg-rose-600 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-white">
                    {pickLang(lang, {
                      en: "HIGH RISK · REPEAT SALT WARNING",
                      hi: "चेतावनी · एक ही सॉल्ट दोहराया गया",
                      hinglish: "HIGH RISK · REPEAT SALT ALERT",
                    })}
                  </span>
                  <p className="text-sm font-extrabold text-rose-950 mt-1">
                    {repeatedList.length > 0
                      ? pickLang(lang, {
                          en: `Repeated Active Salt: ${repeatedList.map((r) => `${r.salt} (${r.totalMg} mg/day)`).join(", ")}`,
                          hi: `सावधान! ${repeatedList.map((r) => r.salt).join(" और ")} एक से अधिक दवाइयों में दोहराया गया है!`,
                          hinglish: `Savdhan! ${repeatedList.map((r) => r.salt).join(" & ")} ek se zyada dawaiyon me repeat ho raha hai!`,
                        })
                      : getAlertCopy(highAlerts[0], lang).title}
                  </p>
                </div>
              </div>

              {repeatedList.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 pl-0 sm:pl-12">
                  {repeatedList.map((rep) =>
                    rep.occurrences.map((occ) => (
                      <span
                        key={`${rep.salt}-${occ.itemId}`}
                        className="rounded-full border border-rose-300 bg-white px-3 py-1 text-xs font-bold text-rose-950"
                      >
                        {occ.brand}: <strong className="text-rose-700">{rep.salt} {occ.mgPerDose}mg</strong>
                      </span>
                    ))
                  )}
                </div>
              ) : null}
            </div>
          ) : modAlerts.length > 0 ? (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-2.5">
              <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-extrabold text-amber-950">{getAlertCopy(modAlerts[0], lang).title}</p>
                <p className="text-xs text-amber-900 mt-0.5">{getAlertCopy(modAlerts[0], lang).detail}</p>
              </div>
            </div>
          ) : null}

          <div className="space-y-3">
            {items.map((med) => {
              const hasRepeatSalt = (med.salts || []).some((s) => repeatedSaltNames.has(s.salt));
              return (
                <div
                  key={med.id}
                  className={`rounded-2xl border p-4 space-y-2.5 ${
                    hasRepeatSalt ? "border-rose-300 bg-rose-50/20" : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <PillShapeIcon
                        rawName={med.raw_name || med.matched_name}
                        drugClass={med.drug_class}
                        repeatAlert={hasRepeatSalt}
                      />
                      <div>
                        <h3 className="text-sm font-extrabold text-slate-900">{med.matched_name}</h3>
                        <p className="text-xs text-slate-500">
                          {med.frequency} · {med.meal} · {med.days}d · {med.drug_class}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        med.needs_review ? "bg-amber-100 text-amber-900" : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {med.needs_review ? `OCR ${Math.round(med.ocr_confidence * 100)}%` : "Verified"}
                    </span>
                  </div>

                  <div
                    className={`rounded-xl border px-3 py-2 flex flex-wrap items-center gap-1.5 ${
                      hasRepeatSalt ? "border-rose-300 bg-rose-50/75" : "border-blue-100 bg-[#F4F8FF]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase text-slate-600 mr-1">
                      <FlaskConical
                        className={`h-3.5 w-3.5 ${hasRepeatSalt ? "text-rose-600" : "text-[#246BFD]"}`}
                      />
                      Salt Composition:
                    </span>
                    {(med.salts || []).map((s) => {
                      const dup = repeatedSaltNames.has(s.salt);
                      return (
                        <span
                          key={`${med.id}-${s.salt}`}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                            dup ? "bg-rose-600 text-white" : "border border-blue-200 bg-white text-slate-900"
                          }`}
                        >
                          {s.salt} {s.mg > 0 ? `${s.mg}mg` : ""}
                          {dup ? (
                            <span className="rounded-full bg-amber-300 px-1.5 text-[9px] text-rose-950">
                              REPEAT
                            </span>
                          ) : null}
                        </span>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </section>
  );
}
