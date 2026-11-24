import React, { useState, useEffect } from 'react';
import {
  Scan,
  ShieldCheck,
  Cpu,
  Clock,
  Layers,
  User,
  MapPin,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Plus,
  Trash2,
  Lock,
  Unlock,
  AlertCircle,
  Eye,
  Check,
  ChevronRight,
  Sparkles,
  FileText
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { formatTimeToIST } from '@/shared/utils/date.utils';
import {
  useQCAllocations,
  useQCSessions,
  useQCDefectCategories,
  useQCMutations
} from '../hooks/useQCData';
import type {
  QCInspectionSession,
  QCStaffAllocation,
  QCDefectCategory
} from '../types/qc.types';

export function QCInspectionScreen() {
  const { data: allocations = [] } = useQCAllocations();
  const { data: categories = [] } = useQCDefectCategories();
  const { handleTap, submitInspection, supervisorClose } = useQCMutations();

  // Active RFID card in simulator
  const [cardIdInput, setCardIdInput] = useState<string>('');
  const [readerId, setReaderId] = useState<string>('READER-INLINE-01');
  const [deviceId, setDeviceId] = useState<string>('DEVICE-QC-PAD-01');
  const [selectedAllocationId, setSelectedAllocationId] = useState<number | null>(null);

  // Active session being inspected
  const [activeSession, setActiveSession] = useState<QCInspectionSession | null>(null);

  // Form states for active inspection
  const [actualCount, setActualCount] = useState<number | ''>('');
  const [piecesChecked, setPiecesChecked] = useState<number | ''>('');
  const [verifiedQty, setVerifiedQty] = useState<number | ''>('');
  const [defectiveQty, setDefectiveQty] = useState<number | ''>('');
  const [reworkQty, setReworkQty] = useState<number | ''>('');
  const [rejectedQty, setRejectedQty] = useState<number | ''>('');
  const [overallResult, setOverallResult] = useState<string>('PASS');
  const [remarks, setRemarks] = useState<string>('');

  // Multiple Defects
  interface DefectItem {
    id: string;
    categoryId: number;
    defectName: string;
    severity: 'MINOR' | 'MAJOR' | 'CRITICAL';
    locationOnGarment: string;
    defectQty: number;
    remarks: string;
  }
  const [defectList, setDefectList] = useState<DefectItem[]>([]);

  // Timer for session duration
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  // Supervisor Close Modal state
  const [isSupervisorModalOpen, setIsSupervisorModalOpen] = useState(false);
  const [supervisorName, setSupervisorName] = useState('');
  const [supervisorReason, setSupervisorReason] = useState('');

  // Keep track of active inspectors for fast selection
  const activeInspectors = allocations.filter((a) => a.status === 'ACTIVE' && a.qcStaff?.nfcCardId);

  // Sync selected allocation card to input
  useEffect(() => {
    if (selectedAllocationId) {
      const alloc = (allocations || []).find((a) => a.id === selectedAllocationId);
      if (alloc?.qcStaff?.nfcCardId) {
        setCardIdInput(alloc.qcStaff.nfcCardId);
      }
    }
  }, [selectedAllocationId, allocations]);

  // Session timer
  useEffect(() => {
    if (!activeSession || activeSession.status !== 'ACTIVE') {
      setElapsedSeconds(0);
      return;
    }
    const startTime = new Date(activeSession.firstTapTime).getTime();
    const interval = setInterval(() => {
      const now = Date.now();
      setElapsedSeconds(Math.max(0, Math.floor((now - startTime) / 1000)));
    }, 1000);
    return () => clearInterval(interval);
  }, [activeSession]);

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // When activeSession loads, pre-populate default piece counts
  const loadSession = (session: QCInspectionSession) => {
    setActiveSession(session);
    const bundleQty = session.bundle?.quantity || 12;
    setActualCount(bundleQty);
    setPiecesChecked(session.totalChecked || bundleQty);
    setVerifiedQty(session.verifiedQty ?? bundleQty);
    setDefectiveQty(session.defectiveQty ?? 0);
    setReworkQty(session.reworkQty ?? 0);
    setRejectedQty(session.rejectedQty ?? 0);
    setOverallResult(session.overallResult || 'PASS');
    setRemarks(session.remarks || '');
  };

  // 1st Tap: Start Session
  const handleFirstTap = async (cardToTap?: string) => {
    const card = cardToTap || cardIdInput.trim();
    if (!card) {
      toast.error('Please enter or select an RFID Card ID');
      return;
    }
    try {
      const res = await handleTap.mutateAsync({
        nfcCardId: card,
        readerId,
        deviceId
      });

      if (res.action === 'FIRST_TAP_START') {
        toast.success(res.message || 'QC Inspection Session Started!');
        if (res.session) {
          loadSession(res.session);
        }
      } else if (res.action === 'SECOND_TAP_END') {
        toast.info(res.message || 'Second tap recorded: Session completed.');
        setActiveSession(null);
        setDefectList([]);
      } else if (res.action === 'DUPLICATE_TAP_IGNORED') {
        toast.warning(res.message);
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || 'RFID Tap Failed');
    }
  };

  // 2nd Tap: Complete Session with Inspection Results
  const handleSecondTap = async () => {
    if (!activeSession) {
      toast.error('No active QC inspection session to complete.');
      return;
    }

    const card = cardIdInput.trim() || activeSession.qcStaff?.nfcCardId;
    if (!card) {
      toast.error('Please specify the inspector RFID card ID for Second Tap.');
      return;
    }

    // Piece count validation
    const checked = Number(piecesChecked) || 0;
    const verified = Number(verifiedQty) || 0;
    const defective = Number(defectiveQty) || 0;
    const rework = Number(reworkQty) || 0;
    const rejected = Number(rejectedQty) || 0;

    if (verified + defective + rework + rejected > checked) {
      toast.error(
        `Piece Count Mismatch: Verified (${verified}) + Defective (${defective}) + Rework (${rework}) + Rejected (${rejected}) exceeds Checked (${checked})`
      );
      return;
    }

    if (overallResult === 'FAIL' && defective === 0 && defectList.length === 0) {
      toast.warning('Defect Found / Fail selected: Please record at least 1 defective piece or defect reason.');
    }

    try {
      // 1. Submit the detailed inspection results
      await submitInspection.mutateAsync({
        sessionId: activeSession.id,
        data: {
          actualBundleCount: actualCount === '' ? undefined : Number(actualCount),
          totalChecked: checked,
          verifiedQty: verified,
          defectiveQty: defective,
          reworkQty: rework,
          rejectedQty: rejected,
          overallResult,
          remarks: remarks || undefined,
          defects: defectList.map((d) => ({
            categoryId: d.categoryId,
            defectName: d.defectName,
            severity: d.severity,
            locationOnGarment: d.locationOnGarment,
            defectQty: d.defectQty,
            remarks: d.remarks || undefined
          }))
        }
      });

      // 2. Perform second RFID tap to finalize and close
      const res = await handleTap.mutateAsync({
        nfcCardId: card,
        readerId,
        deviceId
      });

      toast.success(res.message || 'QC Inspection Session Completed and Closed!');
      setActiveSession(null);
      setDefectList([]);
      setRemarks('');
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || 'Failed to complete session');
    }
  };

  // Manual Submit without waiting for second card tap
  const handleManualSubmit = async () => {
    if (!activeSession) return;
    const checked = Number(piecesChecked) || 0;
    const verified = Number(verifiedQty) || 0;
    const defective = Number(defectiveQty) || 0;
    const rework = Number(reworkQty) || 0;
    const rejected = Number(rejectedQty) || 0;

    if (verified + defective + rework + rejected > checked) {
      toast.error(
        `Piece Count Mismatch: Verified (${verified}) + Defective (${defective}) + Rework (${rework}) + Rejected (${rejected}) exceeds Checked (${checked})`
      );
      return;
    }

    try {
      await submitInspection.mutateAsync({
        sessionId: activeSession.id,
        data: {
          actualBundleCount: actualCount === '' ? undefined : Number(actualCount),
          totalChecked: checked,
          verifiedQty: verified,
          defectiveQty: defective,
          reworkQty: rework,
          rejectedQty: rejected,
          overallResult,
          remarks: remarks || undefined,
          defects: defectList.map((d) => ({
            categoryId: d.categoryId,
            defectName: d.defectName,
            severity: d.severity,
            locationOnGarment: d.locationOnGarment,
            defectQty: d.defectQty,
            remarks: d.remarks || undefined
          }))
        }
      });
      toast.success('Inspection results saved successfully!');
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || 'Failed to save results');
    }
  };

  // Supervisor Manual Close
  const handleSupervisorClose = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession) return;
    if (!supervisorReason.trim()) {
      toast.error('Mandatory supervisor reason required for manual closure.');
      return;
    }
    try {
      await supervisorClose.mutateAsync({
        sessionId: activeSession.id,
        data: {
          reason: supervisorReason.trim(),
          supervisorName: supervisorName.trim() || 'QC Supervisor',
          forcedResult: overallResult
        }
      });
      toast.success('Session closed by supervisor override.');
      setIsSupervisorModalOpen(false);
      setActiveSession(null);
      setDefectList([]);
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || 'Failed to close session');
    }
  };

  // Add Defect Row
  const handleAddDefect = () => {
    const defaultCat = categories[0] || { id: 1, name: 'Open Stitch' };
    const newDefect: DefectItem = {
      id: `def_${Date.now()}`,
      categoryId: defaultCat.id,
      defectName: defaultCat.name,
      severity: 'MINOR',
      locationOnGarment: 'General',
      defectQty: 1,
      remarks: ''
    };
    setDefectList([...defectList, newDefect]);
    // Also bump defectiveQty if it is 0
    if (Number(defectiveQty) === 0) {
      setDefectiveQty(1);
      setOverallResult('FAIL');
    }
  };

  const handleRemoveDefect = (id: string) => {
    setDefectList(defectList.filter((d) => d.id !== id));
  };

  const updateDefectItem = (id: string, field: keyof DefectItem, value: any) => {
    setDefectList(
      defectList.map((d) => {
        if (d.id !== id) return d;
        if (field === 'categoryId') {
          const cat = (categories || []).find((c) => c.id === Number(value));
          return { ...d, categoryId: Number(value), defectName: cat ? cat.name : d.defectName };
        }
        return { ...d, [field]: value };
      })
    );
  };

  // Reconciliation metrics
  const targetBundleQty = activeSession?.bundle?.quantity || 0;
  const countDiff = actualCount !== '' ? Number(actualCount) - targetBundleQty : 0;
  const totalAccounted =
    (Number(verifiedQty) || 0) +
    (Number(defectiveQty) || 0) +
    (Number(reworkQty) || 0) +
    (Number(rejectedQty) || 0);
  const totalChecked = Number(piecesChecked) || 0;
  const isReconciled = totalChecked > 0 && totalAccounted <= totalChecked;

  return (
    <div className="space-y-6">
      {/* ── Top Header / IoT Reader Simulator Panel ── */}
      <div className="bg-zinc-900 border border-white/10 rounded-2xl p-5 shadow-xl">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 border-b border-white/5 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-400">
              <Scan className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-extrabold text-white">RFID / IoT QC Reader Console</h2>
                <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono text-[11px] font-bold border border-emerald-500/30">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  READER ONLINE
                </span>
              </div>
              <p className="text-xs text-white/50 mt-0.5">
                First Tap auto-retrieves live production order, machine, operator & active bundle. Second Tap records inspection & closes session.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs text-white/60 font-mono">
            <span className="bg-zinc-950 px-3 py-1.5 rounded-lg border border-white/10">
              Reader: <strong className="text-white">{readerId}</strong>
            </span>
            <span className="bg-zinc-950 px-3 py-1.5 rounded-lg border border-white/10">
              Device: <strong className="text-white">{deviceId}</strong>
            </span>
          </div>
        </div>

        {/* Simulator Card Input & Fast Inspector Picker */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4 space-y-1.5">
            <label className="text-[11px] font-bold uppercase text-white/70">
              Select Assigned QC Inspector (Quick Sim)
            </label>
            <select
              value={selectedAllocationId || ''}
              onChange={(e) => setSelectedAllocationId(e.target.value ? Number(e.target.value) : null)}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-medium focus:outline-none focus:border-purple-500"
            >
              <option value="">-- Choose Assigned Inspector --</option>
              {activeInspectors.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.qcStaff?.firstName} {a.qcStaff?.lastName} (ID: {a.qcStaff?.employeeCode} • Card: {a.qcStaff?.nfcCardId}) — {a.positions?.join(', ') || a.unitName}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4 space-y-1.5">
            <label className="text-[11px] font-bold uppercase text-white/70">
              Inspector RFID Card ID (or Tap to Scan)
            </label>
            <div className="relative">
              <input
                type="text"
                placeholder="e.g. NFC-QC-001 or 04:A1:B2:C3"
                value={cardIdInput}
                onChange={(e) => setCardIdInput(e.target.value)}
                className="w-full bg-zinc-950 border border-purple-500/40 rounded-xl px-3 py-2 text-xs text-white font-mono font-bold focus:outline-none focus:border-purple-400 pl-8"
              />
              <Scan className="w-3.5 h-3.5 text-purple-400 absolute left-2.5 top-2.5" />
            </div>
          </div>

          <div className="md:col-span-4 flex items-center gap-2">
            {!activeSession ? (
              <button
                type="button"
                disabled={handleTap.isPending}
                onClick={() => handleFirstTap()}
                className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg shadow-purple-950/40 transition-all flex items-center justify-center gap-2 cursor-pointer border border-purple-400/40"
              >
                <Scan className="w-4 h-4" />
                TAP 1: START QC INSPECTION
              </button>
            ) : (
              <button
                type="button"
                disabled={handleTap.isPending || submitInspection.isPending}
                onClick={handleSecondTap}
                className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-lg shadow-emerald-950/40 transition-all flex items-center justify-center gap-2 cursor-pointer border border-emerald-400/40"
              >
                <CheckCircle2 className="w-4 h-4" />
                TAP 2: COMPLETE & CLOSE QC
              </button>
            )}

            {activeSession && (
              <button
                type="button"
                onClick={() => setIsSupervisorModalOpen(true)}
                className="py-2.5 px-3 rounded-xl bg-rose-950/60 hover:bg-rose-900 border border-rose-500/40 text-rose-300 text-xs font-semibold"
                title="Supervisor Manual Force Close"
              >
                Override Close
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Active Inspection Session View ── */}
      {activeSession ? (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Top Session Banner with Timer */}
          <div className="bg-gradient-to-r from-purple-950/40 via-zinc-900 to-zinc-950 border border-purple-500/30 rounded-2xl p-5 shadow-xl">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-300 font-extrabold text-lg">
                  QC
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-black text-white font-mono">
                      {activeSession.sessionNumber}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold border border-emerald-500/40 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      IN PROGRESS
                    </span>
                    <span className="px-2 py-0.5 rounded bg-zinc-800 text-white/70 font-mono text-[10px]">
                      {activeSession.inspectionType}
                    </span>
                  </div>
                  <p className="text-xs text-white/60 mt-0.5">
                    Inspector: <strong className="text-white">{activeSession.qcStaff?.firstName} {activeSession.qcStaff?.lastName}</strong> ({activeSession.qcStaff?.employeeCode}) • Card: <span className="font-mono text-purple-300">{activeSession.nfcCardId}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 bg-black/40 px-4 py-2.5 rounded-xl border border-white/5">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-purple-400 animate-spin" />
                  <div>
                    <div className="text-[10px] text-white/50 uppercase font-bold">Elapsed Duration</div>
                    <div className="text-lg font-mono font-bold text-purple-300">{formatTimer(elapsedSeconds)}</div>
                  </div>
                </div>
                <div className="border-l border-white/10 pl-4">
                  <div className="text-[10px] text-white/50 uppercase font-bold">First Tap Time</div>
                  <div className="text-xs font-mono text-white/80">
                    {formatTimeToIST(activeSession.firstTapTime, { includeSeconds: true })}
                  </div>
                </div>
              </div>
            </div>

            {/* Auto-Retrieved Production Context Badges */}
            <div className="mt-4 pt-4 border-t border-white/5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div className="bg-zinc-950/70 p-3 rounded-xl border border-white/5">
                <div className="text-[10px] text-white/40 uppercase font-bold flex items-center gap-1">
                  <FileText className="w-3 h-3 text-purple-400" /> Production Order
                </div>
                <div className="text-xs font-bold text-white mt-1 truncate">
                  {activeSession.productionOrder?.orderNumber || 'PO-DEFAULT'}
                </div>
                <div className="text-[10px] text-white/50 truncate">
                  {activeSession.productionOrder?.styleName || 'Style'}
                </div>
              </div>

              <div className="bg-zinc-950/70 p-3 rounded-xl border border-white/5">
                <div className="text-[10px] text-white/40 uppercase font-bold flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-blue-400" /> Location / Place
                </div>
                <div className="text-xs font-bold text-white mt-1">
                  {activeSession.position || 'A1'}
                </div>
                <div className="text-[10px] text-white/50 truncate">
                  {activeSession.unitName || 'Unit 1'} • Floor {activeSession.floorId || 1}
                </div>
              </div>

              <div className="bg-zinc-950/70 p-3 rounded-xl border border-white/5">
                <div className="text-[10px] text-white/40 uppercase font-bold flex items-center gap-1">
                  <Cpu className="w-3 h-3 text-emerald-400" /> Machine
                </div>
                <div className="text-xs font-bold text-white mt-1 truncate">
                  {activeSession.machine?.machineCode || 'MCH-001'}
                </div>
                <div className="text-[10px] text-white/50 truncate">
                  {activeSession.machine?.machineName || 'Machine'}
                </div>
              </div>

              <div className="bg-zinc-950/70 p-3 rounded-xl border border-white/5">
                <div className="text-[10px] text-white/40 uppercase font-bold flex items-center gap-1">
                  <User className="w-3 h-3 text-amber-400" /> Production Worker
                </div>
                <div className="text-xs font-bold text-white mt-1 truncate">
                  {activeSession.productionWorker ? `${activeSession.productionWorker.firstName} ${activeSession.productionWorker.lastName}` : 'Unassigned'}
                </div>
                <div className="text-[10px] text-white/50 truncate">
                  {activeSession.productionWorker?.employeeCode || 'Worker'}
                </div>
              </div>

              <div className="bg-zinc-950/70 p-3 rounded-xl border border-white/5">
                <div className="text-[10px] text-white/40 uppercase font-bold flex items-center gap-1">
                  <Layers className="w-3 h-3 text-pink-400" /> Active Bundle
                </div>
                <div className="text-xs font-bold font-mono text-pink-300 mt-1 truncate">
                  {activeSession.bundle?.bundleNumber || 'BND-1001'}
                </div>
                <div className="text-[10px] text-white/50">
                  Batch Qty: <strong className="text-white">{activeSession.bundle?.quantity || 12} pcs</strong>
                </div>
              </div>

              <div className="bg-zinc-950/70 p-3 rounded-xl border border-white/5">
                <div className="text-[10px] text-white/40 uppercase font-bold flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-teal-400" /> Operation
                </div>
                <div className="text-xs font-bold text-white mt-1 truncate">
                  {activeSession.operation?.operationName || 'Inline Operation'}
                </div>
                <div className="text-[10px] text-white/50">
                  Inspection Ready
                </div>
              </div>
            </div>
          </div>

          {/* ── Inspection Input Details Form ── */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Bundle Verification & Piece Reconciliation */}
            <div className="lg:col-span-5 space-y-5">
              {/* Bundle Count Verification */}
              <div className="bg-zinc-900 border border-white/10 rounded-2xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-purple-400" />
                  1. Bundle Verification & Actual Count
                </h3>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-zinc-950 p-3 rounded-xl border border-white/5">
                    <span className="text-[10px] text-white/50 uppercase font-bold">Target Bundle Qty</span>
                    <div className="text-xl font-bold font-mono text-white mt-0.5">
                      {targetBundleQty} pcs
                    </div>
                  </div>

                  <div className="bg-zinc-950 p-3 rounded-xl border border-purple-500/30">
                    <label className="text-[10px] text-purple-300 uppercase font-bold block">
                      Actual Physical Count
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={actualCount}
                      onChange={(e) => setActualCount(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-full bg-zinc-900 border border-white/10 rounded-lg px-2.5 py-1 text-base font-bold font-mono text-white mt-1 focus:outline-none focus:border-purple-400"
                    />
                  </div>
                </div>

                {actualCount !== '' && (
                  <div
                    className={cn(
                      'p-2.5 rounded-xl border text-xs flex items-center justify-between',
                      countDiff === 0
                        ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300'
                        : 'bg-amber-950/40 border-amber-500/30 text-amber-300'
                    )}
                  >
                    <span className="font-semibold">Count Reconciliation Difference:</span>
                    <strong className="font-mono text-sm">
                      {countDiff > 0 ? `+${countDiff} Extra` : countDiff < 0 ? `${countDiff} Missing` : 'Exact Match (0)'}
                    </strong>
                  </div>
                )}
              </div>

              {/* Piece Breakdown & Reconciliation */}
              <div className="bg-zinc-900 border border-white/10 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    2. Piece Reconciliation Breakdown
                  </h3>
                  <span
                    className={cn(
                      'text-[10px] font-bold px-2 py-0.5 rounded font-mono',
                      isReconciled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                    )}
                  >
                    {isReconciled ? 'BALANCED' : 'UNBALANCED'}
                  </span>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="text-[11px] font-semibold text-white/70 block mb-1">
                      Total Pieces Sampled / Checked:
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={piecesChecked}
                      onChange={(e) => setPiecesChecked(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-sm font-bold font-mono text-white focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="bg-zinc-950 p-2.5 rounded-xl border border-emerald-500/20">
                      <label className="text-[10px] text-emerald-400 font-bold uppercase block">
                        Verified / Pass
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={verifiedQty}
                        onChange={(e) => setVerifiedQty(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full bg-zinc-900 border border-white/10 rounded-lg px-2 py-1 text-sm font-bold font-mono text-emerald-300 mt-1"
                      />
                    </div>

                    <div className="bg-zinc-950 p-2.5 rounded-xl border border-rose-500/20">
                      <label className="text-[10px] text-rose-400 font-bold uppercase block">
                        Defective
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={defectiveQty}
                        onChange={(e) => setDefectiveQty(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full bg-zinc-900 border border-white/10 rounded-lg px-2 py-1 text-sm font-bold font-mono text-rose-300 mt-1"
                      />
                    </div>

                    <div className="bg-zinc-950 p-2.5 rounded-xl border border-amber-500/20">
                      <label className="text-[10px] text-amber-400 font-bold uppercase block">
                        Rework Required
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={reworkQty}
                        onChange={(e) => setReworkQty(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full bg-zinc-900 border border-white/10 rounded-lg px-2 py-1 text-sm font-bold font-mono text-amber-300 mt-1"
                      />
                    </div>

                    <div className="bg-zinc-950 p-2.5 rounded-xl border border-red-500/20">
                      <label className="text-[10px] text-red-400 font-bold uppercase block">
                        Rejected
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={rejectedQty}
                        onChange={(e) => setRejectedQty(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full bg-zinc-900 border border-white/10 rounded-lg px-2 py-1 text-sm font-bold font-mono text-red-300 mt-1"
                      />
                    </div>
                  </div>

                  <div className="text-[11px] text-white/50 flex justify-between px-1">
                    <span>Sum of Pieces: <strong className="text-white font-mono">{totalAccounted}</strong></span>
                    <span>Sample Limit: <strong className="text-white font-mono">{totalChecked}</strong></span>
                  </div>
                </div>
              </div>

              {/* Overall Decision Selector */}
              <div className="bg-zinc-900 border border-white/10 rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-purple-400" />
                  3. Overall QC Decision
                </h3>

                <div className="grid grid-cols-2 gap-2">
                  {[
                    { key: 'PASS', label: 'Verified / Pass', color: 'emerald' },
                    { key: 'FAIL', label: 'Defect Found / Fail', color: 'rose' },
                    { key: 'PARTIAL', label: 'Partially Verified', color: 'cyan' },
                    { key: 'REWORK', label: 'Rework Required', color: 'amber' },
                    { key: 'HOLD', label: 'Hold / Pending', color: 'yellow' },
                    { key: 'REJECTED', label: 'Rejected', color: 'red' }
                  ].map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setOverallResult(item.key)}
                      className={cn(
                        'py-2 px-3 rounded-xl text-xs font-bold border transition-all text-left flex items-center justify-between cursor-pointer',
                        overallResult === item.key
                          ? 'bg-purple-500/20 border-purple-400 text-white shadow-md'
                          : 'bg-zinc-950 border-white/5 text-white/60 hover:text-white hover:bg-zinc-800'
                      )}
                    >
                      <span>{item.label}</span>
                      {overallResult === item.key && <Check className="w-3.5 h-3.5 text-purple-400" />}
                    </button>
                  ))}
                </div>

                <div className="pt-2">
                  <label className="text-[11px] font-semibold text-white/70 block mb-1">
                    Inspector Remarks:
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Enter observation notes, root cause, or handling instructions..."
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500 resize-none"
                  />
                </div>
              </div>
            </div>

            {/* Right: Multiple Defect Recording */}
            <div className="lg:col-span-7 space-y-5">
              <div className="bg-zinc-900 border border-white/10 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-400" />
                      4. Defect Recording (22 Standard Garment Categories)
                    </h3>
                    <p className="text-xs text-white/50 mt-0.5">
                      Log specific defects found on this bundle for root-cause analysis and rework.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddDefect}
                    className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-purple-950/40 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Defect
                  </button>
                </div>

                {defectList.length === 0 ? (
                  <div className="text-center py-8 border border-white/5 border-dashed rounded-xl bg-zinc-950/60 p-4">
                    <CheckCircle2 className="w-8 h-8 text-emerald-400/40 mx-auto mb-2" />
                    <p className="text-xs text-white/70 font-semibold">No Defects Logged</p>
                    <p className="text-[11px] text-white/40 mt-1 max-w-sm mx-auto">
                      If defects are discovered during sampling, click "+ Add Defect" to log category, severity, and garment location.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {defectList.map((d, index) => (
                      <div
                        key={d.id}
                        className="bg-zinc-950 border border-white/10 rounded-xl p-3.5 space-y-3 shadow-inner"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-purple-300 font-mono">
                            Defect #{index + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveDefect(d.id)}
                            className="p-1 rounded text-white/40 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          {/* Category */}
                          <div>
                            <label className="text-[10px] text-white/50 uppercase font-bold block mb-1">
                              Category
                            </label>
                            <select
                              value={d.categoryId}
                              onChange={(e) => updateDefectItem(d.id, 'categoryId', e.target.value)}
                              className="w-full bg-zinc-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white font-medium focus:outline-none focus:border-purple-400"
                            >
                              {categories.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Severity */}
                          <div>
                            <label className="text-[10px] text-white/50 uppercase font-bold block mb-1">
                              Severity
                            </label>
                            <select
                              value={d.severity}
                              onChange={(e) => updateDefectItem(d.id, 'severity', e.target.value)}
                              className="w-full bg-zinc-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white font-medium focus:outline-none focus:border-purple-400"
                            >
                              <option value="MINOR">Minor</option>
                              <option value="MAJOR">Major</option>
                              <option value="CRITICAL">Critical</option>
                            </select>
                          </div>

                          {/* Defect Qty */}
                          <div>
                            <label className="text-[10px] text-white/50 uppercase font-bold block mb-1">
                              Defective Pcs
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={d.defectQty}
                              onChange={(e) => updateDefectItem(d.id, 'defectQty', Number(e.target.value))}
                              className="w-full bg-zinc-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-white focus:outline-none focus:border-purple-400"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="text-[10px] text-white/50 uppercase font-bold block mb-1">
                              Garment Location
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. Left Collar, Front Placket, Hem"
                              value={d.locationOnGarment}
                              onChange={(e) => updateDefectItem(d.id, 'locationOnGarment', e.target.value)}
                              className="w-full bg-zinc-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-purple-400"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-white/50 uppercase font-bold block mb-1">
                              Notes / Description
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. Skipped 3 stitches at seam junction"
                              value={d.remarks}
                              onChange={(e) => updateDefectItem(d.id, 'remarks', e.target.value)}
                              className="w-full bg-zinc-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-purple-400"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Bottom Quick Action Bar */}
              <div className="bg-zinc-900 border border-white/10 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg">
                <div className="text-xs text-white/60">
                  Ready to finalize? Tap the inspector's RFID card on reader or click submit:
                </div>
                <div className="flex items-center gap-2.5 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={handleManualSubmit}
                    disabled={submitInspection.isPending}
                    className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-white/80 hover:text-white transition-all cursor-pointer"
                  >
                    Save Progress
                  </button>
                  <button
                    type="button"
                    onClick={handleSecondTap}
                    disabled={submitInspection.isPending || handleTap.isPending}
                    className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-lg shadow-emerald-950/40 transition-all flex items-center justify-center gap-2 cursor-pointer border border-emerald-400/30"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    SUBMIT & SECOND TAP (CLOSE SESSION)
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-zinc-900 border border-white/10 rounded-3xl p-12 text-center shadow-xl">
          <div className="w-20 h-20 rounded-3xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center mx-auto mb-4 text-purple-400 shadow-inner">
            <Scan className="w-10 h-10 animate-pulse" />
          </div>
          <h3 className="text-xl font-extrabold text-white">Live QC Inspection Terminal Ready</h3>
          <p className="text-xs text-white/50 max-w-lg mx-auto mt-2 leading-relaxed">
            To start random production inspection, tap an authorized QC inspector RFID ID card on the reader above.
            The system will automatically detect the active production order, machine, operator, and bundle without manual data entry.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {activeInspectors.slice(0, 3).map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => handleFirstTap(a.qcStaff?.nfcCardId)}
                className="px-3.5 py-2 rounded-xl bg-zinc-800/80 hover:bg-purple-950/60 border border-white/10 hover:border-purple-500/40 text-xs text-white/80 hover:text-white transition-all flex items-center gap-2 cursor-pointer"
              >
                <Scan className="w-3.5 h-3.5 text-purple-400" />
                Tap {a.qcStaff?.firstName} ({a.positions?.join(', ') || 'Pos'})
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Supervisor Manual Close Modal ── */}
      {isSupervisorModalOpen && activeSession && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-rose-500/40 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-rose-500/20 text-rose-400">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Supervisor Manual Session Close</h3>
                <p className="text-xs text-white/50">
                  Required when an inspector forgets to tap their card for second tap.
                </p>
              </div>
            </div>

            <form onSubmit={handleSupervisorClose} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-white/70 block mb-1">Supervisor Name</label>
                <input
                  type="text"
                  required
                  value={supervisorName}
                  onChange={(e) => setSupervisorName(e.target.value)}
                  placeholder="e.g. Quality Head - J. Roy"
                  className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-white/70 block mb-1">
                  Mandatory Override Reason *
                </label>
                <textarea
                  required
                  rows={3}
                  value={supervisorReason}
                  onChange={(e) => setSupervisorReason(e.target.value)}
                  placeholder="Explain why manual supervisor close was necessary (e.g. Shift ended, inspector on emergency leave, network disconnect)..."
                  className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsSupervisorModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-white/60 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={supervisorClose.isPending}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg shadow-rose-950/40"
                >
                  Confirm Force Close
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
