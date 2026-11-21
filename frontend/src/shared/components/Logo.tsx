import { cn } from "@/lib/utils";

export interface LogoProps {
  collapsed?: boolean;
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
  showPoweredBy?: boolean;
  showTagline?: boolean;
  variant?: "default" | "full" | "stacked";
}

export function Logo({
  collapsed = false,
  className,
  size = "md",
  showPoweredBy = true,
  showTagline = true,
}: LogoProps) {
  // Sizing definitions
  const markDimensions = {
    sm: "w-7 h-7 p-0.5",
    md: "w-9 h-9 p-1",
    lg: "w-12 h-12 p-1.5",
    xl: "w-16 h-16 p-2",
  }[size];

  const titleSizes = {
    sm: "text-sm",
    md: "text-[15px]",
    lg: "text-xl",
    xl: "text-2xl",
  }[size];

  const subtitleSizes = {
    sm: "text-[8px]",
    md: "text-[9px]",
    lg: "text-[10px]",
    xl: "text-xs",
  }[size];

  const poweredSizes = {
    sm: "text-[7px]",
    md: "text-[8px]",
    lg: "text-[9px]",
    xl: "text-[10px]",
  }[size];

  return (
    <div className={cn("flex items-center gap-2.5 select-none", className)}>
      {/* DASA Tech Emblem Mark Container */}
      <div
        className={cn(
          "relative flex-shrink-0 rounded-xl bg-gradient-to-br from-amber-500/15 via-orange-500/10 to-red-500/15 border border-amber-500/30 flex items-center justify-center shadow-md shadow-amber-500/10 backdrop-blur-sm transition-transform duration-200 hover:scale-105",
          markDimensions
        )}
      >
        <img
          src="/dasa-mark.png"
          alt="DASA Tech"
          className="w-full h-full object-contain filter drop-shadow-[0_2px_6px_rgba(217,119,6,0.35)]"
        />
        {/* Live System Indicator */}
        <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-emerald-400 rounded-full ring-2 ring-background animate-pulse" />
      </div>

      {/* Brand Typography */}
      {!collapsed && (
        <div className="flex flex-col leading-none">
          {/* Main Title: TEXNEX */}
          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                "font-black tracking-wider uppercase font-mono bg-gradient-to-r from-amber-400 via-orange-300 to-amber-200 bg-clip-text text-transparent drop-shadow-sm",
                titleSizes
              )}
            >
              TEXNEX
            </span>
          </div>

          {/* Subtitle: SMART GARMENTS */}
          {showTagline && (
            <span
              className={cn(
                "font-bold tracking-[0.2em] text-foreground/80 uppercase mt-0.5",
                subtitleSizes
              )}
            >
              smart garments
            </span>
          )}

          {/* Attribution: POWERED BY DASA */}
          {showPoweredBy && (
            <span
              className={cn(
                "font-semibold tracking-wider text-amber-500/90 uppercase mt-0.5 flex items-center gap-1",
                poweredSizes
              )}
            >
              <span>powered by</span>
              <span className="font-extrabold text-amber-400">dasa</span>
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function DasaBrandSplash({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col items-center text-center", className)}>
      {/* High-res tight DASA Tech logo */}
      <div className="relative p-3.5 rounded-3xl bg-gradient-to-b from-amber-500/15 via-zinc-900/60 to-zinc-950/80 border border-amber-500/30 shadow-2xl shadow-amber-500/15 backdrop-blur-md">
        <img
          src="/dasa-logo-tight.png"
          alt="DASA TECH Software Solutions"
          className="h-24 md:h-28 w-auto object-contain drop-shadow-[0_8px_25px_rgba(245,158,11,0.35)]"
        />
      </div>

      {/* App branding */}
      <div className="mt-5 flex flex-col items-center">
        <h1 className="text-3xl md:text-4xl font-black tracking-widest uppercase font-mono bg-gradient-to-r from-amber-300 via-orange-300 to-amber-400 bg-clip-text text-transparent drop-shadow-md">
          TEXNEX
        </h1>
        <p className="text-xs md:text-sm font-bold tracking-[0.3em] text-slate-300 uppercase mt-1">
          smart garments
        </p>
        <div className="mt-2.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-[11px] font-bold tracking-wider text-amber-400 uppercase shadow-inner">
          Powered by DASA
        </div>
      </div>
    </div>
  );
}
