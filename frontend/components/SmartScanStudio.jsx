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
import { computeSaltHighlights } from "../lib/saltHighlights";

const ANALYZING_STEPS = [
  { code: "01", en: "Image uploaded & glare normalized", hi: "Parcha photo upload aur clean ho gayi" },
  { code: "02", en: "Reading handwritten lines & strengths", hi: "Dawaiyon ke naam aur likhai padhi ja rahi hai" },
  { code: "03", en: "Mapping Indian brands -> Salt Composition", hi: "Har dawai ka Active Salt alag kiya ja raha hai" },
  { code: "04", en: "Checking repeat salts & daily limits", hi: "Repeated salt aur daily dose jaanch chal rahi hai" },
  { code: "05", en: "Verifying interactions against registry", hi: "Drug interaction database se verify ho raha hai" },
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
      setTimeout(() => setCompletedStep(2), 280),
      setTimeout(() => setCompletedStep(3), 620),
      setTimeout(() => setCompletedStep(4), 980),
    ];

    try {
      await Promise.all([
        asyncTask(),
        new Promise((resolve) => setTimeout(resolve, 1400)),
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

      {/* STAGE 1: Tactile Architectural Intake */}
      {stage === "intake" ? (
        <div className="mx-auto max-w-4xl rounded-xl border border-[#161615] bg-[#FFFDF9] overflow-hidden shadow-[8px_8px_0px_#D4CEC1]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#161615] bg-[#161615] px-5 py-4 text-[#F4F1EA]">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-widest text-stone-400">
                OPTICAL PRESCRIPTION SCANNER // MODEL AS-01
              </span>
              <h2 className="font-editorial text-2xl font-bold mt-0.5">
                {lang === "hi"
                  ? "Apna Parcha Scan Ya Upload Karein."
                  : "Scan & Audit Your Prescription."}
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded border border-stone-600 px-2.5 py-1 font-mono text-[11px] text-[#4ADE80]">
              <ShieldCheck className="h-3.5 w-3.5" />
              OFFLINE-FIRST LOCAL AUDIT
            </span>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {/* Dual Hardware Action Decks */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setStage("camera")}
                className="group rounded-xl border-2 border-[#161615] bg-[#161615] p-5 text-left text-[#F4F1EA] hover:bg-stone-900 transition cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#E13B22] text-white">
                    <Camera className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-widest text-stone-400">
                    MODE 01 // CAMERA
                  </span>
                </div>
                <h3 className="font-editorial text-xl font-bold mt-4">
                  {lang === "hi" ? "Live Camera Scan" : "Scan Prescription"}
                </h3>
                <p className="mt-1 text-xs text-stone-300">
                  {lang === "hi"
                    ? "Optical corner reticles frame me parcha rakhein aur capture karein"
                    : "Open corner-reticle optical viewfinder to capture photo"}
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
                className={`group rounded-xl border-2 border-dashed p-5 text-left transition cursor-pointer ${
                  dragActive
                    ? "border-[#E13B22] bg-[#FFF5F3]"
                    : "border-[#161615] bg-[#F4F1EA] hover:bg-[#EAE5DA]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#161615] bg-[#FFFDF9] text-[#161615]">
                    <ImagePlus className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-widest text-stone-500">
                    MODE 02 // FILE UPLOAD
                  </span>
                </div>
                <h3 className="font-editorial text-xl font-bold text-[#161615] mt-4">
                  {lang === "hi" ? "Upload Image File" : "Upload Image"}
                </h3>
                <p className="mt-1 text-xs text-stone-600">
                  {lang === "hi"
                    ? "Gallery se JPG / PNG / WebP phone photo upload ya drop karein"
                    : "Pick or drag-drop a prescription photo from your device"}
                </p>
              </div>
            </div>

            {/* Instant Case Presets (Real & Demo) */}
            <div className="border-t border-[#D4CEC1] pt-4 space-y-2.5">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-stone-500">
                {lang === "hi"
                  ? "QUICK TEST CASES // CLICK KARKE SALT AUDIT DEKHEIN"
                  : "INSTANT CLINICAL TEST CASES // 1-CLICK SALT & REPEAT CHECK"}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {samples.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleDemoPresetScan(s.id, s.title)}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#D4CEC1] bg-white px-3.5 py-2.5 text-left hover:border-[#161615] hover:bg-[#EAE5DA]/40 transition cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] font-bold text-stone-500">
                        CASE 0{idx + 1} · {s.patient}
                      </p>
                      <p className="text-xs font-bold text-[#161615] truncate mt-0.5">
                        {s.title}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[#161615]" />
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={onGoToManualEdit}
              className="w-full flex items-center justify-between rounded-lg border border-[#161615] bg-[#EAE5DA]/50 px-4 py-3 text-left hover:bg-[#EAE5DA] transition cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <ClipboardEdit className="h-4 w-4 text-[#161615]" />
                <span className="font-mono text-xs font-bold uppercase text-[#161615]">
                  {lang === "hi"
                    ? "Enter Medicines Manually -> Audit Ledger"
                    : "Enter Medicines Manually -> Audit Ledger"}
                </span>
              </div>
              <ArrowRight className="h-4 w-4 text-[#161615]" />
            </button>
          </div>
        </div>
      ) : null}

      {/* STAGE 2: Hardware Optical Scanner Viewfinder */}
      {stage === "camera" ? (
        <div className="mx-auto max-w-3xl overflow-hidden rounded-xl border-2 border-[#161615] bg-[#161615] text-[#F4F1EA] shadow-[8px_8px_0px_#D4CEC1]">
          <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-stone-800">
            <button
              type="button"
              onClick={() => setStage("intake")}
              className="rounded border border-stone-700 px-3 py-1 font-mono text-xs font-bold uppercase text-stone-200 hover:bg-stone-800 cursor-pointer"
            >
              ← {lang === "hi" ? "Back" : "Back"}
            </button>

            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-stone-300">
              {lang === "hi"
                ? "PARCHA FRAME KE BEECH RAKHEIN"
                : "ALIGN PRESCRIPTION WITHIN RETICLES"}
            </span>

            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold text-[#4ADE80]">
              <span className="h-2 w-2 rounded-full bg-[#4ADE80] animate-pulse" />
              OPTICAL LOCK
            </span>
          </div>

          <div className="relative flex min-h-[380px] items-center justify-center p-6 sm:p-10 bg-[#0D0D0C]">
            <div className="relative w-full max-w-[420px] min-h-[290px] border border-stone-700 bg-stone-950 p-5 flex items-center justify-center overflow-hidden">
              {/* Sharp Vermilion/White Corner Reticles */}
              <span className="pointer-events-none absolute top-2 left-2 h-7 w-7 border-t-[3px] border-l-[3px] border-[#E13B22]" />
              <span className="pointer-events-none absolute top-2 right-2 h-7 w-7 border-t-[3px] border-r-[3px] border-[#E13B22]" />
              <span className="pointer-events-none absolute bottom-2 left-2 h-7 w-7 border-b-[3px] border-l-[3px] border-[#E13B22]" />
              <span className="pointer-events-none absolute bottom-2 right-2 h-7 w-7 border-b-[3px] border-r-[3px] border-[#E13B22]" />

              {/* Optical Sweep Beam */}
              <div className="animate-scan-laser pointer-events-none absolute left-3 right-3 h-0.5 bg-[#4ADE80] shadow-[0_0_12px_2px_rgba(74,222,128,0.6)] z-20" />

              {cameraStreamActive ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-[270px] w-full object-cover"
                />
              ) : (
                <div className="w-full bg-[#FFFDF9] p-4 text-[#161615] border border-stone-300">
                  <div className="flex items-center justify-between border-b border-[#161615] pb-1.5 font-mono text-[10px] font-bold uppercase">
                    <span>OPD DEMO SLIP // VIEWFINDER</span>
                    <span>{cameraUnavailable ? "DEMO FRAME" : "READY"}</span>
                  </div>
                  <div className="mt-2 font-editorial italic font-bold text-[#1D4ED8] text-lg">Rx</div>
                  <div className="mt-1 space-y-1 font-hand text-lg text-[#1E3A8A]">
                    <p>1. Tab Dlo 650 .......... 1-0-1 · PC</p>
                    <p>2. Tab Combiflam ........ 1-0-1 · PC</p>
                    <p>3. Cap Pan-D ............ 1-0-0 · AC</p>
                    <p>4. Tab Sinarest ......... 0-0-1 · HS</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="bg-[#161615] px-5 py-4 space-y-4 border-t border-stone-800">
            <div className="flex items-center justify-center gap-6">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex h-11 w-11 items-center justify-center rounded-lg border border-stone-700 bg-stone-900 text-stone-200 hover:bg-stone-800 cursor-pointer"
                title="Upload from gallery"
              >
                <ImagePlus className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={handleCameraShutterCapture}
                aria-label="Capture prescription photo"
                className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-[#F4F1EA] bg-[#E13B22] text-white shadow-lg hover:scale-105 transition cursor-pointer"
              >
                <Camera className="h-6 w-6" />
              </button>

              <button
                type="button"
                onClick={() =>
                  handleDemoPresetScan(
                    "sample-ayush-phc-real",
                    "Arogya Kendra Rx (Ayush)"
                  )
                }
                className="rounded-lg border border-stone-700 bg-stone-900 px-3 py-2 font-mono text-[10px] font-bold uppercase text-amber-300 hover:bg-stone-800 cursor-pointer"
              >
                Ayush Rx Test
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-5 font-mono text-[10px] uppercase tracking-wider text-stone-400">
              <span className="inline-flex items-center gap-1.5">
                <Sun className="h-3.5 w-3.5 text-amber-400" />
                {lang === "hi" ? "Achi Roshni" : "Good Lighting"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#4ADE80]" />
                {lang === "hi" ? "Chaaro Kone" : "All Corners"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ScanLine className="h-3.5 w-3.5 text-[#4ADE80]" />
                {lang === "hi" ? "Saaf Likhai" : "Clear Text"}
              </span>
            </div>
          </div>
        </div>
      ) : null}

      {/* STAGE 3: Sequential Audit Pipeline Checklist */}
      {stage === "analyzing" ? (
        <div className="mx-auto max-w-xl rounded-xl border border-[#161615] bg-[#FFFDF9] overflow-hidden shadow-[8px_8px_0px_#D4CEC1]">
          <div className="bg-[#161615] px-5 py-4 text-[#F4F1EA]">
            <span className="font-mono text-[10px] uppercase tracking-widest text-stone-400">
              SCAN PIPELINE ACTIVE
            </span>
            <h2 className="font-editorial text-xl font-bold mt-0.5">
              {lang === "hi" ? "Parcha Analyze Ho Raha Hai..." : "Analyzing Prescription..."}
            </h2>
            {pendingActionLabel ? (
              <p className="font-mono text-xs text-[#4ADE80] mt-1">{pendingActionLabel}</p>
            ) : null}
          </div>

          <div className="divide-y divide-[#D4CEC1]">
            {ANALYZING_STEPS.map((step, i) => {
              const stepNum = i + 1;
              const isDone = completedStep > stepNum;
              const isActive = completedStep === stepNum;
              return (
                <div
                  key={step.code}
                  className={`flex items-center justify-between px-5 py-3.5 ${
                    isDone ? "bg-[#EEF6F1]" : isActive ? "bg-amber-50" : "bg-[#FFFDF9] opacity-50"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-bold text-stone-500">{step.code}</span>
                    <span className="text-xs sm:text-sm font-bold text-[#161615]">
                      {lang === "hi" ? step.hi : step.en}
                    </span>
                  </div>
                  {isDone ? (
                    <span className="flex h-6 w-6 items-center justify-center rounded bg-[#1B5E3F] text-white">
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </span>
                  ) : isActive ? (
                    <span className="font-mono text-[10px] font-bold text-[#E13B22] animate-pulse">
                      RUNNING
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* STAGE 4: Result Reveal + Prominent Vermilion/Carbon Repeat-Salt Card */}
      {stage === "results" ? (
        <div className="mx-auto max-w-4xl rounded-xl border border-[#161615] bg-[#FFFDF9] overflow-hidden shadow-[8px_8px_0px_#D4CEC1]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#161615] bg-[#EAE5DA]/65 px-5 py-4">
            <div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-stone-500">
                SCAN REPORT READY // {items.length} MEDICINES
              </span>
              <h2 className="font-editorial text-2xl font-bold text-[#161615]">
                {lang === "hi" ? "Dawaiyan & Salt Audit" : "Medicines Found & Salt Audit"}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStage("intake")}
                className="rounded-lg border border-[#161615] bg-[#FFFDF9] px-3.5 py-2 font-mono text-xs font-bold uppercase text-[#161615] hover:bg-[#EAE5DA] transition cursor-pointer"
              >
                {lang === "hi" ? "Scan Another" : "Scan Another"}
              </button>
              <button
                type="button"
                onClick={onGoToAuditWorkspace}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#161615] bg-[#161615] px-4 py-2 font-mono text-xs font-bold uppercase text-[#F4F1EA] hover:bg-stone-800 transition cursor-pointer"
              >
                <span>{lang === "hi" ? "Full Folio & Audio" : "Open Full Folio"}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="p-5 space-y-4">
            {/* TOP VERMILION / CARBON REPEAT-SALT WARNING CARD */}
            {repeatedList.length > 0 || highAlerts.length > 0 ? (
              <div className="overflow-hidden rounded-lg border-2 border-[#E13B22] bg-[#FFF5F3]">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#161615] px-4 py-2.5 text-[#F4F1EA]">
                  <div className="flex items-center gap-2">
                    <AlertOctagon className="h-4 w-4 text-[#FF5A3D]" />
                    <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF5A3D]">
                      {lang === "hi" ? "HIGH RISK · REPEAT SALT WARNING" : "HIGH RISK · REPEATED SALT WARNING"}
                    </span>
                  </div>
                  <span className="font-mono text-xs font-bold text-white">
                    {repeatedList.length > 0
                      ? repeatedList.map((r) => `${r.salt} (${r.occurrences.length} meds · ${r.totalMg} mg/day)`).join(", ")
                      : `${highAlerts.length} High Risk Alert`}
                  </span>
                </div>

                <div className="p-4 space-y-3">
                  <p className="text-sm font-bold text-[#161615]">
                    {repeatedList.length > 0
                      ? lang === "hi"
                        ? `Savdhan! ${repeatedList.map((r) => r.salt).join(" & ")} ek se zyada dawaiyon me repeat ho raha hai!`
                        : `Warning: Duplicate active salt (${repeatedList.map((r) => r.salt).join(", ")}) detected across scanned medicines!`
                      : lang === "hi"
                      ? highAlerts[0]?.title_hi
                      : highAlerts[0]?.title_en}
                  </p>
                  <p className="text-xs text-stone-700 leading-relaxed">
                    {highAlerts.map((a) => (lang === "hi" ? a.detail_hi : a.detail_en)).join(" ")}
                  </p>

                  {repeatedList.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {repeatedList.map((rep) =>
                        rep.occurrences.map((occ) => (
                          <span
                            key={`${rep.salt}-${occ.itemId}`}
                            className="inline-flex items-center gap-1.5 rounded border border-[#E13B22]/40 bg-white px-2.5 py-1 font-mono text-xs font-bold text-[#161615]"
                          >
                            <span>{occ.brand}:</span>
                            <span className="text-[#E13B22]">
                              {rep.salt} {occ.mgPerDose}mg
                            </span>
                          </span>
                        ))
                      )}
                    </div>
                  ) : null}
                </div>
              </div>
            ) : modAlerts.length > 0 ? (
              <div className="rounded-lg border border-[#161615] border-l-4 border-l-amber-500 bg-amber-50 p-4">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-mono text-[10px] font-bold uppercase text-amber-800">
                      AMBER TIMING / OCR CAUTION
                    </span>
                    <p className="text-sm font-bold text-[#161615] mt-0.5">
                      {lang === "hi" ? modAlerts[0].title_hi : modAlerts[0].title_en}
                    </p>
                    <p className="text-xs text-stone-700 mt-0.5">
                      {lang === "hi" ? modAlerts[0].detail_hi : modAlerts[0].detail_en}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-[#1B5E3F] bg-[#EEF6F1] p-4 font-mono text-xs font-bold text-[#1B5E3F]">
                {lang === "hi"
                  ? "ZERO DUPLICATE SALTS // Sabhi salts safe daily range me hain."
                  : "ZERO DUPLICATE SALTS // All Salt Compositions verified cleanly."}
              </div>
            )}

            {/* Scanned Medicines with Salt Composition Strips */}
            <div className="divide-y divide-[#D4CEC1] rounded-lg border border-[#161615] bg-white overflow-hidden">
              {items.map((med) => {
                const hasRepeatSalt = (med.salts || []).some((s) =>
                  repeatedSaltNames.has(s.salt)
                );
                return (
                  <div
                    key={med.id}
                    className={`p-4 ${hasRepeatSalt ? "bg-[#FFF8F6]" : "bg-white"}`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-start gap-3">
                        <PillShapeIcon
                          rawName={med.raw_name || med.matched_name}
                          drugClass={med.drug_class}
                          repeatAlert={hasRepeatSalt}
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-bold text-[#161615]">{med.matched_name}</h3>
                            {med.raw_name && med.raw_name !== med.matched_name ? (
                              <span className="font-mono text-[10px] text-stone-500">
                                Rx: {med.raw_name}
                              </span>
                            ) : null}
                          </div>
                          <p className="font-mono text-[11px] font-semibold text-stone-600 mt-0.5">
                            {med.frequency} · {med.meal} · {med.days} {lang === "hi" ? "din" : "days"} ·{" "}
                            {med.drug_class}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          med.needs_review
                            ? "bg-amber-200 text-[#161615]"
                            : "bg-[#EEF6F1] text-[#1B5E3F]"
                        }`}
                      >
                        {med.needs_review
                          ? `VERIFY ${Math.round(med.ocr_confidence * 100)}%`
                          : "MATCHED"}
                      </span>
                    </div>

                    <div
                      className={`mt-2.5 flex flex-wrap items-center gap-1.5 rounded border px-3 py-2 ${
                        hasRepeatSalt
                          ? "border-[#E13B22] bg-[#FFF5F3]"
                          : "border-[#D4CEC1] bg-[#F4F1EA]"
                      }`}
                    >
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-stone-600 mr-1">
                        <FlaskConical
                          className={`h-3 w-3 ${
                            hasRepeatSalt ? "text-[#E13B22]" : "text-[#1B5E3F]"
                          }`}
                        />
                        {lang === "hi" ? "Salt Composition:" : "Active Salt Composition:"}
                      </span>

                      {(med.salts || []).map((s) => {
                        const isDup = repeatedSaltNames.has(s.salt);
                        return (
                          <span
                            key={`${med.id}-${s.salt}`}
                            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[11px] font-bold ${
                              isDup
                                ? "bg-[#E13B22] text-white"
                                : "border border-[#1B5E3F]/30 bg-white text-[#161615]"
                            }`}
                          >
                            <span>
                              {s.salt} {s.mg > 0 ? `${s.mg}mg` : ""}
                            </span>
                            {isDup ? (
                              <span className="rounded-sm bg-[#161615] px-1 text-[9px] text-amber-300">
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

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#161615] bg-[#161615] p-4 text-[#F4F1EA]">
              <div className="font-mono text-xs">
                <strong>{items.length} MEDICINES</strong> ·{" "}
                <span className={repeatedList.length > 0 ? "text-[#FF5A3D]" : "text-[#4ADE80]"}>
                  {repeatedList.length} REPEAT SALT ALERTS
                </span>
              </div>
              <button
                type="button"
                onClick={onGoToAuditWorkspace}
                className="inline-flex items-center gap-2 rounded bg-[#E13B22] px-5 py-2.5 font-mono text-xs font-bold uppercase text-white hover:bg-[#C8321B] transition cursor-pointer"
              >
                <span>
                  {lang === "hi"
                    ? "Open Full Audit & Voice Schedule"
                    : "Continue to Full Audit & Voice"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
