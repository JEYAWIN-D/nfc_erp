import React, { useState } from 'react';
import { formatTimeToIST } from '@/shared/utils/date.utils';
import {
  UserCheck,
  UserX,
  Clock,
  Cpu,
  Wrench,
  X,
  Loader2,
  ScanLine,
  Layers,
  CheckCircle2,
  XCircle,
  Briefcase,
  ArrowRight,
  RefreshCw,
  AlertTriangle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface WorkerAttendanceModalProps {
  worker: any;
  allWorkers?: any[];
  latestAttendance?: {
    attendanceType: string;
    tapTime?: string | Date;
  } | null;
  operationName?: string;
  machineCode?: string;
  activeBundles?: any[];
  availableBundles?: any[];
  avgMinutesPerBundle?: number;
  isOpen: boolean;
  onClose: () => void;
  onToggleAttendance: (workerId: number, selectedBundleId?: number) => void;
  onClaimBundle?: (bundleId: number, workerId: number) => void;
  onMarkLeave?: (workerId: number, status: 'PRESENT' | 'ON_LEAVE' | 'ABSENT') => void;
  onOpenSwap?: (worker: any) => void;
  isLoading: boolean;
}

export function WorkerAttendanceModal({
  worker,
  allWorkers = [],
  latestAttendance,
  operationName,
  machineCode,
  activeBundles = [],
  availableBundles = [],
  avgMinutesPerBundle = 14.5,
  isOpen,
  onClose,
  onToggleAttendance,
  onClaimBundle,
  onMarkLeave,
  onOpenSwap,
  isLoading,
}: WorkerAttendanceModalProps) {
  const [selectedBundleId, setSelectedBundleId] = useState<number | undefined>(undefined);

  // Reset selectedBundleId when modal closes or worker changes; preserve user selection across background polls unless invalidated
  React.useEffect(() => {
    if (!isOpen || !worker?.id) {
      setSelectedBundleId(undefined);
      return;
    }

    const myActiveBundle =
      Array.isArray(activeBundles) && activeBundles.length > 0 ? activeBundles[0] : null;

    if (myActiveBundle) {
      setSelectedBundleId(myActiveBundle.id);
      return;
    }

    const readyBundles = Array.isArray(availableBundles)
      ? availableBundles.filter((b: any) => b.status === 'CREATED' || b.status === 'WAITING')
      : [];

    setSelectedBundleId((prevId) => {
      if (prevId && readyBundles.some((b: any) => b.id === prevId)) {
        return prevId;
      }
      return readyBundles[0]?.id;
    });
  }, [isOpen, worker?.id, activeBundles, availableBundles]);

  if (!isOpen || !worker) return null;

  const name = `${worker.firstName || ''} ${worker.lastName || ''}`.trim() || worker.employeeCode;
  const rawAttendanceStatus = String(worker.attendanceStatus || 'PRESENT').toUpperCase();
  const isOnLeaveOrAbsent =
    rawAttendanceStatus === 'ON_LEAVE' ||
    rawAttendanceStatus === 'ABSENT' ||
    worker.status === 'INACTIVE' ||
    worker.isEligibleProduction === false;
  const attendanceType = latestAttendance?.attendanceType;
  const isCheckedIn = !isOnLeaveOrAbsent && attendanceType === 'IN';
  const isCheckedOut = !isOnLeaveOrAbsent && attendanceType === 'OUT';
  const isAssigned = !isOnLeaveOrAbsent && !isCheckedIn && !isCheckedOut;

  const formatTime = (timeVal?: string | Date) => {
    if (!timeVal) return 'Not recorded today';
    try {
      return formatTimeToIST(timeVal, { includeSeconds: true });
    } catch {
      return 'Not recorded today';
    }
  };

  const tapTimeStr = formatTime(latestAttendance?.tapTime);

  const selectedBundle = (availableBundles || []).find((b: any) => b.id === selectedBundleId);
  const isAlreadyAllocatedToMe =
    selectedBundle &&
    Number(selectedBundle.currentWorkerId) === Number(worker.id) &&
    selectedBundle.status === 'IN_PROGRESS';
  const isCompletedBundle =
    selectedBundle &&
    (selectedBundle.status === 'COMPLETED' || selectedBundle.status === 'QC_COMPLETED' || selectedBundle.status === 'CLOSED');

  const getBundleWorkerLabel = (b: any) => {
    const isThisWorker = Number(b.currentWorkerId) === Number(worker.id);
    if (b.status === 'COMPLETED' || b.status === 'QC_COMPLETED' || b.status === 'CLOSED') {
      return '(Completed · QC Verified 100%)';
    }

    if (isThisWorker && b.status === 'IN_PROGRESS') {
      return '(Currently In Progress with You)';
    }

    // Resolve assigned worker (nested object or fallback to allWorkers list)
    const assignedWorker =
      b.currentWorker ||
      (Array.isArray(allWorkers) ? allWorkers.find((w: any) => w.id === b.currentWorkerId) : null);

    const workerFullName = assignedWorker
      ? `${assignedWorker.firstName || ''} ${assignedWorker.lastName || ''}`.trim() || assignedWorker.employeeCode
      : null;

    if (b.status === 'IN_PROGRESS') {
      if (workerFullName) {
        return `(In Use by ${workerFullName})`;
      }
      return '(In Progress)';
    }

    return '(Ready to Allocate)';
  };

  const handleAction = () => {
    if (!isCheckedIn) {
      onToggleAttendance(worker.id, selectedBundleId);
    } else if (selectedBundleId && onClaimBundle) {
      onClaimBundle(selectedBundleId, worker.id);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-zinc-900 border border-white/10 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl space-y-0 relative">
        {/* Top Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-zinc-950/80">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <ScanLine className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white tracking-tight">
                NFC Worker Attendance Terminal
              </h3>
              <p className="text-[11px] text-white/50">Worker Presence & Bundle Allocation</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Worker Info Body */}
        <div className="p-6 space-y-5">
          {/* Main Card */}
          <div
            className={cn(
              'p-5 rounded-2xl border transition-all flex items-start gap-4',
              isCheckedIn && 'bg-emerald-950/40 border-emerald-500/40 shadow-lg shadow-emerald-950/30',
              isCheckedOut && 'bg-rose-950/40 border-rose-500/40 shadow-lg shadow-rose-950/30',
              isAssigned && 'bg-blue-950/40 border-blue-500/40 shadow-lg shadow-blue-950/30'
            )}
          >
            <div
              className={cn(
                'w-14 h-14 rounded-2xl flex items-center justify-center font-extrabold text-xl shrink-0 shadow-md',
                isCheckedIn && 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40',
                isCheckedOut && 'bg-rose-500/20 text-rose-300 border border-rose-500/40',
                isAssigned && 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
              )}
            >
              {name.charAt(0).toUpperCase()}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-base font-bold text-white truncate">{name}</h4>
                <span
                  className={cn(
                    'inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full border uppercase tracking-wider shrink-0',
                    isCheckedIn && 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-emerald-950/40',
                    isCheckedOut && 'bg-rose-500/20 text-rose-300 border-rose-500/40 shadow-rose-950/40',
                    isAssigned && 'bg-blue-500/20 text-blue-300 border-blue-500/40 shadow-blue-950/40'
                  )}
                >
                  {isCheckedIn ? (
                    <>
                      <UserCheck className="w-3 h-3 text-emerald-400" /> Present / Checked IN
                    </>
                  ) : isCheckedOut ? (
                    <>
                      <UserX className="w-3 h-3 text-rose-400" /> Checked OUT / Absent
                    </>
                  ) : (
                    <>
                      <UserCheck className="w-3 h-3 text-blue-400" /> Assigned (Default)
                    </>
                  )}
                </span>
              </div>

              <div className="flex items-center gap-3 mt-1 text-xs text-white/60">
                <span className="font-mono bg-white/5 px-2 py-0.5 rounded border border-white/10 text-white/80">
                  {worker.employeeCode}
                </span>
                {worker.department?.name && (
                  <span className="flex items-center gap-1 text-white/50">
                    <Briefcase className="w-3 h-3" />
                    {worker.department.name}
                  </span>
                )}
              </div>

              {/* Attendance & Timing Metrics Grid */}
              <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                <div className="flex items-center gap-2 text-white/60 bg-black/40 px-2.5 py-1.5 rounded-xl border border-white/5">
                  <Clock className="w-3.5 h-3.5 text-white/40 shrink-0" />
                  <span>Last Tap:</span>
                  <span className={cn('font-mono font-bold ml-auto', isCheckedIn ? 'text-emerald-400' : 'text-rose-400')}>
                    {tapTimeStr}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-white/60 bg-black/40 px-2.5 py-1.5 rounded-xl border border-white/5">
                  <Clock className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                  <span>Avg Speed:</span>
                  <span className="font-mono font-bold text-violet-300 ml-auto">
                    {avgMinutesPerBundle || 14.5}m / batch
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Operation & Machine Assignment Grid */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-zinc-950/60 border border-white/5 space-y-1">
              <span className="text-[10px] font-bold text-white/40 uppercase tracking-wider flex items-center gap-1">
                <Wrench className="w-3 h-3 text-emerald-400" /> Assigned Operation
              </span>
              <p className="font-semibold text-white truncate">{operationName || 'Sewing & Assembly'}</p>
            </div>

            <div className="p-3 rounded-xl bg-zinc-950/60 border border-white/5 space-y-1">
              <span className="text-[10px] font-bold text-white/40 uppercase tracking-wider flex items-center gap-1">
                <Cpu className="w-3 h-3 text-blue-400" /> Assigned Machine
              </span>
              <p className="font-semibold text-blue-300 font-mono truncate">{machineCode || 'MAC-001'}</p>
            </div>
          </div>

          {/* Active Bundles in Progress */}
          {activeBundles.length > 0 && (
            <div className="p-3.5 rounded-xl bg-violet-950/30 border border-violet-500/30 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-violet-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-violet-400" /> Active Bundle In Progress ({activeBundles.length})
                </span>
                <span className="text-[9px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono">
                  {name}
                </span>
              </div>
              <div className="space-y-1.5">
                {activeBundles.map((b: any) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between text-xs bg-black/40 px-3 py-2 rounded-lg border border-violet-500/20"
                  >
                    <div>
                      <span className="font-bold font-mono text-white block">{b.bundleNumber}</span>
                      <span className="text-[10px] text-white/50">{b.quantity} pcs · {operationName || 'Active Step'}</span>
                    </div>
                    {onClaimBundle && (
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => {
                          onClaimBundle(b.id, worker.id);
                          onClose();
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] flex items-center gap-1.5 transition-all cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Complete Bundle
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <p className="text-[10px] text-amber-300/80">
                Complete active bundle work before starting another bundle or checking out.
              </p>
            </div>
          )}

          {/* Bundle Selection: ONLY unlocked AFTER worker is Checked IN and has no active bundle */}
          {isCheckedIn ? (
            activeBundles.length === 0 && (
              <div className="p-3.5 rounded-xl bg-zinc-950 border border-emerald-500/30 space-y-2.5">
                <label className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-emerald-400" /> Available Bundles ({operationName || 'Current Step'}):
                  </span>
                  <span className="text-[9px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono">
                    {availableBundles.filter((b: any) => b.status === 'CREATED' || b.status === 'WAITING').length} READY
                  </span>
                </label>
                {availableBundles.length > 0 ? (
                  <select
                    value={selectedBundleId || ''}
                    onChange={(e) => setSelectedBundleId(e.target.value ? Number(e.target.value) : undefined)}
                    className="w-full bg-zinc-900 border border-emerald-500/30 rounded-xl px-3 py-2 text-xs text-white font-medium focus:outline-none focus:border-emerald-400 shadow-inner"
                  >
                    <option value="">-- Choose Available Bundle --</option>
                    {availableBundles.map((b: any) => {
                      const statusLabel = getBundleWorkerLabel(b);
                      const isInUseByOther =
                        b.status === 'IN_PROGRESS' && Number(b.currentWorkerId) !== Number(worker.id);
                      return (
                        <option key={b.id} value={b.id} disabled={isInUseByOther}>
                          {b.bundleNumber} — {b.quantity} Pcs Batch{statusLabel ? ` ${statusLabel}` : ''}
                        </option>
                      );
                    })}
                  </select>
                ) : (
                  <p className="text-xs text-amber-300/80 italic py-1">
                    No bundles released to {operationName || 'this step'} yet. Complete the previous production step first.
                  </p>
                )}
              </div>
            )
          ) : isCheckedOut ? (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-3">
              <UserX className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <p className="font-bold text-amber-200">Worker is Currently Checked OUT</p>
                <p className="text-[11px] text-amber-300/80 mt-0.5">
                  Check in worker first. Bundle allocation options will unlock after check-in.
                </p>
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-300 text-xs flex items-center gap-3">
              <UserCheck className="w-5 h-5 text-blue-400 shrink-0" />
              <div>
                <p className="font-bold text-blue-200">Worker Assigned (Ready for Check-In)</p>
                <p className="text-[11px] text-blue-300/80 mt-0.5">
                  Click CHECK-IN WORKER first to start bundle processing.
                </p>
              </div>
            </div>
          )}

          {/* Leave / Swap Alert Banner */}
          {isOnLeaveOrAbsent && (
            <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-200 text-xs flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
                <div>
                  <p className="font-bold">Operator Marked {rawAttendanceStatus.replace('_', ' ')}</p>
                  <p className="text-[11px] text-amber-300/80">
                    Cannot check-in while on leave or absent. Swap with a present operator or restore to Present.
                  </p>
                </div>
              </div>
              {onOpenSwap && (
                <button
                  type="button"
                  onClick={() => onOpenSwap(worker)}
                  className="shrink-0 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-[11px] flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  Swap
                </button>
              )}
            </div>
          )}

          {/* Attendance Toggle Actions */}
          <div className="pt-2 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <button
                disabled={isLoading || isOnLeaveOrAbsent || (isCheckedIn && activeBundles.length === 0 && !selectedBundleId)}
                onClick={() => {
                  if (isOnLeaveOrAbsent) return;
                  if (!isCheckedIn) {
                    // Check IN worker first
                    onToggleAttendance(worker.id);
                  } else if (activeBundles.length > 0 && onClaimBundle) {
                    // Complete active bundle
                    onClaimBundle(activeBundles[0].id, worker.id);
                    onClose();
                  } else if (selectedBundleId && onClaimBundle) {
                    // Start selected available bundle
                    onClaimBundle(selectedBundleId, worker.id);
                    onClose();
                  } else {
                    toast.info("No available bundle selected for this step.");
                  }
                }}
                className={cn(
                  'py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 active:scale-98 border shadow-lg',
                  !isCheckedIn
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white border-emerald-500/50 shadow-emerald-950/40 cursor-pointer'
                    : activeBundles.length > 0
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white border-emerald-400 ring-2 ring-emerald-400/40 cursor-pointer'
                    : selectedBundle
                    ? 'bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-500 hover:to-emerald-500 text-white border-blue-400 ring-2 ring-blue-400/40 cursor-pointer'
                    : 'bg-zinc-800 border-zinc-700 text-zinc-400 cursor-not-allowed'
                )}
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    {!isCheckedIn
                      ? 'CHECK-IN WORKER'
                      : activeBundles.length > 0
                      ? `COMPLETE ${activeBundles[0].bundleNumber}`
                      : selectedBundle
                      ? `START ${selectedBundle.bundleNumber}`
                      : 'NO BUNDLE AVAILABLE'}
                  </>
                )}
              </button>

              <button
                disabled={isLoading || (isCheckedIn && activeBundles.length > 0)}
                onClick={() => {
                  if (!isCheckedIn) return;
                  if (activeBundles.length > 0) {
                    toast.error(`Complete active bundle ${activeBundles[0].bundleNumber} before checking out.`);
                    return;
                  }
                  onToggleAttendance(worker.id);
                }}
                className={cn(
                  'py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 active:scale-98 border shadow-lg',
                  !isCheckedIn || activeBundles.length > 0
                    ? 'bg-rose-900/20 border-rose-500/20 text-rose-400/60 cursor-not-allowed'
                    : 'bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white border-rose-500/50 shadow-rose-950/40 cursor-pointer'
                )}
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <XCircle className="w-4 h-4 text-rose-400" />
                    {!isCheckedIn
                      ? 'ABSENT (CHECKED OUT)'
                      : activeBundles.length > 0
                      ? 'CHECK-OUT LOCKED'
                      : 'CHECK-OUT WORKER'}
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center gap-2">
              {onMarkLeave && (
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() =>
                    onMarkLeave(worker.id, isOnLeaveOrAbsent ? 'PRESENT' : 'ON_LEAVE')
                  }
                  className={cn(
                    'flex-1 py-2 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer disabled:opacity-50',
                    isOnLeaveOrAbsent
                      ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/30 text-emerald-300'
                      : 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/30 text-amber-300'
                  )}
                >
                  {isOnLeaveOrAbsent ? 'Mark as PRESENT' : 'Mark ON LEAVE'}
                </button>
              )}
              {onOpenSwap && (
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => onOpenSwap(worker)}
                  className="flex-1 py-2 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Swap Operator
                </button>
              )}
              <button
                onClick={onClose}
                className="flex-1 py-2 px-4 rounded-xl bg-zinc-800/60 hover:bg-zinc-800 text-white/60 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Close Window
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
