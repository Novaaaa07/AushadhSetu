"use client";

import React, { useMemo, useState } from "react";
import { Activity, BookmarkPlus, Clock, Database, FlaskConical, Globe, Search, Trash2 } from "lucide-react";

import PillShapeIcon from "./PillShapeIcon";
import { getMedField, pickLang } from "../lib/i18n";

const QUICK_SEARCH_TERMS = [
  "Paracetamol",
  "PCM 500",
  "Aceclo + Para",
  "Pan-D",
  "Azithral",
  "Cefixime",
  "IFA",
  "Calcium",
  "Glycomet",
  "ORS",
];

export default function SaltCatalogView({
  catalog,
  lang,
  apiBase,
  initialQuery = "",
  recentSearches = [],
  onRecordSearch,
  onClearSearchHistory,
}) {
  const [query, setQuery] = useState(initialQuery);
  const [externalResults, setExternalResults] = useState([]);
  const [lookupSource, setLookupSource] = useState("");
  const [searchingExternal, setSearchingExternal] = useState(false);

  const localFiltered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return catalog.slice(0, 36);
    return catalog.filter((med) => {
      const saltNames = (med.salts || []).map((s) => s.salt.toLowerCase()).join(" ");
      const uses = `${med.uses_en || ""} ${med.uses_hinglish || ""} ${med.drug_class || ""}`.toLowerCase();
      return (
        med.brand_name.toLowerCase().includes(q) ||
        (med.aliases || []).some((a) => a.includes(q)) ||
        saltNames.includes(q) ||
        uses.includes(q)
      );
    });
  }, [catalog, query]);

  const handleSearchOpenFda = async () => {
    const q = query.trim();
    if (!q) return;
    setSearchingExternal(true);
    try {
      const res = await fetch(`${apiBase}/api/medicines/lookup?q=${encodeURIComponent(q)}`);
      if (!res.ok) throw new Error("Lookup failed");
      const data = await res.json();
      const hits = Array.isArray(data.results) ? data.results : [];
      setLookupSource(data.source || "");
      setExternalResults(hits);
      onRecordSearch?.(q, hits[0]?.brand_name || q, data.source || "openfda");
    } catch {
      setLookupSource("offline");
      setExternalResults([]);
      onRecordSearch?.(q, q, "local");
    } finally {
      setSearchingExternal(false);
    }
  };

  const displayList = localFiltered.length > 0 ? localFiltered : externalResults;

  return (
    <section className="space-y-4">
      <div className="figma-card rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EEF4FF] text-[#246BFD]">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                {pickLang(lang, {
                  en: `Open-Source Medicine Encyclopedia (${catalog.length} Meds)`,
                  hi: `ओपन-सोर्स दवाई ज्ञानकोश (${catalog.length} दवाइयाँ)`,
                  hinglish: `Open-Source Dawai Guide (${catalog.length} Medicines)`,
                })}
              </h2>
              <p className="text-xs text-slate-500">
                {pickLang(lang, {
                  en: "Search any medicine to see its Salt Composition, How It Works, and Common Uses (+ OpenFDA fallback).",
                  hi: "किसी भी दवाई का सॉल्ट, काम करने का तरीका और उपयोग देखने के लिए नाम सर्च करें।",
                  hinglish: "Kisi bhi dawai ka naam search karke uska Salt, Kaise Kaam Karti Hai (Working) aur Use dekhein.",
                })}
              </p>
            </div>
          </div>

          {lookupSource === "openfda_live" ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF4FF] px-3 py-1 text-[11px] font-bold text-[#246BFD]">
              <Globe className="h-3.5 w-3.5" />
              OpenFDA Live Result
            </span>
          ) : null}
        </div>

        {/* Search Input + Live OpenFDA Button */}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setExternalResults([]);
                setLookupSource("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && query.trim()) {
                  if (localFiltered.length === 0) {
                    handleSearchOpenFda();
                  } else {
                    onRecordSearch?.(
                      query.trim(),
                      localFiltered[0]?.brand_name || query.trim(),
                      "catalog"
                    );
                  }
                }
              }}
              placeholder={pickLang(lang, {
                en: "Search medicine (e.g. Dolo, Pan-D, PCM 500, Fever, Acidity)...",
                hi: "दवाई या लक्षण सर्च करें (जैसे Dolo, PCM 500, Pan-D, Fever)...",
                hinglish: "Dawai ya bimari search karein (e.g. Dolo, Aceclo, Pan-D, Bukhar)...",
              })}
              className="w-full rounded-2xl border border-slate-200 bg-[#F8FAFC] py-2.5 pl-10 pr-4 text-sm font-semibold text-slate-900 focus:border-[#246BFD] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleSearchOpenFda}
            disabled={searchingExternal || !query.trim()}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[#246BFD] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#1B55DB] disabled:opacity-50 transition cursor-pointer"
          >
            <Globe className="h-4 w-4" />
            <span>
              {searchingExternal
                ? "Searching..."
                : pickLang(lang, {
                    en: "Search OpenFDA API",
                    hi: "OpenFDA से खोजें",
                    hinglish: "Search API",
                  })}
            </span>
          </button>
        </div>

        {/* Your Personal Search History */}
        {recentSearches.length > 0 ? (
          <div className="rounded-2xl border border-blue-100 bg-[#F4F8FF] p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#1E4FD9]">
                <Clock className="h-3.5 w-3.5" />
                {pickLang(lang, {
                  en: "Your Recent Searches",
                  hi: "आपकी पिछली खोजें",
                  hinglish: "Aapki Recent Searches",
                })}
              </span>
              {onClearSearchHistory ? (
                <button
                  type="button"
                  onClick={onClearSearchHistory}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                  Clear
                </button>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {recentSearches.map((item) => (
                <button
                  key={`${item.id}-${item.query_text}`}
                  type="button"
                  onClick={() => setQuery(item.query_text)}
                  className="rounded-full border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-800 hover:border-[#246BFD] hover:text-[#246BFD] transition cursor-pointer"
                >
                  {item.query_text}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {/* Quick Search Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          {QUICK_SEARCH_TERMS.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => {
                setQuery(term);
                onRecordSearch?.(term, term, "chip");
              }}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                query.toLowerCase() === term.toLowerCase()
                  ? "border-[#246BFD] bg-[#246BFD] text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:border-blue-300"
              }`}
            >
              {term}
            </button>
          ))}
        </div>
      </div>

      {/* Results Grid Showing Working + Uses + Salt Composition */}
      {displayList.length === 0 ? (
        <div className="figma-card rounded-3xl p-8 text-center space-y-3">
          <p className="text-sm font-bold text-slate-800">
            {pickLang(lang, {
              en: `No local brand match for "${query}". Click "Search OpenFDA API" above to query the public drug label database.`,
              hi: `"${query}" स्थानीय सूची में नहीं मिली — सार्वजनिक OpenFDA डेटाबेस से खोजने के लिए ऊपर बटन दबाएँ।`,
              hinglish: `"${query}" local list me nahi mili — live OpenFDA drug API check karne ke liye upar button dabayein.`,
            })}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {displayList.map((med, i) => {
            const working = getMedField(med, "working", lang);
            const uses = getMedField(med, "uses", lang) || getMedField(med, "info", lang);

            return (
              <div
                key={`${med.brand_name}-${i}`}
                className="figma-card rounded-3xl p-4 sm:p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3 min-w-0">
                    <PillShapeIcon rawName={med.brand_name} drugClass={med.drug_class} />
                    <div className="min-w-0">
                      <h3 className="text-base font-extrabold text-slate-900 truncate">
                        {med.brand_name}
                      </h3>
                      <span className="inline-block rounded-full bg-[#EEF4FF] px-2.5 py-0.5 text-[10px] font-bold text-[#246BFD]">
                        {med.drug_class}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="rounded-full border border-slate-200 bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                      {med.default_meal || "PC"}
                    </span>
                    {onRecordSearch ? (
                      <button
                        type="button"
                        onClick={() => onRecordSearch(med.brand_name, med.brand_name, "bookmark")}
                        title="Save to search history"
                        className="rounded-full border border-blue-200 bg-[#EEF4FF] p-1.5 text-[#246BFD] hover:bg-[#246BFD] hover:text-white transition cursor-pointer"
                      >
                        <BookmarkPlus className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>
                </div>

                {/* Highlighted Active Salt Composition */}
                <div className="rounded-2xl border border-blue-100 bg-[#F4F8FF] px-3 py-2 flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase text-slate-500 mr-1">
                    <FlaskConical className="h-3.5 w-3.5 text-[#246BFD]" />
                    {pickLang(lang, { en: "Salt:", hi: "सॉल्ट:", hinglish: "Salt:" })}
                  </span>
                  {(med.salts || []).map((s) => (
                    <span
                      key={`${med.brand_name}-${s.salt}`}
                      className="rounded-full border border-blue-200 bg-white px-2.5 py-0.5 text-[11px] font-bold text-slate-900"
                    >
                      {s.salt} {s.mg > 0 ? `${s.mg}mg` : ""}
                    </span>
                  ))}
                </div>

                {/* How It Works (Working Mechanism) */}
                {working ? (
                  <div className="rounded-2xl bg-[#F8FAFC] p-3 space-y-1">
                    <p className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#246BFD]">
                      <Activity className="h-3.5 w-3.5" />
                      {pickLang(lang, {
                        en: "How it Works (Working)",
                        hi: "यह दवाई कैसे काम करती है",
                        hinglish: "Working (Kaise Kaam Karti Hai)",
                      })}
                    </p>
                    <p className="text-xs text-slate-700 leading-relaxed">{working}</p>
                  </div>
                ) : null}

                {/* What It Is Used For */}
                {uses ? (
                  <div className="px-1">
                    <p className="text-xs text-slate-600 leading-relaxed">
                      <strong className="text-slate-900">
                        {pickLang(lang, {
                          en: "Used For:",
                          hi: "किस लिए उपयोग होती है:",
                          hinglish: "Kisliye Use Hoti Hai:",
                        })}
                      </strong>{" "}
                      {uses}
                    </p>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
