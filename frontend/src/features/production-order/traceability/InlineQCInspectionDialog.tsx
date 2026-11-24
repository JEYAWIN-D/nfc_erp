import { useState, useEffect } from 'react';
import { X, CheckCircle2, AlertTriangle, ShieldCheck, QrCode, Sparkles, Clock, User, Cpu, Tag, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatTimeToIST } from '@/shared/utils/date.utils';
import { toast } from 'sonner';

interface InlineQCInspectionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: number;
  orderNumber: string;
  bundles: Array<any>;
  selectedBundleId?: number;
  onSubmitInspection: (data: any) => Promise<any>;
  onCloseSession: (sessionId: string) => Promise<any>;
  isSubmitting?: boolean;
}

export function InlineQCInspectionDialog({
  isOpen,
  onClose,
  orderId,
  orderNumber,
  bundles = [],
  selectedBundleId,
  onSubmitInspection,
  onCloseSession,
  isSubmitting = false
}: InlineQCInspectionDialogProps) {
  const [currentBundleId, setCurrentBundleId] = useState<number | undefined>(selectedBundleId);
  const [verifiedQty, setVerifiedQty] = useState<number>(0);
  const [defectiveQty, setDefectiveQty] = useState<number>(0);
  const [reworkQty, setReworkQty] = useState<number>(0);
  const [newPrepareQty, setNewPrepareQty] = useState<number>(0);
  const [pendingQty, setPendingQty] = useState<number>(0);
  const [defectCategory, setDefectCategory] = useState<string>('Sewing Assembly');
  const [defectSeverity, setDefectSeverity] = useState<string>('MAJOR');
  const [defectDescription, setDefectDescription] = useState<string>('');
  const [remarks, setRemarks] = useState<string>('');
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  const bundle = (bundles || []).find(b => b.id === currentBundleId) || (bundles || [])[0] || null;
  const totalBundleQty = bundle?.quantity || 50;

  // Initialize quantities when bundle changes
  useEffect(() => {
    if (bundle) {
      setCurrentBundleId(bundle.id);
      setVerifiedQty(bundle.completedQuantity || 0);
      setDefectiveQty(0);
      setReworkQty(0);
      setNewPrepareQty(0);
      setPendingQty(Math.max(0, bundle.quantity - (bundle.completedQuantity || 0)));
      setActiveSessionId(`QC-SESS-INLINE-${bundle.id}`);
      if (bundle.remarks) setRemarks(bundle.remarks);
    }
  }, [bundle?.id]);

  if (!isOpen || !bundle) return null;

  // Quantity Validation Formula:
  // Bundle Quantity = Verified + Defect/Damage + Rework + New Prepare + Pending
  const currentSum = verifiedQty + defectiveQty + reworkQty + newPrepareQty + pendingQty;
  const isTallyValid = currentSum === totalBundleQty;
  const variance = totalBundleQty - currentSum;

  const handleQuickAutoTally = () => {
    const nonPass = defectiveQty + reworkQty + newPrepareQty;
    const remaining = Math.max(0, totalBundleQty - nonPass);
    setVerifiedQty(remaining);
    setPendingQty(0);
    toast.success('Quantities balanced automatically to match bundle capacity.');
  };

  const handleQuickPassAll = () => {
    setVerifiedQty(totalBundleQty);
    setDefectiveQty(0);
    setReworkQty(0);
    setNewPrepareQty(0);
    setPendingQty(0);
    toast.success(`All ${totalBundleQty} pcs marked as Manually Verified PASS.`);
  };

  const handleAddRequirementChip = (chip: string) => {
    setRemarks(prev => (prev ? `${prev}; ${chip}` : chip));
  };

  const handleSaveAndComplete = async (isFinal: boolean) => {
    if (!isTallyValid) {
      toast.error(
        `Quantity validation error: Sum (${currentSum}) does not equal Bundle Total (${totalBundleQty}). Variance: ${variance > 0 ? `+${variance} missing` : `${Math.abs(variance)} excess`}`
      );
      return;
    }

    try {
      await onSubmitInspection({
        sessionId: activeSessionId || `QC-SESS-${Date.now()}`,
        bundleQuantity: totalBundleQty,
        verifiedQty,
        defectiveQty,
        reworkQty,
        rejectedQty: newPrepareQty,
        newPrepareQty,
        pendingInspectionQty: pendingQty,
        defectCategory: defectiveQty > 0 || reworkQty > 0 || newPrepareQty > 0 ? defectCategory : undefined,
        defectSeverity: defectiveQty > 0 || reworkQty > 0 || newPrepareQty > 0 ? defectSeverity : undefined,
        defectDescription: defectiveQty > 0 || reworkQty > 0 || newPrepareQty > 0 ? defectDescription : undefined,
        remarks,
        isFinalComplete: isFinal
      });
      toast.success(isFinal ? 'QC Inspection finalized & completed!' : 'QC Inspection progress recorded.');
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit QC inspection.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-zinc-950 border border-white/10 rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/10 bg-zinc-900/60">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                Inline QC Inspection Form
                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 font-mono">
                  Order {orderNumber}
                </span>
              </h2>
              <p className="text-xs text-white/50">
                NFC-driven inline garment verification with live quantity validation
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-white/10 text-white/50 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Target Bundle Context Card (Section 5.A: Real-Time Bundle Data) */}
          <div className="p-4 rounded-xl bg-zinc-900/60 border border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-purple-400" />
                Target Bundle Details
              </label>
              <span className="text-xs text-purple-400 flex items-center gap-1 font-mono bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">
                <QrCode className="w-3.5 h-3.5" />
                NFC Tag: {bundle.tagCode || bundle.nfcUid || '91C62D06'}
              </span>
            </div>

            <select
              value={currentBundleId}
              onChange={(e) => setCurrentBundleId(Number(e.target.value))}
              className="w-full h-10 px-3 bg-zinc-900 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-purple-500 font-mono"
            >
              {bundles.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bundleNumber} — {b.quantity} pcs ({b.operationName || 'Sewing'}, QC: {b.qcStatus || 'PENDING'}, Op: {b.workerName || 'Operator'})
                </option>
              ))}
            </select>

            {/* Comprehensive Opened Bundle Data Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 text-xs">
              <div className="p-2.5 rounded-lg bg-black/40 border border-white/5">
                <span className="text-white/40 block text-[10px] uppercase font-bold">Total Pieces</span>
                <span className="text-sm font-bold text-emerald-400 font-mono">{totalBundleQty} pcs</span>
              </div>
              <div className="p-2.5 rounded-lg bg-black/40 border border-white/5">
                <span className="text-white/40 block text-[10px] uppercase font-bold">Order & Style</span>
                <span className="text-xs font-bold text-white truncate block">{orderNumber}</span>
                <span className="text-[10px] text-zinc-400 truncate block">{bundle.style || bundle.styleCode || 'STY-TSHIRT-01'}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-black/40 border border-white/5">
                <span className="text-white/40 block text-[10px] uppercase font-bold">Bundle Open Time</span>
                <span className="text-xs font-mono font-semibold text-emerald-300">
                  {bundle.openedAt || bundle.inTime ? formatTimeToIST(bundle.openedAt || bundle.inTime) : '03:55 PM'}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-black/40 border border-white/5">
                <span className="text-white/40 block text-[10px] uppercase font-bold">Bundle Close Time</span>
                <span className="text-xs font-mono font-semibold text-zinc-300">
                  {bundle.closedAt || bundle.outTime ? formatTimeToIST(bundle.closedAt || bundle.outTime) : 'In Progress'}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-black/40 border border-white/5">
                <span className="text-white/40 block text-[10px] uppercase font-bold">Machine & Line</span>
                <span className="text-xs font-mono text-zinc-200">{bundle.machineCode || 'M-SEW-01 (Line L1)'}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-black/40 border border-white/5">
                <span className="text-white/40 block text-[10px] uppercase font-bold">Production Operator</span>
                <span className="text-xs font-medium text-amber-300 truncate block">{bundle.workerName || 'Operator 13395F06'}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-black/40 border border-white/5 col-span-2">
                <span className="text-white/40 block text-[10px] uppercase font-bold">Garment Operation</span>
                <span className="text-xs font-medium text-white truncate block">{bundle.operationName || 'Body Joining & Stitching'}</span>
              </div>
            </div>
          </div>

          {/* Section 5.B: Strict Quantity Validation & Breakdown */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                Inspection Quantity Tally
                <span className="text-[11px] text-white/40 font-normal">
                  (Strict sum must equal {totalBundleQty} pcs)
                </span>
              </h3>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleQuickPassAll}
                  className="h-7 text-xs text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 gap-1 font-semibold"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  100% Pass
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleQuickAutoTally}
                  className="h-7 text-xs text-purple-400 hover:text-purple-300 hover:bg-purple-500/10 gap-1 font-semibold"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Auto-Balance
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {/* 1. Verified Pass */}
              <div className="p-2.5 rounded-xl bg-emerald-500/5 border border-emerald-500/20 space-y-1">
                <label className="text-[11px] font-bold text-emerald-400 block">
                  1. Verified Pass
                </label>
                <input
                  type="number"
                  min={0}
                  max={totalBundleQty}
                  value={verifiedQty}
                  onChange={(e) => setVerifiedQty(Math.max(0, Number(e.target.value)))}
                  className="w-full h-8 px-2 bg-zinc-900 border border-emerald-500/30 rounded-lg text-emerald-300 font-bold text-sm focus:outline-none focus:border-emerald-500"
                />
                <span className="text-[9px] text-emerald-400/60 block">Manually verified</span>
              </div>

              {/* 2. Damage / Defective */}
              <div className="p-2.5 rounded-xl bg-rose-500/5 border border-rose-500/20 space-y-1">
                <label className="text-[11px] font-bold text-rose-400 block">
                  2. Damage / Defect
                </label>
                <input
                  type="number"
                  min={0}
                  max={totalBundleQty}
                  value={defectiveQty}
                  onChange={(e) => setDefectiveQty(Math.max(0, Number(e.target.value)))}
                  className="w-full h-8 px-2 bg-zinc-900 border border-rose-500/30 rounded-lg text-rose-300 font-bold text-sm focus:outline-none focus:border-rose-500"
                />
                <span className="text-[9px] text-rose-400/60 block">Flawed / Damaged</span>
              </div>

              {/* 3. Rework */}
              <div className="p-2.5 rounded-xl bg-amber-500/5 border border-amber-500/20 space-y-1">
                <label className="text-[11px] font-bold text-amber-400 block">
                  3. Rework
                </label>
                <input
                  type="number"
                  min={0}
                  max={totalBundleQty}
                  value={reworkQty}
                  onChange={(e) => setReworkQty(Math.max(0, Number(e.target.value)))}
                  className="w-full h-8 px-2 bg-zinc-900 border border-amber-500/30 rounded-lg text-amber-300 font-bold text-sm focus:outline-none focus:border-amber-500"
                />
                <span className="text-[9px] text-amber-400/60 block">Fixable seam rework</span>
              </div>

              {/* 4. New Prepare */}
              <div className="p-2.5 rounded-xl bg-purple-500/5 border border-purple-500/20 space-y-1">
                <label className="text-[11px] font-bold text-purple-400 block">
                  4. New Prepare
                </label>
                <input
                  type="number"
                  min={0}
                  max={totalBundleQty}
                  value={newPrepareQty}
                  onChange={(e) => setNewPrepareQty(Math.max(0, Number(e.target.value)))}
                  className="w-full h-8 px-2 bg-zinc-900 border border-purple-500/30 rounded-lg text-purple-300 font-bold text-sm focus:outline-none focus:border-purple-500"
                />
                <span className="text-[9px] text-purple-400/60 block">Re-cut / Replacement</span>
              </div>

              {/* 5. Pending */}
              <div className="p-2.5 rounded-xl bg-zinc-800/40 border border-white/10 space-y-1 col-span-2 sm:col-span-1">
                <label className="text-[11px] font-bold text-zinc-400 block">
                  5. Pending
                </label>
                <input
                  type="number"
                  min={0}
                  max={totalBundleQty}
                  value={pendingQty}
                  onChange={(e) => setPendingQty(Math.max(0, Number(e.target.value)))}
                  className="w-full h-8 px-2 bg-zinc-900 border border-white/20 rounded-lg text-white font-bold text-sm focus:outline-none focus:border-purple-500"
                />
                <span className="text-[9px] text-zinc-500 block">Yet to inspect</span>
              </div>
            </div>

            {/* Live Tally Bar & Error / Success Banner */}
            <div
              className={`p-3 rounded-xl border flex items-center justify-between transition-colors ${
                isTallyValid
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
              }`}
            >
              <div className="flex items-center gap-2.5 text-xs font-medium">
                {isTallyValid ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span>
                      Formula Balanced: {verifiedQty} (Pass) + {defectiveQty} (Damage) + {reworkQty} (Rework) + {newPrepareQty} (New Prepare) + {pendingQty} (Pending) = {totalBundleQty} pcs
                    </span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                    <span>
                      Tally Mismatch: Current total is {currentSum} / {totalBundleQty} pcs ({variance > 0 ? `${variance} pcs remaining` : `${Math.abs(variance)} pcs excess`})
                    </span>
                  </>
                )}
              </div>
              <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded bg-black/50 border border-white/10">
                {currentSum} / {totalBundleQty}
              </span>
            </div>
          </div>

          {/* Defect Classification Form (Enabled if Damage > 0, Rework > 0, or New Prepare > 0) */}
          {(defectiveQty > 0 || reworkQty > 0 || newPrepareQty > 0) && (
            <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/20 space-y-3 animate-in fade-in">
              <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                Defect & Rework Categorization
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-white/60 block mb-1">Defect Category</label>
                  <select
                    value={defectCategory}
                    onChange={(e) => setDefectCategory(e.target.value)}
                    className="w-full h-9 px-2.5 bg-zinc-900 border border-white/10 rounded-lg text-xs text-white"
                  >
                    <option value="Sewing Assembly">Sewing Assembly (Loose stitch, puckering)</option>
                    <option value="Fabric Defect">Fabric Defect (Shading, knitting hole)</option>
                    <option value="Collar & Cuff">Collar & Cuff Alignment</option>
                    <option value="Measurement Variance">Measurement Variance</option>
                    <option value="Stain & Dirt">Oil Stain & Dirt</option>
                    <option value="Trim & Label">Trim / Label Misplacement</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs text-white/60 block mb-1">Defect Severity</label>
                  <select
                    value={defectSeverity}
                    onChange={(e) => setDefectSeverity(e.target.value)}
                    className="w-full h-9 px-2.5 bg-zinc-900 border border-white/10 rounded-lg text-xs text-white"
                  >
                    <option value="MINOR">Minor (Easily fixable rework)</option>
                    <option value="MAJOR">Major (Noticeable garment defect)</option>
                    <option value="CRITICAL">Critical (Rejectable / Needs new prepare)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs text-white/60 block mb-1">Defect Description / Specific Flaw</label>
                <input
                  type="text"
                  placeholder="e.g. Left sleeve hem unraveled 2 inches, fabric cut uneven"
                  value={defectDescription}
                  onChange={(e) => setDefectDescription(e.target.value)}
                  className="w-full h-9 px-2.5 bg-zinc-900 border border-white/10 rounded-lg text-xs text-white"
                />
              </div>
            </div>
          )}

          {/* Requirements & Notes Section */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-blue-400" />
                QC Requirements & Inspection Notes
              </label>
              <span className="text-[10px] text-white/40">Click tags to add requirement</span>
            </div>

            {/* Quick Requirement Chips */}
            <div className="flex flex-wrap gap-1.5">
              {[
                'Seam Realignment',
                'Hem Re-stitching',
                'Needle Tension Adjust',
                'Thread Trimming',
                'Label Alignment',
                'Stain Removal',
                'Re-cut Sleeve',
                'Ironing / Pressing'
              ].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => handleAddRequirementChip(chip)}
                  className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-900 hover:bg-purple-500/20 text-zinc-300 hover:text-purple-300 border border-white/10 hover:border-purple-500/30 transition-colors"
                >
                  + {chip}
                </button>
              ))}
            </div>

            <textarea
              rows={2}
              placeholder="Note manual verification details, rework requirements, damage reason, or supervisor sign-off..."
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full p-2.5 bg-zinc-900 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-purple-500"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between p-4 border-t border-white/10 bg-zinc-900/60">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="border-white/10 text-white/70 hover:text-white"
          >
            Cancel
          </Button>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={!isTallyValid || isSubmitting}
              onClick={() => handleSaveAndComplete(false)}
              className="bg-zinc-800 hover:bg-zinc-700 text-white text-xs"
            >
              Save Incomplete (Pause Session)
            </Button>

            <Button
              type="button"
              disabled={!isTallyValid || isSubmitting || pendingQty > 0}
              onClick={() => handleSaveAndComplete(true)}
              className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold text-xs shadow-lg shadow-purple-500/20"
            >
              {isSubmitting ? 'Verifying...' : 'Finalize & Complete QC'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
