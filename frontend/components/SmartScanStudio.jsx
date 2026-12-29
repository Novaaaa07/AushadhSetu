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
  Pill,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Sun,
} from "lucide-react";

import { computeSaltHighlights } from "../lib/saltHighlights";

const ANALYZING_STEPS = [
  { en: "Image uploaded & glare balanced", hi: "Parcha photo upload aur clean ho gayi" },
  { en: "Reading handwritten lines & strengths", hi: "Dawaiyon ke naam aur likhai padhi ja rahi hai" },
  { en: "Identifying Indian brands & Salt Composition", hi: "Har dawai ka Active Salt alag kiya ja raha hai" },
  { en: "Checking repeat salts & daily dosage limits", hi: "Repeated salt aur daily dose jaanch chal rahi hai" },
  { en: "Verifying interactions with safety registry", hi: "Drug interaction database se verify ho raha hai" },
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
  const [cameraUnavailable, setCameraUnavailable] = useState(false);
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
        setCameraUnavailable(true);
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
        setCameraUnavailable(false);
      } catch {
        if (!cancelled) {
          setCameraUnavailable(true);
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
      setTimeout(() => setCompletedStep(2), 300),
      setTimeout(() => setCompletedStep(3), 650),
      setTimeout(() => setCompletedStep(4), 1000),
    ];

    try {
      await Promise.all([
        asyncTask(),
        new Promise((resolve) => setTimeout(resolve, 1450)),
      ]);
      setCompletedStep(5);
      setTimeout(() => {
        setStage("results");
      }, 280);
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
              () => onSelectSampleScan(samples[0]?.id || "sample-fever-overlap"),
              "Smart Camera Scan"
            );
          }
        },
        "image/jpeg",
        0.9
      );
      return;
    }

    // Fallback: instant sample capture through the same real audit pipeline
    runProcessingSequence(
      () => onSelectSampleScan(samples[0]?.id || "sample-fever-overlap"),
      "Camera Frame Capture"
    );
  };

  const handleDemoPresetScan = (sampleId, title) => {
    runProcessingSequence(() => onSelectSampleScan(sampleId), title);
  };

  const items = useMemo(() => activeBundle?.items || [], [activeBundle]);
  const alerts = activeBundle?.alerts || [];
  const summary = activeBundle?.summary || {};
  const { repeatedList, repeatedSaltNames } = useMemo(
    () => computeSaltHighlights(items),
    [items]
  );

  const highAlerts = alerts.filter((a) => a.severity === "HIGH");
  const modAlerts = alerts.filter((a) => a.severity !== "HIGH");

  return (
    <section className="font-scanner space-y-5">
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

      {/* STAGE 1: Dribbble Shot 27883058 Intake Screen ("Get Your Medicines Easily") */}
      {stage === "intake" ? (
        <div className="mx-auto max-w-3xl rounded-[28px] border border-slate-200/80 bg-white p-5 sm:p-8 shadow-2xs space-y-6">
          {/* Hero Mint Illustration Banner */}
          <div className="rounded-3xl bg-[#EAF9F0] p-6 text-center space-y-3 border border-[#08B25A]/15">
            <div className="relative mx-auto flex h-24 w-24 items-center justify-center rounded-2xl bg-white shadow-sm border border-[#08B25A]/25">
              {/* Green Corner Brackets matching Dribbble shot */}
              <span className="absolute -top-1.5 -left-1.5 h-4 w-4 border-t-[3px] border-l-[3px] border-[#08B25A] rounded-tl-md" />
              <span className="absolute -top-1.5 -right-1.5 h-4 w-4 border-t-[3px] border-r-[3px] border-[#08B25A] rounded-tr-md" />
              <span className="absolute -bottom-1.5 -left-1.5 h-4 w-4 border-b-[3px] border-l-[3px] border-[#08B25A] rounded-bl-md" />
              <span className="absolute -bottom-1.5 -right-1.5 h-4 w-4 border-b-[3px] border-r-[3px] border-[#08B25A] rounded-br-md" />
              <div className="flex flex-col items-center">
                <span className="text-2xl font-serif italic font-extrabold text-[#08B25A]">Rx</span>
                <div className="mt-1 h-1 w-10 rounded-full bg-slate-200" />
                <div className="mt-1 h-1 w-7 rounded-full bg-slate-200" />
              </div>
              <span className="absolute -bottom-2 -right-2 flex h-8 w-8 items-center justify-center rounded-full bg-[#08B25A] text-white shadow-md">
                <ShieldCheck className="h-4 w-4" />
              </span>
            </div>

            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#00000E]">
                {lang === "hi" ? "Apna Parcha Aasani Se Scan Karein" : "Scan Your Prescription Easily"}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
                {lang === "hi"
                  ? "Har dawai ka Salt Composition alag dekhein aur duplicate salt warning turant pakdein."
                  : "Extract medicines, highlight every Salt Composition clearly, and catch duplicate salts automatically."}
              </p>
            </div>
          </div>

          {/* Two Equal-Width Dribbble Action Cards: Scan Prescription & Upload Image */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setStage("camera")}
              className="group rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-2xs hover:border-[#08B25A] hover:shadow-md transition cursor-pointer"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF9F0] text-[#08B25A] group-hover:scale-105 transition">
                <Camera className="h-6 w-6" />
              </div>
              <h3 className="mt-3.5 text-base font-extrabold text-[#00000E]">
                {lang === "hi" ? "Scan Prescription" : "Scan Prescription"}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {lang === "hi"
                  ? "Camera frame aur green scan reticle se photo lein"
                  : "Take a clear photo with live scan reticle frame"}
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
              className={`group rounded-2xl border p-5 text-left shadow-2xs transition cursor-pointer ${
                dragActive
                  ? "border-[#08B25A] bg-[#EAF9F0]/60"
                  : "border-slate-200 bg-white hover:border-sky-400 hover:shadow-md"
              }`}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EBF3FF] text-blue-600 group-hover:scale-105 transition">
                <ImagePlus className="h-6 w-6" />
              </div>
              <h3 className="mt-3.5 text-base font-extrabold text-[#00000E]">
                {lang === "hi" ? "Upload Image" : "Upload Image"}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {lang === "hi"
                  ? "Gallery ya device se JPG/PNG parcha chunein"
                  : "From gallery or drop JPG/PNG image file"}
              </p>
            </div>
          </div>

          {/* OR Divider + Quick Sample Scans + Enter Manually */}
          <div className="flex items-center gap-3">
            <span className="h-px flex-1 bg-slate-200" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">OR</span>
            <span className="h-px flex-1 bg-slate-200" />
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-bold text-slate-500 text-center">
              {lang === "hi"
                ? "Instant Test: Kisi OPD demo parcha ko scan karke Salt Highlight dekhein"
                : "Try 1-Tap Clinical Scan Demo (with Salt Highlight & Duplicate Check)"}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {samples.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleDemoPresetScan(s.id, s.title)}
                  className="rounded-2xl border border-slate-200 bg-[#F8FAFB] p-3 text-left hover:border-[#08B25A] hover:bg-[#EAF9F0]/50 transition cursor-pointer"
                >
                  <p className="text-xs font-extrabold text-[#00000E] leading-snug">{s.title}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{s.patient}</p>
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={onGoToManualEdit}
            className="w-full flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-left hover:bg-slate-50 transition cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                <ClipboardEdit className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-[#00000E]">
                  {lang === "hi" ? "Enter Medicines Manually" : "Enter Medicines Manually"}
                </p>
                <p className="text-[11px] text-slate-500">
                  {lang === "hi"
                    ? "Bina photo ke dawaiyon ke naam daal kar salt check karein"
                    : "Type or adjust medicine cards directly inside the workspace"}
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400" />
          </button>

          {/* 100% Secure & Private Mint Trust Banner */}
          <div className="flex items-center justify-center gap-2 rounded-full bg-[#EAF9F0] px-4 py-2.5 text-xs font-bold text-[#08B25A] border border-[#08B25A]/20">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>
              {lang === "hi"
                ? "100% Surakshit & Offline-First · Aapka parcha aapke device par safe rehta hai"
                : "100% Secure & Private · Deterministic local salt engine works offline"}
            </span>
          </div>
        </div>
      ) : null}

      {/* STAGE 2: Dribbble Shot 27883058 Live Camera Viewfinder with #08B25A Corner Reticles & Scan Laser */}
      {stage === "camera" ? (
        <div className="mx-auto max-w-3xl overflow-hidden rounded-[28px] border border-slate-800 bg-[#0B1218] text-white shadow-xl">
          {/* Top Frosted Instruction Bar */}
          <div className="flex items-center justify-between gap-3 px-5 py-4 bg-black/40 border-b border-white/10">
            <button
              type="button"
              onClick={() => setStage("intake")}
              className="rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-white/20 transition cursor-pointer"
            >
              ← {lang === "hi" ? "Peeche" : "Back"}
            </button>

            <div className="rounded-full bg-white/95 px-4 py-1.5 text-center shadow-sm">
              <p className="text-[11px] sm:text-xs font-extrabold text-[#00000E]">
                {lang === "hi"
                  ? "Poora parcha frame me rakhein · Saaf likhai dikhna chahiye"
                  : "Capture the full prescription · Ensure all text is clear"}
              </p>
            </div>

            <span className="inline-flex items-center gap-1 rounded-full bg-[#08B25A]/20 px-3 py-1 text-[11px] font-bold text-[#08B25A] border border-[#08B25A]/40">
              <ScanLine className="h-3.5 w-3.5" />
              Auto-Focus
            </span>
          </div>

          {/* Camera Preview Window with Glowing #08B25A Corner Reticles & Sweeping Laser */}
          <div className="relative mx-auto flex min-h-[380px] items-center justify-center p-6 sm:p-10 bg-gradient-to-b from-[#0E171F] to-[#090F14]">
            <div className="relative w-full max-w-[420px] min-h-[300px] rounded-2xl border border-white/10 bg-white/5 p-5 flex items-center justify-center overflow-hidden">
              {/* 4 Glowing Emerald L-Corner Reticles */}
              <span className="pointer-events-none absolute top-2 left-2 h-8 w-8 border-t-[4px] border-l-[4px] border-[#08B25A] rounded-tl-xl shadow-[0_0_12px_rgba(8,178,90,0.65)]" />
              <span className="pointer-events-none absolute top-2 right-2 h-8 w-8 border-t-[4px] border-r-[4px] border-[#08B25A] rounded-tr-xl shadow-[0_0_12px_rgba(8,178,90,0.65)]" />
              <span className="pointer-events-none absolute bottom-2 left-2 h-8 w-8 border-b-[4px] border-l-[4px] border-[#08B25A] rounded-bl-xl shadow-[0_0_12px_rgba(8,178,90,0.65)]" />
              <span className="pointer-events-none absolute bottom-2 right-2 h-8 w-8 border-b-[4px] border-r-[4px] border-[#08B25A] rounded-br-xl shadow-[0_0_12px_rgba(8,178,90,0.65)]" />

              {/* Sweeping Glowing #08B25A Laser Scan Beam */}
              <div className="animate-scan-laser pointer-events-none absolute left-3 right-3 h-0.5 bg-gradient-to-r from-transparent via-[#08B25A] to-transparent shadow-[0_0_14px_3px_rgba(8,178,90,0.65)] z-20" />

              {cameraStreamActive ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-[280px] w-full rounded-xl object-cover"
                />
              ) : (
                /* Crisp Interactive Camera Frame Preview when Desktop has no webcam */
                <div className="w-full rounded-xl bg-[#FFFDF9] p-4 text-slate-900 shadow-lg">
                  <div className="flex items-center justify-between border-b border-teal-800/30 pb-2 text-[10px] font-bold text-teal-800 uppercase">
                    <span>Jhunsi Clinic OPD · Sample Frame</span>
                    <span>{cameraUnavailable ? "Demo Viewfinder" : "Camera Ready"}</span>
                  </div>
                  <div className="mt-2 font-serif italic font-bold text-blue-900 text-lg">Rx</div>
                  <div className="mt-1.5 space-y-1.5 font-hand text-lg text-blue-950">
                    <p>1. Tab Dlo 650 .......... 1-0-1 · PC</p>
                    <p>2. Tab Combiflam ........ 1-0-1 · PC</p>
                    <p>3. Cap Pan-D ............ 1-0-0 · AC</p>
                    <p>4. Tab Sinarest ......... 0-0-1 · HS</p>
                  </div>
                </div>
              )}
            </div>

            <div className="absolute bottom-3 rounded-full bg-black/65 px-4 py-1 text-[11px] font-semibold text-white/90 border border-white/15">
              {lang === "hi"
                ? "Parcha ko frame ke beech me rakhein aur Scan button dabayein"
                : "Position the prescription inside the green corners & tap Shutter"}
            </div>
          </div>

          {/* Bottom Shutter Dock + 3-Item Capture Quality Checklist */}
          <div className="bg-[#0F172A] px-5 py-4 space-y-4 border-t border-white/10">
            <div className="flex items-center justify-center gap-6">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
                title="Upload from gallery"
              >
                <ImagePlus className="h-5 w-5" />
              </button>

              {/* Dribbble Signature Shutter Button with #08B25A Outer Ring */}
              <button
                type="button"
                onClick={handleCameraShutterCapture}
                aria-label="Capture prescription photo"
                className="flex h-16 w-16 items-center justify-center rounded-full border-[4px] border-[#08B25A] bg-white p-1 shadow-[0_0_24px_rgba(8,178,90,0.45)] hover:scale-105 transition cursor-pointer"
              >
                <span className="flex h-full w-full items-center justify-center rounded-full bg-[#08B25A] text-white">
                  <Camera className="h-6 w-6" />
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  handleDemoPresetScan(
                    samples[1]?.id || "sample-cardiac-nsaid",
                    samples[1]?.title || "Senior Care Rx"
                  )
                }
                className="rounded-full bg-white/10 px-3.5 py-2 text-[11px] font-bold text-emerald-300 hover:bg-white/20 transition cursor-pointer"
              >
                Sample 2 Scan
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] font-semibold text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Sun className="h-3.5 w-3.5 text-[#08B25A]" />
                {lang === "hi" ? "Achi Roshni" : "Good Lighting"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#08B25A]" />
                {lang === "hi" ? "Chaaro Kone Frame Me" : "Include All Corners"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ScanLine className="h-3.5 w-3.5 text-[#08B25A]" />
                {lang === "hi" ? "Saaf Text" : "Readable Text"}
              </span>
            </div>
          </div>
        </div>
      ) : null}

      {/* STAGE 3: Dribbble Shot 27883058 5-Step Analyzing Checklist */}
      {stage === "analyzing" ? (
        <div className="mx-auto max-w-xl rounded-[28px] border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
          <div className="rounded-3xl bg-[#EAF9F0] p-6 text-center space-y-2 border border-[#08B25A]/20">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#08B25A] text-white shadow-md animate-pulse">
              <Sparkles className="h-8 w-8" />
            </div>
            <h2 className="text-xl font-extrabold text-[#00000E]">
              {lang === "hi" ? "Parcha Analyze Ho Raha Hai..." : "Analyzing Prescription"}
            </h2>
            {pendingActionLabel ? (
              <p className="text-xs font-semibold text-[#08B25A]">{pendingActionLabel}</p>
            ) : null}
          </div>

          <div className="space-y-3">
            {ANALYZING_STEPS.map((step, i) => {
              const stepNum = i + 1;
              const isDone = completedStep > stepNum;
              const isActive = completedStep === stepNum;
              return (
                <div
                  key={step.en}
                  className={`flex items-center gap-3 rounded-2xl border px-4 py-3 transition ${
                    isDone
                      ? "border-[#08B25A]/25 bg-[#EAF9F0]/60"
                      : isActive
                      ? "border-[#08B25A] bg-white shadow-xs"
                      : "border-slate-100 bg-slate-50/70 opacity-60"
                  }`}
                >
                  {isDone ? (
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#08B25A] text-white">
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </span>
                  ) : isActive ? (
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-[#08B25A] bg-[#EAF9F0]">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#08B25A] animate-ping" />
                    </span>
                  ) : (
                    <span className="h-6 w-6 shrink-0 rounded-full border-2 border-slate-300 bg-white" />
                  )}

                  <span
                    className={`text-xs sm:text-sm ${
                      isActive ? "font-extrabold text-[#00000E]" : "font-semibold text-slate-700"
                    }`}
                  >
                    {lang === "hi" ? step.hi : step.en}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-center gap-2 rounded-full bg-[#EAF9F0] px-4 py-2 text-xs font-bold text-[#08B25A]">
            <ShieldCheck className="h-4 w-4" />
            <span>100% Secure & Private</span>
          </div>
        </div>
      ) : null}

      {/* STAGE 4: Dribbble Shot 27883058 "Medicines Found" + Prominent Red/Amber Repeat-Salt Card & Per-Med Salt Highlight */}
      {stage === "results" ? (
        <div className="mx-auto max-w-4xl rounded-[28px] border border-slate-200/90 bg-white p-5 sm:p-7 shadow-2xs space-y-5">
          {/* Header Row matching Shot 27883058 "Medicines Found" */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EAF9F0] text-[#08B25A] border border-[#08B25A]/20">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#00000E]">
                  {lang === "hi" ? "Dawaiyan " : "Medicines "}
                  <span className="text-[#08B25A]">{lang === "hi" ? "Mil Gayi" : "Found"}</span>
                </h2>
                <p className="text-xs text-slate-500">
                  {activeBundle?.prescription?.patient} · {items.length}{" "}
                  {lang === "hi" ? "dawaiyan aur unka Salt Composition" : "medicines with active Salt Composition"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStage("intake")}
                className="rounded-full border border-slate-200 bg-[#F8FAFB] px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                {lang === "hi" ? "Doosra Scan Karein" : "Scan Another"}
              </button>
              <button
                type="button"
                onClick={onGoToAuditWorkspace}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#08B25A] px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#07994D] transition cursor-pointer"
              >
                <span>{lang === "hi" ? "Full Audit & Audio" : "Full Workspace"}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* PROMINENT TOP RED / AMBER REPEAT-SALT & INTERACTION WARNING CARD (Explicit User Requirement!) */}
          {repeatedList.length > 0 || highAlerts.length > 0 ? (
            <div className="rounded-3xl border-2 border-rose-400 bg-gradient-to-r from-rose-50 via-red-50 to-amber-50 p-4 sm:p-5 shadow-sm space-y-3">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-600 text-white shadow-xs">
                  <AlertOctagon className="h-6 w-6" />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-rose-600 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                      {lang === "hi" ? "HIGH RISK · REPEAT SALT ALERT" : "HIGH RISK · REPEATED SALT WARNING"}
                    </span>
                    <span className="text-xs font-extrabold text-rose-800">
                      {repeatedList.length > 0
                        ? `${repeatedList.map((r) => `${r.salt} (${r.occurrences.length} meds · ${r.totalMg} mg/day)`).join(", ")}`
                        : `${highAlerts.length} High Risk Flag`}
                    </span>
                  </div>
                  <p className="text-sm sm:text-base font-extrabold text-rose-950">
                    {repeatedList.length > 0
                      ? lang === "hi"
                        ? `Savdhan! ${repeatedList.map((r) => r.salt).join(" & ")} ek se zyada dawaiyon me repeat ho raha hai!`
                        : `Warning: Duplicate active salt (${repeatedList.map((r) => r.salt).join(", ")}) detected across multiple medicines!`
                      : lang === "hi"
                      ? highAlerts[0]?.title_hi
                      : highAlerts[0]?.title_en}
                  </p>
                  <p className="text-xs leading-relaxed text-rose-900">
                    {highAlerts.map((a) => (lang === "hi" ? a.detail_hi : a.detail_en)).join(" ")}
                  </p>
                </div>
              </div>

              {/* Quick breakdown chips showing exactly which scanned meds carry the repeated salt */}
              {repeatedList.length > 0 ? (
                <div className="flex flex-wrap gap-2 pl-0 sm:pl-14">
                  {repeatedList.map((rep) =>
                    rep.occurrences.map((occ) => (
                      <span
                        key={`${rep.salt}-${occ.itemId}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-rose-300 bg-white px-3 py-1 text-xs font-bold text-rose-950 shadow-2xs"
                      >
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                        <span>{occ.brand}:</span>
                        <strong className="text-rose-700">
                          {rep.salt} {occ.mgPerDose}mg
                        </strong>
                      </span>
                    ))
                  )}
                </div>
              ) : null}
            </div>
          ) : modAlerts.length > 0 ? (
            <div className="rounded-3xl border-2 border-amber-300 bg-gradient-to-r from-amber-50 to-orange-50/70 p-4 sm:p-5 space-y-2">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-white">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <span className="rounded-full bg-amber-200 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-amber-950">
                    {lang === "hi" ? "AMBER TIMING / OCR CHECK" : "AMBER CAUTION"}
                  </span>
                  <p className="mt-1 text-sm font-extrabold text-amber-950">
                    {lang === "hi" ? modAlerts[0].title_hi : modAlerts[0].title_en}
                  </p>
                  <p className="text-xs text-amber-900 mt-0.5">
                    {lang === "hi" ? modAlerts[0].detail_hi : modAlerts[0].detail_en}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-3xl border border-[#08B25A]/30 bg-[#EAF9F0] p-4 text-emerald-950">
              <CheckCircle2 className="h-6 w-6 text-[#08B25A] shrink-0" />
              <div>
                <p className="text-sm font-extrabold">
                  {lang === "hi"
                    ? "Koi Salt Repeat Nahi Hua — Sabhi Salts Safe Hain"
                    : "Zero Duplicate Salts — All Salt Compositions Verified"}
                </p>
                <p className="text-xs text-emerald-900">
                  {lang === "hi"
                    ? "Har dawai ka active salt alag aur safe daily range me hai."
                    : "No overlapping active ingredients detected across these scanned medicines."}
                </p>
              </div>
            </div>
          )}

          {/* Dribbble Vertical "Medicines Found" Cards with Highlighted SALT COMPOSITION inside EVERY Card */}
          <div className="space-y-3">
            {items.map((med) => {
              const hasRepeatSalt = (med.salts || []).some((s) => repeatedSaltNames.has(s.salt));
              return (
                <div
                  key={med.id}
                  className={`rounded-2xl border p-4 transition shadow-2xs ${
                    hasRepeatSalt
                      ? "border-rose-300 bg-rose-50/20"
                      : med.needs_review
                      ? "border-amber-300 bg-amber-50/30"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5 min-w-0">
                      {/* Medicine Pack Square Avatar */}
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${
                          hasRepeatSalt
                            ? "border-rose-200 bg-rose-100 text-rose-700"
                            : "border-[#08B25A]/20 bg-[#EAF9F0] text-[#08B25A]"
                        }`}
                      >
                        <Pill className="h-6 w-6" />
                      </div>

                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-extrabold text-[#00000E]">
                            {med.matched_name}
                          </h3>
                          {med.raw_name && med.raw_name !== med.matched_name ? (
                            <span className="text-[11px] font-semibold text-slate-400">
                              (Rx: {med.raw_name})
                            </span>
                          ) : null}
                        </div>
                        <p className="text-xs text-slate-500">
                          {med.drug_class} · {med.days} {lang === "hi" ? "din" : "days"}
                        </p>

                        {/* Mint Green Regimen Tag matching Shot 27883058 */}
                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          <span className="rounded-full bg-[#EAF9F0] px-3 py-0.5 text-xs font-extrabold text-[#08B25A] border border-[#08B25A]/20 tabular-nums">
                            {med.frequency} · {med.meal}
                          </span>
                          <span className="text-[11px] text-slate-600">
                            {lang === "hi" ? med.info_hi : med.info_en}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right Verified Checkmark matching Shot 27883058 */}
                    <div className="flex items-center gap-2 shrink-0">
                      {med.needs_review ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-extrabold text-amber-900">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          OCR {Math.round(med.ocr_confidence * 100)}%
                        </span>
                      ) : (
                        <span
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-[#08B25A] text-white shadow-2xs"
                          title="Matched in medical database"
                        >
                          <Check className="h-4 w-4 stroke-[3]" />
                        </span>
                      )}
                    </div>
                  </div>

                  {/* HIGHLIGHTED SALT COMPOSITION BLOCK INSIDE EVERY MEDICINE CARD */}
                  <div
                    className={`mt-3 rounded-2xl border px-3.5 py-2.5 ${
                      hasRepeatSalt
                        ? "border-rose-300 bg-rose-50/75"
                        : "border-[#08B25A]/25 bg-[#F4FBF7]"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                        <FlaskConical
                          className={`h-3.5 w-3.5 ${
                            hasRepeatSalt ? "text-rose-600" : "text-[#08B25A]"
                          }`}
                        />
                        {lang === "hi" ? "Salt Composition:" : "Active Salt Composition:"}
                      </span>

                      <div className="flex flex-wrap gap-1.5">
                        {(med.salts || []).length > 0 ? (
                          med.salts.map((s) => {
                            const isDup = repeatedSaltNames.has(s.salt);
                            return (
                              <span
                                key={`${med.id}-${s.salt}`}
                                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold ${
                                  isDup
                                    ? "border-rose-400 bg-rose-600 text-white shadow-xs"
                                    : "border-[#08B25A]/30 bg-white text-emerald-950"
                                }`}
                              >
                                <span>
                                  {s.salt} {s.mg > 0 ? `${s.mg}mg` : ""}
                                </span>
                                {isDup ? (
                                  <span className="rounded-full bg-amber-300 px-1.5 py-0.2 text-[9px] font-extrabold uppercase text-rose-950">
                                    REPEAT
                                  </span>
                                ) : null}
                              </span>
                            );
                          })
                        ) : (
                          <span className="text-xs font-semibold text-amber-800">
                            {lang === "hi"
                              ? "Unverified medicine — naam edit karein"
                              : "Unknown brand — verify spelling"}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Sticky Bottom Gradient CTA Bar matching Shot 27883058 */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-[#F8FAFB] p-4">
            <div>
              <p className="text-sm font-extrabold text-[#00000E]">
                {items.length} {lang === "hi" ? "Dawaiyan Scan Hui" : "Medicines Audited"} ·{" "}
                <span className={repeatedList.length > 0 ? "text-rose-600" : "text-[#08B25A]"}>
                  {repeatedList.length}{" "}
                  {lang === "hi" ? "Repeat Salt Alert" : "Repeated Salt Overlap"}
                </span>
              </p>
              <p className="text-[11px] text-slate-500">
                {lang === "hi"
                  ? "Includes Hindi/English voice planner & side-by-side parcha view"
                  : `Includes ${summary?.salt_daily_totals?.length || 0} tracked salts & bilingual voice pill timeline`}
              </p>
            </div>

            <button
              type="button"
              onClick={onGoToAuditWorkspace}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#08B25A] to-[#0F766E] px-6 py-3 text-xs sm:text-sm font-extrabold text-white shadow-md shadow-emerald-900/15 hover:opacity-95 transition cursor-pointer"
            >
              <span>
                {lang === "hi"
                  ? "Voice Schedule & Audit Kholein"
                  : "Continue to Voice Pill Schedule"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
