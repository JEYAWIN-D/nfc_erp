import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { planningService } from "../services/planning.service";
import type { ProductionOrder } from "@/features/production-order/types/production-order.types";
import type { AllocationHistoryItem } from "../types/planning.types";
import { History, Clock, User, ArrowRight, Loader2, GitFork, ArrowRightLeft, CheckCircle2, RotateCcw, Trash2, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface AllocationHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: ProductionOrder | null;
}

export function AllocationHistoryModal({
  isOpen,
  onClose,
  order,
}: AllocationHistoryModalProps) {
  const [history, setHistory] = useState<AllocationHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && order) {
      setLoading(true);
      planningService.getAllocationHistory(Number(order.id))
        .then(data => setHistory(data || []))
        .catch(err => console.error("Failed to load allocation history:", err))
        .finally(() => setLoading(false));
    }
  }, [isOpen, order]);

  if (!order) return null;

  const getActionIcon = (action: string) => {
    const act = (action || "").toUpperCase();
    if (act.includes("SPLIT")) return <GitFork className="w-4 h-4 text-blue-400" />;
    if (act.includes("TRANSFER")) return <ArrowRightLeft className="w-4 h-4 text-amber-400" />;
    if (act.includes("COMPLETE")) return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
    if (act.includes("REOPEN")) return <RotateCcw className="w-4 h-4 text-purple-400" />;
    if (act.includes("DELETE") || act.includes("CANCEL")) return <Trash2 className="w-4 h-4 text-rose-400" />;
    return <Plus className="w-4 h-4 text-blue-400" />;
  };

  const formatTimestamp = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={open => !open && onClose()}>
      <DialogContent className="max-w-2xl bg-zinc-950 border-white/10 text-white max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold flex items-center gap-2">
            <History className="w-5 h-5 text-blue-400" />
            Allocation Audit History
          </DialogTitle>
          <DialogDescription className="text-white/60">
            Audit log of all planning allocations, transfers, splits, and updates for order <strong className="text-white font-mono">{order.orderNumber}</strong>.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 text-white/50 gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-blue-400" />
            <span>Loading audit log...</span>
          </div>
        ) : history.length === 0 ? (
          <div className="text-center py-12 text-white/40 text-sm">
            No allocation modifications recorded yet for this order.
          </div>
        ) : (
          <div className="space-y-4 my-2 relative before:absolute before:inset-0 before:left-5 before:w-0.5 before:bg-white/10">
            {history.map((item, index) => {
              const details = typeof item.details === "object" ? item.details : {};
              return (
                <div key={item.id || index} className="flex items-start gap-4 relative z-10">
                  <div className="w-10 h-10 rounded-xl bg-zinc-900 border border-white/10 flex items-center justify-center shrink-0 shadow-md">
                    {getActionIcon(item.action)}
                  </div>
                  <div className="flex-1 bg-zinc-900/70 border border-white/5 rounded-xl p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs font-mono border-white/15 text-white/90">
                          {item.action}
                        </Badge>
                        <span className="text-xs font-semibold text-white">
                          Task #{item.entityId}
                        </span>
                      </div>
                      <div className="text-[11px] text-white/40 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>{formatTimestamp(item.createdAt)}</span>
                      </div>
                    </div>

                    {details?.reason && (
                      <div className="text-xs text-amber-300/90 bg-amber-950/20 px-2 py-1 rounded border border-amber-500/20">
                        Reason: {details.reason}
                      </div>
                    )}

                    {details?.remarks && (
                      <div className="text-xs text-white/70 italic">
                        "{details.remarks}"
                      </div>
                    )}

                    {/* Change breakdown if available */}
                    <div className="text-xs text-white/60 space-y-0.5 pt-1">
                      {details?.splitQuantity && (
                        <div>Split Qty: <strong className="text-white font-mono">{details.splitQuantity} pcs</strong> (Remaining: {details.remainingOriginalQuantity})</div>
                      )}
                      {details?.completedQuantity != null && (
                        <div>Completed Qty: <strong className="text-emerald-400 font-mono">{details.completedQuantity} pcs</strong></div>
                      )}
                      {details?.newMachineId && (
                        <div>Machine changed to: <strong className="text-white font-mono">#{details.newMachineId}</strong> (was #{details.previousMachineId})</div>
                      )}
                      {details?.newWorkerId && (
                        <div>Operator changed to: <strong className="text-white font-mono">#{details.newWorkerId}</strong> (was #{details.previousWorkerId})</div>
                      )}
                    </div>

                    {item.user && (
                      <div className="text-[10px] text-white/40 flex items-center gap-1 pt-1 border-t border-white/5">
                        <User className="w-3 h-3 text-white/30" />
                        <span>Action by {item.user.username || item.user.email}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
