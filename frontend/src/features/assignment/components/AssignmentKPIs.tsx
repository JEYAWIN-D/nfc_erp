import { motion } from "framer-motion";
import {
  ClipboardList,
  Play,
  CheckCircle2,
  Clock,
  Users,
  Cpu,
  Calendar,
  Percent,
} from "lucide-react";
import { useAssignmentsData } from "../hooks/useAssignmentsData";

const KPI_CONFIG = [
  { id: "total", label: "Total Assigned", icon: ClipboardList, accent: "via-blue-500/50", color: "text-blue-400" },
  { id: "active", label: "Active", icon: Play, accent: "via-emerald-500/50", color: "text-emerald-400" },
  { id: "completed", label: "Completed", icon: CheckCircle2, accent: "via-purple-500/50", color: "text-purple-400" },
  { id: "pending", label: "Pending", icon: Clock, accent: "via-amber-500/50", color: "text-amber-400" },
  { id: "uniqueWorkers", label: "Operators", icon: Users, accent: "via-cyan-500/50", color: "text-cyan-400" },
  { id: "uniqueMachines", label: "Machines", icon: Cpu, accent: "via-rose-500/50", color: "text-rose-400" },
  { id: "todaysAssignments", label: "Today", icon: Calendar, accent: "via-orange-500/50", color: "text-orange-400" },
  { id: "shiftUtilization", label: "Utilization %", icon: Percent, accent: "via-emerald-500/50", color: "text-emerald-400" },
];

export function AssignmentKPIs() {
  const { stats, isLoading } = useAssignmentsData();

  const values: Record<string, number> = {
    total: stats.total,
    active: stats.active,
    completed: stats.completed,
    pending: stats.pending,
    uniqueWorkers: stats.uniqueWorkers,
    uniqueMachines: stats.uniqueMachines,
    todaysAssignments: stats.todaysAssignments,
    shiftUtilization: stats.shiftUtilization,
  };

  if (isLoading) {
    return (
      <div className="flex-shrink-0 px-6 py-4 border-b border-white/10 bg-zinc-950 opacity-50 pointer-events-none">
        <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-3">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-20 rounded-2xl border border-white/10 bg-zinc-900/60 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-shrink-0 px-6 py-4 border-b border-white/10 bg-zinc-950">
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-3">
        {KPI_CONFIG.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <motion.div
              key={kpi.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.03 }}
              className="bg-zinc-900/80 border border-white/10 hover:border-white/20 p-3 rounded-2xl shadow-sm backdrop-blur-sm relative overflow-hidden group transition-all"
            >
              <div className={`absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent ${kpi.accent} to-transparent pointer-events-none`} />
              <div className="flex items-center justify-between gap-1.5 mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-white/40 font-mono truncate">
                  {kpi.label}
                </span>
                <div className={`w-5 h-5 rounded-md bg-white/5 border border-white/10 ${kpi.color} flex items-center justify-center shrink-0`}>
                  <Icon className="w-3 h-3" />
                </div>
              </div>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className={`text-xl sm:text-2xl font-extrabold font-mono tracking-tight ${kpi.color}`}>
                  {values[kpi.id]}{kpi.id === 'shiftUtilization' ? '%' : ''}
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
