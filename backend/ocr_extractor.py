import base64
import json
import os
import urllib.error
import urllib.request

# Realistic sample prescriptions showcasing duplicate-salt detection, fuzzy OCR review, and interaction safety
SAMPLE_PRESCRIPTIONS = [
    {
        "id": "sample-fever-overlap",
        "title": "Fever & Body Ache Rx (Duplicate Salt Trap)",
        "patient": "Ramesh Kumar (Age 54)",
        "clinic": "Jhunsi Community Health Clinic, Prayagraj",
        "date": "2026-12-28",
        "notes": "Viral fever + severe knee pain",
        "items": [
            {
                "id": "s1-1",
                "raw_name": "Tab Dlo 650",
                "strength": "650 mg",
                "frequency": "1-0-1",
                "meal": "PC",
                "days": 5,
                "ocr_confidence": 0.69,
                "bbox_hint": {"top": 34, "left": 8, "width": 78, "height": 11},
            },
            {
                "id": "s1-2",
                "raw_name": "Tab Combiflam",
                "strength": "400mg + 325mg",
                "frequency": "1-0-1",
                "meal": "PC",
                "days": 3,
                "ocr_confidence": 0.94,
                "bbox_hint": {"top": 49, "left": 8, "width": 80, "height": 11},
            },
            {
                "id": "s1-3",
                "raw_name": "Cap Pan-D",
                "strength": "40mg / 30mg",
                "frequency": "1-0-0",
                "meal": "AC",
                "days": 5,
                "ocr_confidence": 0.96,
                "bbox_hint": {"top": 64, "left": 8, "width": 72, "height": 11},
            },
            {
                "id": "s1-4",
                "raw_name": "Tab Sinarest",
                "strength": "Combo",
                "frequency": "0-0-1",
                "meal": "HS",
                "days": 3,
                "ocr_confidence": 0.88,
                "bbox_hint": {"top": 79, "left": 8, "width": 74, "height": 11},
            },
        ],
    },
    {
        "id": "sample-cardiac-nsaid",
        "title": "Senior Care Rx (NSAID + Blood Thinner Alert)",
        "patient": "Kamla Devi (Age 63)",
        "clinic": "Lucknow Care OPD",
        "date": "2026-12-27",
        "notes": "Hypertension + joint pain follow-up",
        "items": [
            {
                "id": "s2-1",
                "raw_name": "Tab Ecosprin 75",
                "strength": "75 mg",
                "frequency": "1-0-0",
                "meal": "PC",
                "days": 30,
                "ocr_confidence": 0.95,
                "bbox_hint": {"top": 34, "left": 8, "width": 78, "height": 11},
            },
            {
                "id": "s2-2",
                "raw_name": "Tab Voveran SR 100",
                "strength": "100 mg",
                "frequency": "1-0-1",
                "meal": "PC",
                "days": 5,
                "ocr_confidence": 0.71,
                "bbox_hint": {"top": 49, "left": 8, "width": 82, "height": 11},
            },
            {
                "id": "s2-3",
                "raw_name": "Tab Telma 40",
                "strength": "40 mg",
                "frequency": "1-0-0",
                "meal": "OD",
                "days": 30,
                "ocr_confidence": 0.97,
                "bbox_hint": {"top": 64, "left": 8, "width": 70, "height": 11},
            },
            {
                "id": "s2-4",
                "raw_name": "Tab Glycomet 500",
                "strength": "500 mg",
                "frequency": "1-0-1",
                "meal": "PC",
                "days": 30,
                "ocr_confidence": 0.92,
                "bbox_hint": {"top": 79, "left": 8, "width": 76, "height": 11},
            },
        ],
    },
    {
        "id": "sample-infection-gap",
        "title": "Throat Infection Rx (Antibiotic + Calcium Timing)",
        "patient": "Aman Verma (Age 26)",
        "clinic": "Gomti Nagar Clinic, Lucknow",
        "date": "2026-12-26",
        "notes": "Acute sore throat & acidity",
        "items": [
            {
                "id": "s3-1",
                "raw_name": "Tab Ciplox 500",
                "strength": "500 mg",
                "frequency": "1-0-1",
                "meal": "PC",
                "days": 5,
                "ocr_confidence": 0.93,
                "bbox_hint": {"top": 34, "left": 8, "width": 76, "height": 11},
            },
            {
                "id": "s3-2",
                "raw_name": "Tab Shelcal 500",
                "strength": "500 mg",
                "frequency": "0-1-0",
                "meal": "PC",
                "days": 15,
                "ocr_confidence": 0.91,
                "bbox_hint": {"top": 49, "left": 8, "width": 74, "height": 11},
            },
            {
                "id": "s3-3",
                "raw_name": "Tab Montair LC",
                "strength": "10mg + 5mg",
                "frequency": "0-0-1",
                "meal": "HS",
                "days": 7,
                "ocr_confidence": 0.72,
                "bbox_hint": {"top": 64, "left": 8, "width": 74, "height": 11},
            },
        ],
    },
    {
        "id": "sample-ayush-phc-real",
        "title": "Arogya Kendra Rx (Real Old+New Salt Check)",
        "patient": "Ayush Shukla (Age 21)",
        "clinic": "Star Health DOC Kendra / Arogya Seva Kendra",
        "date": "2026-09-12",
        "image_url": "/samples/ayush-prescription.jpg",
        "notes": "Fever, body pain, loose motion & weakness (2 OP slips combined)",
        "items": [
            {
                "id": "s4-1",
                "raw_name": "Tab PCM 500",
                "strength": "500 mg",
                "frequency": "1-1-1",
                "meal": "PC",
                "days": 5,
                "ocr_confidence": 0.93,
            },
            {
                "id": "s4-2",
                "raw_name": "Tab Aceclo + Para",
                "strength": "100mg + 325mg",
                "frequency": "1-0-1",
                "meal": "PC",
                "days": 5,
                "ocr_confidence": 0.89,
            },
            {
                "id": "s4-3",
                "raw_name": "Tab Cefixime 200",
                "strength": "200 mg",
                "frequency": "1-0-1",
                "meal": "PC",
                "days": 5,
                "ocr_confidence": 0.71,
            },
            {
                "id": "s4-4",
                "raw_name": "Tab Pan - 40",
                "strength": "40 mg",
                "frequency": "1-0-0",
                "meal": "AC",
                "days": 5,
                "ocr_confidence": 0.94,
            },
            {
                "id": "s4-5",
                "raw_name": "Tab IFA",
                "strength": "100mg + 0.5mg",
                "frequency": "1-0-0",
                "meal": "PC",
                "days": 5,
                "ocr_confidence": 0.90,
            },
            {
                "id": "s4-6",
                "raw_name": "Tab Calcium D3",
                "strength": "500 mg",
                "frequency": "1-0-0",
                "meal": "PC",
                "days": 15,
                "ocr_confidence": 0.88,
            },
            {
                "id": "s4-7",
                "raw_name": "ORS Powder",
                "strength": "Sachet",
                "frequency": "1-0-1",
                "meal": "PC",
                "days": 5,
                "ocr_confidence": 0.92,
            },
        ],
    },
]


