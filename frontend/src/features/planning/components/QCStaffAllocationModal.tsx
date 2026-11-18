import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  ShieldCheck,
  MapPin,
  Users,
  Clock,
  Calendar,
  CheckSquare,
  Layers,
  Sparkles,
  Info,
  Check,
  Plus
} from 'lucide-react';
import { toast } from 'sonner';
import { useFactoryData } from '../../factory/hooks/useFactoryData';
import { useShifts } from '../../shift/hooks/useShifts';
import { useQCStaffList } from '../../qc-staff/hooks/useQCStaff';
import { extractPlannedOrderLocations } from '../utils/planningQCUtils';
import type { QCStaffAllocation } from '../../qc/types/qc.types';

export interface QCStaffAllocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  productionOrderId: number;
  initialAllocation?: QCStaffAllocation | null;
  onSave: (payload: any) => Promise<void>;
  isLoading: boolean;
  order?: any;
  selectedShiftId?: number;
  assignments?: Record<number, any[]>;
  operations?: any[];
}

const QC_RESPONSIBILITIES = [
  { id: 'INLINE_QC', label: 'Inline QC' },
  { id: 'RANDOM_BUNDLE', label: 'Random Bundle Inspection' },
  { id: 'STITCHING_QUALITY', label: 'Stitching Quality' },
  { id: 'MEASUREMENT', label: 'Measurement Inspection' },
  { id: 'WORKMANSHIP', label: 'Workmanship Inspection' },
  { id: 'FABRIC_DEFECT', label: 'Fabric Defect Inspection' },
  { id: 'OPERATION_QUALITY', label: 'Operation Quality' },
  { id: 'FINISHING_QUALITY', label: 'Finishing Quality' },
  { id: 'REWORK_VERIFICATION', label: 'Rework Verification' },
  { id: 'FINAL_QC', label: 'Final QC' },
];

