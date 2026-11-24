import React, { useState, useMemo } from 'react';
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
  Layers,
  Printer,
  Sparkles,
  Check
} from 'lucide-react';
import { toast } from 'sonner';
import {
  useQCAllocations,
  useQCMutations
} from '../../qc/hooks/useQCData';
import { useShifts } from '../../shift/hooks/useShifts';
import { useFactoryData } from '../../factory/hooks/useFactoryData';
import { extractPlannedOrderLocations } from '../utils/planningQCUtils';
import { QCStaffAllocationModal } from './QCStaffAllocationModal';
import { QCSwapModal } from './QCSwapModal';
import { QCTransferModal } from './QCTransferModal';
import { QCAuditHistoryModal } from './QCAuditHistoryModal';
import type { QCStaffAllocation } from '../../qc/types/qc.types';

export interface QCStaffAllocationSectionProps {
  productionOrderId: number;
  orderNumber?: string;
  isOrderRunning?: boolean;
  order?: any;
  selectedShiftId?: number;
  assignments?: Record<number, any[]>;
  operations?: any[];
  onOpenPrint?: () => void;
}

export function QCStaffAllocationSection({
  productionOrderId,
  orderNumber,
  isOrderRunning,
  order,
  selectedShiftId,
  assignments = {},
  operations = [],
  onOpenPrint,
}: QCStaffAllocationSectionProps) {
  const { data: allocations = [], isLoading } = useQCAllocations({ productionOrderId });
  const { data: shifts = [] } = useShifts();
  const { config, allMachines = [] } = useFactoryData();
  const floors = config?.buildings?.[0]?.floors || [];

  const {
    allocateStaff,
    updateAllocation,
    swapStaff,
    transferLocation,
    deleteAllocation,
  } = useQCMutations();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingAllocation, setEditingAllocation] = useState<QCStaffAllocation | null>(null);
  const [swappingAllocation, setSwappingAllocation] = useState<QCStaffAllocation | null>(null);
  const [transferringAllocation, setTransferringAllocation] = useState<QCStaffAllocation | null>(null);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  const [shiftFilter, setShiftFilter] = useState<'current' | 'all'>('current');

  const activeAllocations = useMemo(() => {
    const all = allocations.filter((a) => a.status === 'ACTIVE');
    if (shiftFilter === 'all' || !selectedShiftId) return all;
    return all.filter((a) => Number(a.shiftId) === Number(selectedShiftId));
  }, [allocations, shiftFilter, selectedShiftId]);

  const allActiveAllocationsCount = useMemo(() => allocations.filter((a) => a.status === 'ACTIVE').length, [allocations]);
  const currentShiftAllocationsCount = useMemo(() => allocations.filter((a) => a.status === 'ACTIVE' && Number(a.shiftId) === Number(selectedShiftId)).length, [allocations, selectedShiftId]);

  // Compute planned locations & coverage metrics
  const locationSummary = useMemo(() => {
    return extractPlannedOrderLocations({
      assignments,
      operations,
      allMachines,
      floors,
    });
  }, [assignments, operations, allMachines, floors]);

  const currentShift = (shifts || []).find((s: any) => Number(s.id) === selectedShiftId);

  // Compute coverage of planned positions
  const coveredPositionsSet = useMemo(() => {
    const set = new Set<string>();
    activeAllocations.forEach((alloc) => {
      if (Array.isArray(alloc.positions)) {
        alloc.positions.forEach((p) => set.add(p));
      }
    });
    return set;
  }, [activeAllocations]);

  const plannedTotal = locationSummary.uniquePositionLabels.length;
  const coveredCount = locationSummary.uniquePositionLabels.filter((p) =>
    coveredPositionsSet.has(p)
  ).length;
  const coveragePercent = plannedTotal > 0 ? Math.round((coveredCount / plannedTotal) * 100) : 100;

  const handleDelete = async (allocationId: number, staffName: string) => {
    if (
      !window.confirm(
        `Are you sure you want to remove QC Inspector ${staffName} from this project? Historical inspection records will be preserved.`
      )
    ) {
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
      {/* Top Banner & Planning Order QC Overview */}
      <div className="bg-zinc-900 border border-white/10 rounded-2xl p-5 shadow-lg space-y-4">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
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
                {coveragePercent === 100 && plannedTotal > 0 ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/30 flex items-center gap-1">
                    <Check className="w-3 h-3" /> 100% Planned Positions Covered
                  </span>
                ) : plannedTotal > 0 ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold border border-amber-500/30">
                    {coveragePercent}% QC Coverage ({coveredCount}/{plannedTotal} positions)
                  </span>
                ) : null}
              </div>
              <p className="text-xs text-white/50 mt-0.5">
                Assign QC inspectors to project locations (Unit → Floor → Room → Area → Positions A1, A2...) for live random inspections.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
            {/* Shift Filter Pill Buttons */}
            <div className="flex items-center gap-1 bg-zinc-950 p-1 rounded-xl border border-white/10 text-xs">
              <button
                type="button"
                onClick={() => setShiftFilter('current')}
                className={`px-3 py-1 rounded-lg font-bold transition-all ${
                  shiftFilter === 'current'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-white/50 hover:text-white'
                }`}
              >
                {currentShift?.shiftName || 'Current Shift'} ({currentShiftAllocationsCount})
              </button>
              <button
                type="button"
                onClick={() => setShiftFilter('all')}
                className={`px-3 py-1 rounded-lg font-bold transition-all ${
                  shiftFilter === 'all'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-white/50 hover:text-white'
                }`}
              >
                All Shifts ({allActiveAllocationsCount})
              </button>
            </div>

            {onOpenPrint && (
              <button
                onClick={onOpenPrint}
                className="px-3.5 py-2 rounded-xl bg-zinc-800/80 hover:bg-zinc-800 text-xs text-purple-300 hover:text-white font-medium border border-purple-500/20 transition-all flex items-center gap-1.5 cursor-pointer"
                title="Print official production plan with 14-column QC roster"
              >
                <Printer className="w-3.5 h-3.5 text-purple-400" />
                Print Plan with QC
              </button>
            )}
            <button
              onClick={() => setIsHistoryModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-zinc-800/80 hover:bg-zinc-800 text-xs text-white/70 hover:text-white font-medium border border-white/5 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <History className="w-3.5 h-3.5 text-purple-400" />
              Audit Trail
            </button>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg shadow-purple-950/40 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Assign QC Inspector
            </button>
          </div>
        </div>

        {/* Planned Order Status Strip */}
        {order && (
          <div className="p-3 rounded-xl bg-zinc-950/60 border border-white/5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <span className="text-white/40 block text-[10px] uppercase font-bold">Production Order</span>
              <span className="text-white font-mono font-bold">{order.orderNumber}</span>
              <span className="text-white/50 block text-[11px] truncate">{order.styleName || order.customerName}</span>
            </div>
            <div>
              <span className="text-white/40 block text-[10px] uppercase font-bold">Planned Shift</span>
              <span className="text-emerald-400 font-bold flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {currentShift?.shiftName || 'Morning Shift A'}
              </span>
              <span className="text-white/40 block text-[10px]">
                {currentShift?.startTime || '07:00'} - {currentShift?.endTime || '15:00'}
              </span>
            </div>
            <div>
              <span className="text-white/40 block text-[10px] uppercase font-bold">Planned Locations</span>
              <span className="text-purple-300 font-medium">
                {locationSummary.dominantFloorName} • {locationSummary.dominantRoomName}
              </span>
              <span className="text-white/40 block text-[10px]">{locationSummary.dominantArea}</span>
            </div>
            <div>
              <span className="text-white/40 block text-[10px] uppercase font-bold">Planned Order Positions</span>
              <div className="flex flex-wrap gap-1 mt-0.5">
                {locationSummary.uniquePositionLabels.length > 0 ? (
                  locationSummary.uniquePositionLabels.map((pos) => {
                    const isCovered = coveredPositionsSet.has(pos);
                    return (
                      <span
                        key={pos}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                          isCovered
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                        }`}
                        title={isCovered ? `Position ${pos} is covered by QC` : `Position ${pos} has NO QC inspector`}
                      >
                        {pos} {isCovered ? '✓' : '!'}
                      </span>
                    );
                  })
                ) : (
                  <span className="text-white/40 text-[10px]">Default Positions (A1, A2, A3)</span>
                )}
              </div>
            </div>
          </div>
        )}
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
              Add one or more QC inspectors to this production order. Each inspector will cover the planned machine positions (e.g.{' '}
              {locationSummary.uniquePositionLabels.length > 0
                ? locationSummary.uniquePositionLabels.join(', ')
                : 'A1, A2, A3, A4'}
              ) and conduct random bundle inspections while production runs.
            </p>
          </div>
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-purple-600/30 hover:bg-purple-600/50 text-purple-300 text-xs font-bold border border-purple-500/30 transition-all cursor-pointer"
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
                      title="Swap Inspector (Absent/Reassignment)"
                      className="p-1.5 rounded-lg text-white/40 hover:text-amber-400 hover:bg-amber-500/10 transition-colors cursor-pointer"
                    >
                      <ArrowRightLeft className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setTransferringAllocation(alloc)}
                      title="Transfer Location"
                      className="p-1.5 rounded-lg text-white/40 hover:text-cyan-400 hover:bg-cyan-500/10 transition-colors cursor-pointer"
                    >
                      <MapPin className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setEditingAllocation(alloc)}
                      title="Edit Allocation"
                      className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(alloc.id, staffName)}
                      title="Remove Staff"
                      className="p-1.5 rounded-lg text-white/40 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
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
        order={order}
        selectedShiftId={selectedShiftId}
        assignments={assignments}
        operations={operations}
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
        order={order}
        selectedShiftId={selectedShiftId}
        assignments={assignments}
        operations={operations}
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
        order={order}
        assignments={assignments}
        operations={operations}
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
