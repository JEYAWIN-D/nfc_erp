import React, { useState, useEffect } from 'react';
import { X, ShieldCheck, MapPin, Users, Clock, Calendar, CheckSquare, Layers } from 'lucide-react';
import { toast } from 'sonner';
import { useFactoryData } from '../../factory/hooks/useFactoryData';
import { useShifts } from '../../shift/hooks/useShifts';
import { useQCStaffList } from '../../qc-staff/hooks/useQCStaff';
import type { QCStaffAllocation } from '../../qc/types/qc.types';

interface QCStaffAllocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  productionOrderId: number;
  initialAllocation?: QCStaffAllocation | null;
  onSave: (payload: any) => Promise<void>;
  isLoading: boolean;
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
}: QCStaffAllocationModalProps) {
  const { data: qcStaffList = [] } = useQCStaffList({ status: 'ACTIVE' });
  const { data: shifts = [] } = useShifts();
  const { config, allMachines = [] } = useFactoryData();
  const floors = config?.buildings?.[0]?.floors || [];

  const [qcStaffId, setQcStaffId] = useState<number | undefined>(undefined);
  const [shiftId, setShiftId] = useState<number | undefined>(undefined);
  const [unitName, setUnitName] = useState<string>('Unit 1');
  const [floorId, setFloorId] = useState<number | undefined>(undefined);
  const [roomId, setRoomId] = useState<number | undefined>(undefined);
  const [machineArea, setMachineArea] = useState<string>('Row A');
  const [selectedPositions, setSelectedPositions] = useState<string[]>(['A1', 'A2']);
  const [responsibilities, setResponsibilities] = useState<string[]>(['INLINE_QC', 'RANDOM_BUNDLE']);
  const [remarks, setRemarks] = useState<string>('');
  const [customPosition, setCustomPosition] = useState<string>('');

  useEffect(() => {
    if (initialAllocation) {
      setQcStaffId(initialAllocation.qcStaffId);
      setShiftId(initialAllocation.shiftId || undefined);
      setUnitName(initialAllocation.unitName || 'Unit 1');
      setFloorId(initialAllocation.floorId || undefined);
      setRoomId(initialAllocation.roomId || undefined);
      setMachineArea(initialAllocation.machineArea || 'Row A');
      setSelectedPositions(Array.isArray(initialAllocation.positions) ? initialAllocation.positions : ['A1']);
      setResponsibilities(Array.isArray(initialAllocation.responsibilities) ? initialAllocation.responsibilities : ['INLINE_QC']);
      setRemarks(initialAllocation.remarks || '');
    } else {
      setQcStaffId(undefined);
      setUnitName('Unit 1');
      setMachineArea('Row A');
      setSelectedPositions(['A1', 'A2']);
      setResponsibilities(['INLINE_QC', 'RANDOM_BUNDLE']);
      setRemarks('');
      if (floors.length > 0) {
        setFloorId(Number(floors[0].id));
        if (floors[0].rooms && floors[0].rooms.length > 0) {
          setRoomId(Number(floors[0].rooms[0].id));
        }
      }
      if (shifts.length > 0) {
        setShiftId(Number(shifts[0].id));
      }
    }
  }, [initialAllocation, isOpen, floors, shifts]);

  if (!isOpen) return null;

  const currentFloor = floors.find((f: any) => Number(f.id) === floorId) || floors[0];
  const availableRooms = currentFloor?.rooms || [];

  const toggleResponsibility = (respId: string) => {
    setResponsibilities((prev) =>
      prev.includes(respId) ? prev.filter((r) => r !== respId) : [...prev, respId]
    );
  };

  const togglePosition = (pos: string) => {
    setSelectedPositions((prev) =>
      prev.includes(pos) ? prev.filter((p) => p !== pos) : [...prev, pos]
    );
  };

  const addCustomPosition = () => {
    if (customPosition.trim() && !selectedPositions.includes(customPosition.trim())) {
      setSelectedPositions((prev) => [...prev, customPosition.trim().toUpperCase()]);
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

  // Preset quick positions
  const presetPositions = ['A1', 'A2', 'A3', 'A4', 'A5', 'B1', 'B2', 'B3', 'B4', 'B5'];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-zinc-900 border border-white/10 rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-zinc-950/80">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">
                {initialAllocation ? 'Edit QC Staff Allocation' : 'Allocate QC Staff to Project'}
              </h3>
              <p className="text-xs text-white/50">Location-based random quality control assignment</p>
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
          {/* Section 1: Staff Selection */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-2">
              <Users className="w-3.5 h-3.5 text-purple-400" />
              1. Select QC Staff Member
            </label>
            <select
              value={qcStaffId || ''}
              onChange={(e) => setQcStaffId(Number(e.target.value))}
              disabled={!!initialAllocation}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white font-medium focus:outline-none focus:border-purple-500"
            >
              <option value="">-- Choose QC Inspector (50+ Available) --</option>
              {qcStaffList.map((s: any) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.staffId}) — {s.designation} • RFID: {s.nfcCardId || 'No Card'} • [{s.unitName}]
                </option>
              ))}
            </select>
          </div>

          {/* Section 2: Shift */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-blue-400" />
              2. Assigned Shift
            </label>
            <select
              value={shiftId || ''}
              onChange={(e) => setShiftId(Number(e.target.value))}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white font-medium focus:outline-none focus:border-purple-500"
            >
              <option value="">-- Select Shift --</option>
              {shifts.map((s: any) => (
                <option key={s.id} value={s.id}>
                  {s.shiftName} ({s.startTime} - {s.endTime})
                </option>
              ))}
            </select>
          </div>

          {/* Section 3: Location Hierarchy (NOT Machine!) */}
          <div className="p-4 rounded-2xl bg-zinc-950/60 border border-white/5 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
              <MapPin className="w-3.5 h-3.5" />
              3. Inspection Location Hierarchy (Unit → Floor → Room → Area → Position)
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
                <label className="text-[11px] text-white/50 block mb-1">Floor</label>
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
                      {f.name || `Floor ${f.floorNumber || f.id}`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] text-white/50 block mb-1">Room</label>
                <select
                  value={roomId || ''}
                  onChange={(e) => setRoomId(Number(e.target.value))}
                  className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                >
                  <option value="">-- Select Room --</option>
                  {availableRooms.map((r: any) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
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
                  placeholder="e.g. Machine Area A / Row 1"
                />
              </div>
            </div>

            {/* Positions Multi-select */}
            <div>
              <label className="text-[11px] text-white/60 block mb-1.5 font-medium">
                Assigned Positions / Places (Multiple allowed, e.g. A1, A2, A3...):
              </label>
              <div className="flex flex-wrap gap-2 mb-2">
                {presetPositions.map((pos) => {
                  const isSelected = selectedPositions.includes(pos);
                  return (
                    <button
                      type="button"
                      key={pos}
                      onClick={() => togglePosition(pos)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all border ${
                        isSelected
                          ? 'bg-purple-500/20 border-purple-500/50 text-purple-300 shadow-sm'
                          : 'bg-zinc-900 border-white/10 text-white/50 hover:border-white/20'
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
                  placeholder="Add custom position (e.g. C7, End-Line)"
                  className="flex-1 bg-zinc-900 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={addCustomPosition}
                  className="px-3 py-1.5 rounded-lg bg-white/10 text-white text-xs hover:bg-white/20"
                >
                  Add
                </button>
              </div>
              <p className="text-[10px] text-white/40 mt-1 italic">
                Active positions: {selectedPositions.join(', ') || 'None selected'}
              </p>
            </div>
          </div>

          {/* Section 4: Inspection Responsibilities */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-2">
              <CheckSquare className="w-3.5 h-3.5 text-amber-400" />
              4. Inspection Responsibilities (Select Multiple)
            </label>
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
              placeholder="e.g. Critical inline inspection focus on collar stitching"
              rows={2}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white resize-none focus:outline-none focus:border-purple-500"
            />
          </div>

          {/* Footer Submit */}
          <div className="pt-2 border-t border-white/10 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs text-white/60 hover:text-white hover:bg-white/10 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-6 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg shadow-purple-950/50 transition-all disabled:opacity-50"
            >
              {isLoading ? 'Saving...' : initialAllocation ? 'Update Allocation' : 'Confirm Allocation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
