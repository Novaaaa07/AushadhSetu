// Standalone browser fallback mirror so Vercel / offline PWA stays 100% functional even without live FastAPI server

export const FALLBACK_CATALOG = [
  { brand_name: "Dolo 650", aliases: ["dolo", "dolo-650", "dlo 650"], salts: [{ salt: "Paracetamol", mg: 650 }], drug_class: "Analgesic / Antipyretic", default_meal: "PC", info_en: "Used for fever and mild-to-moderate pain relief.", info_hi: "Bukhar aur halka ya madhyam dard kam karne ke liye." },
  { brand_name: "Crocin Advance", aliases: ["crocin", "crocin 500"], salts: [{ salt: "Paracetamol", mg: 500 }], drug_class: "Analgesic / Antipyretic", default_meal: "PC", info_en: "Fever and headache relief tablet.", info_hi: "Bukhar aur sir dard kam karne ki dawai." },
  { brand_name: "Calpol 650", aliases: ["calpol", "calpol 650"], salts: [{ salt: "Paracetamol", mg: 650 }], drug_class: "Analgesic / Antipyretic", default_meal: "PC", info_en: "Paracetamol tablet for fever and body ache.", info_hi: "Bukhar aur sharir dard ke liye Paracetamol goli." },
  { brand_name: "Combiflam", aliases: ["combiflam", "combi flam"], salts: [{ salt: "Ibuprofen", mg: 400 }, { salt: "Paracetamol", mg: 325 }], drug_class: "NSAID + Analgesic", default_meal: "PC", info_en: "Painkiller & anti-inflammatory; take strictly after food.", info_hi: "Dard aur sujan ki tez dawai; hamesha khane ke baad lein." },
  { brand_name: "Brufen 400", aliases: ["brufen", "brufen 400"], salts: [{ salt: "Ibuprofen", mg: 400 }], drug_class: "NSAID", default_meal: "PC", info_en: "Anti-inflammatory pain reliever; avoid empty stomach.", info_hi: "Sujan aur dard kam karne ke liye; khali pet na lein." },
  { brand_name: "Voveran SR 100", aliases: ["voveran", "voveran sr", "diclofenac 100"], salts: [{ salt: "Diclofenac", mg: 100 }], drug_class: "NSAID", default_meal: "PC", info_en: "Strong NSAID painkiller; avoid mixing with blood thinners.", info_hi: "Tez dard ki dawai; khane ke baad lein aur blood thinner se bachein." },
  { brand_name: "Zerodol P", aliases: ["zerodol p", "zerodol-p"], salts: [{ salt: "Aceclofenac", mg: 100 }, { salt: "Paracetamol", mg: 325 }], drug_class: "NSAID + Analgesic", default_meal: "PC", info_en: "Joint or muscle pain tablet.", info_hi: "Jodon ya maanspeshi ke dard ke liye." },
  { brand_name: "Ecosprin 75", aliases: ["ecosprin", "ecosprin 75", "aspirin 75"], salts: [{ salt: "Aspirin", mg: 75 }], drug_class: "Antiplatelet", default_meal: "PC", info_en: "Low-dose blood thinner for cardiac protection.", info_hi: "Khoon patla rakhne aur dil ki suraksha ke liye." },
  { brand_name: "Augmentin 625 Duo", aliases: ["augmentin", "augmentin 625", "augmntin 625"], salts: [{ salt: "Amoxicillin", mg: 500 }, { salt: "Clavulanic Acid", mg: 125 }], drug_class: "Antibiotic (Penicillin)", default_meal: "PC", info_en: "Complete full prescribed antibiotic course.", info_hi: "Bacterial infection antibiotic; poora course samay par lein." },
  { brand_name: "Ciplox 500", aliases: ["ciplox", "ciplox 500", "ciprofloxacin 500"], salts: [{ salt: "Ciprofloxacin", mg: 500 }], drug_class: "Antibiotic", default_meal: "PC", info_en: "Take with water; separate from dairy/calcium by 2 hours.", info_hi: "Poore gilaas paani ke sath lein; calcium/doodh se 2 ghante alag rakhein." },
  { brand_name: "Pan-D", aliases: ["pan d", "pan-d"], salts: [{ salt: "Pantoprazole", mg: 40 }, { salt: "Domperidone", mg: 30 }], drug_class: "PPI + Prokinetic", default_meal: "AC", info_en: "Take 30 min before breakfast for acidity and nausea.", info_hi: "Gas aur acidity ke liye; subah khali pet nashte se 30 min pehle lein." },
  { brand_name: "Pan 40", aliases: ["pan 40", "pan-40"], salts: [{ salt: "Pantoprazole", mg: 40 }], drug_class: "PPI Antacid", default_meal: "AC", info_en: "Reduces stomach acid; take empty stomach.", info_hi: "Pet ki acidity kam karne ke liye subah khali pet lein." },
  { brand_name: "Sinarest", aliases: ["sinarest"], salts: [{ salt: "Paracetamol", mg: 500 }, { salt: "Phenylephrine", mg: 10 }, { salt: "Chlorpheniramine", mg: 2 }], drug_class: "Cold Combo (Contains Paracetamol!)", default_meal: "PC", info_en: "Cold tablet containing Paracetamol + Antihistamine.", info_hi: "Zukam aur bukhar ki combo dawai — isme Paracetamol pehle se hai!" },
  { brand_name: "Montair LC", aliases: ["montair lc", "montair-lc"], salts: [{ salt: "Montelukast", mg: 10 }, { salt: "Levocetirizine", mg: 5 }], drug_class: "Sedating Antihistamine + Leukotriene", default_meal: "HS", info_en: "Allergic rhinitis & night relief; take at bedtime.", info_hi: "Allergy aur naak behne ke liye; raat ko sone se pehle lein." },
  { brand_name: "Glycomet 500", aliases: ["glycomet", "glycomet 500", "metformin 500"], salts: [{ salt: "Metformin", mg: 500 }], drug_class: "Antidiabetic", default_meal: "PC", info_en: "Take with or right after meals for blood sugar.", info_hi: "Sugar control ke liye; khane ke turant baad lein." },
  { brand_name: "Telma 40", aliases: ["telma", "telma 40", "telmisartan 40"], salts: [{ salt: "Telmisartan", mg: 40 }], drug_class: "Antihypertensive", default_meal: "OD", info_en: "Blood pressure tablet; take at fixed time daily.", info_hi: "BP control karne ki dawai; roz ek hi samay par lein." },
  { brand_name: "Shelcal 500", aliases: ["shelcal", "shelcal 500"], salts: [{ salt: "Calcium", mg: 500 }, { salt: "Vitamin D3", mg: 0 }], drug_class: "Supplement", default_meal: "PC", info_en: "Keep 2-hour gap from Ciprofloxacin antibiotic.", info_hi: "Haddiyon ke liye; kuch antibiotics se 2 ghante alag rakhein." },
  { brand_name: "PCM 500", aliases: ["pcm 500", "pcm", "p 500", "paracetamol 500mg"], salts: [{ salt: "Paracetamol", mg: 500 }], drug_class: "Analgesic / Antipyretic", default_meal: "PC", info_en: "Generic Paracetamol 500mg tablet for fever and body pain.", info_hi: "Bukhar aur sharir dard ke liye Paracetamol 500mg goli." },
  { brand_name: "Aceclo + Para", aliases: ["aceclo para", "aceclo p", "aceclofenac paracetamol", "aceclof para"], salts: [{ salt: "Aceclofenac", mg: 100 }, { salt: "Paracetamol", mg: 325 }], drug_class: "NSAID + Analgesic", default_meal: "PC", info_en: "Pain & body-ache combo containing Aceclofenac + Paracetamol; beware of Paracetamol overlap.", info_hi: "Dard aur sujan ki combo goli — isme Aceclofenac ke sath Paracetamol 325mg bhi hai!" },
  { brand_name: "Taxim O 200", aliases: ["taxim o", "cefixime 200", "zifi 200"], salts: [{ salt: "Cefixime", mg: 200 }], drug_class: "Antibiotic (Cephalosporin)", default_meal: "PC", info_en: "Bacterial infection antibiotic; take at fixed intervals.", info_hi: "Bacterial infection ke liye antibiotic; samay par khane ke baad lein." },
  { brand_name: "B-Complex", aliases: ["b complex", "bcomplex", "vitamin b complex", "becosules"], salts: [{ salt: "Vitamin B Complex", mg: 0 }], drug_class: "Vitamin Supplement", default_meal: "PC", info_en: "B-complex supplement for weakness recovery.", info_hi: "Kamzori aur takat ke liye Vitamin B-Complex goli." },
  { brand_name: "IFA Tablet", aliases: ["ifa", "iron folic acid", "ferrous sulphate"], salts: [{ salt: "Iron", mg: 100 }, { salt: "Folic Acid", mg: 0.5 }], drug_class: "Hematinic Supplement", default_meal: "PC", info_en: "Keep a 2-hour gap from Calcium tablets for full absorption.", info_hi: "Iron + Folic Acid goli; Calcium goli se 2 ghante alag lein." },
  { brand_name: "Calcium D3", aliases: ["calcium d3", "calcium", "cal d3", "calsium"], salts: [{ salt: "Calcium", mg: 500 }, { salt: "Vitamin D3", mg: 0 }], drug_class: "Mineral Supplement", default_meal: "PC", info_en: "Keep 2-hour gap from Iron (IFA) and Ciprofloxacin.", info_hi: "Haddiyon ke liye Calcium + D3; Iron (IFA) se 2 ghante alag rakhein." },
  { brand_name: "Levocetirizine 5", aliases: ["levocet", "levocetirizine", "levocet 5"], salts: [{ salt: "Levocetirizine", mg: 5 }], drug_class: "Sedating Antihistamine", default_meal: "HS", info_en: "Allergy relief tablet; best at bedtime due to mild drowsiness.", info_hi: "Allergy aur zukam ke liye; raat ko lena behtar hai." },
  { brand_name: "ORS Powder", aliases: ["ors", "electral", "oral rehydration salts"], salts: [{ salt: "Electrolytes (ORS)", mg: 0 }], drug_class: "Rehydration Salts", default_meal: "PC", info_en: "Dissolve 1 packet in 1 litre clean drinking water.", info_hi: "Dast ya kamzori me 1 packet 1 litre saaf paani me ghol kar piyein." },
];

