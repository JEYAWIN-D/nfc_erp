import { motion } from "framer-motion";
import { Users, UserCheck, Lock, ShieldCheck, Settings, Package } from "lucide-react";
import { useUserRecords } from "../hooks/useUserData";

export function UserKPIs() {
  const { stats } = useUserRecords();

  const KPI_CONFIG = [
    { id: "total", label: "Total Users", value: stats.total, icon: Users, accent: "via-blue-500/50", color: "text-blue-400" },
    { id: "active", label: "Active", value: stats.active, icon: UserCheck, accent: "via-emerald-500/50", color: "text-emerald-400" },
    { id: "locked", label: "Locked", value: stats.locked, icon: Lock, accent: "via-rose-500/50", color: "text-rose-400" },
    { id: "admins", label: "Administrators", value: stats.admins, icon: ShieldCheck, accent: "via-purple-500/50", color: "text-purple-400" },
    { id: "supervisors", label: "Supervisors", value: stats.supervisors, icon: Settings, accent: "via-amber-500/50", color: "text-amber-400" },
    { id: "operators", label: "Operators", value: stats.operators, icon: Package, accent: "via-cyan-500/50", color: "text-cyan-400" },
  ];

  return (
    <div className="flex-shrink-0 px-6 py-4 border-b border-white/10 bg-zinc-950">
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        {KPI_CONFIG.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <motion.div
              key={kpi.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
              className="bg-zinc-900/80 border border-white/10 hover:border-white/20 p-3.5 rounded-2xl shadow-sm backdrop-blur-sm relative overflow-hidden group transition-all"
            >
              <div className={`absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent ${kpi.accent} to-transparent pointer-events-none`} />
              <div className="flex items-center justify-between gap-1.5 mb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-white/40 font-mono truncate">
                  {kpi.label}
                </span>
                <div className={`w-6 h-6 rounded-lg bg-white/5 border border-white/10 ${kpi.color} flex items-center justify-center shrink-0`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-xl sm:text-2xl font-extrabold font-mono tracking-tight text-white">
                  {kpi.value.toLocaleString()}
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
