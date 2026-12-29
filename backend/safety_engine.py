import re
from collections import defaultdict
from drug_db import SALT_MAX_DAILY_MG, fetch_all_interactions, fetch_all_medicines


def levenshtein(a: str, b: str) -> int:
    if len(a) < len(b):
        return levenshtein(b, a)
    if not b:
        return len(a)
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a):
        curr = [i + 1]
        for j, cb in enumerate(b):
            cost = 0 if ca == cb else 1
            curr.append(min(prev[j + 1] + 1, curr[j] + 1, prev[j] + cost))
        prev = curr
    return prev[-1]


def normalize_med_name(name: str) -> str:
    cleaned = name.lower().strip()
    cleaned = re.sub(r"^(tab\.?|cap\.?|syp\.?|inj\.?|tablet|capsule|syrup)\s+", "", cleaned)
    cleaned = re.sub(r"[^a-z0-9\s]", " ", cleaned)
    return re.sub(r"\s+", " ", cleaned).strip()


def match_medicine_in_catalog(raw_name: str, catalog: list):
    norm = normalize_med_name(raw_name)
    if not norm:
        return None, 0.0

    for med in catalog:
        brand_low = normalize_med_name(med["brand_name"])
        norm_aliases = [normalize_med_name(a) for a in med["aliases"]]
        if norm == brand_low or norm in norm_aliases:
            return med, 1.0

    for med in catalog:
        candidates = [normalize_med_name(med["brand_name"])] + [
            normalize_med_name(a) for a in med["aliases"]
        ]
        for candidate in candidates:
            if len(candidate) >= 4 and (candidate in norm or norm in candidate):
                return med, 0.92

    best_med = None
    best_ratio = 0.0
    for med in catalog:
        candidates = [normalize_med_name(med["brand_name"])] + [
            normalize_med_name(a) for a in med["aliases"]
        ]
        for candidate in candidates:
            max_len = max(len(norm), len(candidate))
            if max_len == 0:
                continue
            dist = levenshtein(norm, candidate)
            ratio = 1.0 - (dist / max_len)
            if ratio > best_ratio:
                best_ratio = ratio
                best_med = med

    if best_ratio >= 0.62:
        return best_med, round(best_ratio, 2)
    return None, 0.0


def decode_schedule(frequency_raw: str, meal_raw: str):
    freq = (frequency_raw or "").upper().strip()
    meal = (meal_raw or "").upper().strip()

    if re.search(r"\b1[\-\s]1[\-\s]1\b", freq) or "TDS" in freq or "TID" in freq:
        slots = ["morning", "afternoon", "night"]
        freq_en = "3 times daily"
        freq_hi = "Din me 3 baar (Subah, Dopahar, Raat)"
        freq_dev = "दिन में 3 बार (सुबह, दोपहर, रात)"
    elif re.search(r"\b1[\-\s]0[\-\s]1\b", freq) or "BD" in freq or "BID" in freq:
        slots = ["morning", "night"]
        freq_en = "Twice daily"
        freq_hi = "Din me 2 baar (Subah aur Raat)"
        freq_dev = "दिन में 2 बार (सुबह और रात)"
    elif re.search(r"\b1[\-\s]1[\-\s]0\b", freq):
        slots = ["morning", "afternoon"]
        freq_en = "Morning & Afternoon"
        freq_hi = "Subah aur Dopahar"
        freq_dev = "सुबह और दोपहर"
    elif re.search(r"\b0[\-\s]0[\-\s]1\b", freq) or "HS" in freq or "BEDTIME" in freq or "NIGHT" in freq:
        slots = ["night"]
        freq_en = "Once at bedtime"
        freq_hi = "Raat ko sone se pehle 1 baar"
        freq_dev = "रात को सोने से पहले 1 बार"
    elif re.search(r"\b1[\-\s]0[\-\s]0\b", freq) or "OD" in freq or "ONCE" in freq:
        slots = ["morning"]
        freq_en = "Once daily (Morning)"
        freq_hi = "Subah din me 1 baar"
        freq_dev = "सुबह दिन में 1 बार"
    elif "SOS" in freq or "PRN" in freq or "NEED" in freq:
        slots = ["sos"]
        freq_en = "As needed (SOS)"
        freq_hi = "Sirf zaroorat padne par (SOS)"
        freq_dev = "केवल जरूरत पड़ने पर (SOS)"
    else:
        slots = ["morning", "night"]
        freq_en = freq or "Twice daily"
        freq_hi = "Doctor ki salah anusaar (Subah / Raat)"
        freq_dev = "डॉक्टर की सलाह अनुसार (सुबह / रात)"

    if "AC" in meal or "BEFORE" in meal or "EMPTY" in meal:
        meal_en = "Before food (Empty stomach)"
        meal_hi = "Khane se 30 min pehle (Khali pet)"
        meal_dev = "खाने से 30 मिनट पहले (खाली पेट)"
    elif "HS" in meal or "SLEEP" in meal:
        meal_en = "At bedtime"
        meal_hi = "Raat ko sone se pehle"
        meal_dev = "रात को सोने से पहले"
    else:
        meal_en = "After food"
        meal_hi = "Khane ke baad lein"
        meal_dev = "खाने के बाद लें"

    return {
        "slots": slots,
        "daily_doses": 1 if slots == ["sos"] else len(slots),
        "freq_en": freq_en,
        "freq_hi": freq_hi,
        "freq_dev": freq_dev,
        "meal_en": meal_en,
        "meal_hi": meal_hi,
        "meal_dev": meal_dev,
    }


