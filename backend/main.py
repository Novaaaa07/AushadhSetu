import json
import urllib.error
import urllib.parse
import urllib.request
from typing import List, Optional
from fastapi import FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from drug_db import (
    clear_user_search_history,
    fetch_all_medicines,
    fetch_user_history,
    get_connection,
    init_db,
    normalize_user_key,
    record_search_history,
    search_medicines_db,
    send_demo_otp,
    update_user_language,
    upsert_google_user,
    verify_demo_otp,
)
from ocr_extractor import (
    SAMPLE_PRESCRIPTIONS,
    build_uploaded_fallback_items,
    extract_with_gemini,
)
from safety_engine import analyze_prescription

init_db()

app = FastAPI(
    title="AushadhSetu Clinical Safety & Drug Info API",
    description="Open-source medicine encyclopedia (176+ meds + OpenFDA), Rx safety auditor, and mobile auth API.",
    version="2.0.0",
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
    user_key: str = "guest"
    items: List[MedicineInput]
    save_history: bool = False


class SearchHistoryRequest(BaseModel):
    user_key: str = "guest"
    query_text: str
    matched_brand: str = ""
    source_mode: str = "catalog"


class SendOtpRequest(BaseModel):
    phone: str


class VerifyOtpRequest(BaseModel):
    phone: str
    otp: str
    name: str = ""


class GoogleLoginRequest(BaseModel):
    email: str
    name: str = ""


class UpdateLanguageRequest(BaseModel):
    user_id: int
    language: str


def save_scan_record(patient_label: str, source_mode: str, analysis: dict, user_key: str = "guest"):
    conn = get_connection()
    conn.execute(
        "INSERT INTO scan_history (user_key, patient_label, source_mode, extracted_json, safety_json) VALUES (?, ?, ?, ?, ?)",
        (
            normalize_user_key(user_key),
            patient_label,
            source_mode,
            json.dumps(analysis["items"]),
            json.dumps({"alerts": analysis["alerts"], "summary": analysis["summary"]}),
        ),
    )
    conn.commit()
    conn.close()


def _query_openfda_fallback(query: str):
    """Fetch open-source public drug monograph from OpenFDA when absent locally."""
    term = urllib.parse.quote(query.strip())
    url = f"https://api.fda.gov/drug/label.json?search=openfda.generic_name:{term}+openfda.brand_name:{term}&limit=3"
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "AushadhSetu/2.0"})
        with urllib.request.urlopen(req, timeout=6) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        out = []
        for idx, rec in enumerate(data.get("results", [])):
            ofda = rec.get("openfda", {})
            brand = (ofda.get("brand_name") or [query.title()])[0]
            generics = ofda.get("generic_name") or []
            pharm = (ofda.get("pharm_class_epc") or ["OpenFDA Drug Label"])[0]
            ind = " ".join(rec.get("indications_and_usage", [""])[:1])[:360]
            mech = " ".join(
                (rec.get("mechanism_of_action") or rec.get("clinical_pharmacology") or [""])[:1]
            )[:360]
            out.append(
                {
                    "id": f"fda-{idx}",
                    "brand_name": brand.title(),
                    "aliases": [g.lower() for g in generics],
                    "salts": [{"salt": g.title(), "mg": 0} for g in generics[:3]],
                    "drug_class": pharm,
                    "default_meal": "PC",
                    "working_en": mech or "Clinical pharmacology monograph fetched via OpenFDA Drug Label API.",
                    "working_hi": mech or "OpenFDA से प्राप्त सक्रिय कार्यप्रणाली जानकारी।",
                    "working_hinglish": mech or "OpenFDA public drug database se prapt mechanism of action.",
                    "uses_en": ind or "Consult physician or pharmacist for dosage indications.",
                    "uses_hi": ind or "कृपया उपयोग के लिए डॉक्टर/फार्मासिस्ट से पुष्टि करें।",
                    "uses_hinglish": ind or "Doctor ya pharmacist se dose aur use confirm karein.",
                    "source": "openfda_live",
                }
            )
        return out
    except (urllib.error.URLError, json.JSONDecodeError, TimeoutError):
        return []


@app.get("/")
def root_info():
    return {
        "app": "AushadhSetu Clinical Safety & Drug Info API",
        "status": "ok",
        "docs": "/docs",
        "health": "/api/health",
    }


@app.get("/api/health")
def health():
    meds = fetch_all_medicines()
    return {"status": "ok", "medicines_indexed": len(meds)}


@app.get("/api/medicines")
def list_medicines():
    return {"medicines": fetch_all_medicines()}


@app.get("/api/medicines/lookup")
def lookup_medicine(q: str = Query(..., min_length=1)):
    local_hits = search_medicines_db(q)
    if local_hits:
        return {"source": "local_catalog", "results": local_hits}
    openfda_hits = _query_openfda_fallback(q)
    return {
        "source": "openfda_live" if openfda_hits else "not_found",
        "results": openfda_hits,
    }


@app.post("/api/auth/send-otp")
def auth_send_otp(payload: SendOtpRequest):
    digits = "".join(ch for ch in payload.phone if ch.isdigit())
    if len(digits) < 10:
        raise HTTPException(status_code=400, detail="Enter a valid 10-digit mobile number")
    clean, code = send_demo_otp(digits)
    return {"ok": True, "phone": clean, "demo_otp": code}


@app.post("/api/auth/verify-otp")
def auth_verify_otp(payload: VerifyOtpRequest):
    user = verify_demo_otp(payload.phone, payload.otp, payload.name)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid OTP code")
    return {"user": user}


@app.post("/api/auth/google")
def auth_google(payload: GoogleLoginRequest):
    if "@" not in payload.email:
        raise HTTPException(status_code=400, detail="Valid Gmail / email address required")
    user = upsert_google_user(payload.email, payload.name)
    return {"user": user}


@app.patch("/api/auth/language")
def auth_update_language(payload: UpdateLanguageRequest):
    if payload.language not in {"en", "hi", "hinglish"}:
        raise HTTPException(status_code=400, detail="Language must be en, hi, or hinglish")
    user = update_user_language(payload.user_id, payload.language)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return {"user": user}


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
            "image_url": match.get("image_url"),
            "notes": match["notes"],
        },
        **analysis,
    }


@app.post("/api/analyze-prescription")
async def analyze_upload(
    file: UploadFile = File(...),
    patient_label: str = Form("Uploaded Prescription"),
    user_key: str = Form("guest"),
):
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")

    extracted, mode = extract_with_gemini(content, file.content_type or "image/jpeg")
    if extracted is None:
        extracted, fallback_mode = build_uploaded_fallback_items(file.filename or "prescription.jpg")
        mode = f"{fallback_mode}; reason={mode}"

    analysis = analyze_prescription(extracted)
    save_scan_record(patient_label, mode, analysis, user_key=user_key)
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
        save_scan_record(payload.patient_label, "manual_verify", analysis, user_key=payload.user_key)
    return {"mode": "verified_live", **analysis}


@app.get("/api/history")
def get_history(user_key: str = Query("guest")):
    data = fetch_user_history(user_key)
    return {"history": data["scans"], "scans": data["scans"], "searches": data["searches"]}


@app.post("/api/search-history")
def add_search_history(payload: SearchHistoryRequest):
    searches = record_search_history(
        payload.user_key, payload.query_text, payload.matched_brand, payload.source_mode
    )
    return {"searches": searches}


@app.delete("/api/search-history")
def delete_search_history(user_key: str = Query("guest")):
    clear_user_search_history(user_key)
    return {"ok": True, "searches": []}
