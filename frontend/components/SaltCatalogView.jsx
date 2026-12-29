"use client";

import React, { useMemo, useState } from "react";
import { Database, Search, ShieldCheck } from "lucide-react";

export default function SaltCatalogView({ catalog, lang }) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter((med) => {
      const saltNames = (med.salts || []).map((s) => s.salt.toLowerCase()).join(" ");
      return (
        med.brand_name.toLowerCase().includes(q) ||
        (med.drug_class || "").toLowerCase().includes(q) ||
        saltNames.includes(q)
      );
    });
  }, [catalog, query]);

  return (
    <section className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xs space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              {lang === "hi"
                ? "Verified Indian Medicine & Active Salt Database"
                : "Verified Indian Medicine & Active Salt Registry"}
            </h2>
            <p className="text-xs text-slate-500">
              {lang === "hi"
                ? `${catalog.length} popular Indian brands aur unke active salts ka deterministic rule index.`
                : `${catalog.length} Indian brands mapped deterministically to generic salts & safe meal timing.`}
            </p>
          </div>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              lang === "hi"
                ? "Brand ya salt khojein (e.g. Paracetamol)..."
                : "Search brand or active salt..."
            }
            className="w-full rounded-2xl border border-slate-200 bg-[#F8FAFB] py-2 pl-9 pr-3 text-xs font-medium text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {filtered.map((med) => (
          <div
            key={med.brand_name}
            className="rounded-2xl border border-slate-200/80 bg-[#FBFDFC] p-4 space-y-2.5 hover:border-teal-300 transition"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">{med.brand_name}</h3>
                <span className="text-[11px] font-semibold text-teal-800">{med.drug_class}</span>
              </div>
              <span className="shrink-0 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[10px] font-bold text-slate-700">
                {med.default_meal}
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(med.salts || []).map((s) => (
                <span
                  key={`${med.brand_name}-${s.salt}`}
                  className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-900"
                >
                  <ShieldCheck className="h-3 w-3 text-teal-600" />
                  {s.salt} {s.mg > 0 ? `${s.mg}mg` : ""}
                </span>
              ))}
            </div>

            <p className="text-xs leading-relaxed text-slate-600">
              {lang === "hi" ? med.info_hi : med.info_en}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
