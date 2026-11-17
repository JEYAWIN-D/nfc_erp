import React from "react";
import { motion } from "framer-motion";
import { 
  Building2, 
  Users, 
  Cpu, 
  MapPin, 
  Calendar, 
  Clock, 
  Printer, 
  Settings, 
  ArrowRight, 
  CheckCircle2, 
  AlertCircle, 
  Layers,
  Sparkles
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ProductionOrder } from "../../production-order/types/production-order.types";
import { cn } from "@/lib/utils";

interface PlanningOrderCardProps {
  order: ProductionOrder;
  onManageAllocations: (order: ProductionOrder) => void;
  onPrint: (order: ProductionOrder) => void;
}

export function PlanningOrderCard({ order, onManageAllocations, onPrint }: PlanningOrderCardProps) {
  const targetQty = order.targetQuantity || 0;
  const allocatedQty = order.totalAllocatedQuantity ?? 0;
  const completedQty = order.completedQuantity || 0;
  const pendingQty = order.pendingAllocationQuantity ?? Math.max(0, targetQty - allocatedQty);
  const balanceQty = order.balanceQuantity ?? Math.max(0, targetQty - completedQty);

  const staffCount = order.allocatedStaffCount ?? order.allocations?.workersCount ?? 0;
  const machinesCount = order.allocatedMachinesCount ?? order.allocations?.machinesCount ?? 0;
  const locationsCount = order.allocatedLocationsCount ?? (staffCount > 0 ? 1 : 0);

  const allocationPercent = targetQty > 0 ? Math.min(100, Math.round((allocatedQty / targetQty) * 100)) : 0;
  const completionPercent = targetQty > 0 ? Math.min(100, Math.round((completedQty / targetQty) * 100)) : 0;

  // Resolve status badge details
  const getStatusBadge = () => {
    const rawStatus = (order.allocationStatus || order.status || "").toUpperCase();
    if (rawStatus.includes("CANCEL")) {
      return { label: "Cancelled", className: "bg-zinc-800 text-zinc-400 border-zinc-700" };
    }
    if (rawStatus.includes("HOLD") || rawStatus.includes("PAUSED")) {
      return { label: "On Hold", className: "bg-rose-950/60 text-rose-300 border-rose-600/40" };
    }
    if (completedQty >= targetQty && targetQty > 0) {
      return { label: "Completed", className: "bg-purple-950/60 text-purple-300 border-purple-600/40" };
    }
    if (completedQty > 0) {
      return { label: "In Progress", className: "bg-emerald-950/60 text-emerald-300 border-emerald-600/40" };
    }
    if (allocatedQty >= targetQty && targetQty > 0) {
      return { label: "Fully Allocated", className: "bg-blue-950/60 text-blue-300 border-blue-600/40" };
    }
    if (allocatedQty > 0) {
      return { label: "Partially Allocated", className: "bg-amber-950/60 text-amber-300 border-amber-600/40" };
    }
    return { label: "Not Allocated", className: "bg-zinc-800 text-zinc-300 border-zinc-700" };
  };

  const statusBadge = getStatusBadge();

  const getPriorityBadge = (p: string) => {
    switch (p?.toLowerCase()) {
      case "urgent":
        return <Badge className="bg-rose-500/20 text-rose-300 border-rose-500/30 text-[10px] font-bold uppercase">Urgent</Badge>;
      case "high":
        return <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30 text-[10px] font-bold uppercase">High</Badge>;
      case "medium":
        return <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30 text-[10px] font-bold uppercase">Medium</Badge>;
      default:
        return <Badge className="bg-zinc-500/20 text-zinc-300 border-zinc-500/30 text-[10px] font-bold uppercase">Low</Badge>;
    }
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "N/A";
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    } catch {
      return dateStr;
    }
  };

  return (
    <motion.div
      whileHover={{ y: -3, transition: { duration: 0.15 } }}
      className="group relative bg-zinc-900/80 hover:bg-zinc-900 border border-white/10 hover:border-blue-500/40 rounded-2xl p-5 sm:p-6 transition-all shadow-lg flex flex-col justify-between overflow-hidden"
    >
      {/* Top Background Gradient on Hover */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-500 opacity-60 group-hover:opacity-100 transition-opacity" />

      {/* Header section */}
      <div>
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="font-mono text-base sm:text-lg font-bold text-white tracking-wide truncate">
                {order.orderNumber}
              </span>
              {getPriorityBadge(order.priority)}
            </div>
            <div className="text-xs text-white/60 flex items-center gap-2 flex-wrap">
              <span className="font-medium text-white/90">{order.customerName || "Customer N/A"}</span>
              <span>•</span>
              <span className="text-blue-400 font-medium">{order.styleName || order.styleNumber}</span>
              {order.department && (
                <>
                  <span>•</span>
                  <span className="text-white/40 uppercase text-[10px] tracking-wider">{order.department}</span>
                </>
              )}
            </div>
          </div>

          <Badge className={cn("text-xs font-semibold px-2.5 py-1 border shrink-0", statusBadge.className)}>
            {statusBadge.label}
          </Badge>
        </div>

        {/* Quantities Metric Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 my-4 p-3 bg-black/40 rounded-xl border border-white/5">
          <div className="flex flex-col">
            <span className="text-[10px] text-white/40 uppercase font-semibold">Order Qty</span>
            <span className="text-base sm:text-lg font-bold text-white font-mono">{targetQty.toLocaleString()}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-blue-400 uppercase font-semibold">Allocated</span>
            <span className="text-base sm:text-lg font-bold text-blue-400 font-mono">{allocatedQty.toLocaleString()}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-amber-400 uppercase font-semibold">Pending</span>
            <span className="text-base sm:text-lg font-bold text-amber-400 font-mono">{pendingQty.toLocaleString()}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-emerald-400 uppercase font-semibold">Completed</span>
            <span className="text-base sm:text-lg font-bold text-emerald-400 font-mono">{completedQty.toLocaleString()}</span>
          </div>
        </div>

        {/* Allocation Progress Bar */}
        <div className="mb-4">
          <div className="flex justify-between items-center text-xs text-white/60 mb-1.5 font-medium">
            <span>Allocation: <strong className="text-blue-300 font-mono">{allocationPercent}%</strong></span>
            <span>Completed: <strong className="text-emerald-300 font-mono">{completionPercent}%</strong></span>
          </div>
          <div className="w-full h-2.5 bg-zinc-800 rounded-full overflow-hidden flex relative">
            <div 
              className="h-full bg-emerald-500 transition-all duration-300" 
              style={{ width: `${completionPercent}%` }}
              title={`Completed: ${completionPercent}%`}
            />
            <div 
              className="h-full bg-blue-500/80 transition-all duration-300" 
              style={{ width: `${Math.max(0, allocationPercent - completionPercent)}%` }}
              title={`Allocated in Progress: ${Math.max(0, allocationPercent - completionPercent)}%`}
            />
          </div>
        </div>

        {/* Resource counters strip */}
        <div className="flex items-center justify-between text-xs text-white/60 py-2 px-1 border-t border-b border-white/5 mb-4">
          <div className="flex items-center gap-1.5" title="Allocated Staff">
            <Users className="w-3.5 h-3.5 text-blue-400" />
            <span>Staff: <strong className="text-white font-mono">{staffCount}</strong></span>
          </div>
          <div className="flex items-center gap-1.5" title="Allocated Machines">
            <Cpu className="w-3.5 h-3.5 text-emerald-400" />
            <span>Machines: <strong className="text-white font-mono">{machinesCount}</strong></span>
          </div>
          <div className="flex items-center gap-1.5" title="Allocated Locations">
            <MapPin className="w-3.5 h-3.5 text-purple-400" />
            <span>Locations: <strong className="text-white font-mono">{locationsCount}</strong></span>
          </div>
        </div>

        {/* Dates row */}
        <div className="flex items-center justify-between text-[11px] text-white/40 mb-4 px-1">
          <div className="flex items-center gap-1">
            <Calendar className="w-3 h-3 text-white/30" />
            <span>Start: {formatDate(order.startDate)}</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3 text-white/30" />
            <span>Due: <strong className="text-white/70">{formatDate(order.dueDate)}</strong></span>
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-2 pt-2 border-t border-white/5">
        <Button
          onClick={() => onManageAllocations(order)}
          className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs h-9 rounded-xl gap-1.5 shadow-md shadow-blue-900/20 active:scale-95 transition-all cursor-pointer"
        >
          <Settings className="w-3.5 h-3.5" />
          <span>Manage Allocation</span>
          <ArrowRight className="w-3.5 h-3.5 ml-auto opacity-70" />
        </Button>
        <Button
          onClick={() => onPrint(order)}
          variant="outline"
          className="border-white/10 hover:border-white/20 hover:bg-white/5 text-white/80 hover:text-white text-xs h-9 px-3 rounded-xl gap-1.5 cursor-pointer"
          title="Print Location-Wise Sheets"
        >
          <Printer className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Print</span>
        </Button>
      </div>
    </motion.div>
  );
}