export function QCStaffAllocationModal({
  isOpen,
  onClose,
  productionOrderId,
  initialAllocation,
  onSave,
  isLoading,
  order,
  selectedShiftId,
  assignments = {},
  operations = [],
}: QCStaffAllocationModalProps) {
  const { data: qcStaffList = [] } = useQCStaffList({ status: 'ACTIVE' });
  const { data: shifts = [] } = useShifts();
  const { config, allMachines = [] } = useFactoryData();
  const floors = config?.buildings?.[0]?.floors || [];

  // Extract planned locations and positions directly from the planning order's Step 1 allocations
  const locationSummary = useMemo(() => {
    return extractPlannedOrderLocations({
      assignments,
      operations,
      allMachines,
      floors,
    });
  }, [assignments, operations, allMachines, floors]);

  const [qcStaffId, setQcStaffId] = useState<number | undefined>(undefined);
  const [shiftId, setShiftId] = useState<number | undefined>(undefined);
  const [unitName, setUnitName] = useState<string>('Unit 1');
  const [floorId, setFloorId] = useState<number | undefined>(undefined);
  const [roomId, setRoomId] = useState<number | undefined>(undefined);
  const [machineArea, setMachineArea] = useState<string>('Row A');
  const [selectedPositions, setSelectedPositions] = useState<string[]>([]);
  const [responsibilities, setResponsibilities] = useState<string[]>([
    'INLINE_QC',
    'RANDOM_BUNDLE',
    'STITCHING_QUALITY',
  ]);
  const [remarks, setRemarks] = useState<string>('');
  const [customPosition, setCustomPosition] = useState<string>('');

  // Synchronize state when modal opens or initial allocation / order changes
  useEffect(() => {
    if (!isOpen) return;

    if (initialAllocation) {
      setQcStaffId(initialAllocation.qcStaffId);
      setShiftId(initialAllocation.shiftId || selectedShiftId || undefined);
      setUnitName(initialAllocation.unitName || 'Unit 1');
      setFloorId(initialAllocation.floorId || locationSummary.dominantFloorId || (floors[0] ? Number(floors[0].id) : undefined));
      setRoomId(initialAllocation.roomId || locationSummary.dominantRoomId || (floors[0]?.rooms?.[0] ? Number(floors[0].rooms[0].id) : undefined));
      setMachineArea(initialAllocation.machineArea || locationSummary.dominantArea || 'Row A');
      setSelectedPositions(Array.isArray(initialAllocation.positions) ? initialAllocation.positions : ['A1']);
      setResponsibilities(
        Array.isArray(initialAllocation.responsibilities) && initialAllocation.responsibilities.length > 0
          ? initialAllocation.responsibilities
          : ['INLINE_QC', 'RANDOM_BUNDLE']
      );
      setRemarks(initialAllocation.remarks || '');
    } else {
      // BRAND NEW ALLOCATION: Pre-populate directly according to the planning order
      setQcStaffId(undefined);

      // Default shift: Match the planning order's active shift
      if (selectedShiftId) {
        setShiftId(selectedShiftId);
      } else if (shifts.length > 0) {
        setShiftId(Number(shifts[0].id));
      }

      setUnitName('Unit 1');

      // Auto-select planned Floor and Room
      const targetFloorId = locationSummary.dominantFloorId || (floors[0] ? Number(floors[0].id) : undefined);
      setFloorId(targetFloorId);

      const targetRoomId =
        locationSummary.dominantRoomId ||
        (floors[0]?.rooms?.[0] ? Number(floors[0].rooms[0].id) : undefined);
      setRoomId(targetRoomId);

      // Auto-select planned Row / Area
      setMachineArea(locationSummary.dominantArea || 'Row A');

      // Auto-select ALL planned positions of this order
      if (locationSummary.uniquePositionLabels.length > 0) {
        setSelectedPositions([...locationSummary.uniquePositionLabels]);
      } else {
        setSelectedPositions(['A1', 'A2', 'A3', 'A4']);
      }

      setResponsibilities(['INLINE_QC', 'RANDOM_BUNDLE', 'STITCHING_QUALITY']);
      setRemarks('');
    }
  }, [isOpen, initialAllocation, selectedShiftId, locationSummary, floors, shifts]);

  if (!isOpen) return null;

  const currentFloor = floors.find((f: any) => Number(f.id) === floorId) || floors[0];
  const availableRooms = currentFloor?.rooms || [];

  const plannedShiftObj = shifts.find((s: any) => Number(s.id) === selectedShiftId);
  const selectedShiftObj = shifts.find((s: any) => Number(s.id) === shiftId);

  const toggleResponsibility = (respId: string) => {
    setResponsibilities((prev) =>
      prev.includes(respId) ? prev.filter((r) => r !== respId) : [...prev, respId]
    );
  };

  const handleSelectAllResponsibilities = () => {
    if (responsibilities.length === QC_RESPONSIBILITIES.length) {
      setResponsibilities(['INLINE_QC']);
    } else {
      setResponsibilities(QC_RESPONSIBILITIES.map((r) => r.id));
    }
  };

  const togglePosition = (pos: string) => {
    setSelectedPositions((prev) =>
      prev.includes(pos) ? prev.filter((p) => p !== pos) : [...prev, pos]
    );
  };

  const selectAllPlannedPositions = () => {
    if (locationSummary.uniquePositionLabels.length > 0) {
      setSelectedPositions([...locationSummary.uniquePositionLabels]);
    }
  };

  const clearAllPositions = () => {
    setSelectedPositions([]);
  };

  const addCustomPosition = () => {
    if (customPosition.trim()) {
      const formatted = customPosition.trim().toUpperCase();
      if (!selectedPositions.includes(formatted)) {
        setSelectedPositions((prev) => [...prev, formatted]);
      }
      setCustomPosition('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qcStaffId) {
      toast.error('Please select a QC Inspector');
      return;
    }
    if (responsibilities.length === 0) {
      toast.error('Please select at least one inspection responsibility');
      return;
    }
    if (selectedPositions.length === 0) {
      toast.error('Please assign at least one position / place (e.g. A1, A2)');
      return;
    }

    try {
      await onSave({
        productionOrderId,
        qcStaffId,
        shiftId: shiftId || null,
        unitName,
        floorId: floorId || null,
        roomId: roomId || null,
        machineArea,
        positions: selectedPositions,
        responsibilities,
        remarks: remarks.trim() || null,
      });
      toast.success(initialAllocation ? 'QC Staff Allocation Updated' : 'QC Staff Successfully Allocated to Project');
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || 'Failed to save QC allocation');
    }
  };

  // Additional preset positions for other floor areas
  const presetOtherPositions = ['A1', 'A2', 'A3', 'A4', 'A5', 'B1', 'B2', 'B3', 'B4', 'B5', 'C1', 'C2'];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-zinc-900 border border-white/10 rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-zinc-950/80">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">
                {initialAllocation ? 'Edit QC Staff Allocation' : 'Allocate QC Staff to Planning Order'}
              </h3>
              <p className="text-xs text-white/50">
                Synchronized with planned order operations, shift, and machine positions
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar">
          {/* PLANNING ORDER CONTEXT BANNER */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-950/40 via-zinc-900 to-indigo-950/40 border border-purple-500/30 space-y-2.5 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-purple-300 bg-purple-500/20 px-2.5 py-0.5 rounded-lg border border-purple-500/30">
                  {order?.orderNumber || `PO-${productionOrderId}`}
                </span>
                <span className="text-xs font-bold text-white">
                  {order?.styleNumber ? `${order.styleNumber} — ` : ''}
                  {order?.styleName || 'Production Order'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  <Clock className="w-3 h-3" />
                  Planned Shift: {plannedShiftObj?.shiftName || 'Morning Shift A'} ({plannedShiftObj?.startTime || '07:00'} - {plannedShiftObj?.endTime || '15:00'})
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div>
                <span className="text-white/40 block text-[10px] uppercase">Buyer / Customer</span>
                <span className="text-white font-medium">{order?.customerName || order?.buyerName || 'N/A'}</span>
              </div>
              <div>
                <span className="text-white/40 block text-[10px] uppercase">Target Qty</span>
                <span className="text-emerald-400 font-mono font-bold">
                  {order?.targetQuantity?.toLocaleString() || order?.plannedQuantity?.toLocaleString() || 1000} pcs
                </span>
              </div>
              <div>
                <span className="text-white/40 block text-[10px] uppercase">Department</span>
                <span className="text-white/80 font-medium">{order?.department || 'Sewing Line'}</span>
              </div>
              <div>
                <span className="text-white/40 block text-[10px] uppercase">Planned Positions</span>
                <span className="text-purple-300 font-mono font-bold">
                  {locationSummary.uniquePositionLabels.length > 0
                    ? `${locationSummary.uniquePositionLabels.join(', ')} (${locationSummary.uniquePositionLabels.length})`
                    : 'A1, A2, A3, A4 (Default)'}
                </span>
              </div>
            </div>
          </div>

          {/* Section 1: Staff Selection */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Users className="w-3.5 h-3.5 text-purple-400" />
                1. Select QC Staff Member
              </span>
              <span className="text-[10px] font-normal text-purple-400/80">
                {qcStaffList.length} Active QC Inspector{qcStaffList.length !== 1 ? 's' : ''} available
              </span>
            </label>
            <select
              value={qcStaffId || ''}
              onChange={(e) => setQcStaffId(Number(e.target.value))}
              disabled={!!initialAllocation}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white font-medium focus:outline-none focus:border-purple-500"
            >
              <option value="">-- Choose QC Inspector --</option>
              {qcStaffList.map((s: any) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.staffId}) — {s.designation} • RFID: {s.nfcCardId || 'No Card'} • [{s.unitName || 'Unit 1'}]
                </option>
              ))}
            </select>
          </div>

          {/* Section 2: Shift */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-blue-400" />
                2. Assigned Shift
              </span>
              {shiftId === selectedShiftId && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-medium">
                  ✓ Matched with Planning Order Shift
                </span>
              )}
            </label>
            <select
              value={shiftId || ''}
              onChange={(e) => setShiftId(Number(e.target.value))}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white font-medium focus:outline-none focus:border-purple-500"
            >
              <option value="">-- Select Shift --</option>
              {shifts.map((s: any) => (
                <option key={s.id} value={s.id}>
                  {s.shiftName} ({s.startTime} - {s.endTime}) {Number(s.id) === selectedShiftId ? '— [Order Planned Shift]' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Section 3: Location Hierarchy & Planned Positions */}
          <div className="p-4 rounded-2xl bg-zinc-950/70 border border-white/10 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
                <MapPin className="w-3.5 h-3.5" />
                3. Inspection Location Hierarchy (Unit → Floor → Room → Area → Position)
              </div>
              <span className="text-[10px] text-white/40">QC inspects locations, not machines</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-white/50 block mb-1">Factory / Unit</label>
                <input
                  type="text"
                  value={unitName}
                  onChange={(e) => setUnitName(e.target.value)}
                  className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                  placeholder="e.g. Unit 1"
                />
              </div>

              <div>
                <label className="text-[11px] text-white/50 block mb-1 flex items-center justify-between">
                  <span>Floor</span>
                  {locationSummary.dominantFloorId && floorId === locationSummary.dominantFloorId && (
                    <span className="text-[9px] text-emerald-400 font-bold">Planned Floor</span>
                  )}
                </label>
                <select
                  value={floorId || ''}
                  onChange={(e) => {
                    const fid = Number(e.target.value);
                    setFloorId(fid);
                    const fl = floors.find((f: any) => Number(f.id) === fid);
                    if (fl?.rooms?.length) setRoomId(Number(fl.rooms[0].id));
                  }}
                  className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                >
                  <option value="">-- Select Floor --</option>
                  {floors.map((f: any) => (
                    <option key={f.id} value={f.id}>
                      {f.name || `Floor ${f.floorNumber || f.id}`} {Number(f.id) === locationSummary.dominantFloorId ? '— (Planned)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] text-white/50 block mb-1 flex items-center justify-between">
                  <span>Room</span>
                  {locationSummary.dominantRoomId && roomId === locationSummary.dominantRoomId && (
                    <span className="text-[9px] text-emerald-400 font-bold">Planned Room</span>
                  )}
                </label>
                <select
                  value={roomId || ''}
                  onChange={(e) => setRoomId(Number(e.target.value))}
                  className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                >
                  <option value="">-- Select Room --</option>
                  {availableRooms.map((r: any) => (
                    <option key={r.id} value={r.id}>
                      {r.name} {Number(r.id) === locationSummary.dominantRoomId ? '— (Planned)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] text-white/50 block mb-1">Machine Area / Line</label>
                <input
                  type="text"
                  value={machineArea}
                  onChange={(e) => setMachineArea(e.target.value)}
                  className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                  placeholder="e.g. Row A / Line 1"
                />
              </div>
            </div>

            {/* PLANNED ORDER POSITIONS CONTAINER */}
            <div className="pt-2 border-t border-white/5 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-purple-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                  Planned Order Positions (From Step 1 Routing & Allocations):
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={selectAllPlannedPositions}
                    className="text-[11px] text-purple-400 hover:text-purple-300 font-bold underline cursor-pointer"
                  >
                    Select All Planned ({locationSummary.uniquePositionLabels.length})
                  </button>
                  <span className="text-white/20">|</span>
                  <button
                    type="button"
                    onClick={clearAllPositions}
                    className="text-[11px] text-white/40 hover:text-white cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>

              {locationSummary.positions.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {locationSummary.positions.map((p, idx) => {
                    const isSelected = selectedPositions.includes(p.posLabel);
                    return (
                      <button
                        type="button"
                        key={`${p.posLabel}-${p.machineId}-${idx}`}
                        onClick={() => togglePosition(p.posLabel)}
                        className={`p-2.5 rounded-xl text-left border transition-all flex flex-col justify-between cursor-pointer ${
                          isSelected
                            ? 'bg-purple-950/50 border-purple-500/60 text-white shadow-sm ring-1 ring-purple-500/30'
                            : 'bg-zinc-900 border-white/10 text-white/50 hover:border-white/20 hover:text-white/80'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-sm text-purple-300">{p.posLabel}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-purple-400" />}
                        </div>
                        <div className="mt-1">
                          <span className="text-[10px] font-mono text-white/70 block truncate">{p.machineCode}</span>
                          <span className="text-[9px] text-white/40 block truncate">{p.operationName}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-zinc-900/60 border border-dashed border-white/10 text-xs text-white/50 flex items-center gap-2">
                  <Info className="w-4 h-4 text-purple-400 shrink-0" />
                  <span>
                    No machine positions were allocated in Step 1 yet. Defaulting to standard line positions (A1, A2, A3, A4).
                  </span>
                </div>
              )}

              {/* Other Floor Positions (Presets & Custom) */}
              <div className="pt-2">
                <span className="text-[11px] text-white/50 block mb-1 font-medium">
                  Additional Floor Positions / Places:
                </span>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {presetOtherPositions.map((pos) => {
                    const isSelected = selectedPositions.includes(pos);
                    return (
                      <button
                        type="button"
                        key={pos}
                        onClick={() => togglePosition(pos)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all border cursor-pointer ${
                          isSelected
                            ? 'bg-purple-500/20 border-purple-500/50 text-purple-300 shadow-sm'
                            : 'bg-zinc-900 border-white/10 text-white/40 hover:border-white/20'
                        }`}
                      >
                        {pos} {isSelected ? '✓' : ''}
                      </button>
                    );
                  })}
                </div>

                {/* Custom Position Add */}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={customPosition}
                    onChange={(e) => setCustomPosition(e.target.value)}
                    placeholder="Add custom place (e.g. End-Line, Inspection Station 1, C7)"
                    className="flex-1 bg-zinc-900 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={addCustomPosition}
                    className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </div>
                <p className="text-[11px] text-emerald-400/90 mt-1.5 font-medium">
                  Active QC Positions: <span className="font-mono">{selectedPositions.join(', ') || 'None selected'}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Section 4: Inspection Responsibilities */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-2">
                <CheckSquare className="w-3.5 h-3.5 text-amber-400" />
                4. Inspection Responsibilities (Select Multiple)
              </label>
              <button
                type="button"
                onClick={handleSelectAllResponsibilities}
                className="text-[11px] text-purple-400 hover:text-purple-300 font-bold underline cursor-pointer"
              >
                {responsibilities.length === QC_RESPONSIBILITIES.length ? 'Deselect All' : 'Select All (10)'}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {QC_RESPONSIBILITIES.map((resp) => {
                const isChecked = responsibilities.includes(resp.id);
                return (
                  <label
                    key={resp.id}
                    onClick={() => toggleResponsibility(resp.id)}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                      isChecked
                        ? 'bg-purple-950/30 border-purple-500/40 text-purple-200'
                        : 'bg-zinc-950/40 border-white/5 text-white/60 hover:bg-white/5'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => {}}
                      className="rounded border-white/20 text-purple-500 focus:ring-0"
                    />
                    <span className="font-medium">{resp.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Section 5: Remarks */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-white/50 uppercase tracking-wider">Remarks / Notes</label>
            <textarea
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Critical inline inspection focus on collar stitching and sleeve hemming"
              rows={2}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white resize-none focus:outline-none focus:border-purple-500"
            />
          </div>

          {/* Footer Submit */}
          <div className="pt-2 border-t border-white/10 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg shadow-purple-950/50 transition-all disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? 'Saving...' : initialAllocation ? 'Update QC Allocation' : 'Confirm QC Allocation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
