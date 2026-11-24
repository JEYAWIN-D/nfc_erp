import { useState, useEffect, useCallback } from "react";

export interface FontSizePreset {
  id: string;
  label: string;
  px: number;
  scalePercent: number;
}

export const FONT_SIZE_PRESETS: FontSizePreset[] = [
  { id: "compact", label: "Compact", px: 14.5, scalePercent: 90 },
  { id: "default", label: "Default", px: 16, scalePercent: 100 },
  { id: "comfortable", label: "Comfortable (Large)", px: 17.5, scalePercent: 110 },
  { id: "large", label: "Very Large", px: 19.5, scalePercent: 122 },
  { id: "xlarge", label: "Maximum", px: 22, scalePercent: 138 },
];

const STORAGE_KEY = "texnex_app_font_size";
const DEFAULT_PX = 17.5; // Start on comfortable 17.5px (110%) so text is clear and readable

export function applyRootFontSize(px: number) {
  if (typeof document !== "undefined") {
    document.documentElement.style.fontSize = `${px}px`;
    document.documentElement.style.setProperty("--app-font-scale", `${(px / 16).toFixed(2)}`);
  }
}

export function useFontSize() {
  const [currentPx, setCurrentPx] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = parseFloat(saved);
        if (!isNaN(parsed) && parsed >= 12 && parsed <= 26) {
          return parsed;
        }
      }
    }
    return DEFAULT_PX;
  });

  // Apply on mount and state changes
  useEffect(() => {
    applyRootFontSize(currentPx);
    try {
      localStorage.setItem(STORAGE_KEY, String(currentPx));
    } catch {}
  }, [currentPx]);

  const setFontSize = useCallback((px: number) => {
    const clamped = Math.min(Math.max(px, 13), 26);
    setCurrentPx(clamped);
  }, []);

  const increaseFontSize = useCallback(() => {
    setCurrentPx((prev) => {
      const next = Math.min(prev + 1.5, 26);
      return Math.round(next * 10) / 10;
    });
  }, []);

  const decreaseFontSize = useCallback(() => {
    setCurrentPx((prev) => {
      const next = Math.max(prev - 1.5, 13);
      return Math.round(next * 10) / 10;
    });
  }, []);

  const resetFontSize = useCallback(() => {
    setCurrentPx(DEFAULT_PX);
  }, []);

  const currentPreset = FONT_SIZE_PRESETS.find((p) => Math.abs(p.px - currentPx) < 0.8) || null;
  const scalePercent = Math.round((currentPx / 16) * 100);

  return {
    currentPx,
    scalePercent,
    currentPreset,
    presets: FONT_SIZE_PRESETS,
    setFontSize,
    increaseFontSize,
    decreaseFontSize,
    resetFontSize,
  };
}
