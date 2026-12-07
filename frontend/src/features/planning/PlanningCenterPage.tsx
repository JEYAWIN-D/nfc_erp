import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Activity, Play, ArrowRight, Package, Layers, CheckCircle, Wand2, Users, Cpu, ShieldAlert, CheckSquare, Clock, ChevronUp, ChevronDown, ChevronRight, RotateCcw, ShieldCheck, Printer, Plus, RefreshCw } from "lucide-react";
import { useProductionOrders } from "../production-order/hooks/useProductionOrderData";
import { useLivePlanningResources } from "./hooks/useLivePlanningResources";
import { useWorkers } from "../worker/hooks/useWorkers";
import { iotDemoApiService } from "../iot-demo/services/iot-demo.service";
import { SwapOperatorModal } from "../iot-demo/components/SwapOperatorModal";
import { useOperations } from "../operation/hooks/useOperations";
import { useOperationBundles } from "./hooks/useOperationBundles";
import { usePlanningMutations } from "./hooks/usePlanningMutations";
import { usePlanningHistory } from "./hooks/usePlanning";
import { planningService } from "./services/planning.service";
import { useShifts } from "../shift/hooks/useShifts";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { OrderStatusBadge } from "../production-order/components/ProductionOrderUIHelpers";
import type { OrderStatus } from "../production-order/types/production-order.types";
import { AllocationWizardModal } from "./components/AllocationWizardModal";
import { BundleTagsModal } from "./components/BundleTagsModal";
import { QCStaffAllocationSection } from "./components/QCStaffAllocationSection";
import { ProductionPlanPrintModal } from "./components/ProductionPlanPrintModal";
import { CustomShiftModal } from "./components/CustomShiftModal";

