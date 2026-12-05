import React, { useState } from 'react';
import { Layers, ArrowRight, Lock, CheckCircle2, Loader2, User, UserCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface BundleDemoCardProps {
  bundle: any;
  isLocked: boolean;
  onAdvance: (workerId?: number) => void;
  isLoading: boolean;
  presentWorkers?: any[];
  operations?: any[];
}

export function BundleDemoCard({
  bundle,
  isLocked,
  onAdvance,
  isLoading,
  presentWorkers = [],
  operations = [],
}: BundleDemoCardProps) {
  const [selectedWorkerId, setSelectedWorkerId] = useState<number | undefined>(undefined);
  const status = bundle.status || 'CREATED';
  const completedQty = bundle.completedQuantity || 0;
  const totalQty = bundle.quantity || 10;

  // Multi-step operation pipeline tracking
  const currentOp = bundle.currentOperation;
  const currentOpIndex = operations && operations.length > 0
    ? operations.findIndex((o: any) => o.id === bundle.currentOperationId)
    : -1;
  const totalSteps = operations && operations.length > 0 ? operations.length : 6;
  const stepNumber = currentOpIndex !== -1 ? currentOpIndex + 1 : 1;
  const isFinalStep =
    stepNumber >= totalSteps ||
    (currentOp?.operationName || '').toLowerCase().includes('qc') ||
    (operations[currentOpIndex]?.operationName || '').toLowerCase().includes('qc');
  const nextOp = currentOpIndex !== -1 && currentOpIndex + 1 < totalSteps ? operations[currentOpIndex + 1] : null;
  const currentOpName = currentOp?.operationName || operations[currentOpIndex]?.operationName || operations[0]?.operationName || 'Step 1';

  // Calculate percentage: 0% at created, proportional during steps, 100% at completed
  const percent = status === 'COMPLETED' || status === 'QC_COMPLETED' || status === 'CLOSED'
    ? 100
    : status === 'IN_PROGRESS'
    ? Math.min(95, Math.max(15, Math.round((stepNumber / totalSteps) * 100)))
    : 0;

  const currentWorker = bundle.currentWorker || (Array.isArray(presentWorkers) ? presentWorkers.find((w: any) => w.id === bundle.currentWorkerId) : null);
  const activeQcSession = Array.isArray(bundle.qcInspectionSessions)
    ? bundle.qcInspectionSessions.find((s: any) => s.status === 'ACTIVE') || bundle.qcInspectionSessions[0]
    : null;
  const assignedWorkerName = currentWorker
    ? `${currentWorker.firstName || ''} ${currentWorker.lastName || ''}`.trim() || currentWorker.employeeCode
    : (isFinalStep && activeQcSession?.qcStaff?.name ? `QC: ${activeQcSession.qcStaff.name}` : null);

  const statusConfig: Record<string, { label: string; badge: string; dot: string; nextLabel: string }> = {
    CREATED: {
      label: isLocked ? 'Locked' : 'Available (Step 1)',
      badge: isLocked ? 'bg-zinc-800 text-zinc-500 border-zinc-700' : 'bg-blue-500/10 text-blue-400 border-blue-500/25',
      dot: isLocked ? 'bg-zinc-500' : 'bg-blue-400',
      nextLabel: isLocked
        ? 'Complete Previous Bundle First'
        : `Start Step 1: ${operations[0]?.operationName || 'First Operation'} →`,
    },
    WAITING: {
      label: isFinalStep ? `Ready · Final QC` : `Ready · Step ${stepNumber}/${totalSteps}`,
      badge: isFinalStep ? 'bg-amber-500/15 text-amber-300 border-amber-500/30' : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
      dot: isFinalStep ? 'bg-amber-400' : 'bg-cyan-400',
      nextLabel: isFinalStep ? `Start Final QC Verification →` : `Start Step ${stepNumber}: ${currentOpName} →`,
    },
    IN_PROGRESS: {
      label: isFinalStep
        ? 'In Progress · Final QC'
        : `In Progress · Step ${stepNumber}/${totalSteps}`,
      badge: isFinalStep
        ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
        : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
      dot: isFinalStep ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400 animate-pulse',
      nextLabel: isFinalStep
        ? 'Verify & Complete Bundle →'
        : nextOp
        ? `Complete Step ${stepNumber} → Release to ${nextOp.operationName} →`
        : `Complete Step ${stepNumber} →`,
    },
    COMPLETED: {
      label: 'Completed',
      badge: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
      dot: 'bg-purple-400',
      nextLabel: 'Completed · Moved to History',
    },
    QC_COMPLETED: {
      label: 'QC Verified & Closed',
      badge: 'bg-teal-500/15 text-teal-400 border-teal-500/30',
      dot: 'bg-teal-400',
      nextLabel: 'Inspection Verified & Closed',
    },
  };

  const currentConfig = statusConfig[status] || statusConfig.CREATED;

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (status === 'QC_COMPLETED' || status === 'CLOSED') {
      toast.info(`Bundle ${bundle.bundleNumber} is completed and closed.`);
      return;
    }
    if (!isLoading && !isLocked) {
      if (status === 'CREATED' && presentWorkers.length === 0 && !assignedWorkerName) {
        toast.warning("No workers are currently Checked IN. Please check in a worker first to allocate bundles.");
        return;
      }
      onAdvance(selectedWorkerId);
    }
  };

  return (
    <div
      onClick={handleClick}
      className={cn(
        'group relative p-4 rounded-2xl border transition-all duration-200 overflow-hidden select-none bg-zinc-900/90 shadow-sm flex flex-col justify-between min-w-0',
        isLocked
          ? 'bg-zinc-950/40 border-white/5 opacity-50 cursor-not-allowed'
          : status === 'IN_PROGRESS'
          ? 'border-emerald-500/40 hover:border-emerald-500/70 shadow-emerald-950/20 cursor-pointer bg-zinc-900'
          : status === 'COMPLETED' || status === 'QC_COMPLETED'
          ? 'border-purple-500/30 hover:border-purple-500/60 cursor-pointer bg-zinc-900'
          : 'border-white/10 hover:border-blue-500/40 cursor-pointer hover:bg-zinc-900',
        isLoading && 'opacity-60 pointer-events-none'
      )}
    >
      {/* Top state hairline */}
      <div
        className={cn(
          'absolute top-0 left-0 right-0 h-[2px] transition-colors',
          status === 'IN_PROGRESS' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' :
          status === 'COMPLETED' || status === 'QC_COMPLETED' ? 'bg-purple-500' :
          isLocked ? 'bg-zinc-800' : 'bg-blue-500/50'
        )}
      />

      <div className="min-w-0">
        <div className="flex items-start justify-between gap-2.5 mb-2.5 pt-0.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-400 shrink-0">
              <Layers className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h4 className="text-xs font-bold font-mono text-white group-hover:text-blue-300 transition-colors truncate">
                  {bundle.bundleNumber}
                </h4>
                {(bundle.qcStatus === 'REWORK' || String(bundle.bundleNumber || '').includes('-RW')) && (
                  <span className="text-[8px] font-bold px-1.5 py-0.2 rounded bg-amber-500/20 border border-amber-500/35 text-amber-300 uppercase shrink-0">
                    Rework
                  </span>
                )}
              </div>
              <p className="text-[10px] text-zinc-400 font-mono">
                {bundle.quantity} Pcs Batch
              </p>
            </div>
          </div>

          <span
            className={cn(
              'inline-flex items-center gap-1.5 text-[9px] font-bold px-2.5 py-0.5 rounded-full border uppercase tracking-wider shrink-0 shadow-xs',
              currentConfig.badge
            )}
          >
            <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", currentConfig.dot)} />
            <span>{currentConfig.label}</span>
          </span>
        </div>

        {/* Progress readout */}
        <div className="space-y-1.5 pt-2 border-t border-white/5 text-xs font-mono">
          <div className="flex items-center justify-between text-[11px] text-zinc-400">
            <span className="truncate max-w-[170px]">
              {status === 'IN_PROGRESS' ? (
                <span className={cn("font-medium", isFinalStep ? "text-amber-400" : "text-emerald-300")}>
                  {stepNumber}. {currentOpName}
                </span>
              ) : status === 'WAITING' ? (
                <span className="text-cyan-300 font-medium">
                  {stepNumber}. {currentOpName}
                </span>
              ) : status === 'COMPLETED' || status === 'QC_COMPLETED' ? (
                <span className="text-purple-300 font-medium">100% Completed</span>
              ) : (
                <span>Ready: {currentOpName}</span>
              )}
            </span>
            <span className="font-bold text-emerald-400">{percent}%</span>
          </div>
          <div className="h-1.5 w-full bg-zinc-950 rounded-full overflow-hidden border border-white/10 shadow-inner">
            <div
              className={cn(
                "h-full transition-all duration-500",
                status === 'COMPLETED' || status === 'QC_COMPLETED'
                  ? "bg-purple-500"
                  : isFinalStep
                  ? "bg-gradient-to-r from-amber-500 to-orange-400"
                  : "bg-gradient-to-r from-emerald-500 to-teal-400"
              )}
              style={{ width: `${percent}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] text-zinc-500">
            <span>{completedQty} / {totalQty} pcs</span>
            <span>{status === 'COMPLETED' || status === 'QC_COMPLETED' ? 'Finished' : `Step ${stepNumber} of ${totalSteps}`}</span>
          </div>

          {status === 'IN_PROGRESS' && assignedWorkerName && (
            <div className="mt-1.5 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold">
              <UserCheck className="w-3 h-3 text-emerald-400 shrink-0" />
              <span className="truncate">With: {assignedWorkerName}</span>
            </div>
          )}
        </div>
      </div>

      {/* Footer next action */}
      <div className="mt-3 pt-2.5 border-t border-white/5 flex items-center justify-between text-[10px] text-zinc-400 group-hover:text-blue-300 transition-colors">
        <span className="font-medium truncate">{currentConfig.nextLabel}</span>
        {isLocked ? (
          <Lock className="w-3 h-3 text-zinc-600 shrink-0 ml-1" />
        ) : (
          <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform shrink-0 ml-1" />
        )}
      </div>
    </div>
  );
}
