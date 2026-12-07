import React, { useState } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  Layers,
  X,
  Play,
  Loader2,
  MapPin,
  CreditCard,
  Clock,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { VerifyBundleQCPayload } from '../types/iot-demo.types';

const DEFECT_CATEGORIES = [
  'Open Seam',
  'Broken Stitch',
  'Skipped Stitch',
  'Measurement Mismatch',
  'Fabric Stain / Oil',
  'Button / Trim Issue',
  'Stitching Defect',
];

interface QCVerificationModalProps {
  allocation: any | null;
  isOpen: boolean;
  onClose: () => void;
  operations: any[];
  waitingBundles: any[];
  inProgressBundles: any[];
  completedBundles: any[];
  onVerifyBundle: (bundleId: number, qcStaffId: number, verifyDirect?: boolean) => void;
  onVerifyWithDefects: (payload: VerifyBundleQCPayload) => void;
  pendingBundleId: number | null;
}

export function QCVerificationModal({
  allocation,
  isOpen,
  onClose,
  operations,
  waitingBundles,
  inProgressBundles,
  completedBundles,
  onVerifyBundle,
  onVerifyWithDefects,
  pendingBundleId,
}: QCVerificationModalProps) {
  const [defectBundleId, setDefectBundleId] = useState<number | null>(null);
  const [defectiveQty, setDefectiveQty] = useState<number>(1);
  const [defectCategory, setDefectCategory] = useState<string>('Open Seam');
  const [severity, setSeverity] = useState<'MINOR' | 'MAJOR' | 'CRITICAL'>('MAJOR');
  const [returnToOperationId, setReturnToOperationId] = useState<number | undefined>(undefined);
  const [notes, setNotes] = useState<string>('');

  if (!isOpen || !allocation?.qcStaff) return null;

  const staff = allocation.qcStaff;
  const positions: string[] = Array.isArray(allocation.positions) ? allocation.positions : [];
  const attendanceStatus = String(staff.attendanceStatus || 'PRESENT').toUpperCase();
  const isQcPresent =
    staff.status !== 'INACTIVE' &&
    staff.isEligibleProduction !== false &&
    attendanceStatus === 'PRESENT';

  const sewingOperations = (operations || []).filter(
    (op: any) =>
      !op?.operationName?.toLowerCase().includes('qc') &&
      !op?.operationCode?.toLowerCase().includes('qc')
  );

  const openDefectForm = (bundle: any) => {
    if (defectBundleId === bundle.id) {
      setDefectBundleId(null);
      return;
    }
    setDefectBundleId(bundle.id);
    setDefectiveQty(Math.min(2, bundle.quantity || 1));
    setDefectCategory('Open Seam');
    setSeverity('MAJOR');
    setReturnToOperationId(sewingOperations[0]?.id);
    setNotes('');
  };

  const handleSubmitDefects = (bundle: any) => {
    const maxQty = bundle.quantity || 1;
    const clampedDefects = Math.max(1, Math.min(maxQty, Math.floor(Number(defectiveQty) || 0)));
    onVerifyWithDefects({
      bundleId: bundle.id,
      qcStaffId: staff.id,
      defectiveQty: clampedDefects,
      defectCategory,
      severity,
      notes,
      returnToOperationId: returnToOperationId || sewingOperations[0]?.id,
    });
    setDefectBundleId(null);
  };

  const renderDefectPanel = (bundle: any) => {
    if (defectBundleId !== bundle.id) return null;
    const totalQty = bundle.quantity || 1;
    const safeDefects = Math.max(0, Math.min(totalQty, Math.floor(Number(defectiveQty) || 0)));
    const passedQty = Math.max(0, totalQty - safeDefects);
    const isBusy = pendingBundleId === bundle.id;

    return (
      <div className="mt-3 pt-3 border-t border-rose-500/20 space-y-3 bg-black/30 rounded-xl p-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="text-[11px] font-bold text-rose-300 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" />
            Log Defective Pieces & Re-allocate for Steps
          </span>
          <span className="text-[10px] font-mono text-white/70">
            <strong className="text-emerald-300">{passedQty} Passed</strong> ·{' '}
            <strong className="text-rose-300">{safeDefects} Rework</strong> / {totalQty} pcs
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label className="block text-[10px] text-white/50 mb-1 font-semibold">Defective Pcs</label>
            <input
              type="number"
              min={1}
              max={totalQty}
              value={defectiveQty}
              onChange={(e) => setDefectiveQty(Math.max(1, Math.min(totalQty, Number(e.target.value) || 1)))}
              className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/10 text-xs font-mono text-white focus:outline-none focus:border-rose-400"
            />
          </div>

          <div>
            <label className="block text-[10px] text-white/50 mb-1 font-semibold">Defect Reason</label>
            <select
              value={defectCategory}
              onChange={(e) => setDefectCategory(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/10 text-xs text-white focus:outline-none focus:border-rose-400"
            >
              {DEFECT_CATEGORIES.map((c) => (
                <option key={c} value={c} className="bg-zinc-900">
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] text-white/50 mb-1 font-semibold">Severity</label>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as 'MINOR' | 'MAJOR' | 'CRITICAL')}
              className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/10 text-xs text-white focus:outline-none focus:border-rose-400"
            >
              <option value="MINOR" className="bg-zinc-900">MINOR</option>
              <option value="MAJOR" className="bg-zinc-900">MAJOR</option>
              <option value="CRITICAL" className="bg-zinc-900">CRITICAL</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[10px] text-white/50 mb-1 font-semibold">
              Re-allocate Defective Pieces To Step
            </label>
            <select
              value={returnToOperationId ?? sewingOperations[0]?.id ?? ''}
              onChange={(e) => setReturnToOperationId(Number(e.target.value))}
              className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/10 text-xs text-white focus:outline-none focus:border-amber-400"
            >
              {sewingOperations.map((op: any, idx: number) => (
                <option key={op.id} value={op.id} className="bg-zinc-900">
                  Step {idx + 1}: {op.operationName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] text-white/50 mb-1 font-semibold">Inspector Notes</label>
            <input
              type="text"
              placeholder="e.g. Collar seam open on 2 pcs"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/10 text-xs text-white placeholder:text-white/25 focus:outline-none focus:border-amber-400"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={() => setDefectBundleId(null)}
            className="px-3 py-1.5 rounded-lg text-xs text-white/50 hover:text-white hover:bg-white/5 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isBusy || safeDefects < 1}
            onClick={() => handleSubmitDefects(bundle)}
            className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
          >
            {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
            {passedQty > 0
              ? `Pass ${passedQty} & Re-allocate ${safeDefects} Pcs`
              : `Return All ${safeDefects} Pcs for Rework`}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-zinc-900 border border-amber-500/25 rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-[2px] bg-gradient-to-r from-amber-500/60 via-emerald-400/60 to-amber-500/60" />

        {/* Header */}
        <div className="p-5 border-b border-white/10 flex items-start justify-between gap-4 bg-zinc-950/60">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-amber-400" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-white truncate">{staff.name}</h3>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300">
                  {staff.staffId}
                </span>
                <span
                  className={cn(
                    'text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase',
                    isQcPresent
                      ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                      : 'bg-red-500/20 border-red-500/40 text-red-300'
                  )}
                >
                  {attendanceStatus.replace('_', ' ')}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 mt-1 text-[11px] text-white/50">
                <span>{staff.designation || 'QC Inspector'}</span>
                {staff.nfcCardId && (
                  <span className="flex items-center gap-1 font-mono text-cyan-300">
                    <CreditCard className="w-3 h-3" />
                    {staff.nfcCardId}
                  </span>
                )}
                {allocation.shift?.shiftName && (
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {allocation.shift.shiftName}
                  </span>
                )}
                {positions.length > 0 && (
                  <span className="flex items-center gap-1 text-emerald-300">
                    <MapPin className="w-3 h-3" />
                    {positions.join(', ')}
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-zinc-800/80 hover:bg-zinc-700 text-white/50 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5 custom-scrollbar">
          {!isQcPresent && (
            <div className="p-3.5 rounded-xl bg-red-500/15 border border-red-500/40 text-red-200 text-xs flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
              <div>
                <p className="font-bold">
                  QC Inspector is {attendanceStatus.replace('_', ' ')} — Verification Blocked
                </p>
                <p className="text-[11px] text-red-300/80 mt-0.5">
                  Only PRESENT QC inspectors can inspect or verify bundles. Mark {staff.name} as PRESENT in QC Staff or swap QC Inspector in Production Planning.
                </p>
              </div>
            </div>
          )}

          {/* 1. In Progress QC Bundles */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                In QC Inspection ({inProgressBundles.length})
              </h4>
              <span className="text-[10px] text-white/40 font-mono">Verify 100% or log defects</span>
            </div>

            {inProgressBundles.length === 0 ? (
              <div className="p-3.5 rounded-xl bg-zinc-950/60 border border-white/5 text-xs text-white/40 text-center">
                No bundles currently open in QC inspection.
              </div>
            ) : (
              <div className="space-y-2">
                {inProgressBundles.map((b: any) => {
                  const isBusy = pendingBundleId === b.id;
                  return (
                    <div
                      key={b.id}
                      className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30"
                    >
                      <div className="flex items-center justify-between gap-3 flex-wrap">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Layers className="w-4 h-4 text-amber-400 shrink-0" />
                          <div>
                            <p className="text-xs font-mono font-bold text-white">{b.bundleNumber}</p>
                            <p className="text-[10px] text-white/60 font-mono">{b.quantity} pcs · Inspecting now</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            disabled={isBusy || !isQcPresent}
                            onClick={() => openDefectForm(b)}
                            className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                          >
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Log Defect
                          </button>
                          <button
                            disabled={isBusy || !isQcPresent}
                            onClick={() => onVerifyBundle(b.id, staff.id, false)}
                            className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
                          >
                            {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                            Verify & Complete
                          </button>
                        </div>
                      </div>
                      {renderDefectPanel(b)}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 2. Bundles Ready / Waiting at Final QC */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-cyan-400" />
                Ready for Final QC Verification ({waitingBundles.length})
              </h4>
              <span className="text-[10px] text-white/40 font-mono">Completed all previous steps</span>
            </div>

            {waitingBundles.length === 0 ? (
              <div className="p-4 rounded-xl bg-zinc-950/60 border border-dashed border-white/10 text-xs text-white/40 text-center">
                No bundles waiting at Final QC right now. Complete all sewing steps for a bundle so it arrives here.
              </div>
            ) : (
              <div className="space-y-2">
                {waitingBundles.map((b: any) => {
                  const isBusy = pendingBundleId === b.id;
                  return (
                    <div
                      key={b.id}
                      className="p-3.5 rounded-xl bg-zinc-950/80 border border-white/10"
                    >
                      <div className="flex items-center justify-between gap-3 flex-wrap">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Layers className="w-4 h-4 text-cyan-400 shrink-0" />
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="text-xs font-mono font-bold text-white">{b.bundleNumber}</p>
                              {(b.qcStatus === 'REWORK' || String(b.bundleNumber).includes('-RW')) && (
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/30 text-amber-300">
                                  REWORK
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-white/50 font-mono">{b.quantity} pcs · Waiting for Final QC</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            disabled={isBusy || !isQcPresent}
                            onClick={() => openDefectForm(b)}
                            className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                          >
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Log Defect
                          </button>
                          <button
                            disabled={isBusy || !isQcPresent}
                            onClick={() => onVerifyBundle(b.id, staff.id, false)}
                            className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-white text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                          >
                            <Play className="w-3 h-3 text-cyan-400" />
                            Start QC
                          </button>
                          <button
                            disabled={isBusy || !isQcPresent}
                            onClick={() => onVerifyBundle(b.id, staff.id, true)}
                            className={cn(
                              'px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 disabled:opacity-50'
                            )}
                          >
                            {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                            Verify & Pass
                          </button>
                        </div>
                      </div>
                      {renderDefectPanel(b)}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 3. Verified & Completed Summary */}
          {completedBundles.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-white/5">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                QC Verified & Completed ({completedBundles.length})
              </h4>
              <div className="flex flex-wrap gap-2">
                {completedBundles.slice(0, 12).map((b: any) => (
                  <span
                    key={b.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-mono text-emerald-300"
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    {b.bundleNumber} ({b.quantity})
                  </span>
                ))}
                {completedBundles.length > 12 && (
                  <span className="text-[10px] text-white/40 font-mono self-center">
                    +{completedBundles.length - 12} more
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
