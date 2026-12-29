# AushadhiScan — Offline-First Prescription Safety & Vernacular Pill Planner

**AushadhiScan** helps Indian patients and family caregivers audit prescriptions for **hidden duplicate active salts** (e.g., *Dolo 650* + *Combiflam* + *Sinarest* stacking Paracetamol above safe limits), verify blurry handwritten OCR lines side-by-side, and listen to a daily meal-anchored pill schedule in **English or Hindi/Hinglish**.

---

## Key Features

- **Split-Screen Prescription Audit:** Inspect uploaded prescription photos (with zoom, rotation, and high-contrast ink filter) or 3 built-in OPD scenarios side-by-side against extracted medicines.
- **Deterministic Active-Salt Safety Engine (SQLite + Python):**
  - Maps 31+ common Indian medicine brands to exact active salts and daily mg loads.
  - Flags **Duplicate Active Salts**, **Cumulative Daily Dose Overloads** (e.g., Paracetamol > 2000 mg warning), **Drug Interactions** (Diclofenac + Aspirin bleeding risk, Ciprofloxacin + Calcium chelation gap), and **Low-OCR Handwriting Confidence** (`< 75%` amber review queue).
- **Human-in-the-Loop Verification:** Edit medicine names, frequency (`1-0-1`, `1-1-1`, `SOS`), or meal timing (`AC`, `PC`, `HS`) and click **Recheck Safety** to recompute alerts instantaneously.
- **Vernacular Voice Pill Timeline & Caregiver Print:** Breakfast / Lunch / Night / SOS buckets with `48x48dp` large checkboxes, browser Web Speech API audio playback (`en-IN` / `hi-IN`), and clean A4 print layout.
- **Offline-First PWA Architecture:** Service worker caching + device `IndexedDB` saved prescription cabinet + standalone JS safety engine mirror so the app continues auditing even offline or when deployed standalone on Vercel.

---

## Architecture

```
aushadhiscan/
├── backend/
│   ├── drug_db.py          # SQLite schema & 31 seeded Indian medicines + interaction rules
│   ├── safety_engine.py    # Levenshtein fuzzy matcher, daily mg calculator & bilingual scripts
│   ├── ocr_extractor.py    # Optional Gemini Vision OCR extractor + offline demo scenarios
│   ├── main.py             # FastAPI REST endpoints (/api/samples, /api/analyze-prescription, /api/recheck-safety)
│   └── requirements.txt
├── frontend/
│   ├── app/                # Next.js 16 App Router (Warm Clinical Clarity theme)
│   ├── components/         # PrescriptionViewer, SafetyReviewPanel, PillTimeline
│   ├── lib/                # IndexedDB cabinet & client-side offline safety mirror
│   └── public/             # PWA manifest.json, icon.svg, Service Worker (sw.js)
└── start.ps1               # Windows launcher for FastAPI + Next.js
```

---

## Local Setup & Run

### 1. Quick Launch (Windows PowerShell)
```powershell
.\start.ps1
```

### 2. Manual Run
**Backend (FastAPI on port 8000):**
```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
```
*(Optional: set `$env:GEMINI_API_KEY="your-key"` before starting to enable Gemini Vision OCR on uploaded photos.)*

**Frontend (Next.js PWA on port 3000):**
```powershell
cd frontend
npm run dev
```

---

> **Disclaimer:** AushadhiScan is an informational safety aid only and does not replace professional medical advice. Always confirm unclear handwriting and dosage changes with a qualified doctor or licensed pharmacist.
