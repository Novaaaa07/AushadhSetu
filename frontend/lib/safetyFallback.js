import catalogSeed from "./medCatalog100.json";

export const FALLBACK_CATALOG = catalogSeed;

export const FALLBACK_SAMPLES = [
  {
    id: "sample-ayush-phc-real",
    title: "Arogya Kendra Rx (Ayush Uploaded Slip)",
    patient: "Ayush Shukla (Age 21)",
    clinic: "Star Health DOC Kendra / Arogya Seva Kendra",
    date: "2026-09-12",
    image_url: "/samples/ayush-prescription.jpg",
    notes: "Fever, body pain, loose motion & weakness (2 OP slips combined)",
    items: [
      { id: "s4-1", raw_name: "Tab PCM 500", strength: "500 mg", frequency: "1-1-1", meal: "PC", days: 5, ocr_confidence: 0.93 },
      { id: "s4-2", raw_name: "Tab Aceclo + Para", strength: "100mg + 325mg", frequency: "1-0-1", meal: "PC", days: 5, ocr_confidence: 0.89 },
      { id: "s4-3", raw_name: "Tab Cefixime 200", strength: "200 mg", frequency: "1-0-1", meal: "PC", days: 5, ocr_confidence: 0.71 },
      { id: "s4-4", raw_name: "Tab Pan - 40", strength: "40 mg", frequency: "1-0-0", meal: "AC", days: 5, ocr_confidence: 0.94 },
      { id: "s4-5", raw_name: "Tab IFA", strength: "100mg + 0.5mg", frequency: "1-0-0", meal: "PC", days: 5, ocr_confidence: 0.90 },
      { id: "s4-6", raw_name: "Tab Calcium D3", strength: "500 mg", frequency: "1-0-0", meal: "PC", days: 15, ocr_confidence: 0.88 },
      { id: "s4-7", raw_name: "ORS Powder", strength: "Sachet", frequency: "1-0-1", meal: "PC", days: 5, ocr_confidence: 0.92 },
    ],
  },
  {
    id: "sample-fever-overlap",
    title: "Fever & Body Ache Rx (Duplicate Salt Trap)",
    patient: "Ramesh Kumar (Age 54)",
    clinic: "Jhunsi Community Health Clinic, Prayagraj",
    date: "2026-12-28",
    notes: "Viral fever + severe knee pain",
    items: [
      { id: "s1-1", raw_name: "Tab Dlo 650", strength: "650 mg", frequency: "1-0-1", meal: "PC", days: 5, ocr_confidence: 0.69 },
      { id: "s1-2", raw_name: "Tab Combiflam", strength: "400mg + 325mg", frequency: "1-0-1", meal: "PC", days: 3, ocr_confidence: 0.94 },
      { id: "s1-3", raw_name: "Cap Pan-D", strength: "40mg / 30mg", frequency: "1-0-0", meal: "AC", days: 5, ocr_confidence: 0.96 },
      { id: "s1-4", raw_name: "Tab Sinarest", strength: "Combo", frequency: "0-0-1", meal: "HS", days: 3, ocr_confidence: 0.88 },
    ],
  },
  {
    id: "sample-cardiac-nsaid",
    title: "Senior Care Rx (NSAID + Blood Thinner Alert)",
    patient: "Kamla Devi (Age 63)",
    clinic: "Lucknow Care OPD",
    date: "2026-12-27",
    notes: "Hypertension + joint pain follow-up",
    items: [
      { id: "s2-1", raw_name: "Tab Ecosprin 75", strength: "75 mg", frequency: "1-0-0", meal: "PC", days: 30, ocr_confidence: 0.95 },
      { id: "s2-2", raw_name: "Tab Voveran SR 100", strength: "100 mg", frequency: "1-0-1", meal: "PC", days: 5, ocr_confidence: 0.71 },
      { id: "s2-3", raw_name: "Tab Telma 40", strength: "40 mg", frequency: "1-0-0", meal: "OD", days: 30, ocr_confidence: 0.97 },
      { id: "s2-4", raw_name: "Tab Glycomet 500", strength: "500 mg", frequency: "1-0-1", meal: "PC", days: 30, ocr_confidence: 0.92 },
    ],
  },
  {
    id: "sample-infection-gap",
    title: "Throat Infection Rx (Antibiotic + Calcium Timing)",
    patient: "Aman Verma (Age 26)",
    clinic: "Gomti Nagar Clinic, Lucknow",
    date: "2026-12-26",
    notes: "Acute sore throat & acidity",
    items: [
      { id: "s3-1", raw_name: "Tab Ciplox 500", strength: "500 mg", frequency: "1-0-1", meal: "PC", days: 5, ocr_confidence: 0.93 },
      { id: "s3-2", raw_name: "Tab Shelcal 500", strength: "500 mg", frequency: "0-1-0", meal: "PC", days: 15, ocr_confidence: 0.91 },
      { id: "s3-3", raw_name: "Tab Montair LC", strength: "10mg + 5mg", frequency: "0-0-1", meal: "HS", days: 7, ocr_confidence: 0.72 },
    ],
  },
];

