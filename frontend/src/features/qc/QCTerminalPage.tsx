import { useState } from "react";
import { ShieldCheck, CheckCircle2, XCircle, Loader2, Sparkles, AlertTriangle, RefreshCw, PlusCircle, FileText } from "lucide-react";
import { toast } from "sonner";
import apiClient from "@/services/axios";
import { formatTimeToIST } from "@/shared/utils/date.utils";

export default function QCTerminalPage() {
  const [qcPersonCardId, setQcPersonCardId] = useState("");
  const [tagCode, setTagCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [bundleData, setBundleData] = useState<any>(null);

  // Piece breakdown inputs
  const [verifiedQty, setVerifiedQty] = useState<number>(0);
  const [defectiveQty, setDefectiveQty] = useState<number>(0);
  const [reworkQty, setReworkQty] = useState<number>(0);
  const [newPrepareQty, setNewPrepareQty] = useState<number>(0);
  const [remarks, setRemarks] = useState<string>("");
  const [defectNotes, setDefectNotes] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tagCode || !qcPersonCardId) {
      toast.error("Please enter both QC Inspector ID and Tag Code");
      return;
    }

    setLoading(true);
    setBundleData(null);

    try {
      const res = await apiClient.post("/qc-checks/scan", {
        tagCode,
        qcPersonCardId
      });
      const data = res.data.data;
      setBundleData(data);
      const bQty = data.bundle?.quantity || 50;
      setVerifiedQty(bQty);
      setDefectiveQty(0);
      setReworkQty(0);
      setNewPrepareQty(0);
      setRemarks("");
      setDefectNotes("");
      toast.success("Bundle data retrieved");
      setTagCode("");
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || err.message;
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const totalBundleQty = bundleData?.bundle?.quantity || 50;
  const currentSum = verifiedQty + defectiveQty + reworkQty + newPrepareQty;
  const pendingQty = Math.max(0, totalBundleQty - currentSum);
  const isTallyValid = currentSum <= totalBundleQty;

  const handleAddRequirementChip = (chip: string) => {
    setRemarks(prev => {
      if (prev.includes(chip)) return prev;
      return prev ? `${prev}, [${chip}]` : `[${chip}]`;
    });
  };

  const handleQcDecision = async (status: 'PASS' | 'FAIL' | 'REWORK') => {
    if (!bundleData) return;
    if (!isTallyValid) {
      toast.error(`Total quantities (${currentSum}) exceed bundle quantity (${totalBundleQty})`);
      return;
    }
    setSubmitting(true);
    try {
      await apiClient.post("/qc-checks", {
        bundleId: bundleData.bundle.id,
        tagId: bundleData.tag.id,
        qcPersonId: bundleData.qcPerson.id,
        qcTier: "FINAL_QC",
        status: status,
        verifiedQty,
        defectiveQty,
        reworkQty,
        rejectedQty: newPrepareQty,
        defectNotes: defectNotes || (status !== 'PASS' ? "Defect identified in inspection" : null),
        remarks
      });
      toast.success(`Bundle inspection saved: ${status} (${verifiedQty} verified, ${defectiveQty} damage, ${reworkQty} rework, ${newPrepareQty} new prepare)`);
      setBundleData(null);
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white flex flex-col items-center justify-center p-6">
      <div className="max-w-3xl w-full bg-zinc-900 border border-white/10 p-8 rounded-2xl shadow-2xl space-y-6">
        <div className="flex items-center gap-4 border-b border-white/10 pb-6">
          <div className="bg-purple-500/20 p-4 rounded-xl text-purple-400">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">QC Inspection Terminal</h1>
            <p className="text-zinc-400">Instant Terminal Tap & Bundle Inspection Station</p>
          </div>
        </div>

        {!bundleData ? (
          <form onSubmit={handleScan} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-2">QC Inspector NFC Card ID</label>
              <input 
                type="text" 
                autoFocus
                value={qcPersonCardId}
                onChange={e => setQcPersonCardId(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-lg focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all font-mono"
                placeholder="e.g., 62E9695C or QC-001"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-2">Bundle Tag Code / NFC UID</label>
              <input 
                type="text" 
                value={tagCode}
                onChange={e => setTagCode(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-lg focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all font-mono"
                placeholder="e.g., 91C62D06 or TAG-001"
              />
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-lg py-4 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-purple-900/30"
            >
              {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : "Scan for QC Inspection"}
            </button>
          </form>
        ) : (
          <div className="space-y-6 animate-in fade-in zoom-in duration-300">
            {/* Header Bundle Metadata */}
            <div className="bg-zinc-950 p-6 rounded-xl border border-white/10 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 pb-3">
                <div>
                  <span className="text-[11px] text-zinc-500 uppercase tracking-wider block">Inspecting Bundle</span>
                  <h2 className="text-xl font-bold font-mono text-white flex items-center gap-2">
                    {bundleData.bundle.bundleNumber}
                    <span className="text-xs font-normal text-purple-300 bg-purple-500/10 border border-purple-500/20 px-2.5 py-0.5 rounded-full">
                      Total: {totalBundleQty} pcs
                    </span>
                  </h2>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-zinc-500 uppercase tracking-wider block">Order & Style</span>
                  <span className="font-mono text-sm text-cyan-300 font-bold block">
                    {bundleData.bundle.productionOrder?.orderNumber || bundleData.orderNumber || 'PO-1001'}
                  </span>
                  <span className="text-xs text-zinc-400">
                    {bundleData.bundle.productionOrder?.styleNumber || bundleData.bundle.productionOrder?.styleName || 'STY-TSHIRT-01'}
                  </span>
                </div>
              </div>

              {/* Accountability Trail (Open & Close Times in IST) */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Bundle History & Stage Operations</h3>
                {bundleData.accountabilityTrail && bundleData.accountabilityTrail.length > 0 ? (
                  bundleData.accountabilityTrail.map((log: any, i: number) => (
                    <div key={i} className="flex justify-between items-center bg-zinc-900/80 p-3 rounded-lg border border-white/5 text-xs">
                      <div>
                        <div className="font-medium text-white">{log.operationName}</div>
                        <div className="text-[11px] text-zinc-400">Operator: {log.operatorName}</div>
                      </div>
                      <div className="text-right font-mono text-zinc-300 text-[11px]">
                        <div>Opened: {formatTimeToIST(log.inTime)}</div>
                        <div className="text-zinc-500">Closed: {log.outTime ? formatTimeToIST(log.outTime) : 'In Progress'}</div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-xs text-zinc-500">Active on terminal — Ready for inline QC verification.</div>
                )}
              </div>
            </div>

            {/* Quantity Breakdown Inputs */}
            <div className="p-4 rounded-xl bg-zinc-950 border border-white/10 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-white/5">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                  Piece-Wise Inspection Breakdown
                </h4>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setVerifiedQty(totalBundleQty);
                      setDefectiveQty(0);
                      setReworkQty(0);
                      setNewPrepareQty(0);
                    }}
                    className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30 font-semibold"
                  >
                    100% Pass
                  </button>
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-zinc-900 border border-white/10 text-zinc-300">
                    {currentSum} / {totalBundleQty} pcs
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="p-2.5 rounded-lg bg-emerald-950/20 border border-emerald-500/30">
                  <label className="text-[10px] text-emerald-400 uppercase font-bold block mb-1">1. Verified Pass</label>
                  <input
                    type="number"
                    min={0}
                    max={totalBundleQty}
                    value={verifiedQty}
                    onChange={(e) => setVerifiedQty(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full h-8 px-2 bg-zinc-900 border border-emerald-500/40 rounded font-mono text-sm text-emerald-300 font-bold focus:outline-none"
                  />
                </div>

                <div className="p-2.5 rounded-lg bg-rose-950/20 border border-rose-500/30">
                  <label className="text-[10px] text-rose-400 uppercase font-bold block mb-1">2. Damage</label>
                  <input
                    type="number"
                    min={0}
                    max={totalBundleQty}
                    value={defectiveQty}
                    onChange={(e) => setDefectiveQty(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full h-8 px-2 bg-zinc-900 border border-rose-500/40 rounded font-mono text-sm text-rose-300 font-bold focus:outline-none"
                  />
                </div>

                <div className="p-2.5 rounded-lg bg-amber-950/20 border border-amber-500/30">
                  <label className="text-[10px] text-amber-400 uppercase font-bold block mb-1">3. Rework</label>
                  <input
                    type="number"
                    min={0}
                    max={totalBundleQty}
                    value={reworkQty}
                    onChange={(e) => setReworkQty(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full h-8 px-2 bg-zinc-900 border border-amber-500/40 rounded font-mono text-sm text-amber-300 font-bold focus:outline-none"
                  />
                </div>

                <div className="p-2.5 rounded-lg bg-blue-950/20 border border-blue-500/30">
                  <label className="text-[10px] text-blue-400 uppercase font-bold block mb-1">4. New Prepare</label>
                  <input
                    type="number"
                    min={0}
                    max={totalBundleQty}
                    value={newPrepareQty}
                    onChange={(e) => setNewPrepareQty(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full h-8 px-2 bg-zinc-900 border border-blue-500/40 rounded font-mono text-sm text-blue-300 font-bold focus:outline-none"
                  />
                </div>

                <div className="p-2.5 rounded-lg bg-zinc-900 border border-white/10">
                  <label className="text-[10px] text-zinc-400 uppercase font-bold block mb-1">5. Pending</label>
                  <div className="h-8 px-2 bg-zinc-950 border border-white/5 rounded font-mono text-sm text-zinc-400 font-bold flex items-center">
                    {pendingQty} pcs
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Requirements & Notes */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-blue-400" />
                QC Requirements & Remarks
              </label>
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
                    className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-900 hover:bg-purple-500/20 text-zinc-300 hover:text-purple-300 border border-white/10 hover:border-purple-500/30 transition-colors cursor-pointer"
                  >
                    + {chip}
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                placeholder="Note manual verification details, rework requirements, damage notes..."
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className="w-full p-2.5 bg-zinc-950 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-purple-500 font-sans"
              />
            </div>

            {/* Decision Buttons */}
            <div className="grid grid-cols-3 gap-4">
              <button 
                onClick={() => handleQcDecision('PASS')}
                disabled={submitting || !isTallyValid}
                className="bg-emerald-600/20 hover:bg-emerald-600 border border-emerald-500/50 hover:border-emerald-500 text-emerald-400 hover:text-white font-bold py-4 rounded-xl transition-all flex flex-col items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-7 h-7" />
                PASS BUNDLE ({verifiedQty} pcs)
              </button>
              <button 
                onClick={() => handleQcDecision('REWORK')}
                disabled={submitting || !isTallyValid}
                className="bg-amber-600/20 hover:bg-amber-600 border border-amber-500/50 hover:border-amber-500 text-amber-400 hover:text-white font-bold py-4 rounded-xl transition-all flex flex-col items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className="w-7 h-7" />
                SEND TO REWORK ({reworkQty} pcs)
              </button>
              <button 
                onClick={() => handleQcDecision('FAIL')}
                disabled={submitting || !isTallyValid}
                className="bg-red-600/20 hover:bg-red-600 border border-red-500/50 hover:border-red-500 text-red-400 hover:text-white font-bold py-4 rounded-xl transition-all flex flex-col items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <XCircle className="w-7 h-7" />
                FAIL / DAMAGE ({defectiveQty + newPrepareQty} pcs)
              </button>
            </div>
            
            <button 
              onClick={() => setBundleData(null)}
              className="w-full text-center text-zinc-500 hover:text-zinc-300 py-2 cursor-pointer text-xs"
            >
              Cancel & Scan Another
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
