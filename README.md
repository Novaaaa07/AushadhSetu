# AushadhSetu — Smart Prescription Safety, Salt Audit & Vernacular Pill App

**AushadhSetu** ("Medication Bridge") helps patients and caregivers scan handwritten prescriptions, highlight every **Active Salt Composition**, flag **duplicate/repeating active salts** (e.g., *PCM 500* + *Aceclo + Para* or *Dolo 650* + *Combiflam*), and search **176+ Indian essential medicines + OpenFDA live drug labels** in **English, हिन्दी (Devanagari), and Hinglish**.

---

## Core Features

- **Firebase Auth + 3-Language Onboarding:** Google Account popup (`signInWithPopup`) + Mobile Number OTP login (`RecaptchaVerifier`), followed by first-time language selection (`English` / `हिन्दी` / `Hinglish`), changeable afterward inside **Settings**.
- **Figma Mobile-First App UI:** Sticky top header (`Scan / Upload` + `Login / Profile Settings` always pinned on scroll), floating center-FAB bottom app nav, and `Photo` vs `Lines` inspection toggle (`Zoom`, `Rotate`, `Contrast`).
- **Deterministic Active-Salt Engine (SQLite + FastAPI):**
  - 176 seeded Indian NLEM & pharmacy medicines + 8 clinical drug-drug interaction rules (*NSAID + Aspirin*, *Calcium + Iron (IFA)* absorption gap, *Calcium + Ciprofloxacin*, *Nitrate + Sildenafil*).
  - Prominence Red/Amber Repeat-Salt alert card at top + per-medicine `Salt Composition` badges highlighting duplicate salts.
- **Open-Source Medicine Encyclopedia:** Search any drug to view **Salt Composition**, **How it Works (Mechanism)**, and **Common Uses** in all 3 languages, with automatic live **OpenFDA API** fallback.
- **Offline-First PWA & Bilingual Voice:** Web Speech API audio (`en-IN` / `hi-IN`), caregiver checklist, `IndexedDB` vault, and A4 print layout.

---

## Architecture

```
aushadhiscan/ (AushadhSetu workspace)
├── backend/
│   ├── drug_db.py          # SQLite (aushadhsetu.db) · 176 medicines, interactions & auth tables
│   ├── med_catalog.json    # Shared 176 open-source Indian essential medicine dataset
│   ├── safety_engine.py    # Levenshtein fuzzy matching, daily mg load & trilingual output
│   ├── ocr_extractor.py    # Optional Gemini Vision OCR + real & clinical sample cases
│   └── main.py             # FastAPI API (/api/medicines/lookup + OpenFDA, /api/auth/*, /api/recheck-safety)
├── frontend/
│   ├── app/                # Next.js 16 App Router (Figma Remio Cobalt/Ice theme)
│   ├── components/         # AuthGate, SmartScanStudio, SafetyReviewPanel, SaltCatalogView, PillTimeline
│   ├── lib/                # firebaseClient, i18n (3 languages), offlineDb (IndexedDB), medCatalog100.json
│   └── public/             # manifest.json, sw.js, icon.svg, samples/ayush-prescription.jpg
└── start.ps1               # Windows launcher (FastAPI port 8000 + Next.js port 3000)
```

---

## Quick Run (Windows PowerShell)

```powershell
.\start.ps1
```

- **Frontend App:** `http://localhost:3000` (configure optional Firebase keys in `frontend/.env.local` using `frontend/.env.local.example`)
- **Backend Docs:** `http://127.0.0.1:8000/docs`

> **Disclaimer:** AushadhSetu is an informational safety aid only. Always verify unclear handwriting and dosage changes with a qualified doctor or licensed pharmacist.