function normStr(rawName) {
  return String(rawName || "")
    .toLowerCase()
    .replace(/^(tab\.?|cap\.?|syp\.?|inj\.?|tablet|capsule|syrup)\s+/, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function lev(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return dp[a.length][b.length];
}

function matchFallbackMed(rawName) {
  const norm = normStr(rawName);
  if (!norm) return { med: null, score: 0 };

  for (const med of FALLBACK_CATALOG) {
    const all = [normStr(med.brand_name), ...(med.aliases || []).map(normStr)];
    if (all.includes(norm)) return { med, score: 1.0 };
    if (all.some((c) => c.length >= 4 && (norm.includes(c) || c.includes(norm)))) {
      return { med, score: 0.92 };
    }
  }

  let best = null;
  let bestScore = 0;
  for (const med of FALLBACK_CATALOG) {
    for (const cand of [normStr(med.brand_name), ...(med.aliases || []).map(normStr)]) {
      const m = Math.max(norm.length, cand.length);
      const r = m > 0 ? 1 - lev(norm, cand) / m : 0;
      if (r > bestScore) {
        bestScore = r;
        best = med;
      }
    }
  }
  return bestScore >= 0.62 ? { med: best, score: Number(bestScore.toFixed(2)) } : { med: null, score: 0 };
}

function decodeSched(freqRaw, mealRaw) {
  const f = (freqRaw || "").toUpperCase();
  const m = (mealRaw || "").toUpperCase();
  let slots = ["morning", "night"];
  let freq_en = "Twice daily";
  let freq_hi = "Din me 2 baar (Subah aur Raat)";
  let freq_dev = "दिन में 2 बार (सुबह और रात)";

  if (/1[\-\s]1[\-\s]1|TDS|TID/.test(f)) {
    slots = ["morning", "afternoon", "night"];
    freq_en = "3 times daily";
    freq_hi = "Din me 3 baar (Subah, Dopahar, Raat)";
    freq_dev = "दिन में 3 बार (सुबह, दोपहर, रात)";
  } else if (/0[\-\s]1[\-\s]0/.test(f)) {
    slots = ["afternoon"];
    freq_en = "Once daily (Afternoon)";
    freq_hi = "Dopahar me 1 baar";
    freq_dev = "दोपहर में 1 बार";
  } else if (/0[\-\s]0[\-\s]1|HS|NIGHT/.test(f)) {
    slots = ["night"];
    freq_en = "Once at bedtime";
    freq_hi = "Raat ko sone se pehle 1 baar";
    freq_dev = "रात को सोने से पहले 1 बार";
  } else if (/1[\-\s]0[\-\s]0|OD|ONCE/.test(f)) {
    slots = ["morning"];
    freq_en = "Once daily (Morning)";
    freq_hi = "Subah din me 1 baar";
    freq_dev = "सुबह दिन में 1 बार";
  } else if (/SOS|PRN/.test(f)) {
    slots = ["sos"];
    freq_en = "As needed (SOS)";
    freq_hi = "Sirf zaroorat padne par (SOS)";
    freq_dev = "केवल जरूरत पड़ने पर (SOS)";
  }

  let meal_en = "After food";
  let meal_hi = "Khane ke baad lein";
  let meal_dev = "खाने के बाद लें";
  if (m.includes("AC") || m.includes("BEFORE")) {
    meal_en = "Before food (Empty stomach)";
    meal_hi = "Khane se 30 min pehle (Khali pet)";
    meal_dev = "खाने से 30 मिनट पहले (खाली पेट)";
  } else if (m.includes("HS")) {
    meal_en = "At bedtime";
    meal_hi = "Raat ko sone se pehle";
    meal_dev = "रात को सोने से पहले";
  }

  return {
    slots,
    daily_doses: slots[0] === "sos" ? 1 : slots.length,
    freq_en,
    freq_hi,
    freq_dev,
    meal_en,
    meal_hi,
    meal_dev,
  };
}

export function runClientSafetyAnalysis(items) {
  const resolved = [];
  const saltMap = {};
  const presentSalts = new Set();
  const alerts = [];

  items.forEach((raw, idx) => {
    const rawName = String(raw.raw_name || "").trim();
    const { med, score } = matchFallbackMed(rawName);
    const meal = raw.meal || (med ? med.default_meal : "PC");
    const sched = decodeSched(raw.frequency, meal);
    const brand = med ? med.brand_name : rawName;
    const salts = med ? med.salts : [];
    const conf = Number(raw.ocr_confidence ?? 0.9);

    salts.forEach((s) => {
      presentSalts.add(s.salt);
      saltMap[s.salt] = saltMap[s.salt] || [];
      saltMap[s.salt].push({ brand, daily_mg: Number(s.mg || 0) * sched.daily_doses });
    });

    if (conf < 0.75) {
      alerts.push({
        severity: "REVIEW",
        code: "LOW_OCR_CONFIDENCE",
        title_en: `Verify Handwriting: '${rawName}' (${Math.round(conf * 100)}% confidence)`,
        title_hi: `Dawai ka naam verify karein: '${rawName}' (${Math.round(conf * 100)}% match)`,
        title_dev: `दवाई का नाम जाँचें: '${rawName}' (${Math.round(conf * 100)}% मिलान)`,
        detail_en: med ? `Matched to '${brand}'. Confirm against photo.` : "Unknown medicine — edit manually.",
        detail_hi: med ? `Ye '${brand}' lag rahi hai — parcha dekh kar confirm karein.` : "Naam confirm karein.",
        detail_dev: med ? `यह '${brand}' प्रतीत होती है — पर्चा देखकर पुष्टि करें।` : "सही नाम लिखें।",
      });
    }

    resolved.push({
      id: raw.id || `med-${idx + 1}`,
      raw_name: rawName,
      matched_name: brand,
      catalog_matched: Boolean(med),
      match_score: score,
      ocr_confidence: conf,
      needs_review: conf < 0.75 || !med,
      strength:
        raw.strength ||
        (salts.map((s) => (s.mg > 0 ? `${s.salt} ${s.mg}mg` : s.salt)).join(" + ") || "Verify"),
      salts,
      drug_class: med ? med.drug_class : "Unverified",
      frequency: raw.frequency || "1-0-1",
      meal,
      days: Number(raw.days || 5),
      schedule: sched,
      info_en: med ? med.uses_en : "Verify usage with doctor.",
      info_hi: med ? med.uses_hinglish : "Doctor se confirm karein.",
      info_dev: med ? med.uses_hi : "डॉक्टर से पुष्टि करें।",
      working_en: med ? med.working_en : "",
      working_hi: med ? med.working_hi : "",
      working_hinglish: med ? med.working_hinglish : "",
      uses_en: med ? med.uses_en : "",
      uses_hi: med ? med.uses_hi : "",
      uses_hinglish: med ? med.uses_hinglish : "",
      audio_en: `${brand}. Take ${sched.freq_en}, ${sched.meal_en}.`,
      audio_hi: `${brand}. ${sched.freq_hi}. ${sched.meal_hi}.`,
      audio_dev: `${brand}. ${sched.freq_dev}. ${sched.meal_dev}.`,
      bbox_hint: raw.bbox_hint || null,
    });
  });

  Object.entries(saltMap).forEach(([salt, entries]) => {
    const total = entries.reduce((sum, e) => sum + e.daily_mg, 0);
    const brands = [...new Set(entries.map((e) => e.brand))];
    if (entries.length >= 2) {
      const wordEn = brands.length === 2 ? "both contain" : "all contain";
      const wordHi = brands.length === 2 ? "dono me" : "sabhi me";
      alerts.push({
        severity: "HIGH",
        code: "DUPLICATE_SALT",
        title_en: `Duplicate Active Salt Alert: ${salt} (${total} mg/day)`,
        title_hi: `Duplicate Salt Warning: ${brands.join(" & ")} ${wordHi} ${salt} hai!`,
        title_dev: `चेतावनी: ${brands.join(" व ")} में ${salt} दोहराया गया है (${total} mg/दिन)!`,
        detail_en: `${brands.join(" & ")} ${wordEn} ${salt} (${total} mg/day).`,
        detail_hi: `${brands.join(" & ")} ${wordHi} ${salt} mila hai — double dose se bachein.`,
        detail_dev: `${brands.join(" व ")} सभी में ${salt} है — दोहरी खुराक से बचें।`,
      });
    }
  });

  if (presentSalts.has("Diclofenac") && presentSalts.has("Aspirin")) {
    alerts.push({
      severity: "HIGH",
      code: "DRUG_INTERACTION",
      title_en: "Diclofenac + Aspirin Bleeding Risk",
      title_hi: "Diclofenac aur Aspirin Sath Lene Ka Khatra",
      title_dev: "डिक्लोफेनाक और एस्पिरिन साथ लेने का खतरा",
      detail_en: "Concurrent NSAID and Aspirin increases bleeding and kidney risk.",
      detail_hi: "Diclofenac aur Aspirin sath lene se bleeding aur kidney stress badhta hai.",
      detail_dev: "साथ लेने से पेट में ब्लीडिंग और किडनी पर दबाव बढ़ता है।",
    });
  }
  if (presentSalts.has("Ciprofloxacin") && presentSalts.has("Calcium")) {
    alerts.push({
      severity: "MODERATE",
      code: "DRUG_INTERACTION",
      title_en: "Antibiotic Absorption Blocked by Calcium",
      title_hi: "Calcium Antibiotic Ka Asar Kam Kar Sakta Hai",
      title_dev: "कैल्शियम एंटीबायोटिक का असर कम कर सकता है",
      detail_en: "Keep at least 2 hours gap between Ciprofloxacin and Calcium.",
      detail_hi: "Ciprofloxacin aur Calcium ke beech kam se kam 2 ghante ka gap rakhein.",
      detail_dev: "सिप्रोफ्लॉक्सासिन और कैल्शियम में कम से कम 2 घंटे का अंतर रखें।",
    });
  }
  if (presentSalts.has("Iron") && presentSalts.has("Calcium")) {
    alerts.push({
      severity: "MODERATE",
      code: "DRUG_INTERACTION",
      title_en: "Calcium Blocks Iron (IFA) Absorption",
      title_hi: "Calcium Aur Iron (IFA) Ek Sath Na Lein",
      title_dev: "कैल्शियम और आयरन (IFA) साथ न लें",
      detail_en: "Calcium competes with Iron in the gut; take IFA and Calcium D3 at least 2 hours apart.",
      detail_hi: "Calcium goli Iron (IFA) ko sokhne se rokti hai — dono ke beech kam se kam 2 ghante ka gap rakhein.",
      detail_dev: "कैल्शियम आयरन को सोखने से रोकता है — दोनों में 2 घंटे का अंतर रखें।",
    });
  }

  const timeline = { morning: [], afternoon: [], night: [], sos: [] };
  resolved.forEach((item) => {
    item.schedule.slots.forEach((slot) => {
      timeline[slot].push({
        id: item.id,
        name: item.matched_name,
        strength: item.strength,
        meal_en: item.schedule.meal_en,
        meal_hi: item.schedule.meal_hi,
        meal_dev: item.schedule.meal_dev,
        days: item.days,
        needs_review: item.needs_review,
        audio_en: item.audio_en,
        audio_hi: item.audio_hi,
        audio_dev: item.audio_dev,
      });
    });
  });

  return {
    items: resolved,
    alerts,
    timeline,
    summary: {
      total_medicines: resolved.length,
      high_risk_alerts: alerts.filter((a) => a.severity === "HIGH").length,
      total_alerts: alerts.length,
      review_needed_count: resolved.filter((x) => x.needs_review).length,
      salt_daily_totals: Object.entries(saltMap)
        .map(([salt, entries]) => ({
          salt,
          total_mg: entries.reduce((s, e) => s + e.daily_mg, 0),
          brands: [...new Set(entries.map((e) => e.brand))],
        }))
        .filter((x) => x.total_mg > 0),
    },
  };
}
