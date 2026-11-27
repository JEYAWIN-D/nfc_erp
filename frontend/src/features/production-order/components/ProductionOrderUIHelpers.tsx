import { cn } from "@/lib/utils";
import type { OrderStatus, OrderPriority } from "../types/production-order.types";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const config = {
    draft: { 
      bg: "bg-zinc-500/10", 
      text: "text-zinc-400", 
      border: "border-zinc-500/25", 
      label: "Draft",
      dot: "bg-zinc-400"
    },
    planned: { 
      bg: "bg-blue-500/10", 
      text: "text-blue-400", 
      border: "border-blue-500/30", 
      label: "Planned",
      dot: "bg-blue-400"
    },
    ready_for_production: { 
      bg: "bg-cyan-500/10", 
      text: "text-cyan-400", 
      border: "border-cyan-500/30", 
      label: "Ready For Prod",
      dot: "bg-cyan-400"
    },
    running: { 
      bg: "bg-emerald-500/15", 
      text: "text-emerald-400", 
      border: "border-emerald-500/30", 
      label: "Running",
      dot: "bg-emerald-400 animate-pulse"
    },
    in_progress: { 
      bg: "bg-emerald-500/15", 
      text: "text-emerald-400", 
      border: "border-emerald-500/30", 
      label: "In Progress",
      dot: "bg-emerald-400 animate-pulse"
    },
    qc: { 
      bg: "bg-amber-500/15", 
      text: "text-amber-400", 
      border: "border-amber-500/30", 
      label: "QC Pending",
      dot: "bg-amber-400 animate-pulse"
    },
    paused: { 
      bg: "bg-amber-500/10", 
      text: "text-amber-400", 
      border: "border-amber-500/25", 
      label: "Paused",
      dot: "bg-amber-400"
    },
    completed: { 
      bg: "bg-purple-500/15", 
      text: "text-purple-400", 
      border: "border-purple-500/30", 
      label: "Completed",
      dot: "bg-purple-400"
    },
    delayed: { 
      bg: "bg-rose-500/15", 
      text: "text-rose-400", 
      border: "border-rose-500/30", 
      label: "Delayed",
      dot: "bg-rose-400 animate-pulse"
    },
    closed: { 
      bg: "bg-zinc-800/80", 
      text: "text-zinc-400", 
      border: "border-zinc-700", 
      label: "Closed",
      dot: "bg-zinc-500"
    },
  };
  
  const c = config[status as keyof typeof config] || { 
    bg: "bg-zinc-500/10", 
    text: "text-zinc-400", 
    border: "border-zinc-500/20", 
    label: status || "Unknown",
    dot: "bg-zinc-400"
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border shadow-xs whitespace-nowrap",
        c.bg,
        c.text,
        c.border
      )}
    >
      <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", c.dot)} />
      {c.label}
    </span>
  );
}

export function OrderPriorityBadge({ priority }: { priority: OrderPriority }) {
  const config = {
    low: { 
      bg: "bg-zinc-500/10", 
      text: "text-zinc-400", 
      border: "border-zinc-500/25", 
      label: "Low",
      dot: "bg-zinc-400"
    },
    medium: { 
      bg: "bg-blue-500/10", 
      text: "text-blue-400", 
      border: "border-blue-500/30", 
      label: "Medium",
      dot: "bg-blue-400"
    },
    high: { 
      bg: "bg-amber-500/15", 
      text: "text-amber-400", 
      border: "border-amber-500/30", 
      label: "High",
      dot: "bg-amber-400"
    },
    urgent: { 
      bg: "bg-rose-500/15", 
      text: "text-rose-400", 
      border: "border-rose-500/30", 
      label: "Urgent",
      dot: "bg-rose-400 animate-pulse"
    },
  };
  
  const c = config[priority] || { 
    bg: "bg-zinc-500/10", 
    text: "text-zinc-400", 
    border: "border-zinc-500/20", 
    label: priority || "Unknown",
    dot: "bg-zinc-400"
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border shadow-xs whitespace-nowrap",
        c.bg,
        c.text,
        c.border
      )}
    >
      <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", c.dot)} />
      {c.label}
    </span>
  );
}

export function ProgressBar({ target, completed, defective }: { target: number, completed: number, defective: number }) {
  const safeTarget = target || 1;
  const compPct = Math.min((completed / safeTarget) * 100, 100);
  const defPct = Math.min((defective / safeTarget) * 100, 100 - compPct);

  return (
    <div className="w-full">
      <div className="flex items-center justify-between text-xs font-mono mb-1.5 gap-2">
        <span className="font-semibold text-zinc-200 truncate">
          {completed.toLocaleString()} <span className="text-zinc-500">/</span> {target.toLocaleString()} <span className="text-zinc-500 text-[10px]">pcs</span>
        </span>
        <span className={cn(
          "font-bold text-[11px] px-1.5 py-0.2 rounded-md font-mono shrink-0",
          compPct >= 100 ? "text-purple-400 bg-purple-500/10 border border-purple-500/20" :
          compPct > 0 ? "text-emerald-400 bg-emerald-500/10 border border-emerald-500/20" :
          "text-zinc-400 bg-white/5 border border-white/10"
        )}>
          {Math.round(compPct)}%
        </span>
      </div>
      <div className="h-2 w-full bg-zinc-900 rounded-full overflow-hidden flex border border-white/10 shadow-inner">
        <div 
          className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-400 transition-all duration-500 rounded-full" 
          style={{ width: `${compPct}%` }} 
        />
        {defPct > 0 && (
          <div 
            className="h-full bg-rose-500 transition-all duration-500" 
            style={{ width: `${defPct}%` }} 
            title={`${defective} defective`}
          />
        )}
      </div>
    </div>
  );
}