function LiveOperationTracker({ operationId }: { operationId: number }) {
  const { data: openBundles = [] } = useOperationBundles(operationId);

  if (openBundles.length === 0) return null;

  return (
    <div className="mt-2 bg-black/40 border border-emerald-500/20 rounded-lg p-2.5">
      <div className="flex items-center gap-2 mb-2 px-1">
        <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
        <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest">
          Active Bundles ({openBundles.length})
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {openBundles.map((log: any) => (
          <div key={log.id} className="bg-zinc-900 border border-white/5 rounded px-2 py-1 flex items-center gap-2 text-xs">
            <Package className="w-3 h-3 text-emerald-500/70" />
            <span className="font-mono text-emerald-100">{log.bundle?.bundleNumber}</span>
            {log.operator && (
              <span className="text-white/40 border-l border-white/10 pl-2">
                {log.operator.firstName}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function PlanningCenterPage() {
  const [searchParams] = useSearchParams();
  const { data: shifts = [] } = useShifts();
  const activeShifts = useMemo(() => {
    const legacyCodes = new Set(["SH-A", "SH-B", "SH-C", "SH-NIGHT", "SH-24H"]);
    const legacyNames = new Set(["Morning Shift A", "Evening Shift B", "Night Shift C", "General 24H Production Shift"]);
    return (shifts || []).filter((s: any) =>
      (s.status === 'ACTIVE' || (s.status as any) === 'active') &&
      !legacyCodes.has(s.shiftCode) &&
      !legacyNames.has(s.shiftName)
    );
  }, [shifts]);

  const [selectedShiftId, setSelectedShiftId] = useState<number>(1);

  const handleSelectShift = (newShiftId: number) => {
    setSelectedShiftId(newShiftId);
  };

  useEffect(() => {
    if (activeShifts.length > 0 && !activeShifts.some(s => Number(s.id) === selectedShiftId)) {
      setSelectedShiftId(Number(activeShifts[0].id));
    }
  }, [activeShifts, selectedShiftId]);

  const { orders, isLoading: loadingOrders } = useProductionOrders();
  const { data: resources, isLoading: loadingResources } = useLivePlanningResources(selectedShiftId);
  const { data: allWorkersList = [] } = useWorkers();
  const queryClient = useQueryClient();
  const { data: operations = [], isLoading: loadingOps } = useOperations({ status: 'ACTIVE' });
  const { publishPlan } = usePlanningMutations();
  const { data: historyData = [], isLoading: loadingHistory } = usePlanningHistory();

  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(() => {
    const urlOrderId = searchParams.get('orderId');
    if (urlOrderId) return urlOrderId;
    try {
      const saved = localStorage.getItem('planning_selected_order');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const urlOrderId = searchParams.get('orderId');
    if (urlOrderId && urlOrderId !== selectedOrderId) {
      setSelectedOrderId(urlOrderId);
      localStorage.setItem('planning_selected_order', JSON.stringify(urlOrderId));
    }
  }, [searchParams]);

  const [drafts, setDrafts] = useState<Record<string, {
    selectedOperations: number[];
    assignments: Record<number, { machineId: number, workerId: number, roomId?: number | string, rowIndex?: number, positionIndex?: number }[]>;
    piecesPerBundle: number;
  }>>(() => {
    try {
      const saved = localStorage.getItem('planning_drafts');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [piecesPerBundle, setPiecesPerBundle] = useState<number | "">(() => {
    try {
      const savedOrderId = localStorage.getItem('planning_selected_order');
      if (savedOrderId) {
        const orderId = JSON.parse(savedOrderId);
        const savedDrafts = localStorage.getItem('planning_drafts');
        if (savedDrafts) {
          const draftsObj = JSON.parse(savedDrafts);
          if (draftsObj[orderId] && draftsObj[orderId].piecesPerBundle) return draftsObj[orderId].piecesPerBundle;
        }
      }
    } catch { }
    return 12;
  });

  const [selectedOperations, setSelectedOperations] = useState<number[]>(() => {
    try {
      const savedOrderId = localStorage.getItem('planning_selected_order');
      if (savedOrderId) {
        const orderId = JSON.parse(savedOrderId);
        const savedDrafts = localStorage.getItem('planning_drafts');
        if (savedDrafts) {
          const draftsObj = JSON.parse(savedDrafts);
          if (draftsObj[orderId]) return draftsObj[orderId].selectedOperations || [];
        }
      }
    } catch { }
    return [];
  });

  const [assignments, setAssignments] = useState<Record<number, { machineId: number, workerId: number, roomId?: number | string, rowIndex?: number, positionIndex?: number }[]>>(() => {
    try {
      const savedOrderId = localStorage.getItem('planning_selected_order');
      if (savedOrderId) {
        const orderId = JSON.parse(savedOrderId);
        const savedDrafts = localStorage.getItem('planning_drafts');
        if (savedDrafts) {
          const draftsObj = JSON.parse(savedDrafts);
          if (draftsObj[orderId]) return draftsObj[orderId].assignments || {};
        }
      }
    } catch { }
    return {};
  });

  const [planningCategory, setPlanningCategory] = useState<'PRODUCTION' | 'QC'>('PRODUCTION');

  // Drawer state
  const [activeOperationId, setActiveOperationId] = useState<number | null>(null);
  // Phase 3: which operation's bundle tracker is expanded
  const [expandedOperationId, setExpandedOperationId] = useState<number | null>(null);

  // Tags Modal state
  const [generatedBundles, setGeneratedBundles] = useState<{ quantity: number }[] | null>(null);
  const [publishedOrderNumber, setPublishedOrderNumber] = useState<string>("");
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isCustomShiftModalOpen, setIsCustomShiftModalOpen] = useState(false);
  const [swapTarget, setSwapTarget] = useState<{ opId: number; opName: string; worker: any; machineId?: number; machineCode?: string } | null>(null);
  const [isSwappingOperator, setIsSwappingOperator] = useState(false);

  // Sync state to localStorage whenever it changes
  useEffect(() => {
    const activeDrafts = { ...drafts };
    if (selectedOrderId) {
      activeDrafts[selectedOrderId] = {
        selectedOperations,
        assignments,
        piecesPerBundle: piecesPerBundle || 12
      };
      localStorage.setItem('planning_selected_order', JSON.stringify(selectedOrderId));
    } else {
      localStorage.removeItem('planning_selected_order');
    }
    localStorage.setItem('planning_drafts', JSON.stringify(activeDrafts));
  }, [selectedOrderId, selectedOperations, assignments, piecesPerBundle, drafts]);

  const [orderQueueFilter, setOrderQueueFilter] = useState<'ALL' | 'UNPLANNED' | 'ACTIVE'>('ALL');

  const pendingOrders = useMemo(() => {
    return orders.filter(o => o.status === "planned" || (o.status as string) === 'PLANNED' || (o.status as string) === 'DRAFT' || (o.status as string) === 'draft');
  }, [orders]);

  const activeOrders = useMemo(() => {
    return orders.filter(o => o.status === "running" || o.status === "ready_for_production" || o.status === "in_progress" || o.status === "qc");
  }, [orders]);

  const visibleOrders = useMemo(() => {
    if (orderQueueFilter === 'UNPLANNED') return pendingOrders;
    if (orderQueueFilter === 'ACTIVE') return activeOrders;
    return orders.filter(o => o.status !== 'completed' && o.status !== 'closed');
  }, [orders, pendingOrders, activeOrders, orderQueueFilter]);

  const selectedOrder = useMemo(() => {
    if (!selectedOrderId) return undefined;
    return orders.find(o => String(o.id) === String(selectedOrderId));
  }, [orders, selectedOrderId]);

  const isRunningOrPlanned = useMemo(() => {
    if (!selectedOrder) return false;
    return (
      selectedOrder.status === 'running' ||
      selectedOrder.status === 'ready_for_production' ||
      selectedOrder.status === 'in_progress' ||
      (selectedOrder.status as string) === 'RUNNING' ||
      (selectedOrder.status as string) === 'READY_FOR_PRODUCTION' ||
      (selectedOrder.status as string) === 'PLANNED' ||
      selectedOrder.status === 'planned'
    );
  }, [selectedOrder]);

  // Query existing tasks for the selected order to enable editing existing plans
  const { data: existingTasks = [] } = useQuery({
    queryKey: ['planning', 'tasks', selectedOrderId],
    queryFn: () => planningService.getAllTasks({ productionOrderId: Number(selectedOrderId) }),
    enabled: !!selectedOrderId,
    staleTime: 0,
  });

  // Auto-populate active plan from existing DB tasks if no local draft exists
  useEffect(() => {
    if (!selectedOrderId || !existingTasks || existingTasks.length === 0) return;

    // Check if user already made in-progress edits in this browser session
    const activeDraft = drafts[selectedOrderId];
    if (activeDraft && activeDraft.selectedOperations && activeDraft.selectedOperations.length > 0) {
      return;
    }

    const sortedTasks = [...existingTasks].sort((a: any, b: any) => (a.sequenceOrder ?? 0) - (b.sequenceOrder ?? 0));
    const opIds: number[] = [];
    const newAssignments: Record<number, { machineId: number, workerId: number, roomId?: number | string, rowIndex?: number, positionIndex?: number }[]> = {};

    sortedTasks.forEach((task: any) => {
      if (task.operationId && !opIds.includes(task.operationId)) {
        opIds.push(task.operationId);
      }
      if (task.operationId) {
        if (!newAssignments[task.operationId]) {
          newAssignments[task.operationId] = [];
        }
        if (task.machineId && task.workerId) {
          const already = newAssignments[task.operationId].some(
            a => a.machineId === task.machineId && a.workerId === task.workerId
          );
          if (!already) {
            newAssignments[task.operationId].push({
              machineId: task.machineId,
              workerId: task.workerId,
              roomId: task.machine?.roomId,
              rowIndex: task.machine?.rowIndex,
              positionIndex: task.machine?.positionIndex,
            });
          }
        }
      }
    });

    if (opIds.length > 0) {
      setSelectedOperations(opIds);
      setAssignments(newAssignments);
    }
  }, [selectedOrderId, existingTasks, drafts]);

  // Auto-select initial order if none selected
  useEffect(() => {
    if (!loadingOrders && orders.length > 0) {
      const exists = orders.some(o => String(o.id) === String(selectedOrderId));
      if (!exists && !searchParams.get('orderId')) {
        const first = orders.find(o => o.status === 'draft' || o.status === 'planned') || orders[0];
        if (first) {
          handleSelectOrder(String(first.id));
        }
      }
    }
  }, [orders, loadingOrders, selectedOrderId, searchParams]);

  const handleSelectOrder = (id: string) => {
    if (selectedOrderId) {
      setDrafts(prev => ({
        ...prev,
        [selectedOrderId]: {
          selectedOperations,
          assignments: assignments as any,
          piecesPerBundle: Number(piecesPerBundle) || 12
        } as any
      }));
    }

    const nextDraft = drafts[id];

    setSelectedOrderId(id);
    setAssignments(nextDraft?.assignments || {});
    setPiecesPerBundle(nextDraft?.piecesPerBundle || 12);
    setSelectedOperations(nextDraft?.selectedOperations || []);
    setActiveOperationId(null);
    setExpandedOperationId(null);
  };

  const handleToggleOperation = (opId: number) => {
    setSelectedOperations(prev => {
      if (prev.includes(opId)) {
        return prev.filter(id => id !== opId);
      } else {
        return [...prev, opId];
      }
    });
  };

  const handleCopyOperationsFromShift = (sourceShiftId: number) => {
    const sourceTasks = (existingTasks || []).filter((t: any) => Number(t.shiftId) === Number(sourceShiftId));
    if (sourceTasks.length === 0) {
      toast.error("Source shift has no operations to copy.");
      return;
    }
    const opIds = Array.from(new Set(sourceTasks.map((t: any) => Number(t.operationId)).filter(Boolean))) as number[];
    setSelectedOperations(opIds);
    setAssignments({});
    toast.success(`Copied ${opIds.length} operations from source shift.`);
  };

  const handleMoveStep = (opId: number, direction: 'up' | 'down') => {
    setSelectedOperations(prev => {
      const idx = prev.indexOf(opId);
      if (idx < 0) return prev;
      const next = [...prev];
      const swap = direction === 'up' ? idx - 1 : idx + 1;
      if (swap < 0 || swap >= next.length) return prev;
      [next[idx], next[swap]] = [next[swap], next[idx]];
      return next;
    });
  };



  const handleAutoPlan = () => {
    if (!selectedOrder || !resources) return;

    const newAssignments: Record<number, { machineId: number, workerId: number }[]> = {};

    // Sort workers by grade priority (highest first) and exclude absent / on-leave workers
    const sortedWorkers = [...resources.workers].sort((a, b) => (b.grade?.priority || 0) - (a.grade?.priority || 0));
    const availableWorkers = sortedWorkers.filter(w =>
      (w.assignments?.length || 0) === 0 &&
      (w as any).attendanceStatus !== 'ABSENT' &&
      (w as any).attendanceStatus !== 'ON_LEAVE' &&
      (w as any).status !== 'on_leave' &&
      (w as any).status !== 'inactive'
    );
    const availableMachines = resources.machines.filter((m: any) => (m.assignments?.length || 0) === 0);
    let machineIndex = 0;
    const usedWorkerIds = new Set<number>();
    const usedMachineIds = new Set<number>();

    const activeOps = operations
      .filter(op => selectedOperations.includes(Number(op.id)))
      // Respect the user-defined order
      .sort((a, b) => selectedOperations.indexOf(Number(a.id)) - selectedOperations.indexOf(Number(b.id)));

    activeOps.forEach(op => {
      const requiredMinutes = Math.ceil(selectedOrder.targetQuantity * (op as any).smv);
      const requiredWorkers = Math.ceil(requiredMinutes / 480); // Assuming 8 hr shift

      const pairs: { machineId: number, workerId: number }[] = [];

      // Filter available workers by required skill if applicable
      const reqSkillId = (op as any).requiredSkillId;
      const qualifiedWorkers = reqSkillId
        ? availableWorkers.filter(w => (w as any).skills?.some((s: any) => s.skillId === reqSkillId))
        : availableWorkers;

      for (let i = 0; i < requiredWorkers; i++) {
        // We find the next available qualified worker
        const nextWorker = qualifiedWorkers.find(w => !usedWorkerIds.has(w.id));
        let wId = null;
        if (nextWorker) {
          usedWorkerIds.add(nextWorker.id);
          wId = nextWorker.id;
        }

        let mId = null;
        while (machineIndex < availableMachines.length) {
          const candidate = availableMachines[machineIndex++];
          if (candidate && !usedMachineIds.has(candidate.id)) {
            usedMachineIds.add(candidate.id);
            mId = candidate.id;
            break;
          }
        }

        if (wId !== null && mId !== null) {
          pairs.push({ workerId: wId, machineId: mId });
        }
      }

      if (op.id) newAssignments[Number(op.id)] = pairs;
    });

    setAssignments(newAssignments);
  };

  const handlePublish = () => {
    if (!selectedOrder) return;

    const bundleSize = typeof piecesPerBundle === 'number' ? piecesPerBundle : 12;
    const bundles: { quantity: number }[] = [];
    let remainingQty = selectedOrder.targetQuantity;

    while (remainingQty > 0) {
      const q = Math.min(bundleSize, remainingQty);
      bundles.push({ quantity: q });
      remainingQty -= q;
    }

    const getValidNumber = (val: any) => (val !== null && val !== undefined && val !== '' && !isNaN(Number(val))) ? Number(val) : undefined;

    const assignmentArray: any[] = [];
    Object.entries(assignments).forEach(([opIdStr, alloc]) => {
      const opId = Number(opIdStr);
      if (alloc && Array.isArray(alloc)) {
        alloc.forEach((pair: any) => {
          assignmentArray.push({
            operationId: opId,
            workerId: pair.workerId,
            machineId: pair.machineId,
            shiftId: selectedShiftId || 1,
            roomId: getValidNumber(pair.roomId),
            rowIndex: getValidNumber(pair.rowIndex),
            positionIndex: getValidNumber(pair.positionIndex)
          });
        });
      }
    });

    // Ensure every assignment has valid positive IDs for worker, machine, and operation
    let cleanAssignments = assignmentArray.filter(a =>
      a.workerId && !isNaN(Number(a.workerId)) && Number(a.workerId) > 0 &&
      a.machineId && !isNaN(Number(a.machineId)) && Number(a.machineId) > 0 &&
      a.operationId && !isNaN(Number(a.operationId)) && Number(a.operationId) > 0
    );

    if (assignmentArray.length > 0 && cleanAssignments.length === 0) {
      toast.error("Assignments contain invalid IDs. Please allocate valid resources.");
      return;
    }

    // 1. Deduplicate intra-operation assignments (e.g. from draft artifacts or re-assigned seats)
    // If a machine or worker is assigned multiple times to the SAME operation, keep the one with spatial coordinates.
    const dedupedByOp: any[] = [];
    const seenOpMachine = new Map<string, any>();
    const seenOpWorker = new Map<string, any>();

    for (const a of cleanAssignments) {
      const mKey = `${a.operationId}-m-${a.machineId}`;
      const wKey = `${a.operationId}-w-${a.workerId}`;
      const existingM = seenOpMachine.get(mKey);
      const existingW = seenOpWorker.get(wKey);

      // If already seen within this operation, prefer the assignment that has spatial seat details
      if (existingM) {
        if (a.roomId !== undefined && existingM.roomId === undefined) {
          const idx = dedupedByOp.indexOf(existingM);
          if (idx !== -1) dedupedByOp[idx] = a;
          seenOpMachine.set(mKey, a);
        }
        continue;
      }

      if (existingW) {
        if (a.roomId !== undefined && existingW.roomId === undefined) {
          const idx = dedupedByOp.indexOf(existingW);
          if (idx !== -1) dedupedByOp[idx] = a;
          seenOpWorker.set(wKey, a);
        }
        continue;
      }

      seenOpMachine.set(mKey, a);
      seenOpWorker.set(wKey, a);
      dedupedByOp.push(a);
    }

    if (dedupedByOp.length < cleanAssignments.length) {
      const removedDups = cleanAssignments.length - dedupedByOp.length;
      toast.info(`Cleaned ${removedDups} duplicate allocation(s) within the same operation.`);
      cleanAssignments = dedupedByOp;
    }

    // 2. Validate no cross-operation shift conflict (a machine or worker cannot be in TWO DIFFERENT operations in the same shift)
    const machineShiftMap = new Map<number, { opName: string, opId: number }>();
    const workerShiftMap = new Map<number, { opName: string, opId: number }>();

    for (const a of cleanAssignments) {
      const mId = Number(a.machineId);
      const wId = Number(a.workerId);
      const opObj = operations.find(o => Number(o.id) === Number(a.operationId));
      const op = (opObj as any)?.name || (opObj as any)?.operationName || `Operation #${a.operationId}`;

      if (mId) {
        if (machineShiftMap.has(mId)) {
          const prev = machineShiftMap.get(mId)!;
          if (prev.opId !== Number(a.operationId)) {
            const mObj = resources?.machines?.find((m: any) => Number(m.id) === mId);
            const mCode = mObj?.machineCode || `Machine ID ${mId}`;
            toast.error(`Shift Duplication Conflict: Machine "${mCode}" is assigned to both "${prev.opName}" and "${op}" in this shift. A machine can only have one active operation per shift.`);
            return;
          }
        }
        machineShiftMap.set(mId, { opName: op, opId: Number(a.operationId) });
      }

      if (wId) {
        if (workerShiftMap.has(wId)) {
          const prev = workerShiftMap.get(wId)!;
          if (prev.opId !== Number(a.operationId)) {
            const wObj = resources?.workers?.find((w: any) => Number(w.id) === wId);
            const wName = wObj ? `${wObj.firstName} ${wObj.lastName}` : `Worker ID ${wId}`;
            toast.error(`Shift Duplication Conflict: Worker "${wName}" is assigned to both "${prev.opName}" and "${op}" in this shift. A worker can only have one active assignment per shift.`);
            return;
          }
        }
        workerShiftMap.set(wId, { opName: op, opId: Number(a.operationId) });
      }
    }

    if (selectedOperations.length === 0) {
      alert("Please define the Operation Routing (Step 1) before publishing.");
      return;
    }

    publishPlan.mutate({
      productionOrderId: Number(selectedOrder.id),
      bundles,
      assignments: cleanAssignments,
      // Pass operations in step order — backend uses this for displayOrder gating
      operations: selectedOperations,
      operationOrder: selectedOperations.map((id, idx) => ({ operationId: id, stepOrder: idx + 1 }))
    }, {
      onSuccess: () => {
        setPublishedOrderNumber(selectedOrder.orderNumber);

        // Remove from drafts
        setDrafts(prev => {
          const newDrafts = { ...prev };
          if (selectedOrderId) {
            delete newDrafts[selectedOrderId];
          }
          return newDrafts;
        });

        if (!isRunningOrPlanned) {
          setGeneratedBundles(bundles);
          setSelectedOrderId(null);
          setSelectedOperations([]);
          setAssignments({});
          localStorage.removeItem('planning_selected_order');
          toast.success("Plan published to IoT and tags assigned successfully.");
        } else {
          toast.success("Production plan and live allocations updated successfully!");
        }
      },
      onError: (err: any) => {
        toast.error(err.response?.data?.error || err.message || "Failed to publish plan");
      }
    });
  };

  const isLoading = loadingOrders || loadingResources || loadingOps || loadingHistory;
  const isPublishing = publishPlan.isPending;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full w-full bg-zinc-950">
        <Activity className="w-8 h-8 text-emerald-500 animate-spin" />
      </div>
    );
  }

  const activeOp = activeOperationId ? operations.find(o => Number(o.id) === activeOperationId) : null;
  const activeOpReqMinutes = activeOp && selectedOrder ? Math.ceil(selectedOrder.targetQuantity * (activeOp as any).smv) : 0;

  // Filter out resources already assigned to OTHER operations in this planning session
  const globallyAssignedWorkers = new Set<number>();
  const globallyAssignedMachines = new Set<number>();

  if (activeOperationId) {
    Object.entries(assignments).forEach(([opIdStr, allocs]) => {
      if (Number(opIdStr) !== activeOperationId) {
        allocs.forEach(a => {
          globallyAssignedWorkers.add(Number(a.workerId));
          globallyAssignedMachines.add(Number(a.machineId));
        });
      }
    });
  }

  const filteredWorkers = (resources?.workers || []) as any[];
  const filteredMachines = (resources?.machines || []) as any[];

  return (
    <div className="flex flex-col h-full bg-background text-foreground overflow-hidden relative">

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">

        {/* Bundle Tags Modal */}
        <BundleTagsModal
          isOpen={generatedBundles !== null}
          onClose={() => setGeneratedBundles(null)}
          orderNumber={publishedOrderNumber}
          bundles={generatedBundles || []}
        />

        <AllocationWizardModal
          isOpen={activeOperationId !== null}
          onClose={() => setActiveOperationId(null)}
          operationName={(activeOp as any)?.name || ""}
          availableWorkers={filteredWorkers}
          availableMachines={filteredMachines}
          initialAllocations={activeOperationId ? (assignments[activeOperationId] || []) : []}
          allAssignments={assignments}
          activeOperationId={activeOperationId}
          requiredSkillId={(activeOp as any)?.requiredSkillId}
          compatibleMachines={(activeOp as any)?.compatibleMachines}
          onSave={(allocations) => {
            if (activeOperationId) {
              setAssignments(prev => ({
                ...prev,
                [activeOperationId]: allocations
              }));
              setActiveOperationId(null);
            }
          }}
        />

        {/* Left Sidebar: PO Queue */}
        <div className="w-full md:w-80 border-b md:border-b-0 md:border-r border-white/10 bg-zinc-900/30 flex flex-col overflow-hidden flex-shrink-0 md:h-full h-[250px]">
          <div className="p-3 border-b border-white/10 flex-shrink-0 space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-white/90">Orders Queue</h2>
              <span className="text-[10px] font-mono bg-white/10 text-white/70 px-2 py-0.5 rounded-full">
                {visibleOrders.length}
              </span>
            </div>
            {/* Quick Filter: All vs Unplanned vs Active */}
            <div className="grid grid-cols-3 gap-1 p-0.5 bg-zinc-950/80 rounded-lg border border-white/5 text-xs">
              <button
                type="button"
                onClick={() => setOrderQueueFilter('ALL')}
                className={cn(
                  "py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer",
                  orderQueueFilter === 'ALL' ? "bg-white/15 text-white shadow-sm" : "text-white/40 hover:text-white"
                )}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setOrderQueueFilter('UNPLANNED')}
                className={cn(
                  "py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer",
                  orderQueueFilter === 'UNPLANNED' ? "bg-white/15 text-white shadow-sm" : "text-white/40 hover:text-white"
                )}
              >
                Unplanned
              </button>
              <button
                type="button"
                onClick={() => setOrderQueueFilter('ACTIVE')}
                className={cn(
                  "py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer",
                  orderQueueFilter === 'ACTIVE' ? "bg-white/15 text-white shadow-sm" : "text-white/40 hover:text-white"
                )}
              >
                Active
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
            {visibleOrders.length === 0 ? (
              <div className="text-center p-6 text-white/40 text-sm">
                <CheckCircle className="w-8 h-8 mx-auto mb-2 opacity-20" />
                No orders found in this filter.
              </div>
            ) : (
              visibleOrders.map(order => (
                <div
                  key={order.id}
                  onClick={() => handleSelectOrder(String(order.id))}
                  className={cn(
                    "p-3 rounded-xl border cursor-pointer transition-all",
                    String(selectedOrderId) === String(order.id)
                      ? "bg-emerald-500/10 border-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.1)]"
                      : "bg-zinc-900 border-white/10 hover:border-white/30"
                  )}
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className="font-mono font-bold text-sm">{order.orderNumber}</span>
                    <OrderStatusBadge status={order.status} />
                  </div>
                  <div className="text-sm font-medium mb-1 truncate">{order.customerName} - {order.styleNumber}</div>
                  <div className="text-xs text-white/60 flex items-center justify-between">
                    <span>Qty: {order.targetQuantity}</span>
                    <span className="text-emerald-400 font-medium">Priority: {order.priority}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Main Canvas: Planning Area */}
        <div className="flex-1 flex flex-col overflow-hidden relative">
          {selectedOrder ? (
            <>
              {/* Clean, Properly Aligned Planning Header */}
              <div className="px-4 sm:px-6 py-3.5 border-b border-border flex-shrink-0 bg-card/60">
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
                  {/* Left: Order Info & Title */}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-mono font-black text-lg sm:text-xl text-foreground tracking-tight whitespace-nowrap">
                        {selectedOrder.orderNumber}
                      </span>
                      <OrderStatusBadge status={selectedOrder.status} />
                      <span className="text-xs px-2.5 py-0.5 rounded-md bg-muted text-muted-foreground font-semibold whitespace-nowrap">
                        {isRunningOrPlanned ? 'Plan & Allocation Editor' : 'Smart Plan'}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground mt-1 flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-foreground/80">{selectedOrder.customerName}</span>
                      <span>•</span>
                      <span>Style: {selectedOrder.styleNumber}</span>
                      <span>•</span>
                      <span>Dept: {selectedOrder.department}</span>
                      {isRunningOrPlanned && (
                        <span className="text-emerald-500 font-semibold flex items-center gap-1">
                          ● Live plan active
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right: Shift Selector, Custom Shift & Main Action Button */}
                  <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap w-full lg:w-auto justify-end shrink-0">
                    {/* Shift Selector */}
                    <div className="h-9 flex items-center gap-1.5 bg-background border border-border px-3 rounded-lg text-xs shadow-xs">
                      <Clock className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span className="text-muted-foreground font-medium shrink-0">Shift:</span>
                      <select
                        value={selectedShiftId}
                        onChange={(e) => handleSelectShift(Number(e.target.value))}
                        className="bg-transparent text-foreground font-bold outline-none cursor-pointer text-xs"
                      >
                        {activeShifts.map((s) => (
                          <option key={s.id} value={Number(s.id)} className="bg-popover text-popover-foreground">
                            {s.shiftCode ? `${s.shiftCode} - ` : ''}{s.shiftName} ({s.startTime} - {s.endTime})
                          </option>
                        ))}
                        {activeShifts.length === 0 && (
                          <option value={1} className="bg-popover text-popover-foreground">General Shift</option>
                        )}
                      </select>
                    </div>

                    {/* Add Custom Shift Button */}
                    <button
                      type="button"
                      onClick={() => setIsCustomShiftModalOpen(true)}
                      className="h-9 px-3 rounded-lg text-xs font-semibold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 transition-all flex items-center gap-1.5 shrink-0 cursor-pointer shadow-xs hover:border-emerald-500/50 whitespace-nowrap"
                      title="Configure General Shift or Custom Shift timings"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Custom Shift</span>
                    </button>

                    {/* Main Action Call-To-Action Button */}
                    <button
                      onClick={handlePublish}
                      disabled={isPublishing}
                      className="h-9 px-4 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white flex items-center gap-2 shadow-sm transition-all cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      {isPublishing ? (
                        <Activity className="w-4 h-4 animate-spin" />
                      ) : isRunningOrPlanned ? (
                        <CheckSquare className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4" />
                      )}
                      <span>{isRunningOrPlanned ? 'Update Plan & Allocation' : 'Publish to IoT'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Second Row: Workflow Tabs on Left + Utility Buttons on Right */}
              <div className="px-4 sm:px-6 bg-card/40 border-b border-border flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                {/* Workflow Tabs */}
                <div className="flex items-center gap-1 pt-1">
                  <button
                    type="button"
                    onClick={() => setPlanningCategory('PRODUCTION')}
                    className={cn(
                      "h-10 px-4 rounded-t-lg text-xs sm:text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap",
                      planningCategory === 'PRODUCTION'
                        ? "border-emerald-500 text-emerald-500 bg-emerald-500/10 shadow-xs"
                        : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/50"
                    )}
                  >
                    <Users className="w-4 h-4 text-emerald-500" />
                    <span>1. Production Staff Allocation</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlanningCategory('QC')}
                    className={cn(
                      "h-10 px-4 rounded-t-lg text-xs sm:text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap",
                      planningCategory === 'QC'
                        ? "border-purple-500 text-purple-400 bg-purple-500/10 shadow-xs"
                        : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/50"
                    )}
                  >
                    <ShieldCheck className="w-4 h-4 text-purple-400" />
                    <span>2. QC Staff Allocation</span>
                  </button>
                </div>

                {/* Right Utilities: Reset, Auto-Plan, Print Plan */}
                <div className="flex items-center gap-2 py-1.5 flex-wrap justify-end">
                  {/* Copy helper if current shift is empty */}
                  {selectedOperations.length === 0 && activeShifts.filter((s: any) => Number(s.id) !== selectedShiftId).length > 0 && (
                    <div className="flex items-center gap-1.5 text-xs text-amber-500 shrink-0 mr-1">
                      <span className="text-[11px] font-medium hidden lg:inline">Empty shift:</span>
                      {activeShifts.filter((s: any) => Number(s.id) !== selectedShiftId).map((s: any) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => handleCopyOperationsFromShift(Number(s.id))}
                          className="h-8 px-2.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1"
                        >
                          Copy from {s.shiftName}
                        </button>
                      ))}
                    </div>
                  )}

                  <button
                    onClick={() => {
                      setAssignments({});
                      toast.info("Assignments reset.");
                    }}
                    className="h-8 px-3 rounded-lg text-xs font-semibold bg-muted/70 text-muted-foreground hover:text-foreground hover:bg-muted transition-all border border-border cursor-pointer shadow-xs flex items-center gap-1.5 whitespace-nowrap"
                    title="Reset all assignments for this order"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>

                  <button
                    onClick={handleAutoPlan}
                    className="h-8 px-3 rounded-lg text-xs font-semibold bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 hover:text-blue-300 transition-all border border-blue-500/30 cursor-pointer shadow-xs flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>Auto-Plan</span>
                  </button>

                  <button
                    onClick={() => setIsPrintModalOpen(true)}
                    className="h-8 px-3 rounded-lg text-xs font-semibold bg-purple-500/10 text-purple-400 hover:bg-purple-500/20 hover:text-purple-300 transition-all border border-purple-500/30 cursor-pointer shadow-xs flex items-center gap-1.5 whitespace-nowrap"
                    title="Print Production Plan with 14-Column QC Staff Allocation"
                  >
                    <Printer className="w-3.5 h-3.5 text-purple-400" />
                    <span>Print Plan</span>
                  </button>
                </div>
              </div>

              {planningCategory === 'QC' ? (
                <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                  <QCStaffAllocationSection
                    productionOrderId={Number(selectedOrder.id)}
                    orderNumber={selectedOrder.orderNumber}
                    isOrderRunning={selectedOrder.status === 'running'}
                    order={selectedOrder}
                    selectedShiftId={selectedShiftId}
                    assignments={assignments}
                    operations={operations}
                    onOpenPrint={() => setIsPrintModalOpen(true)}
                  />
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">

                  {/* Step 1: Operation Routing & Allocation */}
                  <section className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="bg-emerald-500/20 text-emerald-400 p-2 rounded-lg"><CheckSquare className="w-5 h-5" /></div>
                      <div>
                        <h2 className="text-lg font-bold">1. Define Operation Routing & Allocate</h2>
                        <p className="text-xs text-white/50">Select operations and allocate workers & machines immediately</p>
                      </div>
                    </div>

                    {/* Two-panel: pick operations on left, ordered steps on right */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {/* Left: available operations to add */}
                      <div>
                        <p className="text-xs text-white/40 uppercase tracking-wider mb-3">Available Operations</p>
                        <div className="space-y-2">
                          {operations.map(op => {
                            const isSelected = selectedOperations.includes(Number(op.id));
                            return (
                              <button
                                key={op.id}
                                onClick={() => handleToggleOperation(Number(op.id))}
                                className={cn(
                                  "w-full p-3 rounded-xl border cursor-pointer transition-all flex items-center gap-3 text-left",
                                  isSelected
                                    ? "bg-emerald-500/10 border-emerald-500/50 opacity-60 cursor-default"
                                    : "bg-zinc-950 border-white/5 hover:border-emerald-500/40 hover:bg-emerald-500/5"
                                )}
                                disabled={isSelected}
                              >
                                <div className={cn(
                                  "w-5 h-5 rounded-md flex items-center justify-center border shrink-0",
                                  isSelected ? "bg-emerald-500 border-emerald-500 text-white" : "border-white/20 bg-zinc-900"
                                )}>
                                  {isSelected && <CheckCircle className="w-3 h-3" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="text-sm font-medium truncate text-white/80">{(op as any).name}</div>
                                  <div className="text-[10px] text-white/40 font-mono">{op.operationCode} | SMV: {(op as any).smv}</div>
                                </div>
                              </button>
                            );
                          })}
                          {operations.length === 0 && (
                            <div className="text-center py-4 text-white/40 text-sm">No operations found in the system.</div>
                          )}
                        </div>
                      </div>

                      {/* Right: ordered step sequence */}
                      <div>
                        <p className="text-xs text-white/40 uppercase tracking-wider mb-3">Operation Routing Sequence</p>
                        {selectedOperations.length === 0 ? (
                          <div className="border-2 border-dashed border-white/10 rounded-xl p-6 text-center text-white/30 text-sm">
                            <ChevronRight className="w-8 h-8 mx-auto mb-2 opacity-20" />
                            Click operations on the left to add steps
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {selectedOperations.map((opId, stepIdx) => {
                              const op = operations.find(o => Number(o.id) === opId);
                              if (!op) return null;
                              const alloc = assignments[opId] || [];
                              return (
                                <div key={opId}>
                                  <div
                                    className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3 flex items-center gap-3"
                                  >
                                    {/* Step badge */}
                                    <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 font-bold text-xs flex items-center justify-center shrink-0">
                                      {stepIdx + 1}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <div className="text-sm font-medium text-emerald-300 truncate">{(op as any).name}</div>
                                      <div className="flex items-center gap-3 mt-0.5">
                                        <span className="text-[10px] text-white/40 font-mono">{op.operationCode} | SMV: {(op as any).smv}</span>
                                        <span className="text-[10px] text-emerald-400/70 flex items-center gap-1"><Users className="w-2.5 h-2.5" />{alloc.length} <Cpu className="w-2.5 h-2.5 ml-1" />{alloc.length}</span>
                                      </div>
                                    </div>
                                    {/* Reorder buttons */}
                                    <div className="flex flex-col gap-0.5">
                                      <button
                                        onClick={() => handleMoveStep(opId, 'up')}
                                        disabled={stepIdx === 0}
                                        className="p-0.5 rounded text-white/40 hover:text-white disabled:opacity-20 transition-colors"
                                        title="Move up"
                                      >
                                        <ChevronUp className="w-4 h-4" />
                                      </button>
                                      <button
                                        onClick={() => handleMoveStep(opId, 'down')}
                                        disabled={stepIdx === selectedOperations.length - 1}
                                        className="p-0.5 rounded text-white/40 hover:text-white disabled:opacity-20 transition-colors"
                                        title="Move down"
                                      >
                                        <ChevronDown className="w-4 h-4" />
                                      </button>
                                    </div>
                                    {/* Edit allocation */}
                                    <button
                                      onClick={(e) => { e.stopPropagation(); setActiveOperationId(opId); }}
                                      className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-1 rounded hover:bg-emerald-500/30 transition-colors"
                                    >
                                      Allocate
                                    </button>
                                    {/* Remove */}
                                    <button
                                      onClick={() => handleToggleOperation(opId)}
                                      className="text-xs text-red-400/70 hover:text-red-400 px-1 py-1 rounded transition-colors"
                                      title="Remove step"
                                    >
                                      ×
                                    </button>
                                  </div>

                                  {alloc.length > 0 && (
                                    <div className="mt-1.5 flex flex-wrap gap-1.5 pl-2">
                                      {alloc.map((slot, slotIdx) => {
                                        const taskMatch = (existingTasks as any[]).find(
                                          (t: any) =>
                                            Number(t.operationId) === Number(opId) &&
                                            Number(t.workerId) === Number(slot.workerId)
                                        );
                                        const liveWorkerMatch = allWorkersList.find(
                                          (w: any) => Number(w.dbId || w.rawId || w.id) === Number(slot.workerId)
                                        );
                                        const workerMatch =
                                          taskMatch?.worker ||
                                          liveWorkerMatch ||
                                          resources?.workers?.find((w: any) => Number(w.id) === Number(slot.workerId));
                                        const machineMatch =
                                          taskMatch?.machine ||
                                          resources?.machines?.find((m: any) => Number(m.id) === Number(slot.machineId));
                                        const rawAtt = String(
                                          liveWorkerMatch?.attendanceStatus || workerMatch?.attendanceStatus || 'PRESENT'
                                        ).toUpperCase();
                                        const isCheckedInToday =
                                          typeof taskMatch?.worker?.isCheckedInToday === 'boolean'
                                            ? taskMatch.worker.isCheckedInToday
                                            : typeof liveWorkerMatch?.isCheckedInToday === 'boolean'
                                            ? liveWorkerMatch.isCheckedInToday
                                            : true;
                                        const workerAttendance =
                                          rawAtt === 'ON_LEAVE'
                                            ? 'ON_LEAVE'
                                            : rawAtt === 'ABSENT' || (taskMatch && !isCheckedInToday) || !isCheckedInToday
                                            ? 'ABSENT'
                                            : 'PRESENT';
                                        const isOnLeaveOrAbsent =
                                          workerAttendance === 'ON_LEAVE' ||
                                          workerAttendance === 'ABSENT' ||
                                          workerMatch?.isEligibleProduction === false ||
                                          String(workerMatch?.status || 'ACTIVE').toUpperCase() === 'INACTIVE';
                                        const workerLabel = workerMatch
                                          ? `${workerMatch.firstName || ''} ${workerMatch.lastName || ''}`.trim() ||
                                            workerMatch.employeeCode
                                          : `Worker #${slot.workerId}`;
                                        const machineLabel = machineMatch?.machineCode || `M-${slot.machineId}`;

                                        return (
                                          <div
                                            key={`${opId}-${slot.workerId}-${slotIdx}`}
                                            className={cn(
                                              'inline-flex items-center gap-2 rounded-lg border px-2.5 py-1 text-[11px]',
                                              isOnLeaveOrAbsent
                                                ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
                                                : 'border-white/10 bg-zinc-900/80 text-zinc-200'
                                            )}
                                          >
                                            <span className="font-medium truncate max-w-[140px]">{workerLabel}</span>
                                            <span className="font-mono text-[10px] text-cyan-400">{machineLabel}</span>
                                            {isOnLeaveOrAbsent && (
                                              <span className="rounded bg-red-500/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-red-300 border border-red-500/30">
                                                {workerAttendance.replace('_', ' ')}
                                              </span>
                                            )}
                                            <button
                                              type="button"
                                                onClick={() =>
                                                  setSwapTarget({
                                                    opId,
                                                    opName: (op as any).name || (op as any).operationName || `Step ${stepIdx + 1}`,
                                                    machineId: slot.machineId,
                                                    machineCode: machineLabel,
                                                    worker: {
                                                      id: slot.workerId,
                                                      name: workerLabel,
                                                      employeeCode: workerMatch?.employeeCode,
                                                      attendanceStatus: workerAttendance,
                                                      isCheckedInToday,
                                                      isEligibleProduction: workerMatch?.isEligibleProduction,
                                                      status: workerMatch?.status,
                                                    },
                                                  })
                                                }
                                              className={cn(
                                                'inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold cursor-pointer transition-colors',
                                                isOnLeaveOrAbsent
                                                  ? 'bg-amber-500 text-black hover:bg-amber-400'
                                                  : 'bg-white/10 text-zinc-200 hover:bg-amber-500/20 hover:text-amber-300'
                                              )}
                                              title="Swap operator"
                                            >
                                              <RefreshCw className="w-2.5 h-2.5" />
                                              Swap
                                            </button>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}

                                  {/* Phase 3.4: Live Tracker */}
                                  {selectedOrder.status === 'running' && (
                                    <LiveOperationTracker operationId={opId} />
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>

                    {selectedOperations.length === 0 && operations.length > 0 && (
                      <div className="mt-4 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-sm flex items-center gap-2">
                        <ShieldAlert className="w-4 h-4" />
                        Please select at least one operation to define the routing plan.
                      </div>
                    )}
                  </section>

                  {/* Step 2: Segregation */}
                  <section className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="bg-blue-500/20 text-blue-400 p-2 rounded-lg"><Layers className="w-5 h-5" /></div>
                      <div>
                        <h2 className="text-lg font-bold">2. Bundle Segregation</h2>
                        <p className="text-xs text-white/50">Split {selectedOrder.targetQuantity} items into trackable bundles</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-6">
                      <div className="flex-1 max-w-sm">
                        <label className="text-sm text-white/70 block mb-2">Pieces per Bundle (Bundle Size)</label>
                        <input
                          type="number"
                          min="1"
                          max={selectedOrder.targetQuantity}
                          value={piecesPerBundle}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === "") {
                              setPiecesPerBundle("");
                              return;
                            }
                            const raw = parseInt(val);
                            if (!isNaN(raw)) {
                              setPiecesPerBundle(Math.max(1, Math.min(raw, selectedOrder.targetQuantity)));
                            }
                          }}
                          className="w-full bg-zinc-950 border border-white/10 rounded-lg px-4 py-2 text-white outline-none focus:border-blue-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        />
                      </div>
                      <div className="flex-1">
                        <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-xl flex items-center justify-between">
                          <div>
                            <div className="text-sm text-blue-400 font-medium mb-1">Generated Bundles</div>
                            <div className="text-2xl font-bold">{piecesPerBundle ? Math.ceil(selectedOrder.targetQuantity / (piecesPerBundle as number)) : 0}</div>
                          </div>
                          <ArrowRight className="w-6 h-6 text-blue-500/50" />
                          <div>
                            <div className="text-sm text-blue-400 font-medium mb-1">Items per Bundle</div>
                            <div className="text-2xl font-bold">{piecesPerBundle || "-"}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Planning History */}
                  <section className="bg-zinc-900 border border-white/10 rounded-2xl p-6">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="bg-purple-500/20 text-purple-400 p-2 rounded-lg"><Clock className="w-5 h-5" /></div>
                      <div>
                        <h2 className="text-lg font-bold">Shop Floor Tracking Logs</h2>
                        <p className="text-xs text-white/50">Live terminal scans and activity for {selectedOrder.orderNumber}</p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {historyData.filter((h: any) => h.bundle?.productionOrderId === Number(selectedOrder.id)).length > 0 ? (
                        historyData
                          .filter((h: any) => h.bundle?.productionOrderId === Number(selectedOrder.id))
                          .slice(0, 5)
                          .map((log: any) => (
                            <div key={log.id} className="p-4 bg-zinc-950 border border-white/5 rounded-xl flex flex-col gap-2">
                              <div className="flex justify-between items-start">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded font-mono">
                                    Tag: {log.tag?.tagCode || 'N/A'}
                                  </span>
                                  <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded">
                                    Bundle: {log.bundle?.bundleNumber}
                                  </span>
                                </div>
                                <span className="text-[10px] text-white/40">{new Date(log.createdAt).toLocaleString()}</span>
                              </div>

                              <div className="flex items-center gap-2 text-sm mt-1">
                                <span className="text-white/60">Operation:</span>
                                <span className="text-white font-medium">{log.operation?.name || log.operation?.operationName || 'Unknown'}</span>
                              </div>

                              <div className="flex items-center gap-4 text-sm mt-1 bg-white/5 p-2 rounded-lg">
                                <div className="flex items-center gap-2">
                                  <Users className="w-4 h-4 text-emerald-500" />
                                  <span className="text-white/80">{log.operator ? `${log.operator.firstName} ${log.operator.lastName}` : 'System Assigned'}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Cpu className="w-4 h-4 text-blue-500" />
                                  <span className="text-white/80">Assigned Machine</span>
                                </div>
                              </div>
                            </div>
                          ))
                      ) : (
                        <div className="text-center py-12 border border-white/5 border-dashed rounded-xl flex flex-col items-center gap-3 bg-zinc-950">
                          <Clock className="w-8 h-8 text-white/10" />
                          <p className="text-sm text-white/40 max-w-sm">No activity logged yet. Tracking logs will appear here once workers scan bundles on the shop floor.</p>
                        </div>
                      )}
                    </div>
                  </section>

                </div>
              )}
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
              <div className="w-24 h-24 rounded-full bg-white/5 flex items-center justify-center mb-6">
                <Package className="w-12 h-12 text-white/20" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">Select an Order</h2>
              <p className="text-white/40 max-w-md">
                Choose a production order from the queue to start smart capacity planning.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Production Plan & QC Allocation Print Modal */}
      {selectedOrder && (
        <ProductionPlanPrintModal
          isOpen={isPrintModalOpen}
          onClose={() => setIsPrintModalOpen(false)}
          order={selectedOrder}
          assignments={assignments}
          operations={operations}
          selectedShiftId={selectedShiftId}
        />
      )}

      {/* Quick General & Custom Shift Creator Modal */}
      <CustomShiftModal
        isOpen={isCustomShiftModalOpen}
        onClose={() => setIsCustomShiftModalOpen(false)}
        existingShifts={shifts}
        onShiftCreatedAndSelected={(newShiftId) => handleSelectShift(newShiftId)}
      />

      {/* Swap Operator Modal (Live & Draft Plans) */}
      <SwapOperatorModal
        isOpen={!!swapTarget}
        onClose={() => setSwapTarget(null)}
        currentWorker={swapTarget?.worker || null}
        operationId={swapTarget?.opId}
        operationName={swapTarget?.opName}
        machineId={swapTarget?.machineId}
        machineCode={swapTarget?.machineCode}
        availableOperators={
          (() => {
            const assignedOpByWorkerId = new Map<number, string>();
            Object.entries(assignments || {}).forEach(([opIdKey, slots]) => {
              const opIdNum = Number(opIdKey);
              if (selectedOperations.length > 0 && !selectedOperations.includes(opIdNum)) return;
              const opObj = operations.find((o) => Number(o.id) === opIdNum);
              const opTitle = (opObj as any)?.name || (opObj as any)?.operationName || `Op #${opIdNum}`;
              (slots || []).forEach((s) => {
                if (s.workerId) {
                  assignedOpByWorkerId.set(Number(s.workerId), opTitle);
                }
              });
            });

            const liveById = new Map<number, any>();
            allWorkersList.forEach((w: any) => {
              const id = Number(w.dbId || w.rawId || w.id);
              if (id) liveById.set(id, w);
            });
            const mergedMap = new Map<number, any>();
            (resources?.workers || []).forEach((w: any) => {
              const id = Number(w.id);
              const live = liveById.get(id);
              const rawAtt = String(live?.attendanceStatus || w.attendanceStatus || 'PRESENT').toUpperCase();
              const checkedIn = live ? Boolean(live.isCheckedInToday) : Boolean(w.isCheckedInToday);
              const busyLabel =
                assignedOpByWorkerId.get(id) ||
                live?.currentAssignment?.operation ||
                (Array.isArray(w.assignments) && w.assignments.length > 0 ? 'Active assignment' : undefined);
              mergedMap.set(id, {
                ...w,
                name: w.name || `${w.firstName || ''} ${w.lastName || ''}`.trim() || w.employeeCode,
                status: String(w.status || 'ACTIVE').toUpperCase(),
                isCheckedInToday: checkedIn,
                isAlreadyAssigned: Boolean(busyLabel),
                assignedOperationLabel: busyLabel,
                isEligibleProduction: w.isEligibleProduction !== false && live?.isEligibleProduction !== false,
                attendanceStatus: rawAtt === 'ON_LEAVE' ? 'ON_LEAVE' : !checkedIn ? 'ABSENT' : rawAtt,
              });
            });
            allWorkersList.forEach((w: any) => {
              const id = Number(w.dbId || w.rawId || w.id);
              if (!id || mergedMap.has(id)) return;
              const rawAtt = String(w.attendanceStatus || 'PRESENT').toUpperCase();
              const checkedIn = Boolean(w.isCheckedInToday);
              const busyLabel = assignedOpByWorkerId.get(id) || w.currentAssignment?.operation;
              mergedMap.set(id, {
                ...w,
                id,
                name: `${w.firstName || ''} ${w.lastName || ''}`.trim() || w.employeeCode,
                status: String(w.status || 'ACTIVE').toUpperCase(),
                isCheckedInToday: checkedIn,
                isAlreadyAssigned: Boolean(busyLabel),
                assignedOperationLabel: busyLabel,
                isEligibleProduction: w.isEligibleProduction !== false,
                attendanceStatus: rawAtt === 'ON_LEAVE' ? 'ON_LEAVE' : !checkedIn ? 'ABSENT' : rawAtt,
              });
            });
            return Array.from(mergedMap.values());
          })()
        }
        isLoading={isSwappingOperator}
        onConfirmSwap={async ({ operationId, machineId, currentWorkerId, replacementWorkerId, reason }) => {
          if (!swapTarget || !selectedOrderId) return;
          const targetOpId = operationId || swapTarget.opId;
          const targetMachineId = machineId ?? swapTarget.machineId;
          const hasPersistedTask = (existingTasks as any[]).some(
            (t: any) =>
              Number(t.operationId) === Number(targetOpId) &&
              Number(t.workerId) === Number(currentWorkerId) &&
              (!targetMachineId || Number(t.machineId) === Number(targetMachineId))
          );
          setIsSwappingOperator(true);
          try {
            if (hasPersistedTask) {
              await iotDemoApiService.swapOperator({
                productionOrderId: Number(selectedOrderId),
                operationId: targetOpId,
                machineId: targetMachineId,
                currentWorkerId,
                replacementWorkerId,
                reason,
              });
            }
            let replacedOneSlot = false;
            setAssignments((prev) => {
              const currentSlots = prev[targetOpId] || [];
              return {
                ...prev,
                [targetOpId]: currentSlots.map((slot) => {
                  const matchesWorker = Number(slot.workerId) === Number(currentWorkerId);
                  const matchesMachine = !targetMachineId || Number(slot.machineId) === Number(targetMachineId);
                  if (!replacedOneSlot && matchesWorker && matchesMachine) {
                    replacedOneSlot = true;
                    return { ...slot, workerId: replacementWorkerId };
                  }
                  return slot;
                }),
              };
            });
            toast.success('Operator swapped successfully');
            setSwapTarget(null);
            await Promise.all([
              queryClient.invalidateQueries({ queryKey: ['planning'] }),
              queryClient.invalidateQueries({ queryKey: ['iot-demo-context'] }),
              queryClient.invalidateQueries({ queryKey: ['workers'] }),
            ]);
          } catch (err: any) {
            toast.error(err?.response?.data?.error || err?.message || 'Failed to swap operator');
          } finally {
            setIsSwappingOperator(false);
          }
        }}
      />
    </div>
  );
}
