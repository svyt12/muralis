"use client";

import { PASTEL_COLORS } from "@/lib/types";

interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;
}

export default function ColorPicker({ value, onChange }: ColorPickerProps) {
  return (
    <div>
      <p
        className="text-xs font-sans font-medium mb-2.5"
        style={{ color: "#71717A" }}
      >
        Card color
      </p>
      <div className="flex gap-2 flex-wrap">
        {PASTEL_COLORS.map((color) => (
          <button
            key={color.value}
            type="button"
            onClick={() => onChange(color.value)}
            className={`color-swatch ${value === color.value ? "selected" : ""}`}
            style={{
              backgroundColor: color.value,
              borderColor: value === color.value ? "#18181B" : "transparent",
            }}
            title={color.label}
            aria-label={`${color.label}${value === color.value ? " (selected)" : ""}`}
          />
        ))}
      </div>
    </div>
  );
}
