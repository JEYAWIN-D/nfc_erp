import { Outlet } from "react-router-dom";
import { motion } from "framer-motion";
import { Logo } from "@/shared/components/Logo";

export function AuthLayout() {
  return (
    <div className="min-h-screen bg-background flex">
      {/* Left panel – branding */}
      <div className="hidden lg:flex w-1/2 bg-gradient-to-br from-zinc-950 via-slate-900 to-zinc-950 flex-col justify-between p-12 relative overflow-hidden border-r border-white/5">
        {/* Ambient background glow and grid lines */}
        <div className="absolute top-0 left-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-orange-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:40px_40px]" />

        {/* Top Logo */}
        <div className="relative z-10">
          <Logo size="lg" />
        </div>

        {/* Center content */}
        <div className="relative z-10 my-auto py-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            {/* DASA Tech enterprise banner */}
            <div className="mb-6 flex items-center gap-4 px-4 py-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/25 backdrop-blur-md w-fit shadow-lg shadow-amber-950/20">
              <img
                src="/dasa-logo-tight.png"
                alt="DASA TECH"
                className="h-8 w-auto object-contain"
              />
              <div className="h-5 w-px bg-amber-500/30" />
              <span className="text-[11px] font-bold text-amber-300 tracking-wider uppercase font-mono">
                Apparel MES &amp; ERP
              </span>
            </div>

            <h1 className="text-5xl font-black text-white leading-tight mb-4 tracking-tight">
              <span className="bg-gradient-to-r from-amber-300 via-orange-300 to-amber-400 bg-clip-text text-transparent font-mono">
                TEXNEX
              </span>
              <br />
              <span className="text-3xl font-bold text-slate-100 tracking-normal">
                Smart Garments
              </span>
            </h1>

            <p className="text-slate-300 text-base leading-relaxed max-w-lg">
              Next-generation real-time garment production tracking, IoT edge telemetry, NFC attendance, and inline quality control.
            </p>

            <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-amber-400/90 tracking-wide uppercase">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Powered by DASA Tech Software Solutions</span>
            </div>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="grid grid-cols-3 gap-4 mt-10"
          >
            {[
              { label: "Workers Tracked", value: "500+" },
              { label: "Machines Live", value: "120+" },
              { label: "Bundles/Day", value: "2,000+" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="bg-white/5 rounded-2xl p-4 border border-white/10 backdrop-blur-sm shadow-inner"
              >
                <p className="text-2xl font-black text-white font-mono">{stat.value}</p>
                <p className="text-xs text-slate-400 mt-1 font-medium">{stat.label}</p>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Footer */}
        <div className="relative z-10 flex items-center justify-between text-xs text-slate-400 border-t border-white/5 pt-4">
          <p>© {new Date().getFullYear()} &quot;TEXNEX&quot; Smart Garments. All rights reserved.</p>
          <p className="font-semibold text-amber-400/80">Powered by DASA</p>
        </div>
      </div>

      {/* Right panel – auth form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-background">
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-md"
        >
          <Outlet />
        </motion.div>
      </div>
    </div>
  );
}
