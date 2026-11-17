import React from 'react';
import { X, History, ArrowRight, Clock, User, ShieldCheck } from 'lucide-react';
import { useQCAllocationHistory } from '../../qc/hooks/useQCData';

interface QCAuditHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  productionOrderId: number;
  orderNumber?: string;
}

export function QCAuditHistoryModal({
  isOpen,
  onClose,
  productionOrderId,
  orderNumber,
}: QCAuditHistoryModalProps) {
  const { data: history = [], isLoading } = useQCAllocationHistory(productionOrderId);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-zinc-900 border border-white/10 rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-zinc-950/80">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-400">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">QC Staff Allocation Audit Trail</h3>
              <p className="text-xs text-white/50">Historical record of staff swaps, location transfers, and changes for {orderNumber || `Order #${productionOrderId}`}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-3 custom-scrollbar">
          {isLoading ? (
            <div className="py-12 text-center text-white/40 text-xs">Loading audit history...</div>
          ) : history.length === 0 ? (
            <div className="py-12 text-center text-white/40 text-xs">No allocation changes recorded yet.</div>
          ) : (
            history.map((item: any) => {
              const changeTypeBadge: Record<string, string> = {
                CREATED: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
                SWAPPED: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
                TRANSFERRED: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
                EDITED: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
                DEACTIVATED: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
              };

              const badgeCls = changeTypeBadge[item.changeType] || 'bg-zinc-800 text-white/70 border-white/10';

              return (
                <div key={item.id} className="p-4 rounded-2xl bg-zinc-950/60 border border-white/5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${badgeCls}`}>
                      {item.changeType}
                    </span>
                    <span className="flex items-center gap-1 text-[11px] text-white/40 font-mono">
                      <Clock className="w-3 h-3" />
                      {new Date(item.createdAt).toLocaleString()}
                    </span>
                  </div>

                  {item.previousWorker && item.newWorker && item.changeType === 'SWAPPED' && (
                    <div className="flex items-center gap-3 text-xs bg-black/40 px-3 py-2 rounded-xl border border-white/5">
                      <span className="text-white/60">
                        {item.previousWorker.firstName} {item.previousWorker.lastName} ({item.previousWorker.employeeCode})
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span className="font-bold text-amber-300">
                        {item.newWorker.firstName} {item.newWorker.lastName} ({item.newWorker.employeeCode})
                      </span>
                    </div>
                  )}

                  <div className="text-xs text-white/80">
                    <span className="text-white/40 mr-1.5 font-medium">Reason:</span>
                    {item.reason}
                  </div>

                  {item.approvedBy && (
                    <div className="text-[11px] text-white/50 flex items-center gap-1">
                      <User className="w-3 h-3 text-purple-400" />
                      <span>Approved by: {item.approvedBy}</span>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
