import { motion } from 'framer-motion';
import { Users, UserCheck, UserMinus, UserCog } from 'lucide-react';
import { useWorkers } from '../hooks/useWorkers';

const KPI_CONFIG = [
  { id: 'total', label: 'Total Workforce', icon: Users, accent: 'via-blue-500/50', iconColor: 'text-blue-400', badgeColor: 'bg-blue-500/10 text-blue-300 border-blue-500/20' },
  { id: 'present', label: 'Active Present', icon: UserCheck, accent: 'via-emerald-500/50', iconColor: 'text-emerald-400', badgeColor: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20' },
  { id: 'onLeave', label: 'On Leave', icon: UserMinus, accent: 'via-amber-500/50', iconColor: 'text-amber-400', badgeColor: 'bg-amber-500/10 text-amber-300 border-amber-500/20' },
  { id: 'unassigned', label: 'Unallocated', icon: UserCog, accent: 'via-cyan-500/50', iconColor: 'text-cyan-400', badgeColor: 'bg-cyan-500/10 text-cyan-300 border-cyan-500/20' },
];

export function WorkersKPIs() {
  const { data: workers = [] } = useWorkers();

  // Compute stats from data
  const values: Record<string, number> = {
    total: workers.length,
    present: workers.filter(w => w.status === 'active').length,
    onLeave: workers.filter(w => w.status === 'on_leave').length,
    unassigned: workers.filter(w => w.status === 'active' && (!w.currentAssignment || w.currentAssignment === undefined)).length
  };

  return (
    <div className="flex-shrink-0 px-4 sm:px-6 py-4 border-b border-white/10 bg-zinc-950">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        {KPI_CONFIG.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <motion.div
              key={kpi.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="bg-zinc-900/80 border border-white/10 hover:border-white/20 rounded-2xl p-4 shadow-sm backdrop-blur-sm relative overflow-hidden group transition-all"
            >
              <div className={`absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent ${kpi.accent} to-transparent pointer-events-none`} />
              <div className="flex items-center justify-between gap-3 mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-white/40 font-mono">
                  {kpi.label}
                </span>
                <div className={`w-8 h-8 rounded-xl bg-white/5 border border-white/10 ${kpi.iconColor} flex items-center justify-center shrink-0`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl sm:text-3xl font-extrabold font-mono tracking-tight text-white">
                  {values[kpi.id]}
                </span>
                <span className="text-[11px] font-mono text-white/40">Staff</span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