def analyze_prescription(items: list):
    catalog = fetch_all_medicines()
    interaction_rules = fetch_all_interactions()

    resolved_items = []
    salt_sources = defaultdict(list)
    class_sources = defaultdict(list)
    present_salts = set()
    alerts = []

    for idx, raw in enumerate(items):
        raw_name = str(raw.get("raw_name", "")).strip()
        strength_hint = str(raw.get("strength", "")).strip()
        freq_raw = str(raw.get("frequency", "1-0-1")).strip()
        meal_raw = str(raw.get("meal", "")).strip()
        days = int(raw.get("days", 5) or 5)
        ocr_conf = float(raw.get("ocr_confidence", 0.9) or 0.9)

        matched, match_score = match_medicine_in_catalog(raw_name, catalog)
        effective_meal = meal_raw or (matched["default_meal"] if matched else "PC")
        sched = decode_schedule(freq_raw, effective_meal)

        salts = matched["salts"] if matched else []
        brand_label = matched["brand_name"] if matched else raw_name
        doses_per_day = sched["daily_doses"]

        for s in salts:
            salt_name = s["salt"]
            mg = s["mg"]
            daily_mg = mg * doses_per_day
            present_salts.add(salt_name)
            salt_sources[salt_name].append(
                {"brand": brand_label, "mg_per_dose": mg, "daily_mg": daily_mg}
            )

        if matched:
            dclass = matched["drug_class"].lower()
            if "sedating antihistamine" in dclass:
                class_sources["sedating_antihistamine"].append(brand_label)
            if "ppi" in dclass:
                class_sources["ppi"].append(brand_label)

        needs_review = ocr_conf < 0.75 or (matched is None)
        if ocr_conf < 0.75:
            alerts.append(
                {
                    "severity": "REVIEW",
                    "code": "LOW_OCR_CONFIDENCE",
                    "title_en": f"Verify Handwriting: '{raw_name}' ({int(ocr_conf * 100)}% confidence)",
                    "title_hi": f"Dawai ka naam verify karein: '{raw_name}' ({int(ocr_conf * 100)}% match)",
                    "title_dev": f"दवाई का नाम जाँचें: '{raw_name}' ({int(ocr_conf * 100)}% मिलान)",
                    "detail_en": (
                        f"Matched to '{brand_label}'. Please inspect the original prescription photo before confirming."
                        if matched
                        else "Unknown medicine name in prescription. Tap to edit the exact name."
                    ),
                    "detail_hi": (
                        f"Ye '{brand_label}' lag rahi hai — parcha dekh kar naam confirm karein."
                        if matched
                        else "Ye dawai database me nahi mili — parcha dekh kar sahi naam likhein."
                    ),
                    "detail_dev": (
                        f"यह '{brand_label}' प्रतीत होती है — कृपया असली पर्चा देखकर पुष्टि करें।"
                        if matched
                        else "यह दवाई डेटाबेस में नहीं मिली — कृपया सही नाम लिखें।"
                    ),
                }
            )

        audio_en = f"{brand_label}. Take {sched['freq_en']}, {sched['meal_en']}."
        audio_hi = f"{brand_label}. {sched['freq_hi']}. {sched['meal_hi']}."
        audio_dev = f"{brand_label}. {sched['freq_dev']}. {sched['meal_dev']}."

        resolved_items.append(
            {
                "id": str(raw.get("id") or f"med-{idx + 1}"),
                "raw_name": raw_name,
                "matched_name": brand_label,
                "catalog_matched": matched is not None,
                "match_score": match_score,
                "ocr_confidence": round(ocr_conf, 2),
                "needs_review": needs_review,
                "strength": strength_hint
                or (
                    " + ".join(f"{s['salt']} {s['mg']}mg" for s in salts if s["mg"] > 0)
                    or (matched["drug_class"] if matched else "Verify strength")
                ),
                "salts": salts,
                "drug_class": matched["drug_class"] if matched else "Unverified",
                "frequency": freq_raw,
                "meal": effective_meal,
                "days": days,
                "schedule": sched,
                "info_en": matched["info_en"] if matched else "Verify usage with doctor or pharmacist.",
                "info_hi": matched["info_hi"] if matched else "Doctor ya pharmacist se confirm karein.",
                "info_dev": (matched["uses_hi"] if matched else "डॉक्टर या फार्मासिस्ट से पुष्टि करें।"),
                "working_en": matched["working_en"] if matched else "",
                "working_hi": matched["working_hi"] if matched else "",
                "working_hinglish": matched["working_hinglish"] if matched else "",
                "uses_en": matched["uses_en"] if matched else "",
                "uses_hi": matched["uses_hi"] if matched else "",
                "uses_hinglish": matched["uses_hinglish"] if matched else "",
                "audio_en": audio_en,
                "audio_hi": audio_hi,
                "audio_dev": audio_dev,
                "bbox_hint": raw.get("bbox_hint"),
            }
        )

    for salt_name, entries in salt_sources.items():
        unique_brands = sorted({e["brand"] for e in entries})
        total_daily_mg = sum(e["daily_mg"] for e in entries)

        if len(entries) >= 2:
            brands_str = " & ".join(unique_brands)
            word_en = "both contain" if len(unique_brands) == 2 else "all contain"
            word_hi = "dono me" if len(unique_brands) == 2 else "sabhi me"
            alerts.append(
                {
                    "severity": "HIGH",
                    "code": "DUPLICATE_SALT",
                    "title_en": f"Duplicate Active Salt Alert: {salt_name} ({total_daily_mg} mg/day)",
                    "title_hi": f"Duplicate Salt Warning: {brands_str} {word_hi} {salt_name} hai!",
                    "title_dev": f"चेतावनी: {brands_str} में {salt_name} दोहराया गया है ({total_daily_mg} mg/दिन)!",
                    "detail_en": (
                        f"{brands_str} {word_en} {salt_name} (combined {total_daily_mg} mg/day). "
                        "Accidental double dosing can risk liver or organ toxicity."
                    ),
                    "detail_hi": (
                        f"{brands_str} {word_hi} {salt_name} mila hua hai (kul {total_daily_mg} mg/day). "
                        "Ek hi salt ki ek se zyada goliyan sath khana khatarnak ho sakta hai."
                    ),
                    "detail_dev": (
                        f"{brands_str} सभी में {salt_name} है (कुल {total_daily_mg} mg/दिन)। "
                        "एक ही सॉल्ट की दो गोलियाँ साथ लेना नुकसानदायक हो सकता है।"
                    ),
                }
            )

        max_limit = SALT_MAX_DAILY_MG.get(salt_name)
        if max_limit and total_daily_mg > max_limit:
            alerts.append(
                {
                    "severity": "HIGH",
                    "code": "MAX_DOSE_EXCEEDED",
                    "title_en": f"High Daily {salt_name} Load: {total_daily_mg} mg/day (Caution > {max_limit} mg)",
                    "title_hi": f"{salt_name} ki rozana matra zyada hai ({total_daily_mg} mg/day)",
                    "title_dev": f"{salt_name} की दैनिक मात्रा अधिक है ({total_daily_mg} mg/दिन)",
                    "detail_en": f"Combined scheduled dose ({total_daily_mg} mg) exceeds conservative adult guideline ({max_limit} mg/day).",
                    "detail_hi": f"Kul matra ({total_daily_mg} mg) surakshit limit ({max_limit} mg/day) se upar ja rahi hai.",
                    "detail_dev": f"कुल मात्रा ({total_daily_mg} mg) सुरक्षित सीमा ({max_limit} mg/दिन) से अधिक है — डॉक्टर से पूछें।",
                }
            )

    devanagari_interactions = {
        ("Ibuprofen", "Aspirin"): (
            "दर्द की दवा (Ibuprofen) और खून पतला करने की दवा (Aspirin) साथ लेने का खतरा",
            "साथ लेने से पेट में ब्लीडिंग का खतरा बढ़ता है और एस्पिरिन का हृदय सुरक्षा असर कम हो सकता है।",
        ),
        ("Diclofenac", "Aspirin"): (
            "डिक्लोफेनाक और एस्पिरिन साथ लेने का खतरा",
            "डिक्लोफेनाक और एस्पिरिन साथ लेने से पेट में अल्सर व किडनी पर दबाव बढ़ सकता है।",
        ),
        ("Aceclofenac", "Aspirin"): (
            "एसेक्लोफेनाक और एस्पिरिन इंटरैक्शन चेतावनी",
            "दोनों को साथ लेने से पेट में जलन और ब्लीडिंग का खतरा बढ़ता है।",
        ),
        ("Ibuprofen", "Diclofenac"): (
            "दो अलग दर्द निवारक (NSAID) एक साथ हैं",
            "दो NSAID पेनकिलर साथ लेने से अतिरिक्त आराम नहीं मिलता बल्कि पेट व किडनी को नुकसान हो सकता है।",
        ),
        ("Ibuprofen", "Aceclofenac"): (
            "दो अलग दर्द निवारक (NSAID) एक साथ हैं",
            "इबुप्रोफेन और एसेक्लोफेनाक साथ लेने से पेट और किडनी पर बुरा असर पड़ सकता है।",
        ),
        ("Ciprofloxacin", "Calcium"): (
            "कैल्शियम एंटीबायोटिक का असर कम कर सकता है",
            "कैल्शियम गोली सिप्रोफ्लॉक्सासिन को शरीर में सोखने से रोकती है — कम से कम 2 घंटे का अंतर रखें।",
        ),
        ("Iron", "Calcium"): (
            "कैल्शियम और आयरन (IFA) साथ न लें",
            "कैल्शियम गोली आयरन (IFA) को शरीर में सोखने से रोकती है — दोनों गोलियों में कम से कम 2 घंटे का अंतर रखें।",
        ),
        ("Sildenafil", "Isosorbide Dinitrate"): (
            "अति गंभीर चेतावनी: सॉर्बिट्रेट (Nitrate) और सिल्डेनाफिल साथ कभी न लें!",
            "इन दोनों दवाइयों को साथ लेने से ब्लड प्रेशर खतरनाक स्तर तक गिर सकता है।",
        ),
    }

    for rule in interaction_rules:
        if rule["salt_a"] in present_salts and rule["salt_b"] in present_salts:
            t_dev, d_dev = devanagari_interactions.get(
                (rule["salt_a"], rule["salt_b"]),
                (rule["title_hi"], rule["detail_hi"]),
            )
            alerts.append(
                {
                    "severity": rule["severity"],
                    "code": "DRUG_INTERACTION",
                    "title_en": rule["title_en"],
                    "title_hi": rule["title_hi"],
                    "title_dev": t_dev,
                    "detail_en": rule["detail_en"],
                    "detail_hi": rule["detail_hi"],
                    "detail_dev": d_dev,
                }
            )

    if len(class_sources["sedating_antihistamine"]) >= 2:
        meds_txt = " & ".join(class_sources["sedating_antihistamine"])
        alerts.append(
            {
                "severity": "MODERATE",
                "code": "DUPLICATE_SEDATIVE",
                "title_en": f"Combined Drowsiness Warning ({meds_txt})",
                "title_hi": f"Zyada Neend / Aalas Ki Warning ({meds_txt})",
                "title_dev": f"अधिक नींद व सुस्ती की चेतावनी ({meds_txt})",
                "detail_en": "Multiple antihistamines increase drowsiness; avoid driving or operating machinery.",
                "detail_hi": "Do neend lane wali allergy goliyan sath hain — gaadi chalane se bachein.",
                "detail_dev": "दो नींद लाने वाली एलर्जी दवाइयाँ साथ हैं — वाहन चलाने से बचें।",
            }
        )

    if len(class_sources["ppi"]) >= 2:
        meds_txt = " & ".join(class_sources["ppi"])
        alerts.append(
            {
                "severity": "MODERATE",
                "code": "DUPLICATE_PPI",
                "title_en": f"Duplicate Acidity / PPI Medicine ({meds_txt})",
                "title_hi": f"Do Acidity (PPI) Goliyan Ek Sath ({meds_txt})",
                "title_dev": f"एसिडिटी की दो समान दवाइयाँ साथ ({meds_txt})",
                "detail_en": "Two proton-pump inhibitors prescribed together; verify if one should be discontinued.",
                "detail_hi": "Do acidity ki ek hi category wali goliyan hain — pharmacist/doctor se check karein.",
                "detail_dev": "एसिडिटी की दो एक ही श्रेणी की दवाइयाँ हैं — डॉक्टर से जाँच कराएँ।",
            }
        )

    order = {"HIGH": 0, "MODERATE": 1, "REVIEW": 2}
    alerts.sort(key=lambda a: order.get(a["severity"], 9))

    timeline = {"morning": [], "afternoon": [], "night": [], "sos": []}
    for item in resolved_items:
        for slot in item["schedule"]["slots"]:
            timeline[slot].append(
                {
                    "id": item["id"],
                    "name": item["matched_name"],
                    "strength": item["strength"],
                    "meal_en": item["schedule"]["meal_en"],
                    "meal_hi": item["schedule"]["meal_hi"],
                    "meal_dev": item["schedule"]["meal_dev"],
                    "days": item["days"],
                    "needs_review": item["needs_review"],
                    "audio_en": item["audio_en"],
                    "audio_hi": item["audio_hi"],
                    "audio_dev": item["audio_dev"],
                }
            )

    high_alerts = sum(1 for a in alerts if a["severity"] == "HIGH")
    return {
        "items": resolved_items,
        "alerts": alerts,
        "timeline": timeline,
        "summary": {
            "total_medicines": len(resolved_items),
            "high_risk_alerts": high_alerts,
            "total_alerts": len(alerts),
            "review_needed_count": sum(1 for x in resolved_items if x["needs_review"]),
            "salt_daily_totals": [
                {"salt": k, "total_mg": sum(e["daily_mg"] for e in v), "brands": sorted({e["brand"] for e in v})}
                for k, v in salt_sources.items()
                if sum(e["daily_mg"] for e in v) > 0
            ],
        },
    }