export const FALLBACK_SAMPLES = [
  {
    id: "sample-fever-overlap",
    title: "Fever & Body Ache Rx (Duplicate Salt Trap)",
    patient: "Ramesh Kumar (Age 54)",
    clinic: "Jhunsi Community Health Clinic, Prayagraj",
    date: "2026-12-28",
    notes: "Viral fever + severe knee pain",
    items: [
      { id: "s1-1", raw_name: "Tab Dlo 650", strength: "650 mg", frequency: "1-0-1", meal: "PC", days: 5, ocr_confidence: 0.69, bbox_hint: { top: 34, left: 8, width: 78, height: 11 } },
      { id: "s1-2", raw_name: "Tab Combiflam", strength: "400mg + 325mg", frequency: "1-0-1", meal: "PC", days: 3, ocr_confidence: 0.94, bbox_hint: { top: 49, left: 8, width: 80, height: 11 } },
      { id: "s1-3", raw_name: "Cap Pan-D", strength: "40mg / 30mg", frequency: "1-0-0", meal: "AC", days: 5, ocr_confidence: 0.96, bbox_hint: { top: 64, left: 8, width: 72, height: 11 } },
      { id: "s1-4", raw_name: "Tab Sinarest", strength: "Combo", frequency: "0-0-1", meal: "HS", days: 3, ocr_confidence: 0.88, bbox_hint: { top: 79, left: 8, width: 74, height: 11 } },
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
      { id: "s2-1", raw_name: "Tab Ecosprin 75", strength: "75 mg", frequency: "1-0-0", meal: "PC", days: 30, ocr_confidence: 0.95, bbox_hint: { top: 34, left: 8, width: 78, height: 11 } },
      { id: "s2-2", raw_name: "Tab Voveran SR 100", strength: "100 mg", frequency: "1-0-1", meal: "PC", days: 5, ocr_confidence: 0.71, bbox_hint: { top: 49, left: 8, width: 82, height: 11 } },
      { id: "s2-3", raw_name: "Tab Telma 40", strength: "40 mg", frequency: "1-0-0", meal: "OD", days: 30, ocr_confidence: 0.97, bbox_hint: { top: 64, left: 8, width: 70, height: 11 } },
      { id: "s2-4", raw_name: "Tab Glycomet 500", strength: "500 mg", frequency: "1-0-1", meal: "PC", days: 30, ocr_confidence: 0.92, bbox_hint: { top: 79, left: 8, width: 76, height: 11 } },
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
      { id: "s3-1", raw_name: "Tab Ciplox 500", strength: "500 mg", frequency: "1-0-1", meal: "PC", days: 5, ocr_confidence: 0.93, bbox_hint: { top: 34, left: 8, width: 76, height: 11 } },
      { id: "s3-2", raw_name: "Tab Shelcal 500", strength: "500 mg", frequency: "0-1-0", meal: "PC", days: 15, ocr_confidence: 0.91, bbox_hint: { top: 49, left: 8, width: 74, height: 11 } },
      { id: "s3-3", raw_name: "Tab Montair LC", strength: "10mg + 5mg", frequency: "0-0-1", meal: "HS", days: 7, ocr_confidence: 0.72, bbox_hint: { top: 64, left: 8, width: 74, height: 11 } },
    ],
  },
  {
    id: "sample-ayush-phc-real",
    title: "Arogya Kendra Rx (Real Old+New Salt Check)",
    patient: "Ayush Shukla (Age 21)",
    clinic: "Star Health DOC Kendra / Arogya Seva Kendra",
    date: "2026-09-12",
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
];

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

function normStr(rawName) {
  return String(rawName || "").toLowerCase().replace(/^(tab\.?|cap\.?|syp\.?|inj\.?|tablet|capsule|syrup)\s+/, "").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

function matchFallbackMed(rawName) {
  const norm = normStr(rawName);
  if (!norm) return { med: null, score: 0 };

  for (const med of FALLBACK_CATALOG) {
    const all = [normStr(med.brand_name), ...med.aliases.map(normStr)];
    if (all.includes(norm)) return { med, score: 1.0 };
    if (all.some((c) => c.length >= 4 && (norm.includes(c) || c.includes(norm)))) return { med, score: 0.92 };
  }

  let best = null;
  let bestScore = 0;
  for (const med of FALLBACK_CATALOG) {
    for (const cand of [normStr(med.brand_name), ...med.aliases.map(normStr)]) {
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

  if (/1[\-\s]1[\-\s]1|TDS|TID/.test(f)) {
    slots = ["morning", "afternoon", "night"];
    freq_en = "3 times daily";
    freq_hi = "Din me 3 baar (Subah, Dopahar, Raat)";
  } else if (/0[\-\s]1[\-\s]0/.test(f)) {
    slots = ["afternoon"];
    freq_en = "Once daily (Afternoon)";
    freq_hi = "Dopahar me 1 baar";
  } else if (/0[\-\s]0[\-\s]1|HS|NIGHT/.test(f)) {
    slots = ["night"];
    freq_en = "Once at bedtime";
    freq_hi = "Raat ko sone se pehle 1 baar";
  } else if (/1[\-\s]0[\-\s]0|OD|ONCE/.test(f)) {
    slots = ["morning"];
    freq_en = "Once daily (Morning)";
    freq_hi = "Subah din me 1 baar";
  } else if (/SOS|PRN/.test(f)) {
    slots = ["sos"];
    freq_en = "As needed (SOS)";
    freq_hi = "Sirf zaroorat padne par (SOS)";
  }

  let meal_en = "After food";
  let meal_hi = "Khane ke baad lein";
  if (m.includes("AC") || m.includes("BEFORE")) {
    meal_en = "Before food (Empty stomach)";
    meal_hi = "Khane se 30 min pehle (Khali pet)";
  } else if (m.includes("HS")) {
    meal_en = "At bedtime";
    meal_hi = "Raat ko sone se pehle";
  }

  return { slots, daily_doses: slots[0] === "sos" ? 1 : slots.length, freq_en, freq_hi, meal_en, meal_hi };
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
      saltMap[s.salt].push({ brand, daily_mg: s.mg * sched.daily_doses });
    });

    if (conf < 0.75) {
      alerts.push({
        severity: "REVIEW",
        code: "LOW_OCR_CONFIDENCE",
        title_en: `Verify Handwriting: '${rawName}' (${Math.round(conf * 100)}% confidence)`,
        title_hi: `Dawai ka naam verify karein: '${rawName}' (${Math.round(conf * 100)}% match)`,
        detail_en: med ? `Matched to '${brand}'. Confirm against photo.` : "Unknown medicine — edit manually.",
        detail_hi: med ? `Ye '${brand}' lag rahi hai — parcha dekh kar confirm karein.` : "Naam confirm karein.",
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
      strength: raw.strength || (salts.map((s) => (s.mg > 0 ? `${s.salt} ${s.mg}mg` : s.salt)).join(" + ") || "Verify"),
      salts,
      drug_class: med ? med.drug_class : "Unverified",
      frequency: raw.frequency || "1-0-1",
      meal,
      days: Number(raw.days || 5),
      schedule: sched,
      info_en: med ? med.info_en : "Verify usage with doctor.",
      info_hi: med ? med.info_hi : "Doctor se confirm karein.",
      audio_en: `${brand}. Take ${sched.freq_en}, ${sched.meal_en}.`,
      audio_hi: `${brand}. ${sched.freq_hi}. ${sched.meal_hi}.`,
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
        detail_en: `${brands.join(" & ")} ${wordEn} ${salt} (${total} mg/day).`,
        detail_hi: `${brands.join(" & ")} ${wordHi} ${salt} mila hai — double dose se bachein.`,
      });
    }
  });

  if (presentSalts.has("Diclofenac") && presentSalts.has("Aspirin")) {
    alerts.push({
      severity: "HIGH",
      code: "DRUG_INTERACTION",
      title_en: "Diclofenac + Aspirin Bleeding Risk",
      title_hi: "Diclofenac aur Aspirin Sath Lene Ka Khatra",
      detail_en: "Concurrent NSAID and Aspirin increases bleeding and kidney risk.",
      detail_hi: "Diclofenac aur Aspirin sath lene se bleeding aur kidney stress badhta hai.",
    });
  }
  if (presentSalts.has("Ciprofloxacin") && presentSalts.has("Calcium")) {
    alerts.push({
      severity: "MODERATE",
      code: "DRUG_INTERACTION",
      title_en: "Antibiotic Absorption Blocked by Calcium",
      title_hi: "Calcium Antibiotic Ka Asar Kam Kar Sakta Hai",
      detail_en: "Keep at least 2 hours gap between Ciprofloxacin and Calcium.",
      detail_hi: "Ciprofloxacin aur Calcium ke beech kam se kam 2 ghante ka gap rakhein.",
    });
  }
  if (presentSalts.has("Iron") && presentSalts.has("Calcium")) {
    alerts.push({
      severity: "MODERATE",
      code: "DRUG_INTERACTION",
      title_en: "Calcium Blocks Iron (IFA) Absorption",
      title_hi: "Calcium Aur Iron (IFA) Ek Sath Na Lein",
      detail_en: "Calcium competes with Iron in the gut; take IFA and Calcium D3 at least 2 hours apart.",
      detail_hi: "Calcium goli Iron (IFA) ko sokhne se rokti hai — dono ke beech kam se kam 2 ghante ka gap rakhein.",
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
        days: item.days,
        needs_review: item.needs_review,
        audio_en: item.audio_en,
        audio_hi: item.audio_hi,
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