def extract_with_gemini(image_bytes: bytes, mime_type: str):
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        return None, "no_api_key"

    prompt = (
        "Extract every medicine line from this handwritten or printed medical prescription image. "
        "Return ONLY valid JSON array of objects with keys: "
        "raw_name (string), strength (string), frequency (e.g. '1-0-1', 'OD', 'BD', 'SOS'), "
        "meal ('AC' for before food, 'PC' for after food, 'HS' for bedtime), "
        "days (integer, default 5), ocr_confidence (float 0.0 to 1.0 reflecting handwriting legibility)."
    )

    payload = {
        "contents": [
            {
                "parts": [
                    {"text": prompt},
                    {
                        "inline_data": {
                            "mime_type": mime_type or "image/jpeg",
                            "data": base64.b64encode(image_bytes).decode("ascii"),
                        }
                    },
                ]
            }
        ],
        "generationConfig": {
            "response_mime_type": "application/json",
            "temperature": 0.1,
        },
    }

    url = (
        "https://generativelanguage.googleapis.com/v1beta/models/"
        f"gemini-2.0-flash:generateContent?key={api_key}"
    )
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=25) as resp:
            raw = json.loads(resp.read().decode("utf-8"))
        text = raw["candidates"][0]["content"]["parts"][0]["text"]
        parsed = json.loads(text)
        if isinstance(parsed, list) and parsed:
            return parsed, "gemini_vision"
        return None, "empty_gemini_response"
    except (urllib.error.URLError, KeyError, IndexError, json.JSONDecodeError) as exc:
        return None, f"gemini_fallback ({exc})"


def build_uploaded_fallback_items(filename: str):
    # Gives a clean editable extraction structure when running completely offline without GEMINI_API_KEY
    base = [
        {
            "id": "up-1",
            "raw_name": "Tab Augmntin 625",
            "strength": "625 mg",
            "frequency": "1-0-1",
            "meal": "PC",
            "days": 5,
            "ocr_confidence": 0.70,
        },
        {
            "id": "up-2",
            "raw_name": "Tab Dolo 650",
            "strength": "650 mg",
            "frequency": "1-0-1",
            "meal": "PC",
            "days": 3,
            "ocr_confidence": 0.94,
        },
        {
            "id": "up-3",
            "raw_name": "Cap Pan-D",
            "strength": "40mg / 30mg",
            "frequency": "1-0-0",
            "meal": "AC",
            "days": 5,
            "ocr_confidence": 0.95,
        },
    ]
    return base, f"offline_review ({filename})"
