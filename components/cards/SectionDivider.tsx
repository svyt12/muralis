"use client";

import type { Card } from "@/lib/types";

interface SectionDividerProps {
  card: Card;
}

export default function SectionDivider({ card }: SectionDividerProps) {
  return (
    <div className="flex items-center gap-4 py-2 w-full">
      <div
        className="flex-1 h-px"
        style={{ background: "#EAEAEF" }}
      />
      {card.section_label && (
        <span
          className="font-sans text-xs font-semibold uppercase tracking-widest whitespace-nowrap px-1"
          style={{ color: "#A1A1AA", letterSpacing: "0.12em" }}
        >
          {card.section_label}
        </span>
      )}
      <div
        className="flex-1 h-px"
        style={{ background: "#EAEAEF" }}
      />
    </div>
  );
}
