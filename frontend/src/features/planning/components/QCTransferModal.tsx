import React, { useState } from 'react';
import { X, MapPin, AlertCircle, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { useFactoryData } from '../../factory/hooks/useFactoryData';
import type { QCStaffAllocation } from '../../qc/types/qc.types';

interface QCTransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  allocation: QCStaffAllocation | null;
  onTransfer: (payload: any) => Promise<void>;
  isLoading: boolean;
}

export function QCTransferModal({
  isOpen,
  onClose,
  allocation,
  onTransfer,
  isLoading,
}: QCTransferModalProps) {
  const { config } = useFactoryData();
  const floors = config?.buildings?.[0]?.floors || [];

  const [unitName, setUnitName] = useState<string>(allocation?.unitName || 'Unit 1');
  const [floorId, setFloorId] = useState<number | undefined>(allocation?.floorId || undefined);
  const [roomId, setRoomId] = useState<number | undefined>(allocation?.roomId || undefined);
  const [machineArea, setMachineArea] = useState<string>(allocation?.machineArea || 'Row B');
  const [positions, setPositions] = useState<string[]>(allocation?.positions || ['B1', 'B2']);
  const [customPos, setCustomPos] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [approvedBy, setApprovedBy] = useState<string>('Floor Incharge');

  if (!isOpen || !allocation) return null;

  const currentFloor = floors.find((f: any) => Number(f.id) === floorId) || floors[0];
  const availableRooms = currentFloor?.rooms || [];

  const addPosition = () => {
    if (customPos.trim() && !positions.includes(customPos.trim().toUpperCase())) {
      setPositions([...positions, customPos.trim().toUpperCase()]);
      setCustomPos('');
    }
  };

  const removePosition = (pos: string) => {
    setPositions(positions.filter(p => p !== pos));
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
      toast.success('QC Inspector Location Successfully Transferred');
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || 'Transfer failed');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-zinc-900 border border-white/10 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-zinc-950/80">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">Transfer QC Location</h3>
              <p className="text-xs text-white/50">
                Move {(allocation.qcStaff as any)?.name || `${(allocation.qcStaff as any)?.firstName || ''} ${(allocation.qcStaff as any)?.lastName || ''}`.trim() || 'Inspector'} to another location
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-white/50 block mb-1">Unit / Factory</label>
              <input
                type="text"
                value={unitName}
                onChange={(e) => setUnitName(e.target.value)}
                className="w-full bg-zinc-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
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
                className="w-full bg-zinc-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
              >
                {floors.map((f: any) => (
                  <option key={f.id} value={f.id}>{f.name || `Floor ${f.floorNumber}`}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] text-white/50 block mb-1">Room</label>
              <select
                value={roomId || ''}
                onChange={(e) => setRoomId(Number(e.target.value))}
                className="w-full bg-zinc-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
              >
                {availableRooms.map((r: any) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] text-white/50 block mb-1">Machine Area</label>
              <input
                type="text"
                value={machineArea}
                onChange={(e) => setMachineArea(e.target.value)}
                className="w-full bg-zinc-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-white/70 block mb-1">New Positions (Places):</label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {positions.map((p) => (
                <span key={p} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-purple-500/20 border border-purple-500/30 text-purple-300 font-mono text-xs font-bold">
                  {p}
                  <button type="button" onClick={() => removePosition(p)} className="text-purple-400 hover:text-white">×</button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={customPos}
                onChange={(e) => setCustomPos(e.target.value)}
                placeholder="e.g. B1, B2, B3"
                className="flex-1 bg-zinc-950 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white"
              />
              <button type="button" onClick={addPosition} className="px-3 py-1.5 bg-white/10 text-white rounded-lg text-xs hover:bg-white/20">Add</button>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-white/70 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-rose-400" /> Transfer Reason (Mandatory):
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. High defect volume reported in Area B, inspector redeployed"
              rows={2}
              required
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white resize-none"
            />
          </div>

          <div className="pt-2 border-t border-white/10 flex items-center justify-end gap-3">
            <button type="button" onClick={onClose} className="px-4 py-2 text-xs text-white/60 hover:text-white">Cancel</button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-5 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-bold rounded-xl shadow-lg transition-all"
            >
              {isLoading ? 'Transferring...' : 'Confirm Transfer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
