import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface KPICardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: string;
  trendUp?: boolean;
  colorClass?: string;
  bgClass?: string;
  delay?: number;
}

export function KPICard({ 
  title, 
  value, 
  icon: Icon, 
  trend, 
  trendUp = true,
  colorClass = "text-emerald-400",
  bgClass = "bg-emerald-500/10",
  delay = 0 
}: KPICardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ delay, duration: 0.2 }}
      className="relative overflow-hidden flex flex-col bg-zinc-900/80 border border-white/10 hover:border-white/20 rounded-2xl p-4 shadow-sm backdrop-blur-sm transition-all duration-200 group"
    >
      {/* Top Accent Hairline */}
      <div className={cn("absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-current to-transparent opacity-40 pointer-events-none", colorClass)} />
      
      <div className="flex items-center justify-between mb-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-white/40 font-mono truncate">{title}</span>
        <div className={cn("w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border border-white/10 bg-white/5", colorClass)}>
          <Icon className="w-3.5 h-3.5" />
        </div>
      </div>
      
      <div className="flex items-end justify-between gap-2 mt-auto">
        <motion.div 
          initial={{ opacity: 0, x: -6 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: delay + 0.1 }}
          className="text-2xl sm:text-3xl font-extrabold font-mono tracking-tight text-white"
        >
          {value}
        </motion.div>
        
        {trend && (
          <div className={cn(
            "text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border",
            trendUp ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" : "text-rose-400 bg-rose-500/10 border-rose-500/20"
          )}>
            {trend}
          </div>
        )}
      </div>
    </motion.div>
  );
}
