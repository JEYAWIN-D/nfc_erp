import { motion, AnimatePresence } from "framer-motion";
import { DasaBrandSplash } from "./Logo";

interface LoadingScreenProps {
  isVisible: boolean;
}

export function LoadingScreen({ isVisible }: LoadingScreenProps) {
  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: "easeInOut" }}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-zinc-950 text-white"
        >
          {/* Subtle grid and ambient backdrop */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(245,158,11,0.06)_0%,transparent_70%)]" />
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBzdHJva2U9InJnYmEoMjU1LDI1NSwyNTUsMC4wNCkiIHN0cm9rZS13aWR0aD0iMSI+PHBhdGggZD0iTTAgNDBMNDAgMCIvPjxwYXRoIGQ9Ik0wIDBMNDAgNDAiLz48L2c+PC9zdmc+')] opacity-60" />

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="relative flex flex-col items-center gap-7 px-4 z-10"
          >
            {/* DASA Tech Brand Logo & TEXNEX Heading */}
            <DasaBrandSplash />

            {/* Loading label */}
            <div className="flex flex-col items-center gap-3 mt-2">
              <motion.p
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="text-xs text-amber-300/80 font-bold tracking-[0.25em] uppercase font-mono"
              >
                Initializing Smart Garments ERP...
              </motion.p>

              {/* Progress bar with metallic amber/orange gradient */}
              <div className="w-64 h-1.5 bg-zinc-900 border border-white/5 rounded-full overflow-hidden shadow-inner">
                <motion.div
                  initial={{ width: "0%" }}
                  animate={{ width: "100%" }}
                  transition={{ duration: 1.8, ease: "easeInOut" }}
                  className="h-full bg-gradient-to-r from-amber-500 via-orange-500 to-amber-300 rounded-full shadow-[0_0_12px_rgba(245,158,11,0.5)]"
                />
              </div>
            </div>

            {/* Company tagline */}
            <p className="text-[11px] text-white/50 tracking-wider font-medium text-center">
              &quot;TEXNEX&quot; Smart Garments • Powered by DASA Tech Software Solutions
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
