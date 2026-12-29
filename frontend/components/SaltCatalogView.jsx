"use client";

import React, { useMemo, useState } from "react";
import { Search } from "lucide-react";

import PillShapeIcon from "./PillShapeIcon";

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
    <section className="rounded-xl border border-[#161615] bg-[#FFFDF9] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#161615] bg-[#EAE5DA]/60 px-5 py-4">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-stone-500">
            INDIAN PHARMACOPOEIA INDEX // {catalog.length} BRANDS
          </span>
          <h2 className="font-editorial text-xl font-bold text-[#161615]">
            {lang === "hi"
              ? "Verified Medicine & Active Salt Registry"
              : "Active Salt Reference Ledger"}
          </h2>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              lang === "hi"
                ? "Brand ya salt khojein (e.g. Paracetamol)..."
                : "Filter brand or active salt..."
            }
            className="w-full rounded-lg border border-[#161615] bg-[#FFFDF9] py-2 pl-9 pr-3 font-mono text-xs font-medium text-[#161615] focus:outline-none focus:ring-2 focus:ring-[#161615]/20"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 divide-y md:divide-y-0 md:gap-px bg-[#D4CEC1]">
        {filtered.map((med) => (
          <div key={med.brand_name} className="bg-[#FFFDF9] p-4 space-y-2.5 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <PillShapeIcon rawName={med.brand_name} drugClass={med.drug_class} />
                  <div>
                    <h3 className="text-sm font-bold text-[#161615]">{med.brand_name}</h3>
                    <span className="font-mono text-[10px] font-semibold uppercase text-stone-500">
                      {med.drug_class}
                    </span>
                  </div>
                </div>
                <span className="shrink-0 rounded border border-[#161615] bg-[#EAE5DA] px-2 py-0.5 font-mono text-[10px] font-bold text-[#161615]">
                  {med.default_meal}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(med.salts || []).map((s) => (
                  <span
                    key={`${med.brand_name}-${s.salt}`}
                    className="rounded border border-[#1B5E3F]/30 bg-[#EEF6F1] px-2 py-0.5 font-mono text-[11px] font-bold text-[#1B5E3F]"
                  >
                    {s.salt} {s.mg > 0 ? `${s.mg}mg` : ""}
                  </span>
                ))}
              </div>
            </div>

            <p className="text-xs leading-relaxed text-stone-600 pt-1">
              {lang === "hi" ? med.info_hi : med.info_en}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
