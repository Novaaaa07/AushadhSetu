export function pickLang(lang, copy) {
  if (lang === "hi") return copy.hi ?? copy.hinglish ?? copy.en ?? "";
  if (lang === "hinglish") return copy.hinglish ?? copy.hi ?? copy.en ?? "";
  return copy.en ?? "";
}

export function getMedField(med, field, lang) {
  if (!med) return "";
  if (field === "working") {
    return pickLang(lang, {
      en: med.working_en || med.info_en,
      hi: med.working_hi || med.info_dev || med.working_en,
      hinglish: med.working_hinglish || med.info_hi || med.working_en,
    });
  }
  if (field === "uses") {
    return pickLang(lang, {
      en: med.uses_en || med.info_en,
      hi: med.uses_hi || med.info_dev || med.uses_en,
      hinglish: med.uses_hinglish || med.info_hi || med.uses_en,
    });
  }
  if (field === "info") {
    return pickLang(lang, {
      en: med.info_en,
      hi: med.info_dev || med.uses_hi || med.info_hi,
      hinglish: med.info_hi || med.uses_hinglish || med.info_en,
    });
  }
  if (field === "meal") {
    return pickLang(lang, {
      en: med.meal_en,
      hi: med.meal_dev || med.meal_hi,
      hinglish: med.meal_hi,
    });
  }
  if (field === "audio") {
    return pickLang(lang, {
      en: med.audio_en,
      hi: med.audio_dev || med.audio_hi,
      hinglish: med.audio_hi,
    });
  }
  return "";
}

export function getAlertCopy(alert, lang) {
  return {
    title: pickLang(lang, {
      en: alert.title_en,
      hi: alert.title_dev || alert.title_hi,
      hinglish: alert.title_hi,
    }),
    detail: pickLang(lang, {
      en: alert.detail_en,
      hi: alert.detail_dev || alert.detail_hi,
      hinglish: alert.detail_hi,
    }),
  };
}

export function getSpeechLangCode(lang) {
  return lang === "en" ? "en-IN" : "hi-IN";
}
