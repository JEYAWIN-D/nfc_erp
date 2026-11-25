import React, { useState, useMemo } from 'react';
import { X, MapPin, AlertCircle, FileText, Check, Plus, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useFactoryData } from '../../factory/hooks/useFactoryData';
import { extractPlannedOrderLocations, normalizeFloorId, normalizeRoomId } from '../utils/planningQCUtils';
import type { QCStaffAllocation } from '../../qc/types/qc.types';

interface QCTransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  allocation: QCStaffAllocation | null;
  onTransfer: (payload: any) => Promise<void>;
  isLoading: boolean;
  order?: any;
  assignments?: Record<number, any[]>;
  operations?: any[];
}

export function QCTransferModal({
  isOpen,
  onClose,
  allocation,
  onTransfer,
  isLoading,
  order,
  assignments = {},
  operations = [],
}: QCTransferModalProps) {
  const { config, allMachines = [] } = useFactoryData();
  const floors = config?.buildings?.[0]?.floors || [];

  const locationSummary = useMemo(() => {
    return extractPlannedOrderLocations({
      assignments,
      operations,
      allMachines,
      floors,
    });
  }, [assignments, operations, allMachines, floors]);

  const [unitName, setUnitName] = useState<string>(allocation?.unitName || 'Unit 1');
  const [floorId, setFloorId] = useState<number | undefined>(
    allocation?.floorId ? normalizeFloorId(allocation.floorId) : (locationSummary.dominantFloorId || 1)
  );
  const [roomId, setRoomId] = useState<number | undefined>(
    allocation?.roomId ? normalizeRoomId(allocation.roomId) : (locationSummary.dominantRoomId || 1)
  );
  const [machineArea, setMachineArea] = useState<string>(allocation?.machineArea || locationSummary.dominantArea || 'Row A');
  const [positions, setPositions] = useState<string[]>(
    Array.isArray(allocation?.positions) && allocation!.positions.length > 0 
      ? allocation!.positions 
      : (locationSummary.uniquePositionLabels.length > 0 ? locationSummary.uniquePositionLabels : ['A1'])
  );
  const [customPos, setCustomPos] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [approvedBy, setApprovedBy] = useState<string>('QC Supervisor');

  if (!isOpen || !allocation) return null;

  const currentFloor = (floors || []).find((f: any) => normalizeFloorId(f.id) === floorId) || (floors || [])[0];
  const availableRooms = currentFloor?.rooms || [];

  const staff = allocation.qcStaff as any;
  const staffName = staff?.name || `${staff?.firstName || ''} ${staff?.lastName || ''}`.trim() || 'Inspector';

  const togglePlannedPosition = (pos: string) => {
    if (positions.includes(pos)) {
      setPositions(positions.filter((p) => p !== pos));
    } else {
      setPositions([...positions, pos]);
    }
  };

  const addPosition = () => {
    if (customPos.trim() && !positions.includes(customPos.trim().toUpperCase())) {
      setPositions([...positions, customPos.trim().toUpperCase()]);
      setCustomPos('');
    }
  };

  const removePosition = (pos: string) => {
    setPositions(positions.filter((p) => p !== pos));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      toast.error('Please provide a mandatory transfer reason');
      return;
    }
    if (positions.length === 0) {
      toast.error('Please assign at least one position');
      return;
    }

    try {
      await onTransfer({
        allocationId: allocation.id,
        unitName,
        floorId: floorId || null,
        roomId: roomId || null,
        machineArea,
        positions,
        reason: reason.trim(),
        approvedBy: approvedBy.trim() || undefined,
      });
      toast.success(`QC Inspector ${staffName} successfully transferred to new location.`);
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || 'Transfer failed');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-zinc-900 border border-white/10 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-zinc-950/80">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">Transfer QC Inspector Location</h3>
              <p className="text-xs text-white/50">Re-route inspector to a different production area or row</p>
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
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[85vh] overflow-y-auto custom-scrollbar">
          {/* Target Inspector & Order Banner */}
          <div className="p-3.5 rounded-2xl bg-zinc-950/70 border border-white/5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-white/40">Inspector:</span>
              <span className="font-bold text-white">
                {staffName} ({staff?.staffId || staff?.employeeCode || 'QC'})
              </span>
            </div>
            {order && (
              <div className="flex items-center justify-between text-xs pt-1.5 border-t border-white/5">
                <span className="text-white/40">Planning Order:</span>
                <span className="font-mono text-purple-300 font-bold">{order.orderNumber}</span>
              </div>
            )}
            <div className="flex items-center justify-between text-xs pt-1.5 border-t border-white/5">
              <span className="text-white/40">Current Location:</span>
              <span className="text-cyan-300 font-mono">
                {allocation.unitName || 'Unit 1'} • {allocation.floor?.name || 'Floor 1'} • {allocation.machineArea || 'Row A'} ({Array.isArray(allocation.positions) ? allocation.positions.join(', ') : 'A1'})
              </span>
            </div>
          </div>

          {/* New Location Fields */}
          <div className="space-y-3 pt-1">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-white/50 block mb-1">Target Factory / Unit</label>
                <input
                  type="text"
                  value={unitName}
                  onChange={(e) => setUnitName(e.target.value)}
                  className="w-full bg-zinc-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                  placeholder="Unit 1"
                />
              </div>

              <div>
                <label className="text-[11px] text-white/50 block mb-1">Target Floor</label>
                <select
                  value={floorId ?? ''}
                  onChange={(e) => {
                    const fid = normalizeFloorId(e.target.value);
                    setFloorId(fid);
                    const fl = (floors || []).find((f: any) => normalizeFloorId(f.id) === fid);
                    if (fl?.rooms?.length) setRoomId(normalizeRoomId(fl.rooms[0].id));
                  }}
                  className="w-full bg-zinc-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                >
                  <option value="">-- Select Floor --</option>
                  {floors.map((f: any) => {
                    const fid = normalizeFloorId(f.id);
                    return (
                      <option key={f.id} value={fid}>
                        {f.name || `Floor ${f.floorNumber || fid}`}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="text-[11px] text-white/50 block mb-1">Target Room</label>
                <select
                  value={roomId ?? ''}
                  onChange={(e) => setRoomId(normalizeRoomId(e.target.value))}
                  className="w-full bg-zinc-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                >
                  <option value="">-- Select Room --</option>
                  {availableRooms.map((r: any) => {
                    const rid = normalizeRoomId(r.id);
                    return (
                      <option key={r.id} value={rid}>
                        {r.name}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="text-[11px] text-white/50 block mb-1">Target Row / Line</label>
                <input
                  type="text"
                  value={machineArea}
                  onChange={(e) => setMachineArea(e.target.value)}
                  className="w-full bg-zinc-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                  placeholder="e.g. Row A"
                />
              </div>
            </div>

            {/* Planned Positions quick pick */}
            {locationSummary.uniquePositionLabels.length > 0 && (
              <div className="pt-2">
                <span className="text-[11px] text-purple-300 font-bold block mb-1.5 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  Planned Order Positions:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {locationSummary.uniquePositionLabels.map((pos) => {
                    const isSelected = positions.includes(pos);
                    return (
                      <button
                        type="button"
                        key={pos}
                        onClick={() => togglePlannedPosition(pos)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all border cursor-pointer ${
                          isSelected
                            ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300 shadow-sm'
                            : 'bg-zinc-950 border-white/10 text-white/50 hover:border-white/20'
                        }`}
                      >
                        {pos} {isSelected ? '✓' : ''}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Target Positions Pills */}
            <div>
              <label className="text-[11px] text-white/50 block mb-1">Assigned Positions / Places</label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {positions.map((pos) => (
                  <span
                    key={pos}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-950/40 border border-cyan-500/30 text-cyan-300 font-mono text-xs font-bold"
                  >
                    {pos}
                    <button
                      type="button"
                      onClick={() => removePosition(pos)}
                      className="hover:text-rose-400 ml-0.5 text-white/50"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={customPos}
                  onChange={(e) => setCustomPos(e.target.value)}
                  placeholder="Add place (e.g. A3, End-Line)"
                  className="flex-1 bg-zinc-950 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={addPosition}
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium cursor-pointer"
                >
                  Add
                </button>
              </div>
            </div>
          </div>

          {/* Transfer Reason */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-amber-400" />
              Transfer Reason (Mandatory for Audit Trail)
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Production expanded to Row B, repositioning QC inspector to cover critical sleeve operations"
              rows={2}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white resize-none focus:outline-none focus:border-cyan-500"
              required
            />
          </div>

          {/* Approved By */}
          <div className="space-y-1">
            <label className="text-[11px] text-white/50 block">Approved By</label>
            <input
              type="text"
              value={approvedBy}
              onChange={(e) => setApprovedBy(e.target.value)}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
            />
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-white/10 flex items-center justify-end gap-3">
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
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-bold shadow-lg shadow-cyan-950/50 transition-all disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? 'Transferring...' : 'Confirm Location Transfer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
