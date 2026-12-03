"use client";

import { useState } from "react";
import { OverseasBoard } from "@/components/OverseasBoard";
import { StockBoard } from "@/components/StockBoard";
import { t } from "@/lib/i18n";
import type { Locale } from "@/lib/locale";

type StockTab = "buzz" | "drafts";

export function MemberStock({ locale }: { locale: Locale }) {
  const copy = t(locale);
  const [tab, setTab] = useState<StockTab>("buzz");

  return (
    <div>
      <div className="chip-nav mt-8" role="tablist" aria-label={copy.memberNavStock}>
        <button
          type="button"
          role="tab"
          className={`chip ${tab === "buzz" ? "chip-active" : ""}`}
          aria-selected={tab === "buzz"}
          onClick={() => setTab("buzz")}
        >
          {copy.memberNavOverseas}
        </button>
        <button
          type="button"
          role="tab"
          className={`chip ${tab === "drafts" ? "chip-active" : ""}`}
          aria-selected={tab === "drafts"}
          onClick={() => setTab("drafts")}
        >
          {copy.stockTabDrafts}
        </button>
      </div>
      {tab === "buzz" ? <OverseasBoard locale={locale} /> : <StockBoard />}
    </div>
  );
}
