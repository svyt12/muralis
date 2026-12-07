"use client";

import { saveViewMode } from "@/lib/utils";
import type { ViewMode } from "@/lib/types";

interface ViewSwitcherProps {
  slug: string;
  current: ViewMode;
  onChange: (mode: ViewMode) => void;
}

const VIEWS: { key: ViewMode; label: string }[] = [
  { key: "stream", label: "Stream" },
  { key: "moodboard", label: "Moodboard" },
  { key: "leaderboard", label: "Leaderboard" },
];

export default function ViewSwitcher({ slug, current, onChange }: ViewSwitcherProps) {
  function handleChange(mode: ViewMode) {
    onChange(mode);
    saveViewMode(slug, mode);
  }

  return (
    <div className="view-pill" role="group" aria-label="View layout switcher">
      {VIEWS.map(({ key, label }) => (
        <button
          key={key}
          type="button"
          onClick={() => handleChange(key)}
          className={`view-pill-btn ${current === key ? "active" : ""}`}
          aria-pressed={current === key}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
