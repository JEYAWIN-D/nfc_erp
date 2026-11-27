import { motion } from "framer-motion";
import { 
  ClipboardList, 
  PlayCircle, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  Package,
  TrendingUp
} from "lucide-react";
import { useProductionOrders } from "../hooks/useProductionOrderData";

export function ProductionOrderKPIs() {
  const { stats, isLoading } = useProductionOrders();

  const KPI_CONFIG = [
    {
      id: "total",
      label: "Total Orders",
      value: stats.total,
      subtext: "All customer contracts",
      icon: ClipboardList,
      accentColor: "text-blue-400",
      accentBorder: "group-hover:border-blue-500/30",
      iconBg: "bg-blue-500/10 text-blue-400 border-blue-500/20",
      dot: "bg-blue-400",
    },
    {
      id: "running",
      label: "Running Orders",
      value: stats.running,
      subtext: "Active in sewing lines",
      icon: PlayCircle,
      accentColor: "text-emerald-400",
      accentBorder: "group-hover:border-emerald-500/30",
      iconBg: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
      dot: "bg-emerald-400 animate-pulse",
    },
    {
      id: "completed",
      label: "Completed Orders",
      value: stats.completed,
      subtext: "Finished & verified",
      icon: CheckCircle2,
      accentColor: "text-purple-400",
      accentBorder: "group-hover:border-purple-500/30",
      iconBg: "bg-purple-500/10 text-purple-400 border-purple-500/20",
      dot: "bg-purple-400",
    },
    {
      id: "pending",
      label: "Pending Orders",
      value: stats.pending,
      subtext: "Awaiting line allocation",
      icon: Clock,
      accentColor: "text-zinc-300",
      accentBorder: "group-hover:border-zinc-500/30",
      iconBg: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
      dot: "bg-zinc-400",
    },
    {
      id: "delayed",
      label: "Delayed Orders",
      value: stats.delayed,
      subtext: "Schedule intervention",
      icon: AlertTriangle,
      accentColor: "text-rose-400",
      accentBorder: "group-hover:border-rose-500/30",
      iconBg: "bg-rose-500/10 text-rose-400 border-rose-500/20",
      dot: "bg-rose-400 animate-pulse",
    },
    {
      id: "output",
      label: "Today's Output",
      value: stats.todaysOutput.toLocaleString(),
      subtext: "Garment pcs sewn",
      icon: Package,
      accentColor: "text-amber-400",
      accentBorder: "group-hover:border-amber-500/30",
      iconBg: "bg-amber-500/10 text-amber-400 border-amber-500/20",
      dot: "bg-amber-400",
    },
  ];

  if (isLoading) {
    return (
      <div className="flex-shrink-0 px-4 sm:px-6 py-4 border-b border-white/10 bg-zinc-950/70">
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-24 rounded-2xl border border-white/10 bg-zinc-900/60 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-shrink-0 px-4 sm:px-6 py-4 border-b border-white/10 bg-zinc-950/70">
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
        {KPI_CONFIG.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <motion.div
              key={kpi.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.03, duration: 0.2 }}
              whileHover={{ y: -2, transition: { duration: 0.15 } }}
              className={`group flex flex-col justify-between p-4 rounded-2xl bg-zinc-900/80 border border-white/10 ${kpi.accentBorder} shadow-sm backdrop-blur-sm transition-all duration-200 relative overflow-hidden`}
            >
              {/* Subtle top edge hairline */}
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-white/[0.06] group-hover:bg-white/20 transition-colors" />

              {/* Header row: Label & Icon */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider truncate">
                  {kpi.label}
                </span>
                <div className={`p-2 rounded-xl border ${kpi.iconBg} flex-shrink-0 shadow-xs`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
              </div>

              {/* Metric Value */}
              <div className="mt-2 mb-1">
                <span className="text-2xl sm:text-3xl font-mono font-bold text-white tracking-tight">
                  {kpi.value}
                </span>
              </div>

              {/* Subtext info */}
              <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 font-medium truncate">
                <span className={`w-1.5 h-1.5 rounded-full ${kpi.dot} flex-shrink-0`} />
                <span className="truncate">{kpi.subtext}</span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
