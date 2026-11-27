import { motion } from "framer-motion";
import { PackageOpen, Activity, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import { useBundles } from "../hooks/useBundles";

export function BundleKPIs() {
  const { data: bundles = [] } = useBundles();

  const stats = {
    total: bundles.length,
    inProgress: bundles.filter(b => b.status === "in_progress").length,
    completed: bundles.filter(b => b.status === "completed").length,
    rejected: bundles.filter(b => b.status === "rejected").length,
    delayed: bundles.filter(b => b.status === "delayed").length,
  };

  const KPI_CONFIG = [
    { id: "total", label: "Total Bundles", value: stats.total, icon: PackageOpen, accent: "via-blue-500/50", color: "text-blue-400" },
    { id: "in_progress", label: "In Progress", value: stats.inProgress, icon: Activity, accent: "via-emerald-500/50", color: "text-emerald-400" },
    { id: "completed", label: "Completed", value: stats.completed, icon: CheckCircle2, accent: "via-purple-500/50", color: "text-purple-400" },
    { id: "rejected", label: "Rejected", value: stats.rejected, icon: XCircle, accent: "via-rose-500/50", color: "text-rose-400" },
    { id: "delayed", label: "Delayed", value: stats.delayed, icon: AlertTriangle, accent: "via-amber-500/50", color: "text-amber-400" },
  ];

  return (
    <div className="flex-shrink-0 px-6 py-4 border-b border-white/10 bg-zinc-950">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {KPI_CONFIG.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <motion.div
              key={kpi.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
              className="bg-zinc-900/80 border border-white/10 hover:border-white/20 p-4 rounded-2xl shadow-sm backdrop-blur-sm relative overflow-hidden group transition-all"
            >
              <div className={`absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent ${kpi.accent} to-transparent pointer-events-none`} />
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-white/40 font-mono truncate">
                  {kpi.label}
                </span>
                <div className={`w-7 h-7 rounded-xl bg-white/5 border border-white/10 ${kpi.color} flex items-center justify-center shrink-0`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="flex items-baseline gap-1 mt-1">
                <span className={`text-2xl sm:text-3xl font-extrabold font-mono tracking-tight text-white`}>
                  {kpi.value.toLocaleString()}
                </span>
                <span className="text-[11px] font-mono text-white/40">Batches</span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
