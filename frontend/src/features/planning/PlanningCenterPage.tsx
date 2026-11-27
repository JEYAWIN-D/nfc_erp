import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Activity, Play, ArrowRight, Package, Layers, CheckCircle, Wand2, Users, Cpu, ShieldAlert, CheckSquare, Clock, ChevronUp, ChevronDown, ChevronRight, RotateCcw, ShieldCheck, Printer } from "lucide-react";
import { useProductionOrders } from "../production-order/hooks/useProductionOrderData";
import { useLivePlanningResources } from "./hooks/useLivePlanningResources";
import { useOperations } from "../operation/hooks/useOperations";
import { useOperationBundles } from "./hooks/useOperationBundles";
import { usePlanningMutations } from "./hooks/usePlanningMutations";
import { usePlanningDashboard, usePlanningHistory } from "./hooks/usePlanning";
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
  const activeShifts = useMemo(() => shifts.filter((s: any) => s.status === 'active' || s.status === 'ACTIVE'), [shifts]);

  const [selectedShiftId, setSelectedShiftId] = useState<number>(1);

  useEffect(() => {
    if (activeShifts.length > 0 && !activeShifts.some((s: any) => Number(s.id) === selectedShiftId)) {
      setSelectedShiftId(Number(activeShifts[0].id));
    }
  }, [activeShifts, selectedShiftId]);

  const { orders, isLoading: loadingOrders } = useProductionOrders();
  const { data: resources, isLoading: loadingResources } = useLivePlanningResources(selectedShiftId);
  const { data: operations = [], isLoading: loadingOps } = useOperations({ status: 'ACTIVE' });
  const { publishPlan } = usePlanningMutations();
  const { data: metrics, isLoading: loadingMetrics } = usePlanningDashboard();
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
    } catch {}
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
    } catch {}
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
    } catch {}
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
    return (orders || []).filter(o => o.status === "planned" || (o.status as string) === 'PLANNED' || (o.status as string) === 'DRAFT' || (o.status as string) === 'draft');
  }, [orders]);

  const activeOrders = useMemo(() => {
    return (orders || []).filter(o => o.status === "running" || o.status === "ready_for_production" || o.status === "in_progress" || o.status === "qc");
  }, [orders]);

  const visibleOrders = useMemo(() => {
    if (orderQueueFilter === 'UNPLANNED') return pendingOrders;
    if (orderQueueFilter === 'ACTIVE') return activeOrders;
    return (orders || []).filter(o => o.status !== 'completed' && o.status !== 'closed');
  }, [orders, pendingOrders, activeOrders, orderQueueFilter]);

  const selectedOrder = useMemo(() => {
    if (!selectedOrderId) return undefined;
    return (orders || []).find(o => String(o.id) === String(selectedOrderId));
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
    staleTime: 5000,
  });

  // Auto-populate active plan from existing DB tasks for the selected shift if no local draft exists
  useEffect(() => {
    if (!selectedOrderId || !existingTasks) return;

    const draftKey = `${selectedOrderId}_s${selectedShiftId}`;
    const activeDraft = drafts[draftKey];
    if (activeDraft && activeDraft.selectedOperations && activeDraft.selectedOperations.length > 0) {
      setSelectedOperations(activeDraft.selectedOperations);
      setAssignments(activeDraft.assignments || {});
      setPiecesPerBundle(activeDraft.piecesPerBundle || 12);
      return;
    }

    // STRICT FILTER BY selectedShiftId: only load tasks planned for THIS shift!
    const shiftTasks = existingTasks.filter((task: any) => Number(task.shiftId) === Number(selectedShiftId));

    if (shiftTasks.length > 0) {
      const sortedTasks = [...shiftTasks].sort((a: any, b: any) => (a.sequenceOrder ?? 0) - (b.sequenceOrder ?? 0));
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

      setSelectedOperations(opIds);
      setAssignments(newAssignments);
    } else {
      // Clean slate for this shift if no tasks exist
      setSelectedOperations([]);
      setAssignments({});
    }
  }, [selectedOrderId, selectedShiftId, existingTasks, drafts]);

  // Handle switching shifts: persist current shift draft and switch to new shift draft/tasks
  const handleSelectShift = (newShiftId: number) => {
    if (selectedOrderId) {
      const currentKey = `${selectedOrderId}_s${selectedShiftId}`;
      const updatedDrafts = {
        ...drafts,
        [currentKey]: {
          selectedOperations,
          assignments,
          piecesPerBundle: Number(piecesPerBundle) || 12
        }
      };
      setDrafts(updatedDrafts);
      try {
        localStorage.setItem('planning_drafts', JSON.stringify(updatedDrafts));
      } catch {}
    }

    setSelectedShiftId(newShiftId);

    // Load next shift draft or tasks
    const nextKey = `${selectedOrderId}_s${newShiftId}`;
    const nextDraft = drafts[nextKey];

    if (nextDraft && nextDraft.selectedOperations && nextDraft.selectedOperations.length > 0) {
      setSelectedOperations(nextDraft.selectedOperations);
      setAssignments(nextDraft.assignments || {});
      setPiecesPerBundle(nextDraft.piecesPerBundle || 12);
    } else {
      const shiftTasks = (existingTasks || []).filter((task: any) => Number(task.shiftId) === Number(newShiftId));
      if (shiftTasks.length > 0) {
        const sortedTasks = [...shiftTasks].sort((a: any, b: any) => (a.sequenceOrder ?? 0) - (b.sequenceOrder ?? 0));
        const opIds: number[] = [];
        const newAlloc: Record<number, any[]> = {};
        sortedTasks.forEach((task: any) => {
          if (task.operationId && !opIds.includes(task.operationId)) opIds.push(task.operationId);
          if (task.operationId) {
            if (!newAlloc[task.operationId]) newAlloc[task.operationId] = [];
            if (task.machineId && task.workerId) {
              const already = newAlloc[task.operationId].some(
                a => a.machineId === task.machineId && a.workerId === task.workerId
              );
              if (!already) {
                newAlloc[task.operationId].push({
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
        setSelectedOperations(opIds);
        setAssignments(newAlloc);
      } else {
        setSelectedOperations([]);
        setAssignments({});
      }
    }
    setActiveOperationId(null);
    setExpandedOperationId(null);
  };

  const handleCopyOperationsFromShift = (sourceShiftId: number) => {
    const sourceKey = `${selectedOrderId}_s${sourceShiftId}`;
    const sourceDraft = drafts[sourceKey];
    let sourceOpIds: number[] = [];
    if (sourceDraft && sourceDraft.selectedOperations.length > 0) {
      sourceOpIds = [...sourceDraft.selectedOperations];
    } else {
      const sourceTasks = (existingTasks || []).filter((t: any) => Number(t.shiftId) === Number(sourceShiftId));
      sourceOpIds = [...new Set(sourceTasks.map((t: any) => Number(t.operationId)).filter(Boolean))] as number[];
    }

    if (sourceOpIds.length === 0) {
      toast.error("Source shift has no operations to copy.");
      return;
    }

    setSelectedOperations(sourceOpIds);
    setAssignments({}); // reset assignments for this shift so user allocates workers/machines for this shift
    const sourceShiftName = (activeShifts || []).find((s: any) => Number(s.id) === sourceShiftId)?.shiftName || `Shift ${sourceShiftId}`;
    toast.success(`Copied ${sourceOpIds.length} operations from ${sourceShiftName}. Allocate workers & machines for this shift.`);
  };

  // Auto-select initial order if none selected
  useEffect(() => {
    if (!loadingOrders && (orders || []).length > 0) {
      const exists = (orders || []).some(o => String(o.id) === String(selectedOrderId));
      if (!exists && !searchParams.get('orderId')) {
        const first = (orders || []).find(o => o.status === 'draft' || o.status === 'planned') || (orders || [])[0];
        if (first) {
          handleSelectOrder(String(first.id));
        }
      }
    }
  }, [orders, loadingOrders, selectedOrderId, searchParams]);

  const handleSelectOrder = (id: string) => {
    if (selectedOrderId) {
      const currentKey = `${selectedOrderId}_s${selectedShiftId}`;
      const updatedDrafts = {
        ...drafts,
        [currentKey]: {
          selectedOperations,
          assignments: assignments as any,
          piecesPerBundle: Number(piecesPerBundle) || 12
        } as any
      };
      setDrafts(updatedDrafts);
      try {
        localStorage.setItem('planning_drafts', JSON.stringify(updatedDrafts));
      } catch {}
    }

    const nextKey = `${id}_s${selectedShiftId}`;
    const nextDraft = drafts[nextKey];
    
    setSelectedOrderId(id);
    localStorage.setItem('planning_selected_order', JSON.stringify(id));

    if (nextDraft && nextDraft.selectedOperations && nextDraft.selectedOperations.length > 0) {
      setAssignments(nextDraft?.assignments || {});
      setPiecesPerBundle(nextDraft?.piecesPerBundle || 12);
      setSelectedOperations(nextDraft?.selectedOperations || []);
    } else {
      // Check existingTasks for this order and shift
      const shiftTasks = (existingTasks || []).filter((task: any) => Number(task.productionOrderId) === Number(id) && Number(task.shiftId) === Number(selectedShiftId));
      if (shiftTasks.length > 0) {
        const sortedTasks = [...shiftTasks].sort((a: any, b: any) => (a.sequenceOrder ?? 0) - (b.sequenceOrder ?? 0));
        const opIds: number[] = [];
        const newAlloc: Record<number, any[]> = {};
        sortedTasks.forEach((task: any) => {
          if (task.operationId && !opIds.includes(task.operationId)) opIds.push(task.operationId);
          if (task.operationId) {
            if (!newAlloc[task.operationId]) newAlloc[task.operationId] = [];
            if (task.machineId && task.workerId) {
              newAlloc[task.operationId].push({
                machineId: task.machineId,
                workerId: task.workerId,
                roomId: task.machine?.roomId,
                rowIndex: task.machine?.rowIndex,
                positionIndex: task.machine?.positionIndex,
              });
            }
          }
        });
        setSelectedOperations(opIds);
        setAssignments(newAlloc);
      } else {
        setSelectedOperations([]);
        setAssignments({});
      }
    }
    setActiveOperationId(null);
    setExpandedOperationId(null);
  };

  const handleToggleOperation = (opId: number) => {
    setSelectedOperations(prev => {
      if (prev.includes(opId)) {
        // Purge unselected operation assignments so they don't linger in draft
        setAssignments(curr => {
          const updated = { ...curr };
          delete updated[opId];
          return updated;
        });
        return prev.filter(id => id !== opId);
      } else {
        return [...prev, opId];
      }
    });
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
    
    // Sort workers by grade priority (highest first) and try to stick to primary department
    const sortedWorkers = [...resources.workers].sort((a, b) => (b.grade?.priority || 0) - (a.grade?.priority || 0));
    const availableWorkers = sortedWorkers.filter(w => (w.assignments?.length || 0) === 0);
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

      for(let i=0; i<requiredWorkers; i++) {
        // We find the next available qualified worker
        const nextWorker = (qualifiedWorkers || []).find(w => !usedWorkerIds.has(w.id));
        let wId = null;
        if(nextWorker) {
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
      // STRICT FILTER: Only include assignments for operations currently active in selectedOperations
      if (!selectedOperations.includes(opId)) return;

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
      cleanAssignments = dedupedByOp;
    }

    // 2. Cross-operation Shift Conflict Auto-healing:
    // A machine or worker cannot be active in two different operations in the same shift.
    // If a duplicate machine is detected across operations, automatically re-assign an available spare machine from the factory.
    const machineShiftMap = new Map<number, { opName: string, opId: number }>();
    const workerShiftMap = new Map<number, { opName: string, opId: number }>();
    const usedMachines = new Set<number>();
    const usedWorkers = new Set<number>();
    const healedAssignments: any[] = [];

    const availableSpareMachines = (resources?.machines || []).filter((m: any) => 
      !cleanAssignments.some(ca => Number(ca.machineId) === Number(m.id))
    );
    let spareMachineIdx = 0;
    let autoResolvedConflicts = 0;

    for (const a of cleanAssignments) {
      let finalMachineId = Number(a.machineId);
      let finalWorkerId = Number(a.workerId);
      const opObj = (operations || []).find(o => Number(o.id) === Number(a.operationId));
      const op = (opObj as any)?.name || (opObj as any)?.operationName || `Operation #${a.operationId}`;

      // Machine conflict check
      if (finalMachineId) {
        if (usedMachines.has(finalMachineId)) {
          // Machine already allocated to another operation in this shift: find a spare available machine
          let replaced = false;
          while (spareMachineIdx < availableSpareMachines.length) {
            const candidate = availableSpareMachines[spareMachineIdx++];
            if (candidate && !usedMachines.has(Number(candidate.id))) {
              finalMachineId = Number(candidate.id);
              replaced = true;
              autoResolvedConflicts++;
              break;
            }
          }
          if (!replaced) {
            // No spare machine available, skip duplicate to keep production shift valid
            autoResolvedConflicts++;
            continue;
          }
        }
        usedMachines.add(finalMachineId);
        machineShiftMap.set(finalMachineId, { opName: op, opId: Number(a.operationId) });
      }

      // Worker conflict check
      if (finalWorkerId) {
        if (usedWorkers.has(finalWorkerId)) {
          // Worker already allocated to another operation in this shift: skip duplicate to prevent operator double-booking
          autoResolvedConflicts++;
          continue;
        }
        usedWorkers.add(finalWorkerId);
        workerShiftMap.set(finalWorkerId, { opName: op, opId: Number(a.operationId) });
      }

      healedAssignments.push({
        ...a,
        machineId: finalMachineId,
        workerId: finalWorkerId
      });
    }

    if (autoResolvedConflicts > 0) {
      toast.info(`Auto-healed ${autoResolvedConflicts} conflicting allocation(s) to guarantee zero shift duplication.`);
      cleanAssignments = healedAssignments;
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

  const isLoading = loadingOrders || loadingResources || loadingOps || loadingMetrics || loadingHistory;
  const isPublishing = publishPlan.isPending;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full w-full bg-zinc-950">
        <Activity className="w-8 h-8 text-emerald-500 animate-spin" />
      </div>
    );
  }

  const activeOp = activeOperationId ? (operations || []).find(o => Number(o.id) === activeOperationId) : null;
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
    <div className="flex flex-col h-full bg-zinc-950 text-zinc-100 overflow-hidden relative">
      
      {/* Dashboard Section */}
      {metrics && (
        <div className="flex-shrink-0 px-4 sm:px-6 py-3.5 border-b border-white/10 bg-zinc-950/80">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {/* Orders */}
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0 }} className="group bg-zinc-900/80 border border-white/10 hover:border-white/20 rounded-2xl p-4 flex flex-col justify-between shadow-sm transition-all duration-200 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-blue-500/30 group-hover:bg-blue-500/60 transition-colors" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Orders</span>
                <span className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20"><Package className="w-3.5 h-3.5" /></span>
              </div>
              <div className="flex items-baseline space-x-2 mb-1">
                <span className="text-2xl sm:text-3xl font-mono font-bold text-white tracking-tight">{metrics.orders.active}</span>
                <span className="text-[10px] font-bold text-emerald-400 uppercase bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Active
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-zinc-400 pt-2 border-t border-white/5 mt-1 font-mono">
                <span>Total: <strong className="text-zinc-200">{metrics.orders.total}</strong></span>
                <span className="text-emerald-400 font-semibold">Done: {metrics.orders.completed}</span>
              </div>
            </motion.div>

            {/* Bundles */}
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="group bg-zinc-900/80 border border-white/10 hover:border-white/20 rounded-2xl p-4 flex flex-col justify-between shadow-sm transition-all duration-200 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-purple-500/30 group-hover:bg-purple-500/60 transition-colors" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Bundles</span>
                <span className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20"><Layers className="w-3.5 h-3.5" /></span>
              </div>
              <div className="flex items-baseline space-x-2 mb-1">
                <span className="text-2xl sm:text-3xl font-mono font-bold text-white tracking-tight">{metrics.bundles.active}</span>
                <span className="text-[10px] font-bold text-purple-400 uppercase bg-purple-500/10 border border-purple-500/25 px-2 py-0.5 rounded-full">Running</span>
              </div>
              <div className="flex items-center justify-between text-xs text-zinc-400 pt-2 border-t border-white/5 mt-1 font-mono">
                <span className="text-amber-400 flex items-center gap-1"><Clock className="w-3 h-3" /> Waiting: {metrics.bundles.waiting}</span>
              </div>
            </motion.div>

            {/* Workers */}
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="group bg-zinc-900/80 border border-white/10 hover:border-white/20 rounded-2xl p-4 flex flex-col justify-between shadow-sm transition-all duration-200 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-emerald-500/30 group-hover:bg-emerald-500/60 transition-colors" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Workers</span>
                <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"><Users className="w-3.5 h-3.5" /></span>
              </div>
              <div className="flex items-baseline space-x-2 mb-1">
                <span className="text-2xl sm:text-3xl font-mono font-bold text-white tracking-tight">{metrics.workers.available}</span>
                <span className="text-[10px] font-bold text-emerald-400 uppercase bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded-full">Available</span>
              </div>
              <div className="flex items-center justify-between text-xs text-zinc-400 pt-2 border-t border-white/5 mt-1 font-mono">
                <span>Total: <strong className="text-zinc-200">{metrics.workers.total}</strong></span>
                <span className="text-amber-400 font-semibold">Busy: {metrics.workers.busy}</span>
              </div>
            </motion.div>

            {/* Machines */}
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="group bg-zinc-900/80 border border-white/10 hover:border-white/20 rounded-2xl p-4 flex flex-col justify-between shadow-sm transition-all duration-200 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-rose-500/30 group-hover:bg-rose-500/60 transition-colors" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Machines</span>
                <span className="p-2 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20"><Cpu className="w-3.5 h-3.5" /></span>
              </div>
              <div className="flex items-baseline space-x-2 mb-1">
                <span className="text-2xl sm:text-3xl font-mono font-bold text-white tracking-tight">{metrics.machines.available}</span>
                <span className="text-[10px] font-bold text-blue-400 uppercase bg-blue-500/10 border border-blue-500/25 px-2 py-0.5 rounded-full">Available</span>
              </div>
              <div className="flex items-center justify-between text-xs text-zinc-400 pt-2 border-t border-white/5 mt-1 font-mono">
                <span>Total: <strong className="text-zinc-200">{metrics.machines.total}</strong></span>
                <span className="text-amber-400 font-semibold">Busy: {metrics.machines.busy}</span>
              </div>
            </motion.div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
      
      {/* Bundle Tags Modal */}
      <BundleTagsModal 
        isOpen={generatedBundles !== null}
        onClose={() => setGeneratedBundles(null)}
        orderNumber={publishedOrderNumber}
        bundles={generatedBundles || []}
      />

      {activeOperationId !== null && (
        <AllocationWizardModal 
          isOpen={activeOperationId !== null}
          onClose={() => setActiveOperationId(null)}
          operationName={(activeOp as any)?.name || ""}
          availableWorkers={filteredWorkers}
          availableMachines={filteredMachines}
          initialAllocations={activeOperationId ? (assignments[activeOperationId] || []) : []}
          allAssignments={assignments}
          activeOperationId={activeOperationId}
          selectedOperations={selectedOperations}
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
      )}

      {/* Left Sidebar: PO Queue */}
      <div className="w-full md:w-80 border-b md:border-b-0 md:border-r border-white/10 bg-zinc-950/80 flex flex-col overflow-hidden flex-shrink-0 md:h-full h-[250px]">
        <div className="p-3.5 border-b border-white/10 flex-shrink-0 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-300">Orders Queue</h2>
            <span className="text-[10px] font-mono font-semibold bg-white/5 border border-white/10 text-zinc-400 px-2.5 py-0.5 rounded-full">
              {visibleOrders.length}
            </span>
          </div>
          {/* Quick Filter: All vs Unplanned vs Active */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-zinc-900 rounded-xl border border-white/10 text-xs">
            <button
              type="button"
              onClick={() => setOrderQueueFilter('ALL')}
              className={cn(
                "py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer",
                orderQueueFilter === 'ALL' ? "bg-white/15 text-white shadow-xs" : "text-zinc-400 hover:text-white"
              )}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setOrderQueueFilter('UNPLANNED')}
              className={cn(
                "py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer",
                orderQueueFilter === 'UNPLANNED' ? "bg-white/15 text-white shadow-xs" : "text-zinc-400 hover:text-white"
              )}
            >
              Unplanned
            </button>
            <button
              type="button"
              onClick={() => setOrderQueueFilter('ACTIVE')}
              className={cn(
                "py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer",
                orderQueueFilter === 'ACTIVE' ? "bg-white/15 text-white shadow-xs" : "text-zinc-400 hover:text-white"
              )}
            >
              Active
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5 custom-scrollbar">
          {visibleOrders.length === 0 ? (
            <div className="text-center p-6 text-zinc-500 text-xs">
              <CheckCircle className="w-8 h-8 mx-auto mb-2 opacity-20" />
              No orders found in this filter.
            </div>
          ) : (
            visibleOrders.map(order => (
              <div 
                key={order.id}
                onClick={() => handleSelectOrder(String(order.id))}
                className={cn(
                  "p-3.5 rounded-xl border cursor-pointer transition-all duration-150",
                  String(selectedOrderId) === String(order.id) 
                    ? "bg-blue-500/10 border-blue-500/40 shadow-sm shadow-blue-950/30" 
                    : "bg-zinc-900/70 border-white/10 hover:border-white/20 hover:bg-zinc-900"
                )}
              >
                <div className="flex justify-between items-start mb-1.5">
                  <span className="font-mono font-bold text-xs text-white">{order.orderNumber}</span>
                  <OrderStatusBadge status={order.status} />
                </div>
                <div className="text-xs font-semibold text-zinc-200 mb-1 truncate">{order.customerName} - {order.styleNumber}</div>
                <div className="text-[11px] text-zinc-400 font-mono flex items-center justify-between">
                  <span>Qty: {order.targetQuantity} pcs</span>
                  <span className="text-zinc-300 font-sans capitalize">{order.priority || 'Medium'}</span>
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
            {/* Order Header & Action Bar */}
            <div className="border-b border-white/10 bg-zinc-900/90 flex-shrink-0 backdrop-blur-md">
              {/* Row 1: Order Identity Banner */}
              <div className="px-5 py-3.5 border-b border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap min-w-0">
                  <span className="font-mono font-bold text-xs bg-blue-500/15 text-blue-400 px-3 py-1 rounded-xl border border-blue-500/30 whitespace-nowrap shadow-xs">
                    {selectedOrder.orderNumber}
                  </span>
                  <h1 className="text-base sm:text-lg font-bold text-white whitespace-nowrap">
                    {isRunningOrPlanned ? 'Plan & Allocation Editor' : 'Smart Production Plan'}
                  </h1>
                  <OrderStatusBadge status={selectedOrder.status} />
                  <div className="flex items-center gap-2 text-xs text-zinc-400 flex-wrap">
                    <span className="text-zinc-600 hidden sm:inline">&bull;</span>
                    <span className="font-semibold text-zinc-200">{selectedOrder.customerName}</span>
                    <span className="text-zinc-600">&bull;</span>
                    <span className="text-zinc-300">Style: {selectedOrder.styleNumber}</span>
                    <span className="text-zinc-600">&bull;</span>
                    <span className="bg-zinc-800/80 border border-white/10 px-2 py-0.5 rounded-md text-zinc-300 text-[11px]">
                      Dept: {selectedOrder.department}
                    </span>
                    {isRunningOrPlanned && (
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-400 font-semibold bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-0.5 rounded-full ml-1 whitespace-nowrap">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        Live Plan Active
                      </span>
                    )}
                  </div>
                </div>

                {/* Quick Target & Priority Indicator */}
                <div className="flex items-center gap-2 text-xs text-zinc-400 shrink-0 self-start lg:self-auto">
                  <div className="bg-zinc-800/80 border border-white/10 px-3 py-1.5 rounded-xl flex items-center gap-1.5 shadow-xs">
                    <span className="text-zinc-400 text-[11px]">Target:</span>
                    <span className="font-mono font-bold text-white text-xs">{(selectedOrder.targetQuantity || 0).toLocaleString()} Pcs</span>
                  </div>
                  <div className="bg-zinc-800/80 border border-white/10 px-3 py-1.5 rounded-xl flex items-center gap-1.5 shadow-xs">
                    <span className="text-zinc-400 text-[11px]">Priority:</span>
                    <span className={cn(
                      "font-semibold uppercase tracking-wider text-[11px]",
                      selectedOrder.priority === 'high' || selectedOrder.priority === 'urgent' ? 'text-rose-400' :
                      selectedOrder.priority === 'medium' ? 'text-blue-400' : 'text-zinc-300'
                    )}>
                      {selectedOrder.priority || 'Normal'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Row 2: Shift Control Bar & Action Buttons Toolbar */}
              <div className="px-5 py-2.5 bg-zinc-950/70 flex flex-col md:flex-row md:items-center justify-between gap-3 overflow-x-auto custom-scrollbar">
                {/* Shift Selector Tabs */}
                <div className="flex items-center gap-2 overflow-x-auto custom-scrollbar py-0.5 min-w-0">
                  <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5 shrink-0 mr-1">
                    <Clock className="w-3.5 h-3.5 text-emerald-400" /> Shifts:
                  </span>
                  {activeShifts.map((s: any) => {
                    const isSelected = Number(s.id) === Number(selectedShiftId);
                    const shiftTaskCount = (existingTasks || []).filter((t: any) => Number(t.shiftId) === Number(s.id)).length;
                    const shiftDraft = drafts[`${selectedOrderId}_s${s.id}`];
                    const opCount = isSelected 
                      ? selectedOperations.length 
                      : (shiftDraft?.selectedOperations?.length ?? shiftTaskCount);

                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleSelectShift(Number(s.id))}
                        className={cn(
                          "px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 shrink-0 border cursor-pointer whitespace-nowrap shadow-xs",
                          isSelected
                            ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/40 shadow-xs ring-1 ring-emerald-500/20"
                            : "bg-zinc-900/80 hover:bg-zinc-800 text-zinc-400 hover:text-white border-white/10"
                        )}
                      >
                        <span className="flex items-center gap-1.5">
                          {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />}
                          <span>{s.shiftName}</span>
                        </span>
                        <span className="text-[10px] font-mono opacity-60">({s.startTime}-{s.endTime})</span>
                        <span className={cn(
                          "text-[10px] px-1.5 py-0.2 rounded-md font-semibold",
                          opCount > 0 ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30" : "bg-zinc-800 text-zinc-400"
                        )}>
                          {opCount} {opCount === 1 ? 'op' : 'ops'}
                        </span>
                      </button>
                    );
                  })}

                  {/* Copy helper if current shift is empty */}
                  {selectedOperations.length === 0 && activeShifts.filter((s: any) => Number(s.id) !== selectedShiftId).length > 0 && (
                    <div className="flex items-center gap-1.5 text-xs text-amber-400 shrink-0 ml-1">
                      <span className="text-[11px] font-medium hidden lg:inline">Empty shift:</span>
                      {activeShifts.filter((s: any) => Number(s.id) !== selectedShiftId).map((s: any) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => handleCopyOperationsFromShift(Number(s.id))}
                          className="px-2.5 py-1 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-[10px] font-semibold transition-all cursor-pointer whitespace-nowrap"
                        >
                          Copy from {s.shiftName}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Actions Toolbar */}
                <div className="flex items-center gap-2 shrink-0 self-end md:self-auto">
                  <button 
                    onClick={() => {
                      setAssignments({});
                      toast.info("Assignments reset.");
                    }}
                    className="flex items-center gap-1.5 bg-zinc-900/80 hover:bg-zinc-800 text-zinc-300 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border border-white/10 cursor-pointer shadow-xs"
                    title="Reset all assignments for this order"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-zinc-400" /> Reset
                  </button>

                  <button 
                    onClick={handleAutoPlan}
                    className="flex items-center gap-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border border-blue-500/25 cursor-pointer shadow-xs"
                  >
                    <Wand2 className="w-3.5 h-3.5 text-blue-400" /> Auto-Plan
                  </button>

                  <button
                    onClick={() => setIsPrintModalOpen(true)}
                    className="flex items-center gap-1.5 bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border border-purple-500/25 cursor-pointer shadow-xs"
                    title="Print Production Plan with 14-Column QC Staff Allocation"
                  >
                    <Printer className="w-3.5 h-3.5 text-purple-400" />
                    Print Plan
                  </button>

                  <button 
                    onClick={handlePublish}
                    disabled={isPublishing}
                    className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white px-4 py-1.5 rounded-xl text-xs font-bold shadow-lg shadow-emerald-950/40 border border-emerald-400/30 transition-all cursor-pointer whitespace-nowrap hover:scale-[1.02] active:scale-[0.98]"
                  >
                    {isPublishing ? <Activity className="w-4 h-4 animate-spin" /> : isRunningOrPlanned ? <CheckSquare className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    {isRunningOrPlanned ? 'Update Plan & Allocation' : 'Publish to IoT'}
                  </button>
                </div>
              </div>
            </div>

            {/* Workflow Allocation Category Selector: Production Staff vs QC Staff Allocation */}
            <div className="px-4 sm:px-6 pt-3 bg-zinc-950/80 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPlanningCategory('PRODUCTION')}
                  className={cn(
                    "px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer",
                    planningCategory === 'PRODUCTION'
                      ? "border-emerald-500 text-emerald-400 bg-emerald-500/10 shadow-xs"
                      : "border-transparent text-zinc-400 hover:text-white hover:bg-white/5"
                  )}
                >
                  <Users className="w-4 h-4 text-emerald-400" />
                  <span>1. Production Staff Allocation</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 ml-1">
                    {selectedOperations.length} ops
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setPlanningCategory('QC')}
                  className={cn(
                    "px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer",
                    planningCategory === 'QC'
                      ? "border-purple-500 text-purple-400 bg-purple-500/10 shadow-xs"
                      : "border-transparent text-zinc-400 hover:text-white hover:bg-white/5"
                  )}
                >
                  <ShieldCheck className="w-4 h-4 text-purple-400" />
                  <span>2. QC Staff Allocation</span>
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
            <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
              
              {/* Step 1: Operation Routing & Allocation */}
              <section className="bg-zinc-900/80 border border-white/10 rounded-2xl p-6 shadow-sm">
                <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"><CheckSquare className="w-5 h-5" /></div>
                    <div>
                      <h2 className="text-base sm:text-lg font-bold text-white">1. Define Operation Routing &amp; Allocate</h2>
                      <p className="text-xs text-zinc-400">
                        Configuring for Shift: <strong className="text-emerald-400">{(activeShifts || []).find((s: any) => Number(s.id) === selectedShiftId)?.shiftName || `Shift ${selectedShiftId}`}</strong> ({(activeShifts || []).find((s: any) => Number(s.id) === selectedShiftId)?.startTime || '07:00'} - {(activeShifts || []).find((s: any) => Number(s.id) === selectedShiftId)?.endTime || '15:00'})
                      </p>
                    </div>
                  </div>
                  <div className="text-xs bg-zinc-800/80 border border-white/10 px-3 py-1.5 rounded-xl text-zinc-300 font-mono shadow-xs">
                    <span className="font-bold text-emerald-400">{selectedOperations.length}</span> operations active in this shift
                  </div>
                </div>

                {/* Helper banner when this shift has no operations yet */}
                {selectedOperations.length === 0 && (
                  <div className="mb-6 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 text-xs text-amber-300">
                      <Clock className="w-4 h-4 shrink-0 text-amber-400" />
                      <span>
                        <strong>{(activeShifts || []).find((s: any) => Number(s.id) === selectedShiftId)?.shiftName || `Shift ${selectedShiftId}`}</strong> currently has no operations planned. Add operations below, or copy an existing routing sequence:
                      </span>
                    </div>
                    {activeShifts.filter((s: any) => Number(s.id) !== selectedShiftId).length > 0 && (
                      <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                        {activeShifts.filter((s: any) => Number(s.id) !== selectedShiftId).map((s: any) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => handleCopyOperationsFromShift(Number(s.id))}
                            className="px-2.5 py-1 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-semibold transition-all cursor-pointer"
                          >
                            Copy from {s.shiftName}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                
                {/* Two-panel: pick operations on left, ordered steps on right */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Left: available operations to add */}
                  <div>
                    <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-3">Available Operations</p>
                    <div className="space-y-2">
                      {operations.map(op => {
                        const isSelected = selectedOperations.includes(Number(op.id));
                        return (
                          <button
                            key={op.id}
                            onClick={() => handleToggleOperation(Number(op.id))}
                            className={cn(
                              "w-full p-3 rounded-xl border cursor-pointer transition-all flex items-center gap-3 text-left shadow-xs",
                              isSelected
                                ? "bg-emerald-500/10 border-emerald-500/40 opacity-60 cursor-default"
                                : "bg-zinc-950/80 border-white/5 hover:border-emerald-500/40 hover:bg-emerald-500/5"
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
                              <div className="text-sm font-semibold truncate text-zinc-200">{(op as any).name}</div>
                              <div className="text-[11px] text-zinc-400 font-mono mt-0.5">{op.operationCode} &bull; SMV: {(op as any).smv}</div>
                            </div>
                          </button>
                        );
                      })}
                      {operations.length === 0 && (
                        <div className="text-center py-6 text-zinc-500 text-xs">No operations found in the system.</div>
                      )}
                    </div>
                  </div>

                  {/* Right: ordered step sequence */}
                  <div>
                    <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-3">Operation Routing Sequence</p>
                    {selectedOperations.length === 0 ? (
                      <div className="border border-dashed border-white/10 rounded-2xl p-8 text-center text-zinc-500 text-xs">
                        <ChevronRight className="w-8 h-8 mx-auto mb-2 opacity-30" />
                        Click operations on the left to add steps to this shift routing.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {selectedOperations.map((opId, stepIdx) => {
                          const op = (operations || []).find(o => Number(o.id) === opId);
                          if (!op) return null;
                          const alloc = assignments[opId] || [];
                          return (
                            <div key={opId}>
                              <div
                                className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3 flex items-center gap-3 shadow-xs"
                              >
                              {/* Step badge */}
                              <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 font-bold font-mono text-xs flex items-center justify-center shrink-0 border border-emerald-500/30">
                                {stepIdx + 1}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="text-sm font-semibold text-emerald-300 truncate">{(op as any).name}</div>
                                <div className="flex items-center gap-3 mt-0.5">
                                  <span className="text-[10px] text-zinc-400 font-mono">{op.operationCode} &bull; SMV: {(op as any).smv}</span>
                                  <span className="text-[10px] text-emerald-400 font-mono flex items-center gap-1"><Users className="w-2.5 h-2.5" />{alloc.length} <Cpu className="w-2.5 h-2.5 ml-1" />{alloc.length}</span>
                                </div>
                              </div>
                              {/* Reorder buttons */}
                              <div className="flex flex-col gap-0.5">
                                <button
                                  onClick={() => handleMoveStep(opId, 'up')}
                                  disabled={stepIdx === 0}
                                  className="p-1 rounded hover:bg-white/10 text-zinc-400 hover:text-white disabled:opacity-20 transition-colors"
                                  title="Move up"
                                >
                                  <ChevronUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleMoveStep(opId, 'down')}
                                  disabled={stepIdx === selectedOperations.length - 1}
                                  className="p-1 rounded hover:bg-white/10 text-zinc-400 hover:text-white disabled:opacity-20 transition-colors"
                                  title="Move down"
                                >
                                  <ChevronDown className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              {/* Edit allocation */}
                              <button
                                onClick={(e) => { e.stopPropagation(); setActiveOperationId(opId); }}
                                className="text-xs font-bold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 px-3 py-1 rounded-lg transition-all cursor-pointer shadow-xs"
                              >
                                Allocate
                              </button>
                              {/* Remove */}
                              <button
                                onClick={() => handleToggleOperation(opId)}
                                className="text-xs text-rose-400/80 hover:text-rose-300 px-1.5 py-1 rounded transition-colors"
                                title="Remove step"
                              >
                                &times;
                              </button>
                            </div>
                            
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
                  <div className="mt-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-400 text-xs flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    Please select at least one operation to define the routing plan.
                  </div>
                )}
              </section>

              {/* Step 2: Segregation */}
              <section className="bg-zinc-900/80 border border-white/10 rounded-2xl p-6 shadow-sm">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20"><Layers className="w-5 h-5" /></div>
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-white">2. Bundle Segregation</h2>
                    <p className="text-xs text-zinc-400">Split {selectedOrder.targetQuantity} items into trackable bundles</p>
                  </div>
                </div>
                
                <div className="flex flex-col md:flex-row items-stretch md:items-center gap-6">
                  <div className="flex-1 max-w-sm">
                    <label className="text-xs font-semibold text-zinc-300 block mb-2">Pieces per Bundle (Bundle Size)</label>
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
                      className="w-full bg-zinc-950/80 border border-white/10 rounded-xl px-4 py-2.5 text-white outline-none focus:border-blue-500 text-sm font-mono [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none shadow-inner"
                    />
                  </div>
                  <div className="flex-1">
                    <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-xl flex items-center justify-between shadow-xs">
                      <div>
                        <div className="text-xs text-blue-400 font-semibold mb-1">Generated Bundles</div>
                        <div className="text-2xl font-mono font-bold text-white">{piecesPerBundle ? Math.ceil(selectedOrder.targetQuantity / (piecesPerBundle as number)) : 0}</div>
                      </div>
                      <ArrowRight className="w-5 h-5 text-blue-400/60" />
                      <div>
                        <div className="text-xs text-blue-400 font-semibold mb-1">Items per Bundle</div>
                        <div className="text-2xl font-mono font-bold text-white">{piecesPerBundle || "-"}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Planning History */}
              <section className="bg-zinc-900/80 border border-white/10 rounded-2xl p-6 shadow-sm">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20"><Clock className="w-5 h-5" /></div>
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-white">Shop Floor Tracking Logs</h2>
                    <p className="text-xs text-zinc-400">Live terminal scans and activity for {selectedOrder.orderNumber}</p>
                  </div>
                </div>
                
                <div className="space-y-3">
                  {historyData.filter((h: any) => h.bundle?.productionOrderId === Number(selectedOrder.id)).length > 0 ? (
                    historyData
                      .filter((h: any) => h.bundle?.productionOrderId === Number(selectedOrder.id))
                      .slice(0, 5)
                      .map((log: any) => (
                        <div key={log.id} className="p-4 bg-zinc-950/80 border border-white/10 rounded-xl flex flex-col gap-2 shadow-xs">
                          <div className="flex justify-between items-start">
                            <div className="flex items-center gap-2">
                              <span className="text-xs bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-2.5 py-0.5 rounded-md font-mono font-semibold">
                                Tag: {log.tag?.tagCode || 'N/A'}
                              </span>
                              <span className="text-xs bg-blue-500/15 text-blue-400 border border-blue-500/30 px-2.5 py-0.5 rounded-md font-mono font-semibold">
                                Bundle: {log.bundle?.bundleNumber}
                              </span>
                            </div>
                            <span className="text-[11px] text-zinc-400 font-mono">{new Date(log.createdAt).toLocaleString()}</span>
                          </div>
                          
                          <div className="flex items-center gap-2 text-xs mt-1">
                            <span className="text-zinc-400">Operation:</span>
                            <span className="text-white font-semibold">{log.operation?.name || log.operation?.operationName || 'Unknown'}</span>
                          </div>
                          
                          <div className="flex items-center gap-4 text-xs mt-1 bg-white/5 p-2 rounded-lg border border-white/5">
                            <div className="flex items-center gap-2">
                              <Users className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-zinc-200">{log.operator ? `${log.operator.firstName} ${log.operator.lastName}` : 'System Assigned'}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Cpu className="w-3.5 h-3.5 text-blue-400" />
                              <span className="text-zinc-200">Assigned Machine</span>
                            </div>
                          </div>
                        </div>
                      ))
                  ) : (
                    <div className="text-center py-12 border border-white/10 border-dashed rounded-xl flex flex-col items-center gap-3 bg-zinc-950/60">
                      <Clock className="w-8 h-8 text-zinc-600" />
                      <p className="text-xs text-zinc-400 max-w-sm">No activity logged yet. Tracking logs will appear here once workers scan bundles on the shop floor.</p>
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
    </div>
  );
}
