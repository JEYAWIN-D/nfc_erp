import { motion } from "framer-motion";
import { Users, UserX, Clock, UserMinus, LogOut, Timer, Percent } from "lucide-react";
import { useAttendanceRecords } from "../hooks/useAttendanceData";

const KPI_CONFIG = [
  { id: "present", label: "Present", icon: Users, accent: "via-emerald-500/50", color: "text-emerald-400" },
  { id: "absent", label: "Absent", icon: UserX, accent: "via-rose-500/50", color: "text-rose-400" },
  { id: "late", label: "Late", icon: Clock, accent: "via-amber-500/50", color: "text-amber-400" },
  { id: "onLeave", label: "On Leave", icon: UserMinus, accent: "via-blue-500/50", color: "text-blue-400" },
  { id: "checkedOut", label: "Checked Out", icon: LogOut, accent: "via-purple-500/50", color: "text-purple-400" },
  { id: "overtime", label: "Overtime", icon: Timer, accent: "via-orange-500/50", color: "text-orange-400" },
  { id: "attendancePercentage", label: "Rate", icon: Percent, accent: "via-cyan-500/50", color: "text-cyan-400" },
];

export function AttendanceKPIs() {
  const { stats, isLoading } = useAttendanceRecords();

  const values: Record<string, number> = {
    present: stats.present,
    absent: stats.absent,
    late: stats.late,
    onLeave: stats.onLeave,
    checkedOut: stats.checkedOut,
    overtime: stats.overtime,
    attendancePercentage: stats.attendancePercentage,
  };

  if (isLoading) {
    return (
      <div className="flex-shrink-0 px-6 py-4 border-b border-white/10 bg-zinc-950 opacity-50 pointer-events-none">
        <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
          {[...Array(7)].map((_, i) => (
            <div key={i} className="h-20 rounded-2xl border border-white/10 bg-zinc-900/60 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-shrink-0 px-6 py-4 border-b border-white/10 bg-zinc-950">
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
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
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-white/40 font-mono truncate">
                  {kpi.label}
                </span>
                <div className={`w-6 h-6 rounded-lg bg-white/5 border border-white/10 ${kpi.color} flex items-center justify-center shrink-0`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className={`text-xl sm:text-2xl font-extrabold font-mono tracking-tight ${kpi.color}`}>
                  {values[kpi.id]}{kpi.id === 'attendancePercentage' ? '%' : ''}
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
