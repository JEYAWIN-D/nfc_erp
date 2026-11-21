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
      {/* DASA Tech Emblem Mark Container (crisp white backing for 100% contrast & visibility) */}
      <div
        className={cn(
          "relative flex-shrink-0 rounded-xl bg-white border border-amber-400/60 flex items-center justify-center shadow-md shadow-amber-500/20 transition-transform duration-200 hover:scale-105",
          markDimensions
        )}
      >
        <img
          src="/dasa-mark.png"
          alt="DASA Tech"
          className="w-full h-full object-contain"
        />
        {/* Live System Indicator */}
        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-background animate-pulse" />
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
      {/* High-res DASA Tech logo on crisp white card for 100% contrast */}
      <div className="relative p-5 rounded-3xl bg-white shadow-2xl shadow-amber-500/25 border-2 border-amber-400/40 flex items-center justify-center">
        <img
          src="/dasa-logo.png"
          alt="DASA TECH Software Solutions"
          className="h-24 md:h-32 w-auto object-contain"
        />
      </div>

      {/* App branding */}
      <div className="mt-6 flex flex-col items-center">
        <h1 className="text-4xl md:text-5xl font-black tracking-widest uppercase font-mono bg-gradient-to-r from-amber-300 via-orange-300 to-amber-400 bg-clip-text text-transparent drop-shadow-md">
          TEXNEX
        </h1>
        <p className="text-sm md:text-base font-bold tracking-[0.35em] text-slate-200 uppercase mt-1">
          smart garments
        </p>
        <div className="mt-3 px-4 py-1.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-xs font-black tracking-wider text-amber-300 uppercase shadow-inner">
          Powered by DASA Tech Software Solutions
        </div>
      </div>
    </div>
  );
}
