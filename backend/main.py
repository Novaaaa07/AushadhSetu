import json
from typing import List, Optional
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from drug_db import fetch_all_medicines, get_connection, init_db
from ocr_extractor import (
    SAMPLE_PRESCRIPTIONS,
    build_uploaded_fallback_items,
    extract_with_gemini,
)
from safety_engine import analyze_prescription

init_db()

app = FastAPI(
    title="AushadhiScan Clinical Safety API",
    description="Prescription OCR extraction, deterministic active-salt safety verification, and bilingual schedule builder.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class MedicineInput(BaseModel):
    id: Optional[str] = None
    raw_name: str
    strength: Optional[str] = ""
    frequency: str = "1-0-1"
    meal: Optional[str] = ""
    days: int = 5
    ocr_confidence: float = 1.0
    bbox_hint: Optional[dict] = None


class RecheckRequest(BaseModel):
    patient_label: str = "Walk-in Patient"
    items: List[MedicineInput]
    save_history: bool = False


def save_scan_record(patient_label: str, source_mode: str, analysis: dict):
    conn = get_connection()
    conn.execute(
        "INSERT INTO scan_history (patient_label, source_mode, extracted_json, safety_json) VALUES (?, ?, ?, ?)",
        (
            patient_label,
            source_mode,
            json.dumps(analysis["items"]),
            json.dumps({"alerts": analysis["alerts"], "summary": analysis["summary"]}),
        ),
    )
    conn.commit()
    conn.close()


@app.get("/api/health")
def health():
    meds = fetch_all_medicines()
    return {"status": "ok", "medicines_indexed": len(meds)}


@app.get("/api/medicines")
def list_medicines():
    return {"medicines": fetch_all_medicines()}


@app.get("/api/samples")
def list_samples():
    return {"samples": SAMPLE_PRESCRIPTIONS}


@app.get("/api/samples/{sample_id}")
def analyze_sample(sample_id: str):
    match = next((s for s in SAMPLE_PRESCRIPTIONS if s["id"] == sample_id), None)
    if not match:
        raise HTTPException(status_code=404, detail="Sample prescription not found")
    analysis = analyze_prescription(match["items"])
    return {
        "mode": "sample_demo",
        "prescription": {
            "id": match["id"],
            "title": match["title"],
            "patient": match["patient"],
            "clinic": match["clinic"],
            "date": match["date"],
            "notes": match["notes"],
        },
        **analysis,
    }


@app.post("/api/analyze-prescription")
async def analyze_upload(
    file: UploadFile = File(...),
    patient_label: str = Form("Uploaded Prescription"),
):
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")

    extracted, mode = extract_with_gemini(content, file.content_type or "image/jpeg")
    if extracted is None:
        extracted, fallback_mode = build_uploaded_fallback_items(file.filename or "prescription.jpg")
        mode = f"{fallback_mode}; reason={mode}"

    analysis = analyze_prescription(extracted)
    save_scan_record(patient_label, mode, analysis)
    return {
        "mode": mode,
        "prescription": {
            "title": file.filename or "Uploaded Prescription",
            "patient": patient_label,
            "clinic": "Uploaded Image Capture",
            "date": "Today",
        },
        **analysis,
    }


@app.post("/api/recheck-safety")
def recheck_safety(payload: RecheckRequest):
    raw_items = [item.model_dump() for item in payload.items]
    analysis = analyze_prescription(raw_items)
    if payload.save_history:
        save_scan_record(payload.patient_label, "manual_verify", analysis)
    return {"mode": "verified_live", **analysis}


@app.get("/api/history")
def get_history():
    conn = get_connection()
    rows = conn.execute(
        "SELECT id, patient_label, source_mode, safety_json, created_at FROM scan_history ORDER BY id DESC LIMIT 10"
    ).fetchall()
    conn.close()
    return {
        "history": [
            {
                "id": r["id"],
                "patient_label": r["patient_label"],
                "source_mode": r["source_mode"],
                "safety": json.loads(r["safety_json"]),
                "created_at": r["created_at"],
            }
            for r in rows
        ]
    }
