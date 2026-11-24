import { useState, useRef, useEffect } from "react";
import { Type, ZoomIn, ZoomOut, RotateCcw, Check } from "lucide-react";
import { useFontSize, FONT_SIZE_PRESETS } from "../hooks/useFontSize";
import { cn } from "@/lib/utils";

export function FontSizeController() {
  const {
    currentPx,
    scalePercent,
    setFontSize,
    increaseFontSize,
    decreaseFontSize,
    resetFontSize,
  } = useFontSize();

  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={containerRef}>
      {/* Quick Access Bar */}
      <div className="flex items-center bg-zinc-900/80 border border-white/10 rounded-lg p-0.5 shadow-sm">
        <button
          onClick={decreaseFontSize}
          title="Decrease Font Size (A-)"
          aria-label="Decrease Font Size"
          className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded transition-colors text-xs font-semibold flex items-center justify-center min-w-[24px]"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={() => setIsOpen(!isOpen)}
          title={`Font Size: ${scalePercent}% (${currentPx}px). Click for presets.`}
          className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-zinc-200 hover:text-white hover:bg-white/5 rounded transition-colors"
        >
          <Type className="w-3.5 h-3.5 text-blue-400" />
          <span className="font-mono text-[11px]">{scalePercent}%</span>
        </button>

        <button
          onClick={increaseFontSize}
          title="Increase Font Size (A+)"
          aria-label="Increase Font Size"
          className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded transition-colors text-xs font-semibold flex items-center justify-center min-w-[24px]"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Preset Menu Dropdown */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-56 bg-zinc-950 border border-white/10 rounded-xl shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 duration-100">
          <div className="px-2 py-1.5 mb-1 border-b border-white/10 flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-300">App Font Scale</span>
            <button
              onClick={() => {
                resetFontSize();
                setIsOpen(false);
              }}
              title="Reset to default 110%"
              className="text-[11px] text-zinc-400 hover:text-blue-400 flex items-center gap-1 transition-colors"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          </div>

          <div className="space-y-0.5">
            {FONT_SIZE_PRESETS.map((preset) => {
              const isSelected = Math.abs(preset.px - currentPx) < 0.8;
              return (
                <button
                  key={preset.id}
                  onClick={() => {
                    setFontSize(preset.px);
                    setIsOpen(false);
                  }}
                  className={cn(
                    "w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors text-left",
                    isSelected
                      ? "bg-blue-600/20 text-blue-400 font-semibold border border-blue-500/30"
                      : "text-zinc-300 hover:bg-white/5 hover:text-white"
                  )}
                >
                  <span className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-zinc-400">
                      {preset.scalePercent}%
                    </span>
                    <span>{preset.label}</span>
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-blue-400" />}
                </button>
              );
            })}
          </div>

          <div className="mt-2 pt-2 border-t border-white/10 px-2 flex items-center justify-between text-[11px] text-zinc-500">
            <span>Root Size</span>
            <span className="font-mono font-medium text-zinc-400">{currentPx}px</span>
          </div>
        </div>
      )}
    </div>
  );
}
