import React, { useState } from 'react';
import { X, ArrowRightLeft, Users, AlertCircle, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { useQCStaffList } from '../../qc-staff/hooks/useQCStaff';
import type { QCStaffAllocation } from '../../qc/types/qc.types';

interface QCSwapModalProps {
  isOpen: boolean;
  onClose: () => void;
  allocation: QCStaffAllocation | null;
  onSwap: (payload: { allocationId: number; newWorkerId: number; reason: string; approvedBy?: string }) => Promise<void>;
  isLoading: boolean;
}

export function QCSwapModal({
  isOpen,
  onClose,
  allocation,
  onSwap,
  isLoading,
}: QCSwapModalProps) {
  const { data: qcStaffList = [] } = useQCStaffList({ status: 'ACTIVE' });
  const [newWorkerId, setNewWorkerId] = useState<number | undefined>(undefined);
  const [reason, setReason] = useState<string>('');
  const [approvedBy, setApprovedBy] = useState<string>('QC Supervisor');

  if (!isOpen || !allocation) return null;

  const isQCPresent = (s: any) =>
    s?.status === 'ACTIVE' &&
    s?.isEligibleProduction !== false &&
    String(s?.attendanceStatus || '').toUpperCase() === 'PRESENT';

  const candidates = qcStaffList
    .filter((s: any) => s.id !== allocation.qcStaffId)
    .sort((a: any, b: any) => Number(isQCPresent(b)) - Number(isQCPresent(a)));
  const presentCandidatesCount = candidates.filter(isQCPresent).length;

  const currentInspectorName = (allocation.qcStaff as any)?.name ||
    `${(allocation.qcStaff as any)?.firstName || ''} ${(allocation.qcStaff as any)?.lastName || ''}`.trim() ||
    'Current Inspector';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWorkerId) {
      toast.error('Please select a replacement QC Inspector');
      return;
    }
    const chosen = qcStaffList.find((s: any) => Number(s.id) === Number(newWorkerId));
    if (!chosen || !isQCPresent(chosen)) {
      const attLabel = String((chosen as any)?.attendanceStatus || 'ABSENT').replace('_', ' ');
      toast.error(`Cannot swap to ${chosen?.name || 'inspector'}: only PRESENT QC Inspectors can be assigned (${attLabel}).`);
      return;
    }
    if (newWorkerId === allocation.qcStaffId) {
      toast.error('Replacement inspector must be different from current inspector');
      return;
    }
    if (!reason.trim()) {
      toast.error('Mandatory swap reason is required for audit history');
      return;
    }

    try {
      await onSwap({
        allocationId: allocation.id,
        newWorkerId,
        reason: reason.trim(),
        approvedBy: approvedBy.trim() || undefined,
      });
      toast.success('QC Inspector Successfully Swapped');
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || 'Swap failed');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-zinc-900 border border-white/10 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-zinc-950/80">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">Swap QC Inspector</h3>
              <p className="text-xs text-white/50">Replace inspector while preserving inspection history</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Current Staff Card */}
          <div className="p-3.5 rounded-xl bg-zinc-950/80 border border-white/5 flex items-center justify-between text-xs">
            <div>
              <span className="text-[10px] font-bold text-white/40 uppercase tracking-wider block">Current Inspector</span>
              <p className="font-bold text-white mt-0.5">{currentInspectorName}</p>
              <p className="text-[11px] text-white/50">{allocation.qcStaff?.employeeCode} • RFID: {allocation.qcStaff?.nfcCardId || 'N/A'}</p>
            </div>
            <div className="text-right">
              <span className="text-[10px] font-bold text-white/40 uppercase tracking-wider block">Location</span>
              <p className="font-mono text-purple-300 font-bold">{allocation.unitName} - {(allocation.positions || []).join(', ') || 'Floor'}</p>
            </div>
          </div>

          {/* Replacement Staff Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-amber-400" />
              Select Replacement QC Inspector:
            </label>
            <select
              value={newWorkerId || ''}
              onChange={(e) => setNewWorkerId(Number(e.target.value))}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white font-medium focus:outline-none focus:border-amber-500"
            >
              <option value="">-- Choose PRESENT QC Inspector ({presentCandidatesCount} Present) --</option>
              {candidates.map((s: any) => {
                const present = isQCPresent(s);
                const attLabel = String(s.attendanceStatus || 'ABSENT').replace('_', ' ');
                return (
                  <option key={s.id} value={s.id} disabled={!present}>
                    {s.name} ({s.staffId}) — {s.designation} • RFID: {s.nfcCardId || 'No Card'}{!present ? ` ⚠️ [${attLabel} — CANNOT ASSIGN]` : ' ✓ [PRESENT]'}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Mandatory Reason */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-rose-400" />
              Mandatory Swap Reason (For Audit Log):
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Shift rotation, emergency leave, reallocated to critical line"
              rows={2}
              required
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white resize-none focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Approved By */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-white/50 uppercase tracking-wider">Approved By</label>
            <input
              type="text"
              value={approvedBy}
              onChange={(e) => setApprovedBy(e.target.value)}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              All inspections already conducted by {currentInspectorName} will stay permanently linked to them in historical reports.
            </span>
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
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white text-xs font-bold shadow-lg shadow-amber-950/50 transition-all disabled:opacity-50"
            >
              {isLoading ? 'Swapping...' : 'Confirm Staff Swap'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
