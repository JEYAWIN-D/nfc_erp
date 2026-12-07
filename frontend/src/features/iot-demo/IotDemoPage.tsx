import React, { useState } from 'react';
import {
  Users,
  Cpu,
  Layers,
  Activity,
  RotateCcw,
  Wifi,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Wrench,
  Percent,
  ArrowLeft,
  Play,
  ArrowUpRight,
  ShieldCheck,
  Radio,
  Clock,
  Sparkles,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { formatTimeToIST } from '@/shared/utils/date.utils';
import { cn } from '@/lib/utils';
import { useIotDemoStore } from './store/iot-demo.store';
import { useIotDemo } from './hooks/useIotDemo';
import { WorkerDemoCard } from './components/WorkerDemoCard';
import { MachineDemoCard } from './components/MachineDemoCard';
import { BundleDemoCard } from './components/BundleDemoCard';
import { DemoActivityLog } from './components/DemoActivityLog';
import { WorkerAttendanceModal } from './components/WorkerAttendanceModal';
import { QCVerificationModal } from './components/QCVerificationModal';
import { SwapOperatorModal } from './components/SwapOperatorModal';

export default function IotDemoPage() {
  const navigate = useNavigate();
  const {
    selectedOrderId,
    setSelectedOrderId,
    activeOperationId,
    setActiveOperationId,
  } = useIotDemoStore();

  const {
    context,
    orders,
    selectedOrder,
    tasks,
    qcAllocations = [],
    availableOperators = [],
    operations,
    bundles,
    attendances,
    workerTimingStats = {},
    isLoading,
    toggleWorker,
    isTogglingWorker,
    toggleMachine,
    isTogglingMachine,
    advanceBundle,
    isAdvancingBundle,
    verifyBundleQC,
    pendingBundleId,
    setOperatorLeave,
    isSettingOperatorLeave,
    swapOperatorAsync,
    isSwappingOperator,
    resetDemo,
    isResettingDemo,
  } = useIotDemo();

  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [togglingWorkerId, setTogglingWorkerId] = useState<number | null>(null);
  const [activeModalWorkerId, setActiveModalWorkerId] = useState<number | null>(null);
  const [swapModalWorker, setSwapModalWorker] = useState<any | null>(null);
  const [activeQcAllocationId, setActiveQcAllocationId] = useState<number | null>(null);
  const [optimisticAttendanceMap, setOptimisticAttendanceMap] = useState<Record<number, { attendanceType: string; tapTime: string }>>({});

  // Filter tasks strictly for current order & selected operation ('ALL' or specific op)
  const activeOpId = activeOperationId ?? 'ALL';

  const taskList = Array.isArray(tasks) ? tasks : [];
  const bundleList = Array.isArray(bundles) ? bundles : [];

  const activeTasks = (activeOpId === 'ALL'
    ? taskList.filter((t: any) => !selectedOrderId || t.productionOrderId === selectedOrderId)
    : taskList.filter((t: any) => t.operationId === activeOpId && (!selectedOrderId || t.productionOrderId === selectedOrderId))
  ).sort((a: any, b: any) => (a.sequenceOrder ?? 999) - (b.sequenceOrder ?? 999) || (a.id - b.id));

  const isQcOp = (op: any) =>
    Boolean(op?.operationName?.toLowerCase().includes('qc') || op?.operationCode?.toLowerCase().includes('qc'));
  const qcOperation = (operations || []).find(isQcOp) || null;
  const activeSelectedOperation = activeOpId === 'ALL'
    ? null
    : (operations || []).find((o: any) => Number(o.id) === Number(activeOpId)) || null;
  const isViewingQCTab = isQcOp(activeSelectedOperation);

  const qcWaitingBundles = qcOperation
    ? bundleList.filter((b: any) => (b.status === 'WAITING' || b.status === 'CREATED') && Number(b.currentOperationId) === Number(qcOperation.id))
    : [];
  const qcInProgressBundles = qcOperation
    ? bundleList.filter((b: any) => b.status === 'IN_PROGRESS' && Number(b.currentOperationId) === Number(qcOperation.id))
    : [];
  const qcCompletedBundles = bundleList.filter((b: any) => b.status === 'COMPLETED' || b.status === 'QC_COMPLETED');

  const activeQcAllocation = activeQcAllocationId
    ? (qcAllocations || []).find((a: any) => Number(a.id) === Number(activeQcAllocationId)) || null
    : null;

  // Extract assigned workers & machines strictly project-wise in Operation Routing Sequence order
  const assignedWorkerMap = new Map<number, any>();
  const assignedMachineMap = new Map<number, any>();

  activeTasks.forEach((t: any) => {
    const seqOrder = t.sequenceOrder ?? 999;
    if (t.worker && !assignedWorkerMap.has(t.worker.id)) {
      assignedWorkerMap.set(t.worker.id, { ...t.worker, _sequenceOrder: seqOrder });
    }
    if (t.machine && !assignedMachineMap.has(t.machine.id)) {
      assignedMachineMap.set(t.machine.id, { ...t.machine, _sequenceOrder: seqOrder });
    }
  });

  const activeAssignments = (useIotDemoStore.getState() as any)?.activeAssignments || [];
  if (taskList.length === 0) {
    if (Array.isArray(activeAssignments)) {
      activeAssignments.forEach((a: any) => {
        if (activeOpId === 'ALL' || a.operationId === activeOpId) {
          if (a.worker && !assignedWorkerMap.has(a.worker.id)) {
            assignedWorkerMap.set(a.worker.id, { ...a.worker, _sequenceOrder: 999 });
          }
          if (a.machine && !assignedMachineMap.has(a.machine.id)) {
            assignedMachineMap.set(a.machine.id, { ...a.machine, _sequenceOrder: 999 });
          }
        }
      });
    }
  }

  const assignedWorkersList = Array.from(assignedWorkerMap.values()).sort(
    (a: any, b: any) => (a._sequenceOrder ?? 999) - (b._sequenceOrder ?? 999)
  );
  const activeModalWorker = activeModalWorkerId
    ? assignedWorkersList.find((w: any) => Number(w.id) === Number(activeModalWorkerId)) || null
    : null;
  const assignedMachinesList = Array.from(assignedMachineMap.values()).sort(
    (a: any, b: any) => (a._sequenceOrder ?? 999) - (b._sequenceOrder ?? 999)
  );

  // Attendance lookup: get latest attendance record per worker for current order session
  const getLatestWorkerAttendance = (workerId: number) => {
    if (optimisticAttendanceMap[workerId]) {
      return optimisticAttendanceMap[workerId];
    }
    if (!Array.isArray(attendances) || attendances.length === 0) return null;
    const orderCreatedAt = selectedOrder?.createdAt ? new Date(selectedOrder.createdAt).getTime() : 0;
    
    const workerRecords = attendances.filter((a: any) => {
      if (Number(a.workerId) !== Number(workerId)) return false;
      const recTime = new Date(a.tapTime || a.createdAt || 0).getTime();
      return orderCreatedAt === 0 || recTime >= orderCreatedAt - 120000;
    });

    if (workerRecords.length === 0) return null;
    return workerRecords.reduce((latest: any, current: any) => {
      const latestTime = new Date(latest.tapTime || latest.createdAt || 0).getTime();
      const currentTime = new Date(current.tapTime || current.createdAt || 0).getTime();
      if (currentTime > latestTime) return current;
      if (currentTime === latestTime && (current.id || 0) > (latest.id || 0)) return current;
      return latest;
    }, workerRecords[0]);
  };

  // Stats calculation
  const presentWorkersCount = assignedWorkersList.filter((w) => {
    const latest = getLatestWorkerAttendance(w.id);
    return latest?.attendanceType === 'IN';
  }).length;
  const runningMachinesCount = assignedMachinesList.filter(
    (m) => m.status === 'ACTIVE' || (m.status as string) === 'running'
  ).length;

  const completedBundlesCount = bundleList.filter(
    (b: any) => b.status === 'COMPLETED' || b.status === 'QC_COMPLETED'
  ).length;

  const totalCompletedPcs = bundleList.reduce((acc: number, b: any) => acc + (b.completedQuantity || 0), 0);
  const totalTargetPcs = selectedOrder?.plannedQuantity || selectedOrder?.targetQuantity || 100;
  const completionPercent = Math.min(100, Math.round((totalCompletedPcs / totalTargetPcs) * 100));

  const setSearchParams = useSearchParams()[1];

  // Handlers
  const handleOrderChange = (orderId: number) => {
    setSelectedOrderId(orderId);
    setActiveOperationId(null);
    setSearchParams({ orderId: String(orderId) });
  };

  const handleToggleWorker = (workerId: number) => {
    const currentAtt = getLatestWorkerAttendance(workerId);
    const isCurrentlyIn = currentAtt?.attendanceType === 'IN';
    const nextType = isCurrentlyIn ? 'OUT' : 'IN';
    const tapTime = new Date().toISOString();

    // Instant optimistic state update
    setOptimisticAttendanceMap(prev => ({
      ...prev,
      [workerId]: { attendanceType: nextType, tapTime }
    }));

    setTogglingWorkerId(workerId);
    toggleWorker(workerId, {
      onSuccess: (res: any) => {
        setTogglingWorkerId(null);
        setOptimisticAttendanceMap(prev => {
          const next = { ...prev };
          delete next[workerId];
          return next;
        });
        toast.success(res.message || 'Worker presence updated');
      },
      onError: (err: any) => {
        setTogglingWorkerId(null);
        setOptimisticAttendanceMap(prev => {
          const next = { ...prev };
          delete next[workerId];
          return next;
        });
        toast.error(err?.response?.data?.error || err?.message || 'Worker toggle failed');
      },
    });
  };

  const handleToggleMachine = (machineId: number, currentStatus: string) => {
    const nextTarget = currentStatus === 'ACTIVE' || currentStatus === 'running' ? 'idle' : 'running';
    toggleMachine(
      { machineId, targetStatus: nextTarget },
      {
        onSuccess: (res: any) => {
          toast.success(res.message || 'Machine status updated');
        },
        onError: (err: any) => {
          toast.error(err.message || 'Machine status failed');
        },
      }
    );
  };

  const presentWorkersList = assignedWorkersList.filter((w) => {
    const latest = getLatestWorkerAttendance(w.id);
    return latest?.attendanceType === 'IN';
  });

  const handleAdvanceBundle = (bundleId: number, workerId?: number, qcStaffId?: number, verifyDirect?: boolean) => {
    advanceBundle(
      { bundleId, workerId, qcStaffId, verifyDirect },
      {
        onSuccess: (res: any) => {
          toast.success(res?.data?.message || res?.message || 'Bundle stage advanced');
        },
        onError: (err: any) => {
          const errorMsg = err.response?.data?.error || err.response?.data?.message || err.message || 'Sequential Gate: Complete previous bundle first';
          toast.error(errorMsg);
        },
      }
    );
  };

  const handleResetDemo = () => {
    resetDemo(selectedOrderId || undefined, {
      onSuccess: () => {
        setShowResetConfirm(false);
        toast.success('Production Order Demo Environment Reset');
      },
      onError: (err: any) => {
        toast.error(err.message || 'Demo reset failed');
      },
    });
  };

  return (
    <div className="flex flex-col h-full bg-zinc-950 text-white min-h-[calc(100vh-56px)]">
      {/* ── Corporate Header Bar ── */}
      <header className="shrink-0 border-b border-white/10 bg-zinc-900/90 backdrop-blur-xl px-5 py-3 flex items-center justify-between gap-4 sticky top-0 z-20">
        {/* Left: Back + Badge + Title */}
        <div className="flex items-center gap-3.5 min-w-0">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-xl bg-zinc-800/80 hover:bg-zinc-700/80 text-white/50 hover:text-white border border-white/5 hover:border-white/20 transition-all shrink-0 cursor-pointer"
            title="Go Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          
          <div className="w-px h-7 bg-white/10 shrink-0" />
          
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10 border border-emerald-500/30 flex items-center justify-center shrink-0 shadow-lg shadow-emerald-950/40">
            <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                IoT Mesh Active
              </span>
              <h1 className="text-sm font-extrabold text-white tracking-tight">Production Execution Console</h1>
            </div>
            <p className="text-[11px] text-white/40 mt-0.5 truncate font-sans">
              Autonomous RFID/NFC edge telemetry · Machine sync · Sequential bundle pipeline
            </p>
          </div>
        </div>

        {/* Right Controls: Order Dropdown + Traceability link + Reset */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Order Selector */}
          <div className="flex items-center gap-2 bg-zinc-950/80 px-3 py-1.5 rounded-xl border border-white/10 shadow-inner">
            <FileText className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="text-[11px] font-semibold text-white/40 uppercase tracking-wider shrink-0">Order:</span>
            <select
              value={selectedOrder?.id || ''}
              onChange={(e) => handleOrderChange(Number(e.target.value))}
              className="bg-transparent text-xs text-white font-bold font-mono appearance-none cursor-pointer focus:outline-none max-w-[260px] pr-2"
            >
              {orders.map((po: any) => {
                const customer = po.buyerName || po.customerName || 'Customer';
                const style = po.styleName || po.styleNumber || 'Style';
                return (
                  <option key={po.id} value={po.id} className="bg-zinc-900 text-white py-1">
                    {customer} — {style} ({po.orderNumber})
                  </option>
                );
              })}
            </select>
          </div>

          {/* Traceability Link Button */}
          {selectedOrder && (
            <button
              onClick={() => navigate(`/production-orders/${selectedOrder.id}/traceability`)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800/80 border border-white/10 hover:border-white/20 text-white/70 hover:text-white text-xs font-semibold transition-all cursor-pointer"
              title="Open Full Shift Traceability Matrix"
            >
              <span>Traceability</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-white/40" />
            </button>
          )}

          {/* Reset Environment Button */}
          <button
            onClick={() => setShowResetConfirm(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:bg-rose-500/20 text-xs font-bold transition-all active:scale-95 cursor-pointer shrink-0"
            title="Reset Floor Execution State"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Floor</span>
          </button>
        </div>
      </header>

      {/* ── Order Context & Health Banner ── */}
      {selectedOrder && (
        <div className="shrink-0 bg-zinc-900/60 border-b border-white/8 px-6 py-2.5 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-[10px] font-bold text-white/40 uppercase tracking-wider shrink-0">Active Order:</span>
            <span className="text-sm font-extrabold text-white shrink-0 tracking-tight">
              {(selectedOrder as any).buyerName || (selectedOrder as any).customerName || 'TEXNEX Global'}
            </span>
            <span className="text-white/20">/</span>
            <span className="text-xs text-white/70 font-semibold truncate">
              {(selectedOrder as any).styleName || (selectedOrder as any).styleNumber || 'Style'}
            </span>
            <span className="text-white/20">/</span>
            <span className="text-xs text-cyan-400 font-mono font-bold bg-cyan-500/10 px-2 py-0.5 rounded-md border border-cyan-500/20 shrink-0">
              {(selectedOrder as any).orderNumber}
            </span>
            {(selectedOrder as any).department?.name && (
              <>
                <span className="text-white/20 hidden sm:inline">·</span>
                <span className="text-xs text-white/40 hidden sm:inline">{(selectedOrder as any).department.name}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3 ml-auto shrink-0">
            <span className="text-xs text-white/50 font-mono">
              Target: <strong className="text-white font-bold">{totalTargetPcs} pcs</strong>
            </span>
            <div className="w-px h-4 bg-white/10" />
            {(selectedOrder as any).status === 'RUNNING' || (selectedOrder as any).status === 'running' ? (
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold uppercase tracking-wider font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Production Running
              </span>
            ) : (selectedOrder as any).status === 'READY_FOR_PRODUCTION' || (selectedOrder as any).status === 'ready_for_production' ? (
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-[10px] font-bold uppercase tracking-wider font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                Ready for Production
              </span>
            ) : (selectedOrder as any).status === 'QC' || (selectedOrder as any).status === 'qc' ? (
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-bold uppercase tracking-wider font-mono">
                <CheckCircle2 className="w-3 h-3 text-amber-400" />
                QC Verification
              </span>
            ) : (
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-800 border border-white/10 text-white/70 text-[10px] font-bold uppercase tracking-wider font-mono">
                {(selectedOrder as any).status || 'PLANNED'}
              </span>
            )}
          </div>
        </div>
      )}

      {/* ── 4 Executive KPI Metric Tiles ── */}
      <div className="bg-zinc-900/40 border-b border-white/8 px-6 py-4 grid grid-cols-2 md:grid-cols-4 gap-4 shrink-0">
        {/* Metric 1: Workers Present */}
        <div className="bg-zinc-900/80 border border-white/10 hover:border-white/20 rounded-2xl p-4 shadow-sm backdrop-blur-sm relative overflow-hidden group transition-all">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent pointer-events-none" />
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] uppercase tracking-wider font-bold text-white/40 font-mono">Workers Present</p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-bold font-mono text-white tracking-tight">
                  {presentWorkersCount}
                </span>
                <span className="text-xs font-mono text-white/40">
                  / {assignedWorkersList.length || 1}
                </span>
              </div>
            </div>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5 flex items-center gap-2">
            <span className="text-[10px] font-bold font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              {Math.round((presentWorkersCount / (assignedWorkersList.length || 1)) * 100)}% Checked-IN
            </span>
          </div>
        </div>

        {/* Metric 2: Machines Running */}
        <div className="bg-zinc-900/80 border border-white/10 hover:border-white/20 rounded-2xl p-4 shadow-sm backdrop-blur-sm relative overflow-hidden group transition-all">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent pointer-events-none" />
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] uppercase tracking-wider font-bold text-white/40 font-mono">Machines Running</p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-bold font-mono text-white tracking-tight">
                  {runningMachinesCount}
                </span>
                <span className="text-xs font-mono text-white/40">
                  / {assignedMachinesList.length || 1}
                </span>
              </div>
            </div>
            <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0">
              <Cpu className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5 flex items-center gap-2">
            <span className="text-[10px] font-bold font-mono text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded-full border border-cyan-500/20">
              {Math.round((runningMachinesCount / (assignedMachinesList.length || 1)) * 100)}% Telemetry Sync
            </span>
          </div>
        </div>

        {/* Metric 3: Bundles Completed */}
        <div className="bg-zinc-900/80 border border-white/10 hover:border-white/20 rounded-2xl p-4 shadow-sm backdrop-blur-sm relative overflow-hidden group transition-all">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-violet-500/50 to-transparent pointer-events-none" />
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] uppercase tracking-wider font-bold text-white/40 font-mono">Bundles Processed</p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-bold font-mono text-white tracking-tight">
                  {completedBundlesCount}
                </span>
                <span className="text-xs font-mono text-white/40">
                  / {bundleList.length || 1}
                </span>
              </div>
            </div>
            <div className="w-9 h-9 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-400 flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5 flex items-center gap-2">
            <span className="text-[10px] font-bold font-mono text-violet-400 bg-violet-500/10 px-2 py-0.5 rounded-full border border-violet-500/20">
              {totalCompletedPcs} / {totalTargetPcs} Pcs Complete
            </span>
          </div>
        </div>

        {/* Metric 4: Order Progress */}
        <div className="bg-zinc-900/80 border border-white/10 hover:border-white/20 rounded-2xl p-4 shadow-sm backdrop-blur-sm relative overflow-hidden group transition-all">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-amber-500/50 to-transparent pointer-events-none" />
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-[10px] uppercase tracking-wider font-bold text-white/40 font-mono">Order Progress</p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-bold font-mono text-amber-300 tracking-tight">
                  {completionPercent}%
                </span>
                <span className="text-[11px] text-white/40 font-mono truncate">Overall Execution</span>
              </div>
            </div>
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
              <Percent className="w-4 h-4" />
            </div>
          </div>
          <div className="h-1.5 bg-zinc-800 rounded-full mt-3 overflow-hidden border border-white/5">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 transition-all duration-500"
              style={{ width: `${completionPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* ── Main Workspace ── */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden p-4 sm:p-6 gap-4 sm:gap-6">
        {/* Left Column: Operations Filter + Workers + Machines + Bundles */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden space-y-4">
          {/* Operation Step Filter Pills */}
          {operations.length > 0 && (
            <div className="shrink-0 flex items-center gap-2 border-b border-white/8 pb-3 overflow-x-auto hide-scrollbar">
              <span className="text-xs font-bold text-white/40 uppercase tracking-wider mr-2 flex items-center gap-1.5 shrink-0">
                <Wrench className="w-3.5 h-3.5 text-emerald-400" />
                Operations:
              </span>
              <button
                onClick={() => setActiveOperationId(null)}
                className={cn(
                  'px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all border whitespace-nowrap cursor-pointer shrink-0 font-mono',
                  activeOpId === 'ALL'
                    ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 shadow-md shadow-emerald-950/30'
                    : 'bg-zinc-900/60 border-white/5 text-white/40 hover:text-white hover:bg-zinc-800'
                )}
              >
                All Operations ({taskList.length})
              </button>
              {operations.map((op: any) => {
                const opTasksCount = taskList.filter((t: any) => t.operationId === op.id).length;
                const qcTabBadge = isQcOp(op)
                  ? (qcWaitingBundles.length + qcInProgressBundles.length || qcAllocations.length)
                  : opTasksCount;
                return (
                  <button
                    key={op.id}
                    onClick={() => setActiveOperationId(op.id)}
                    className={cn(
                      'px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all border whitespace-nowrap cursor-pointer shrink-0 flex items-center gap-2',
                      activeOpId === op.id
                        ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 shadow-md shadow-emerald-950/30'
                        : 'bg-zinc-900/60 border-white/5 text-white/40 hover:text-white hover:bg-zinc-800'
                    )}
                  >
                    <span>{op.operationName}</span>
                    {qcTabBadge > 0 && (
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white/10 text-white/60">
                        {qcTabBadge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Workflow Sections Scroll Area */}
          <div className="flex-1 overflow-y-auto space-y-6 custom-scrollbar pr-1">
            {/* 0. ALLOCATED QC INSPECTORS (Shown on Final QC tab, or All Operations when QC staff are allocated) */}
            {(isViewingQCTab || (activeOpId === 'ALL' && qcAllocations.length > 0)) && (
              <section className="space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
                      <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                    </div>
                    <h2 className="text-xs font-bold text-white uppercase tracking-wider">
                      Allocated QC Inspectors ({qcAllocations.length})
                    </h2>
                    <span className="text-[10px] text-white/40 font-sans hidden sm:inline">
                      · Tap card to verify bundles waiting at Final QC
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-mono">
                    <span className="px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/25 text-cyan-300">
                      {qcWaitingBundles.length} Ready for QC
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-300">
                      {qcInProgressBundles.length} Inspecting
                    </span>
                  </div>
                </div>

                {qcAllocations.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-zinc-900/40 border border-amber-500/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/60">
                    <span>No QC Inspector is allocated to this production order yet.</span>
                    {selectedOrder && (
                      <button
                        onClick={() => navigate(`/planning?orderId=${selectedOrder.id}`)}
                        className="px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 font-bold text-xs transition-all cursor-pointer shrink-0"
                      >
                        Allocate QC Inspector in Planning →
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5">
                    {qcAllocations.map((alloc: any) => {
                      const staff = alloc.qcStaff || {};
                      const qcAttendance = String(staff.attendanceStatus || 'PRESENT').toUpperCase();
                      const isQcPresent =
                        staff.status !== 'INACTIVE' &&
                        staff.isEligibleProduction !== false &&
                        qcAttendance === 'PRESENT';
                      const inspectingBundle = qcInProgressBundles.find((b: any) =>
                        Array.isArray(b.qcInspectionSessions) &&
                        b.qcInspectionSessions.some((s: any) => s.status === 'ACTIVE' && Number(s.qcStaffId) === Number(staff.id))
                      );
                      const isInspecting = Boolean(inspectingBundle);
                      const positions: string[] = Array.isArray(alloc.positions) ? alloc.positions : [];

                      return (
                        <div
                          key={alloc.id}
                          onClick={() => setActiveQcAllocationId(alloc.id)}
                          className={cn(
                            'group relative p-4 rounded-2xl border transition-all cursor-pointer select-none bg-zinc-900/90 hover:bg-zinc-900',
                            !isQcPresent
                              ? 'border-red-500/50 hover:border-red-400 bg-red-950/15'
                              : isInspecting
                              ? 'border-amber-500/50 hover:border-amber-400 shadow-lg shadow-amber-950/20'
                              : 'border-amber-500/20 hover:border-amber-400/60'
                          )}
                        >
                          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-amber-500/50 via-emerald-400/50 to-amber-500/50" />
                          <div className="flex items-start justify-between gap-2 mb-2.5">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 shrink-0">
                                <ShieldCheck className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <h4 className="text-xs font-bold text-white truncate">{staff.name || 'QC Inspector'}</h4>
                                <p className="text-[10px] font-mono text-white/40 truncate">
                                  {staff.staffId} {staff.nfcCardId ? `· ${staff.nfcCardId}` : ''}
                                </p>
                              </div>
                            </div>
                            <span
                              className={cn(
                                'text-[9px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wider shrink-0',
                                !isQcPresent
                                  ? 'bg-red-500/20 text-red-300 border-red-500/40'
                                  : isInspecting
                                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                  : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                              )}
                            >
                              {!isQcPresent ? qcAttendance.replace('_', ' ') : isInspecting ? 'Inspecting' : 'Ready for QC'}
                            </span>
                          </div>

                          <div className="space-y-1 text-[10px] text-white/50 border-t border-white/5 pt-2">
                            <div className="flex items-center justify-between">
                              <span>Role:</span>
                              <span className="text-white/80 font-medium">{staff.designation || 'QC Inspector'}</span>
                            </div>
                            {alloc.shift?.shiftName && (
                              <div className="flex items-center justify-between">
                                <span>Shift:</span>
                                <span className="text-white/70">{alloc.shift.shiftName}</span>
                              </div>
                            )}
                            {positions.length > 0 && (
                              <div className="flex items-center justify-between gap-2">
                                <span>Stations:</span>
                                <span className="text-emerald-300 font-mono truncate">{positions.join(', ')}</span>
                              </div>
                            )}
                            {inspectingBundle && (
                              <div className="mt-1.5 px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 font-mono font-bold truncate">
                                Active: {inspectingBundle.bundleNumber}
                              </div>
                            )}
                          </div>

                          <div className="mt-2.5 pt-2 border-t border-white/5 flex items-center justify-between text-[10px] text-amber-300/80 group-hover:text-amber-300 font-semibold">
                            <span>Verify & Complete Bundles</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* 1. ASSIGNED WORKERS (Assigned → Ready → Present) */}
            {(!isViewingQCTab || assignedWorkersList.length > 0) && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                    <Users className="w-3.5 h-3.5 text-emerald-400" />
                  </div>
                  <h2 className="text-xs font-bold text-white uppercase tracking-wider">
                    Assigned Floor Operators ({assignedWorkersList.length})
                  </h2>
                  <span className="text-[10px] text-white/30 font-sans hidden sm:inline">
                    · Tap card to clock IN/OUT or assign bundle
                  </span>
                </div>
              </div>

              {assignedWorkersList.length === 0 ? (
                <div className="p-8 rounded-2xl bg-zinc-900/40 border border-white/5 text-center text-xs text-white/30">
                  No workers assigned to this operation task in Production Planning.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5">
                  {assignedWorkersList.map((w: any) => {
                    const latestAttendance = getLatestWorkerAttendance(w.id);
                    const matchingTask = (activeTasks || []).find((t: any) => t.workerId === w.id);
                    const orderStatus = (selectedOrder as any)?.status;
                    const orderIsCompleted = orderStatus === 'QC' || orderStatus === 'qc' || orderStatus === 'COMPLETED' || orderStatus === 'completed' || matchingTask?.status === 'COMPLETED';
                    const activeWorkerBundle = (bundleList || []).find((b: any) => b.currentWorkerId === w.id && b.status === 'IN_PROGRESS');

                    return (
                      <WorkerDemoCard
                        key={w.id}
                        worker={w}
                        latestAttendance={latestAttendance}
                        operationName={
                          matchingTask?.operation?.operationName
                            ? (matchingTask.sequenceOrder ? `Step ${matchingTask.sequenceOrder}: ${matchingTask.operation.operationName}` : matchingTask.operation.operationName)
                            : undefined
                        }
                        machineCode={matchingTask?.machine?.machineCode}
                        activeBundleNumber={activeWorkerBundle?.bundleNumber}
                        avgMinutesPerBundle={workerTimingStats[w.id]?.avgMinutesPerBundle || 14.5}
                        isCompleted={orderIsCompleted}
                        onOpenModal={() => setActiveModalWorkerId(w.id)}
                        onOpenSwap={() => setSwapModalWorker(w)}
                        isLoading={togglingWorkerId === w.id}
                      />
                    );
                  })}
                </div>
              )}
            </section>
            )}

            {/* 2. ASSIGNED MACHINES (Idle → Ready → Running) */}
            {(!isViewingQCTab || assignedMachinesList.length > 0) && (
            <section className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center">
                    <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                  </div>
                  <h2 className="text-xs font-bold text-white uppercase tracking-wider">
                    Edge Connected Machines ({assignedMachinesList.length})
                  </h2>
                  <span className="text-[10px] text-white/30 font-sans hidden sm:inline">
                    · Tap card to switch telemetry state (Idle ↔ Running)
                  </span>
                </div>
              </div>

              {assignedMachinesList.length === 0 ? (
                <div className="p-8 rounded-2xl bg-zinc-900/40 border border-white/5 text-center text-xs text-white/30">
                  No machines assigned to this operation task in Production Planning.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5">
                  {assignedMachinesList.map((m: any) => {
                    const isRunning = m.status === 'ACTIVE' || (m.status as string) === 'running';
                    const assignedWorker = (activeTasks || []).find((t: any) => t.machineId === m.id)?.worker
                      || (activeAssignments || []).find((a: any) => a.machineId === m.id)?.worker
                      || (taskList || []).find((t: any) => t.machineId === m.id)?.worker;

                    const workerLatestAttendance = assignedWorker ? getLatestWorkerAttendance(assignedWorker.id) : null;
                    const isWorkerPresent = workerLatestAttendance?.attendanceType === 'IN';

                    return (
                      <MachineDemoCard
                        key={m.id}
                        machine={m}
                        isRunning={isRunning}
                        isWorkerPresent={isWorkerPresent}
                        assignedWorker={assignedWorker}
                        onToggle={() => handleToggleMachine(m.id, m.status)}
                        isLoading={isTogglingMachine}
                      />
                    );
                  })}
                </div>
              )}
            </section>
            )}

            {/* 3. STEP-WISE SEQUENTIAL BUNDLE PIPELINE (Active per Step + Completed Section) */}
            <section className="space-y-4 pt-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-violet-500/10 border border-violet-500/20 flex items-center justify-center">
                    <Layers className="w-3.5 h-3.5 text-violet-400" />
                  </div>
                  <h2 className="text-xs font-bold text-white uppercase tracking-wider">
                    Step-Wise Bundle Pipeline ({bundleList.length})
                  </h2>
                  <span className="text-[10px] text-white/30 font-sans hidden sm:inline">
                    · Bundles move Step 1 → Step 2 → Step 3 sequentially upon completion
                  </span>
                </div>
              </div>

              {bundleList.length === 0 ? (
                <div className="p-8 rounded-2xl bg-zinc-900/40 border border-white/5 text-center text-xs text-white/30">
                  No bundles generated for this production order. Generate bundles in the Planning module.
                </div>
              ) : (
                <div className="space-y-5">
                  {(() => {
                    const opsToRender =
                      activeOpId === 'ALL'
                        ? operations || []
                        : (operations || []).filter((op: any) => op.id === activeOpId);
                    const firstOpId = (operations || [])[0]?.id;

                    // Active bundles grouped by step
                    const stepSections = opsToRender.map((op: any) => {
                      const stepIdx = (operations || []).findIndex((o: any) => o.id === op.id);
                      const stepNum = stepIdx !== -1 ? stepIdx + 1 : 1;
                      const stepBundles = bundleList.filter((b: any) => {
                        if (b.status === 'COMPLETED' || b.status === 'QC_COMPLETED' || b.status === 'CLOSED') {
                          return false;
                        }
                        if (b.currentOperationId) {
                          return Number(b.currentOperationId) === Number(op.id);
                        }
                        return op.id === firstOpId;
                      });

                      return { op, stepNum, stepBundles };
                    });

                    // Completed bundles (either completed for the selected step, or completed logs / order-finished)
                    const completedForView = bundleList.filter((b: any) => {
                      if (activeOpId !== 'ALL') {
                        const hasCompletedStepLog = Array.isArray(b.stageLogs) &&
                          b.stageLogs.some((l: any) => Number(l.operationId) === Number(activeOpId) && l.outTime !== null);
                        return hasCompletedStepLog || b.status === 'COMPLETED' || b.status === 'QC_COMPLETED';
                      }
                      const hasAnyCompletedLog = Array.isArray(b.stageLogs) && b.stageLogs.some((l: any) => l.outTime !== null);
                      return b.status === 'COMPLETED' || b.status === 'QC_COMPLETED' || hasAnyCompletedLog;
                    });

                    return (
                      <>
                        {stepSections.map(({ op, stepNum, stepBundles }: any) => (
                          <div key={op.id} className="space-y-2.5 p-4 rounded-2xl bg-zinc-950/50 border border-white/5">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="px-2 py-0.5 rounded-md bg-violet-500/15 border border-violet-500/30 text-violet-300 text-[10px] font-mono font-bold">
                                  STEP {stepNum}
                                </span>
                                <h3 className="text-xs font-bold text-white">{op.operationName}</h3>
                              </div>
                              <span className="text-[10px] font-mono text-white/50">
                                {stepBundles.length} {stepBundles.length === 1 ? 'bundle' : 'bundles'} available
                              </span>
                            </div>

                            {stepBundles.length === 0 ? (
                              <div className="p-4 rounded-xl bg-zinc-900/40 border border-dashed border-white/10 text-center text-[11px] text-white/40">
                                No bundles released to Step {stepNum} ({op.operationName}) yet. Complete Step {Math.max(1, stepNum - 1)} first.
                              </div>
                            ) : (
                              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5">
                                {stepBundles.map((b: any) => (
                                  <BundleDemoCard
                                    key={b.id}
                                    bundle={b}
                                    isLocked={false}
                                    presentWorkers={presentWorkersList}
                                    operations={operations}
                                    onAdvance={(workerId) => handleAdvanceBundle(b.id, workerId)}
                                    isLoading={isAdvancingBundle}
                                  />
                                ))}
                              </div>
                            )}
                          </div>
                        ))}

                        {/* COMPLETED SECTION */}
                        <div className="space-y-2.5 p-4 rounded-2xl bg-emerald-950/15 border border-emerald-500/20">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                              <h3 className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                                Completed Bundles History ({completedForView.length})
                              </h3>
                            </div>
                            <span className="text-[10px] text-white/40 font-mono">
                              Staff, Start Time & Completion Time
                            </span>
                          </div>

                          {completedForView.length === 0 ? (
                            <div className="p-4 rounded-xl bg-zinc-900/40 border border-dashed border-white/10 text-center text-[11px] text-white/40">
                              No bundles completed yet. Completed bundles will appear here automatically.
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {completedForView.map((b: any) => {
                                const completedLogs = (b.stageLogs || []).filter((l: any) =>
                                  l.outTime !== null && (activeOpId === 'ALL' || Number(l.operationId) === Number(activeOpId))
                                );
                                return (
                                  <div
                                    key={b.id}
                                    className="p-3 rounded-xl bg-zinc-900/80 border border-emerald-500/20 space-y-2 text-xs"
                                  >
                                    <div className="flex items-center justify-between">
                                      <span className="font-mono font-bold text-white">{b.bundleNumber}</span>
                                      <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                        {b.status === 'COMPLETED' || b.status === 'QC_COMPLETED' ? 'Order Completed' : 'Step Completed'} · {b.quantity} pcs
                                      </span>
                                    </div>
                                    <div className="space-y-1">
                                      {completedLogs.map((log: any) => {
                                        const opName = log.operation?.operationName || `Op #${log.operationId}`;
                                        const staffName = log.operator
                                          ? `${log.operator.firstName} ${log.operator.lastName} (${log.operator.employeeCode})`
                                          : `Operator #${log.operatorId}`;
                                        const startStr = log.inTime ? formatTimeToIST(log.inTime, { includeSeconds: true }) : '—';
                                        const endStr = log.outTime ? formatTimeToIST(log.outTime, { includeSeconds: true }) : '—';
                                        return (
                                          <div
                                            key={log.id}
                                            className="flex flex-wrap items-center justify-between gap-2 text-[10px] bg-black/40 px-2.5 py-1.5 rounded-lg border border-white/5 text-zinc-300"
                                          >
                                            <span className="font-semibold text-emerald-300">{opName}</span>
                                            <span className="text-white/70">{staffName}</span>
                                            <span className="font-mono text-zinc-400">{startStr} → {endStr}</span>
                                          </div>
                                        );
                                      })}
                                      {(Array.isArray(b.qcInspectionSessions) ? b.qcInspectionSessions : [])
                                        .filter((s: any) => s.status === 'COMPLETED')
                                        .map((s: any) => {
                                          const startStr = s.firstTapTime ? formatTimeToIST(s.firstTapTime, { includeSeconds: true }) : '—';
                                          const endStr = s.secondTapTime ? formatTimeToIST(s.secondTapTime, { includeSeconds: true }) : '—';
                                          const qcName = s.qcStaff?.name
                                            ? `${s.qcStaff.name}${s.qcStaff.staffId ? ` (${s.qcStaff.staffId})` : ''}`
                                            : `QC Inspector #${s.qcStaffId}`;
                                          return (
                                            <div
                                              key={s.id}
                                              className="flex flex-wrap items-center justify-between gap-2 text-[10px] bg-amber-500/10 px-2.5 py-1.5 rounded-lg border border-amber-500/20 text-zinc-200"
                                            >
                                              <span className="font-semibold text-amber-300">Final QC Verification</span>
                                              <span className="text-white/80">{qcName}</span>
                                              <span className="font-mono text-zinc-300">{startStr} → {endStr} · {s.overallResult || 'PASS'}</span>
                                            </div>
                                          );
                                        })}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}
            </section>
          </div>
        </div>

        {/* Right Column: Live Event Activity Log Stream */}
        <div className="w-full lg:w-80 xl:w-96 shrink-0 h-96 lg:h-full overflow-hidden">
          <DemoActivityLog />
        </div>
      </div>

      {/* ── Worker Attendance NFC Modal ── */}
      <WorkerAttendanceModal
        key={activeModalWorker?.id ?? 'closed'}
        worker={activeModalWorker}
        allWorkers={assignedWorkersList}
        isOpen={!!activeModalWorker}
        onClose={() => setActiveModalWorkerId(null)}
        latestAttendance={activeModalWorker ? getLatestWorkerAttendance(activeModalWorker.id) : null}
        operationName={(activeTasks || []).find((t: any) => t.workerId === activeModalWorker?.id)?.operation?.operationName}
        machineCode={(activeTasks || []).find((t: any) => t.workerId === activeModalWorker?.id)?.machine?.machineCode}
        activeBundles={bundleList.filter((b: any) => Number(b.currentWorkerId) === Number(activeModalWorker?.id) && b.status === 'IN_PROGRESS')}
        availableBundles={(() => {
          if (!activeModalWorker) return [];
          const workerTask = (activeTasks || []).find((t: any) => Number(t.workerId) === Number(activeModalWorker.id));
          const workerOpId = workerTask?.operationId;
          const firstOpId = (operations || [])[0]?.id;

          // Show bundles at THIS worker's assigned step (available + in-progress with staff name visible)
          return bundleList
            .filter((b: any) => {
              if (b.status === 'COMPLETED' || b.status === 'QC_COMPLETED' || b.status === 'CLOSED') return false;
              if (!workerOpId) return false;
              if (b.currentOperationId) {
                return Number(b.currentOperationId) === Number(workerOpId);
              }
              return Number(workerOpId) === Number(firstOpId);
            })
            .sort((a: any, b: any) =>
              (a.bundleNumber || '').localeCompare(b.bundleNumber || '', undefined, { numeric: true })
            );
        })()}
        avgMinutesPerBundle={activeModalWorker ? (workerTimingStats[activeModalWorker.id]?.avgMinutesPerBundle || 14.5) : 14.5}
        onToggleAttendance={(workerId, selectedBundleId) => {
          handleToggleWorker(workerId);
          if (selectedBundleId) {
            const targetB = bundleList.find((b: any) => b.id === selectedBundleId);
            if (targetB && (targetB.status === 'CREATED' || targetB.status === 'WAITING' || !targetB.currentWorkerId)) {
              handleAdvanceBundle(selectedBundleId, workerId);
            }
          }
          setActiveModalWorkerId(null);
        }}
        onClaimBundle={(bundleId, workerId) => {
          handleAdvanceBundle(bundleId, workerId);
        }}
        onMarkLeave={(workerId, attendanceStatus) => {
          setOperatorLeave(
            { workerId, attendanceStatus, productionOrderId: selectedOrderId || undefined },
            {
              onSuccess: (res: any) => {
                toast.success(res?.message || `Operator marked ${attendanceStatus.replace('_', ' ')}`);
              },
              onError: (err: any) => {
                toast.error(err?.response?.data?.error || err?.message || 'Failed to update operator status');
              },
            }
          );
        }}
        onOpenSwap={(workerObj) => {
          setActiveModalWorkerId(null);
          setSwapModalWorker(workerObj);
        }}
        isLoading={togglingWorkerId === activeModalWorker?.id || isAdvancingBundle || isSettingOperatorLeave}
      />

      {/* ── Swap Operator Modal ── */}
      <SwapOperatorModal
        isOpen={!!swapModalWorker}
        onClose={() => setSwapModalWorker(null)}
        currentWorker={
          swapModalWorker
            ? (() => {
                const latestAtt = getLatestWorkerAttendance(swapModalWorker.id);
                const isCheckedInNow = latestAtt?.attendanceType === 'IN';
                const rawAtt = String(swapModalWorker.attendanceStatus || 'PRESENT').toUpperCase();
                return {
                  ...swapModalWorker,
                  isCheckedInToday: isCheckedInNow,
                  attendanceStatus:
                    rawAtt === 'ON_LEAVE'
                      ? 'ON_LEAVE'
                      : rawAtt === 'ABSENT' || !isCheckedInNow
                      ? 'ABSENT'
                      : 'PRESENT',
                  name:
                    `${swapModalWorker.firstName || ''} ${swapModalWorker.lastName || ''}`.trim() ||
                    swapModalWorker.employeeCode,
                };
              })()
            : null
        }
        operationId={(activeTasks || []).find((t: any) => Number(t.workerId) === Number(swapModalWorker?.id))?.operationId}
        operationName={(activeTasks || []).find((t: any) => Number(t.workerId) === Number(swapModalWorker?.id))?.operation?.operationName}
        machineId={(activeTasks || []).find((t: any) => Number(t.workerId) === Number(swapModalWorker?.id))?.machineId}
        machineCode={(activeTasks || []).find((t: any) => Number(t.workerId) === Number(swapModalWorker?.id))?.machine?.machineCode}
        availableOperators={availableOperators}
        isLoading={isSwappingOperator}
        onConfirmSwap={async ({ operationId, machineId, currentWorkerId, replacementWorkerId, reason }) => {
          if (!selectedOrderId) return;
          try {
            const res = await swapOperatorAsync({
              productionOrderId: Number(selectedOrderId),
              operationId,
              machineId,
              currentWorkerId,
              replacementWorkerId,
              reason,
            });
            toast.success(res?.message || 'Operator swapped successfully');
            setSwapModalWorker(null);
          } catch (err: any) {
            toast.error(err?.response?.data?.error || err?.message || 'Operator swap failed');
          }
        }}
      />

      {/* ── QC Verification Modal ── */}
      <QCVerificationModal
        allocation={activeQcAllocation}
        isOpen={!!activeQcAllocation}
        onClose={() => setActiveQcAllocationId(null)}
        operations={operations}
        waitingBundles={qcWaitingBundles}
        inProgressBundles={qcInProgressBundles}
        completedBundles={qcCompletedBundles}
        onVerifyBundle={(bundleId, qcStaffId, verifyDirect) => {
          handleAdvanceBundle(bundleId, undefined, qcStaffId, verifyDirect);
        }}
        onVerifyWithDefects={(payload) => {
          verifyBundleQC(payload, {
            onSuccess: (res: any) => {
              toast.success(res?.message || 'QC verification & rework allocation saved');
            },
            onError: (err: any) => {
              toast.error(err.response?.data?.error || err.message || 'QC verification failed');
            },
          });
        }}
        pendingBundleId={pendingBundleId}
      />

      {/* ── Reset Confirmation Modal ── */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-zinc-900 border border-white/10 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-rose-500/50 to-transparent pointer-events-none" />
            
            <div className="flex items-center gap-3 text-rose-400">
              <div className="w-10 h-10 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-rose-400" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white tracking-tight">Reset Floor Simulation?</h3>
                <p className="text-[11px] text-white/40">Restore default edge test conditions</p>
              </div>
            </div>

            <p className="text-xs text-white/60 leading-relaxed">
              This action resets all assigned operators to <span className="text-white font-semibold">Absent</span>, machines to{' '}
              <span className="text-white font-semibold">Idle</span>, bundles to <span className="text-white font-semibold">Allocated</span>, and clears real-time event logs for this order.
            </p>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/5">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white/50 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                disabled={isResettingDemo}
                onClick={handleResetDemo}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg shadow-rose-950/30 transition-all flex items-center gap-2 cursor-pointer active:scale-95 disabled:opacity-50"
              >
                {isResettingDemo ? 'Resetting…' : 'Confirm Reset'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
