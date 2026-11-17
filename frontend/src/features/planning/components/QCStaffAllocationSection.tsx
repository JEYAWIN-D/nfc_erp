import React, { useState } from 'react';
import {
  ShieldCheck,
  Plus,
  Users,
  MapPin,
  Clock,
  ArrowRightLeft,
  Edit2,
  Trash2,
  History,
  CheckCircle,
  AlertCircle,
  Tag,
  Layers
} from 'lucide-react';
import { toast } from 'sonner';
import {
  useQCAllocations,
  useQCMutations
} from '../../qc/hooks/useQCData';
import { QCStaffAllocationModal } from './QCStaffAllocationModal';
import { QCSwapModal } from './QCSwapModal';
import { QCTransferModal } from './QCTransferModal';
import { QCAuditHistoryModal } from './QCAuditHistoryModal';
import type { QCStaffAllocation } from '../../qc/types/qc.types';

interface QCStaffAllocationSectionProps {
  productionOrderId: number;
  orderNumber?: string;
  isOrderRunning?: boolean;
}

export function QCStaffAllocationSection({
  productionOrderId,
  orderNumber,
  isOrderRunning,
}: QCStaffAllocationSectionProps) {
  const { data: allocations = [], isLoading } = useQCAllocations({ productionOrderId });
  const {
    allocateStaff,
    updateAllocation,
    swapStaff,
    transferLocation,
    deleteAllocation
  } = useQCMutations();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingAllocation, setEditingAllocation] = useState<QCStaffAllocation | null>(null);
  const [swappingAllocation, setSwappingAllocation] = useState<QCStaffAllocation | null>(null);
  const [transferringAllocation, setTransferringAllocation] = useState<QCStaffAllocation | null>(null);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  const activeAllocations = allocations.filter((a) => a.status === 'ACTIVE');

  const handleDelete = async (allocationId: number, staffName: string) => {
    if (!window.confirm(`Are you sure you want to remove QC Inspector ${staffName} from this project? Historical inspections will be preserved.`)) {
      return;
    }
    try {
      await deleteAllocation.mutateAsync({ id: allocationId, reason: 'Removed by Planning Team' });
      toast.success(`QC Inspector ${staffName} removed from project.`);
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || 'Failed to remove allocation');
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Banner & Actions */}
      <div className="bg-zinc-900 border border-white/10 rounded-2xl p-5 shadow-lg">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-400">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-white">QC Staff Project Allocation</h3>
                <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-mono text-xs font-bold border border-purple-500/30">
                  {activeAllocations.length} Active Inspector{activeAllocations.length !== 1 ? 's' : ''}
                </span>
              </div>
              <p className="text-xs text-white/50 mt-0.5">
                Assign QC inspectors to project locations (Unit → Floor → Room → Area → Position A1, A2...) for live random inspections.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              onClick={() => setIsHistoryModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-zinc-800/80 hover:bg-zinc-800 text-xs text-white/70 hover:text-white font-medium border border-white/5 transition-all flex items-center gap-1.5"
            >
              <History className="w-3.5 h-3.5 text-purple-400" />
              Audit Trail
            </button>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg shadow-purple-950/40 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Assign QC Inspector
            </button>
          </div>
        </div>
      </div>

      {/* QC Allocations Grid */}
      {isLoading ? (
        <div className="py-12 text-center text-white/40 text-xs">Loading QC allocations...</div>
      ) : activeAllocations.length === 0 ? (
        <div className="p-8 rounded-2xl bg-zinc-900/60 border border-dashed border-white/10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center mx-auto">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white">No QC Staff Allocated Yet</h4>
            <p className="text-xs text-white/50 max-w-md mx-auto mt-1">
              Add one or more QC inspectors to this production order. Each inspector can cover specific positions (e.g. A1, A2, A3) and conduct random bundle inspections while production runs.
            </p>
          </div>
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-purple-600/30 hover:bg-purple-600/50 text-purple-300 text-xs font-bold border border-purple-500/30 transition-all"
          >
            + Add First QC Inspector
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeAllocations.map((alloc) => {
            const staff = alloc.qcStaff as any;
            const staffName = staff?.name || `${staff?.firstName || ''} ${staff?.lastName || ''}`.trim() || 'Inspector';
            const staffCode = staff?.staffId || staff?.employeeCode || 'QC';
            const positions = Array.isArray(alloc.positions) ? alloc.positions : [];
            const responsibilities = Array.isArray(alloc.responsibilities) ? alloc.responsibilities : [];

            return (
              <div
                key={alloc.id}
                className="group relative p-5 rounded-2xl bg-zinc-900 border border-white/8 hover:border-purple-500/30 transition-all shadow-md space-y-4"
              >
                {/* Header: Inspector Info */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-300 flex items-center justify-center font-bold text-sm shrink-0">
                      {staff?.name?.[0] || staff?.firstName?.[0] || 'Q'}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-white group-hover:text-purple-300 transition-colors">
                          {staffName}
                        </h4>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 border border-white/10 text-white/70">
                          {staffCode}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-white/50 mt-0.5">
                        <span className="flex items-center gap-1 font-mono text-purple-400">
                          <Tag className="w-3 h-3" />
                          RFID: {staff?.nfcCardId || 'Not Tagged'}
                        </span>
                        {alloc.shift?.shiftName && (
                          <span className="flex items-center gap-1 text-white/40 border-l border-white/10 pl-2">
                            <Clock className="w-3 h-3" />
                            {alloc.shift.shiftName}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions Dropdown / Pill */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setSwappingAllocation(alloc)}
                      title="Swap Inspector"
                      className="p-1.5 rounded-lg text-white/40 hover:text-amber-400 hover:bg-amber-500/10 transition-colors"
                    >
                      <ArrowRightLeft className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setTransferringAllocation(alloc)}
                      title="Transfer Location"
                      className="p-1.5 rounded-lg text-white/40 hover:text-cyan-400 hover:bg-cyan-500/10 transition-colors"
                    >
                      <MapPin className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setEditingAllocation(alloc)}
                      title="Edit Details"
                      className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(alloc.id, staffName)}
                      title="Remove Staff"
                      className="p-1.5 rounded-lg text-white/40 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Location Grid */}
                <div className="p-3 rounded-xl bg-zinc-950/60 border border-white/5 text-xs space-y-2">
                  <div className="flex items-center justify-between text-white/50">
                    <span className="flex items-center gap-1 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                      Assigned Location:
                    </span>
                    <span className="font-semibold text-emerald-300">
                      {alloc.unitName || 'Unit 1'} • {alloc.floor?.name || 'Floor 1'} • {alloc.room?.name || 'Room 1'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-1.5 border-t border-white/5">
                    <span className="text-white/40 font-medium">Area / Positions:</span>
                    <div className="flex flex-wrap gap-1 justify-end">
                      <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-[10px] text-white/70">
                        {alloc.machineArea || 'Row A'}
                      </span>
                      {positions.map((p) => (
                        <span key={p} className="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 font-mono font-bold text-[10px]">
                          {p}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Inspection Responsibilities */}
                <div>
                  <span className="text-[10px] uppercase tracking-wider font-bold text-white/40 block mb-1.5">
                    Responsibilities:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {responsibilities.map((r) => (
                      <span
                        key={r}
                        className="px-2 py-0.5 rounded-lg bg-zinc-800/80 border border-white/5 text-white/80 text-[10px] font-medium"
                      >
                        {r.replace(/_/g, ' ')}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Footer Metrics */}
                <div className="pt-2 border-t border-white/5 flex items-center justify-between text-[11px] text-white/40">
                  <span>Sessions: {alloc._count?.sessions || 0} completed</span>
                  <span className="text-emerald-400 font-medium flex items-center gap-1">
                    <CheckCircle className="w-3 h-3" /> Active Assignment
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Allocation Modals */}
      <QCStaffAllocationModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        productionOrderId={productionOrderId}
        onSave={async (payload) => {
          await allocateStaff.mutateAsync(payload);
        }}
        isLoading={allocateStaff.isPending}
      />

      <QCStaffAllocationModal
        isOpen={!!editingAllocation}
        onClose={() => setEditingAllocation(null)}
        productionOrderId={productionOrderId}
        initialAllocation={editingAllocation}
        onSave={async (payload) => {
          if (editingAllocation) {
            await updateAllocation.mutateAsync({ id: editingAllocation.id, data: payload });
          }
        }}
        isLoading={updateAllocation.isPending}
      />

      <QCSwapModal
        isOpen={!!swappingAllocation}
        onClose={() => setSwappingAllocation(null)}
        allocation={swappingAllocation}
        onSwap={async (payload) => {
          await swapStaff.mutateAsync(payload);
        }}
        isLoading={swapStaff.isPending}
      />

      <QCTransferModal
        isOpen={!!transferringAllocation}
        onClose={() => setTransferringAllocation(null)}
        allocation={transferringAllocation}
        onTransfer={async (payload) => {
          await transferLocation.mutateAsync(payload);
        }}
        isLoading={transferLocation.isPending}
      />

      <QCAuditHistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        productionOrderId={productionOrderId}
        orderNumber={orderNumber}
      />
    </div>
  );
}
