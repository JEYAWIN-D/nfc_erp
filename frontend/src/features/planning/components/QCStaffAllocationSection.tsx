import React, { useState, useMemo } from 'react';
import { cn } from '@/lib/utils';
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
      <div className="bg-card border border-border text-card-foreground rounded-2xl p-5 shadow-lg space-y-4">
        {/* Tier 1: Title, Badges & Primary Action */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-border/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-400 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-extrabold text-foreground tracking-tight">QC Staff Project Allocation</h3>
                <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-400 font-mono text-xs font-bold border border-purple-500/30">
                  {activeAllocations.length} Active Inspector{activeAllocations.length !== 1 ? 's' : ''}
                </span>
                {coveragePercent === 100 && plannedTotal > 0 ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold border border-emerald-500/30 flex items-center gap-1">
                    <Check className="w-3 h-3" /> 100% Planned Positions Covered
                  </span>
                ) : plannedTotal > 0 ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-500 text-xs font-bold border border-amber-500/30">
                    {coveragePercent}% QC Coverage ({coveredCount}/{plannedTotal} positions)
                  </span>
                ) : null}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Assign QC inspectors to project locations (Unit → Floor → Room → Area → Positions A1, A2...) for live random inspections.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="h-9 px-4 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold shadow-md shadow-purple-950/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Assign QC Inspector</span>
            </button>
          </div>
        </div>

        {/* Tier 2: Shift Filter & Secondary Action Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Shift Filter Segmented Toggle */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-purple-400" />
              <span>Shift:</span>
            </span>
            <div className="flex items-center gap-1 bg-background p-1 rounded-xl border border-border text-xs">
              <button
                type="button"
                onClick={() => setShiftFilter('current')}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  shiftFilter === 'current'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {currentShift?.shiftName || 'General Shift'} ({currentShiftAllocationsCount})
              </button>
              <button
                type="button"
                onClick={() => setShiftFilter('all')}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  shiftFilter === 'all'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                All Shifts ({allActiveAllocationsCount})
              </button>
            </div>
          </div>

          {/* Secondary Actions: Print Plan & Audit Trail */}
          <div className="flex items-center gap-2">
            {onOpenPrint && (
              <button
                onClick={onOpenPrint}
                className="h-8 px-3 rounded-lg bg-muted/60 hover:bg-muted text-xs text-foreground font-medium border border-border transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-sm"
                title="Print official production plan with 14-column QC roster"
              >
                <Printer className="w-3.5 h-3.5 text-purple-400" />
                <span>Print Plan with QC</span>
              </button>
            )}
            <button
              onClick={() => setIsHistoryModalOpen(true)}
              className="h-8 px-3 rounded-lg bg-muted/60 hover:bg-muted text-xs text-muted-foreground hover:text-foreground font-medium border border-border transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-sm"
              title="View QC Allocation Audit Trail"
            >
              <History className="w-3.5 h-3.5 text-purple-400" />
              <span>Audit Trail</span>
            </button>
          </div>
        </div>

        {/* Planned Order Status Strip */}
        {order && (
          <div className="p-3 rounded-xl bg-muted/30 border border-border grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <span className="text-muted-foreground block text-[10px] uppercase font-bold">Production Order</span>
              <span className="text-foreground font-mono font-bold">{order.orderNumber}</span>
              <span className="text-muted-foreground block text-[11px] truncate">{order.styleName || order.customerName}</span>
            </div>
            <div>
              <span className="text-muted-foreground block text-[10px] uppercase font-bold">Planned Shift</span>
              <span className="text-emerald-500 font-bold flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {currentShift?.shiftName || 'General Shift'}
              </span>
              <span className="text-muted-foreground block text-[10px]">
                {currentShift?.startTime || '09:00'} - {currentShift?.endTime || '17:30'}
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
        <div className="py-12 text-center text-muted-foreground text-xs">Loading QC allocations...</div>
      ) : activeAllocations.length === 0 ? (
        <div className="p-8 rounded-2xl bg-card border border-dashed border-border text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-purple-500 flex items-center justify-center mx-auto">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-foreground">No QC Staff Allocated Yet</h4>
            <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1">
              Add one or more QC inspectors to this production order. Each inspector will cover the planned machine positions (e.g.{' '}
              {locationSummary.uniquePositionLabels.length > 0
                ? locationSummary.uniquePositionLabels.join(', ')
                : 'A1, A2, A3, A4'}
              ) and conduct random bundle inspections while production runs.
            </p>
          </div>
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 text-purple-400 text-xs font-bold border border-purple-500/30 transition-all cursor-pointer"
          >
            + Add First QC Inspector
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {activeAllocations.map((alloc) => {
            const staff = alloc.qcStaff as any;
            const rawName = staff?.name || `${staff?.firstName || ''} ${staff?.lastName || ''}`.trim() || 'Inspector';
            const staffName = rawName.replace(/^QC\s*Inspector\s*\((.*?)\)$/i, '$1');
            const staffCode = staff?.staffId || staff?.employeeCode || 'QC';
            const positions = Array.isArray(alloc.positions) ? alloc.positions : [];
            const responsibilities = Array.isArray(alloc.responsibilities) ? alloc.responsibilities : [];
            const isAbsent = staff?.attendanceStatus === 'ABSENT' || staff?.attendanceStatus === 'ON_LEAVE' || staff?.status === 'on_leave' || staff?.isEligibleProduction === false;

            return (
              <div
                key={alloc.id}
                className={cn(
                  "group relative p-5 rounded-2xl bg-card border transition-all shadow-sm space-y-4",
                  isAbsent ? "border-rose-500/50 bg-rose-500/5" : "border-border hover:border-purple-500/40"
                )}
              >
                {/* Absent Warning Banner */}
                {isAbsent && (
                  <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-500 text-xs flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 font-bold">
                      <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                      <span>Inspector marked ABSENT today. Production QC line requires replacement!</span>
                    </div>
                    <button
                      onClick={() => setSwappingAllocation(alloc)}
                      className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-600 dark:text-rose-200 text-xs font-bold border border-rose-500/30 transition-all flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <ArrowRightLeft className="w-3 h-3" /> Swap
                    </button>
                  </div>
                )}

                {/* Header: Inspector Info & Action Buttons */}
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-border">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={cn(
                      "w-11 h-11 rounded-xl border flex items-center justify-center font-bold text-sm shrink-0 shadow-xs",
                      isAbsent 
                        ? "bg-rose-500/15 border-rose-500/40 text-rose-500" 
                        : "bg-purple-500/15 border-purple-500/30 text-purple-400"
                    )}>
                      {staff?.name?.[0] || staff?.firstName?.[0] || 'Q'}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-bold text-foreground truncate">
                          {staffName}
                        </h4>
                        {staffCode && staffCode !== staffName && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-muted border border-border text-muted-foreground">
                            {staffCode}
                          </span>
                        )}
                        {isAbsent ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-500">
                            ABSENT
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-500">
                            ACTIVE
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5 flex-wrap">
                        <span className="flex items-center gap-1 font-mono text-purple-400">
                          <Tag className="w-3 h-3" />
                          RFID: {staff?.nfcCardId || 'N/A'}
                        </span>
                        <span className="text-muted-foreground/30">•</span>
                        <span className="flex items-center gap-1 text-foreground/80 font-medium">
                          <Clock className="w-3 h-3 text-emerald-500" />
                          {alloc.shift?.shiftName || 'Custom Shift'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Clean Action Button Toolbar */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => setSwappingAllocation(alloc)}
                      title="Swap Inspector (Absent/Reassignment)"
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-muted hover:bg-amber-500/15 text-muted-foreground hover:text-amber-500 border border-border transition-colors flex items-center gap-1 cursor-pointer shadow-xs"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Swap</span>
                    </button>
                    <button
                      onClick={() => setTransferringAllocation(alloc)}
                      title="Transfer Location"
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-cyan-500 hover:bg-cyan-500/10 border border-border bg-muted/60 transition-colors cursor-pointer shadow-xs"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setEditingAllocation(alloc)}
                      title="Edit Allocation"
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted border border-border bg-muted/60 transition-colors cursor-pointer shadow-xs"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(alloc.id, staffName)}
                      title="Remove Staff"
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 border border-border bg-muted/60 transition-colors cursor-pointer shadow-xs"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Structured Metadata Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-muted/30 border border-border text-xs">
                  {/* Location Info */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-emerald-500" /> Assigned Location
                    </span>
                    <div className="font-semibold text-foreground text-xs leading-snug">
                      {alloc.unitName || 'Unit 1'} • {alloc.floor?.name || 'Floor 1'} • {alloc.room?.name || 'Room 1'}
                    </div>
                  </div>

                  {/* Production Area & Positions */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                      <Layers className="w-3 h-3 text-purple-400" /> Area & Inspected Positions
                    </span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.5 rounded bg-muted text-[11px] font-semibold text-foreground border border-border">
                        {alloc.machineArea || 'Row A'}
                      </span>
                      {positions.map((p) => (
                        <span key={p} className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-400 font-mono font-bold text-[11px] border border-purple-500/30">
                          {p}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Inspection Responsibilities */}
                <div className="space-y-1.5">
                  <span className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground block">
                    Inspection Scope & Responsibilities:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {responsibilities.map((r) => (
                      <span
                        key={r}
                        className="px-2.5 py-1 rounded-lg bg-muted/70 border border-border text-foreground text-xs font-medium"
                      >
                        {r.replace(/_/g, ' ')}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Card Footer: Sessions & Status */}
                <div className="pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                  <span>Sessions: <strong className="text-foreground">{alloc._count?.sessions || 0}</strong> completed</span>
                  {isAbsent ? (
                    <span className="text-rose-500 font-bold flex items-center gap-1 bg-rose-500/10 px-2.5 py-0.5 rounded-full border border-rose-500/25">
                      <AlertCircle className="w-3.5 h-3.5 text-rose-500" /> Absent (Replacement Required)
                    </span>
                  ) : (
                    <span className="text-emerald-500 font-medium flex items-center gap-1 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/25">
                      <CheckCircle className="w-3.5 h-3.5" /> Active Inspection Line
                    </span>
                  )}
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
