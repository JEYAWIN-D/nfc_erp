import { useState, useEffect } from 'react';
import { X, RefreshCw, UserCheck, AlertTriangle, ArrowRight } from 'lucide-react';

interface SwapOperatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentWorker: any | null;
  operationName?: string;
  operationId?: number;
  machineId?: number;
  machineCode?: string;
  availableOperators: any[];
  onConfirmSwap: (payload: {
    operationId?: number;
    machineId?: number;
    currentWorkerId: number;
    replacementWorkerId: number;
    reason?: string;
  }) => Promise<void> | void;
  isLoading?: boolean;
}

export function SwapOperatorModal({
  isOpen,
  onClose,
  currentWorker,
  operationName,
  operationId,
  machineId,
  machineCode,
  availableOperators,
  onConfirmSwap,
  isLoading = false,
}: SwapOperatorModalProps) {
  const [replacementWorkerId, setReplacementWorkerId] = useState<string>('');
  const [reason, setReason] = useState<string>('Operator on leave');

  useEffect(() => {
    if (isOpen) {
      setReplacementWorkerId('');
      setReason(
        currentWorker?.attendanceStatus === 'ON_LEAVE'
          ? 'Operator on leave'
          : currentWorker?.attendanceStatus === 'ABSENT'
          ? 'Operator absent'
          : 'Operator shift handover / replacement'
      );
    }
  }, [isOpen, currentWorker]);

  if (!isOpen || !currentWorker) return null;

  const currentId = Number(currentWorker.id);
  const isOperatorEligibleForSwap = (w: any) =>
    Number(w.id) !== currentId &&
    String(w.status || 'ACTIVE').toUpperCase() === 'ACTIVE' &&
    w.isEligibleProduction !== false &&
    w.isEligibleForSwap !== false &&
    w.isAlreadyAssigned !== true &&
    w.isCheckedInToday === true &&
    String(w.attendanceStatus || 'PRESENT').toUpperCase() === 'PRESENT';

  const otherOperators = (availableOperators || [])
    .filter((w) => Number(w.id) !== currentId)
    .map((w) => ({
      ...w,
      name: w.name || `${w.firstName || ''} ${w.lastName || ''}`.trim() || w.employeeCode || `OP-${w.id}`,
    }))
    .sort((a, b) => Number(isOperatorEligibleForSwap(b)) - Number(isOperatorEligibleForSwap(a)));

  const eligibleReplacements = otherOperators.filter(isOperatorEligibleForSwap);

  const selectedReplacement = eligibleReplacements.find(
    (w) => String(w.id) === replacementWorkerId
  );

  const rawCurrentAtt = String(currentWorker.attendanceStatus || 'PRESENT').toUpperCase();
  const currentAttendance =
    rawCurrentAtt === 'PRESENT' && currentWorker.isCheckedInToday === false
      ? 'ABSENT'
      : rawCurrentAtt;
  const isLeavingOrAbsent =
    currentAttendance === 'ON_LEAVE' ||
    currentAttendance === 'ABSENT' ||
    currentWorker.isEligibleProduction === false;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replacementWorkerId || !selectedReplacement) return;
    await onConfirmSwap({
      operationId,
      machineId,
      currentWorkerId: currentId,
      replacementWorkerId: Number(replacementWorkerId),
      reason: reason.trim() || 'Operator on leave',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-amber-500/30 bg-[#141416] text-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 bg-amber-500/10 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400">
              <RefreshCw className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Swap Production Operator</h3>
              <p className="text-xs text-amber-200/70">
                Assign a present replacement operator &amp; transfer active work
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Current Operator Summary */}
          <div className="rounded-xl border border-white/10 bg-[#1a1a1f] p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Current Operator
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                  isLeavingOrAbsent
                    ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                    : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                }`}
              >
                {currentAttendance.replace('_', ' ')}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-white">{currentWorker.name}</p>
                <p className="text-xs text-zinc-400">
                  {currentWorker.employeeCode || `OP-${currentWorker.id}`}
                  {currentWorker.skillLevel ? ` • ${currentWorker.skillLevel}` : ''}
                </p>
              </div>
              <div className="text-right text-xs text-zinc-400">
                {operationName && <p className="text-zinc-200 font-medium">{operationName}</p>}
                {machineCode && <p className="text-cyan-400 font-mono">{machineCode}</p>}
              </div>
            </div>
          </div>

          {/* Replacement Operator Selector */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-2">
              Replacement Operator (Free, Checked-IN &amp; Present Only)
            </label>
            {eligibleReplacements.length === 0 && (
              <div className="mb-2 flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>
                  No free, Checked-IN &amp; PRESENT operators are available. An operator already assigned to an operation or marked ABSENT cannot be selected.
                </span>
              </div>
            )}
            <select
              value={replacementWorkerId}
              onChange={(e) => setReplacementWorkerId(e.target.value)}
              required
              disabled={eligibleReplacements.length === 0}
              className="w-full rounded-xl border border-white/15 bg-[#1a1a1f] px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none disabled:opacity-60"
            >
              <option value="">
                {eligibleReplacements.length === 0
                  ? '-- No free Checked-IN PRESENT operators available --'
                  : '-- Select a free Checked-IN PRESENT operator --'}
              </option>
              {otherOperators.map((w) => {
                const eligible = isOperatorEligibleForSwap(w);
                const statusTag =
                  String(w.attendanceStatus || '').toUpperCase() === 'ON_LEAVE'
                    ? 'ON LEAVE'
                    : w.isCheckedInToday === false || String(w.attendanceStatus || '').toUpperCase() === 'ABSENT'
                    ? 'ABSENT (NOT CHECKED IN)'
                    : w.isAlreadyAssigned
                    ? `BUSY (${w.assignedOperationLabel || 'Assigned to another operation'})`
                    : String(w.status || 'ACTIVE').toUpperCase() !== 'ACTIVE'
                    ? 'INACTIVE'
                    : 'FREE · PRESENT · CHECKED-IN';
                return (
                  <option key={w.id} value={String(w.id)} disabled={!eligible}>
                    {w.name} ({w.employeeCode || `ID-${w.id}`}) — {statusTag}
                    {!eligible ? ' — CANNOT SWAP' : ''}
                  </option>
                );
              })}
            </select>
          </div>

          {selectedReplacement && (
            <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs">
              <div className="flex items-center gap-2 text-zinc-300">
                <span className="font-semibold text-amber-300">{currentWorker.name}</span>
                <ArrowRight className="h-3.5 w-3.5 text-zinc-500" />
                <span className="font-bold text-emerald-300 flex items-center gap-1">
                  <UserCheck className="h-3.5 w-3.5" />
                  {selectedReplacement.name}
                </span>
              </div>
              <span className="text-[10px] font-bold uppercase text-emerald-400">PRESENT</span>
            </div>
          )}

          {/* Reason */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
              Swap Reason
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Operator on leave"
              className="w-full rounded-xl border border-white/15 bg-[#1a1a1f] px-3.5 py-2 text-sm text-white placeholder-zinc-500 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-zinc-300 hover:bg-white/5 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!replacementWorkerId || isLoading || eligibleReplacements.length === 0}
              className="flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2 text-xs font-bold text-black hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              {isLoading ? 'Swapping...' : 'Confirm Operator Swap'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
