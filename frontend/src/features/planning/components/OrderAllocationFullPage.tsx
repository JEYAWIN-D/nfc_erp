import React, { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Building2,
  Users,
  Cpu,
  Layers,
  MapPin,
  Calendar,
  Clock,
  Printer,
  History,
  GitFork,
  ArrowRightLeft,
  CheckCircle2,
  RotateCcw,
  Trash2,
  MoreVertical,
  Plus,
  AlertCircle,
  Loader2,
  Check,
  Sparkles
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useOperations } from "@/features/operation/hooks/useOperations";
import { useLivePlanningResources } from "../hooks/useLivePlanningResources";
import { useShifts } from "@/features/shift/hooks/useShifts";
import { floorService } from "@/features/factory-layout/services/floor.service";
import { planningService } from "../services/planning.service";
import type { ProductionOrder } from "@/features/production-order/types/production-order.types";
import type { ProductionTask } from "../types/planning.types";
import type { Floor } from "@/features/factory-layout/types/factory-layout.types";
import { toast } from "sonner";
import { SplitAllocationDialog } from "./SplitAllocationDialog";
import { TransferAllocationDialog } from "./TransferAllocationDialog";
import { CompleteAllocationDialog } from "./CompleteAllocationDialog";
import { AllocationHistoryModal } from "./AllocationHistoryModal";
import { AllocationPrintModal } from "./AllocationPrintModal";

interface OrderAllocationFullPageProps {
  order: ProductionOrder;
  onBack: () => void;
  onOrderUpdated: () => void;
}

export function OrderAllocationFullPage({
  order,
  onBack,
  onOrderUpdated,
}: OrderAllocationFullPageProps) {
  const { data: operations = [], isLoading: loadingOps } = useOperations({ status: "ACTIVE" });
  const { data: resources, isLoading: loadingResources, refetch: refetchResources } = useLivePlanningResources();
  const { data: shifts = [] } = useShifts();

  const [floors, setFloors] = useState<Floor[]>([]);
  const [loadingFloors, setLoadingFloors] = useState(false);

  // Active tasks for this order
  const [tasks, setTasks] = useState<ProductionTask[]>([]);
  const [loadingTasks, setLoadingTasks] = useState(false);

  // Allocation Form State (Embedded full-page form)
  const [selectedFloorId, setSelectedFloorId] = useState<string>("all");
  const [selectedRoomId, setSelectedRoomId] = useState<string>("all");
  const [selectedMachineId, setSelectedMachineId] = useState<string>("");
  const [selectedWorkerId, setSelectedWorkerId] = useState<string>("");
  const [selectedOperationId, setSelectedOperationId] = useState<string>("");
  const [selectedShiftId, setSelectedShiftId] = useState<string>("");
  const [targetQuantity, setTargetQuantity] = useState<number>(() => {
    return order.pendingAllocationQuantity && order.pendingAllocationQuantity > 0
      ? order.pendingAllocationQuantity
      : 100;
  });
  const [estimatedTime, setEstimatedTime] = useState<number>(60);
  const [remarks, setRemarks] = useState<string>("");
  const [submittingAllocation, setSubmittingAllocation] = useState(false);

  // Sub-dialogs
  const [isSplitOpen, setIsSplitOpen] = useState(false);
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [isCompleteOpen, setIsCompleteOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isPrintOpen, setIsPrintOpen] = useState(false);
  const [activeTask, setActiveTask] = useState<ProductionTask | null>(null);

  const fetchTasks = async () => {
    try {
      setLoadingTasks(true);
      const res = await planningService.getAllTasks({ productionOrderId: Number(order.id) });
      setTasks(res || []);
    } catch (err) {
      console.error("Failed to load tasks for order:", err);
    } finally {
      setLoadingTasks(false);
    }
  };

  useEffect(() => {
    fetchTasks();
    setLoadingFloors(true);
    floorService.getAll()
      .then(data => setFloors(data || []))
      .catch(err => console.error("Failed to load floors:", err))
      .finally(() => setLoadingFloors(false));
  }, [order.id]);

  // Derived metrics from live DB tasks
  const targetQty = order.targetQuantity || 0;
  const allocatedQty = tasks.reduce((sum, t) => sum + (t.targetQuantity || 0), 0);
  const completedQty = tasks.reduce((sum, t) => sum + (t.completedQuantity || 0), 0);
  const pendingQty = Math.max(0, targetQty - allocatedQty);
  const balanceQty = Math.max(0, targetQty - completedQty);

  const allocationPercent = targetQty > 0 ? Math.min(100, Math.round((allocatedQty / targetQty) * 100)) : 0;
  const completionPercent = targetQty > 0 ? Math.min(100, Math.round((completedQty / targetQty) * 100)) : 0;

  // Auto-fill target quantity with pendingQty when pending changes
  useEffect(() => {
    if (pendingQty > 0) {
      setTargetQuantity(pendingQty);
    }
  }, [pendingQty]);

  // Available rooms for selected floor
  const availableRooms = useMemo(() => {
    if (selectedFloorId === "all") {
      return floors.flatMap(f => (f as any).rooms || []);
    }
    const floor = floors.find(f => String(f.id) === selectedFloorId);
    return (floor as any)?.rooms || [];
  }, [floors, selectedFloorId]);

  // Available machines filtered by room
  const filteredMachines = useMemo(() => {
    const allMachines = resources?.machines || [];
    return allMachines.filter((m: any) => {
      if (selectedRoomId !== "all" && m.roomId && String(m.roomId) !== selectedRoomId) {
        return false;
      }
      return true;
    });
  }, [resources?.machines, selectedRoomId]);

  const workers = resources?.workers || [];

  const handleCreateAllocation = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedOperationId) {
      toast.error("Please select an operation");
      return;
    }
    if (!selectedMachineId) {
      toast.error("Please select a machine");
      return;
    }
    if (!selectedWorkerId) {
      toast.error("Please select an assigned operator / staff");
      return;
    }
    if (!targetQuantity || targetQuantity <= 0) {
      toast.error("Please enter a valid target quantity (> 0)");
      return;
    }

    try {
      setSubmittingAllocation(true);
      await planningService.createTask({
        productionOrderId: Number(order.id),
        operationId: Number(selectedOperationId),
        machineId: Number(selectedMachineId),
        workerId: Number(selectedWorkerId),
        shiftId: selectedShiftId ? Number(selectedShiftId) : undefined,
        departmentId: 1, // Sewing / Stitching
        targetQuantity: Number(targetQuantity),
        estimatedTime: Number(estimatedTime) || 60,
        remarks: remarks || `Allocated for order ${order.orderNumber}`,
      });

      toast.success("Resource successfully allocated!");
      // Reset form fields
      setSelectedMachineId("");
      setSelectedWorkerId("");
      setSelectedOperationId("");
      setRemarks("");
      fetchTasks();
      refetchResources();
      onOrderUpdated();
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || "Failed to allocate resource";
      toast.error(msg);
    } finally {
      setSubmittingAllocation(false);
    }
  };

  const handleDeleteTask = async (task: ProductionTask) => {
    if (!confirm(`Are you sure you want to remove allocation ${task.taskId}? Active machine assignments will be released.`)) {
      return;
    }
    const reason = prompt("Optional reason for removal:", "Allocation cancelled by planner");
    try {
      await planningService.deleteTask(task.id, reason || undefined);
      toast.success(`Task ${task.taskId} removed successfully`);
      fetchTasks();
      refetchResources();
      onOrderUpdated();
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || "Failed to delete task");
    }
  };

  const handleReopenTask = async (task: ProductionTask) => {
    const reason = prompt("Reason for reopening task:", "QC rework / Additional pieces needed");
    try {
      await planningService.reopenTask(task.id, { reason: reason || undefined });
      toast.success(`Task ${task.taskId} reopened successfully`);
      fetchTasks();
      refetchResources();
      onOrderUpdated();
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || "Failed to reopen task");
    }
  };

  const getStatusBadge = (status: string) => {
    const s = (status || "").toUpperCase();
    if (s === "COMPLETED") {
      return <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-[10px] font-bold">COMPLETED</Badge>;
    }
    if (s === "RUNNING") {
      return <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30 text-[10px] font-bold">RUNNING</Badge>;
    }
    if (s === "TRANSFERRED") {
      return <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30 text-[10px] font-bold">TRANSFERRED</Badge>;
    }
    if (s === "ASSIGNED") {
      return <Badge className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30 text-[10px] font-bold">ASSIGNED</Badge>;
    }
    return <Badge className="bg-zinc-500/20 text-zinc-300 border-zinc-500/30 text-[10px] font-bold">{s}</Badge>;
  };

  return (
    <div className="flex flex-col h-full bg-zinc-950 text-white overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Top Navigation & Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <Button
            onClick={onBack}
            variant="outline"
            className="border-white/10 hover:border-white/20 hover:bg-white/5 text-white/80 hover:text-white text-xs h-9 px-3 rounded-xl gap-2 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Orders</span>
          </Button>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black font-mono tracking-wide text-white">
                {order.orderNumber}
              </h1>
              <Badge variant="outline" className="border-blue-500/40 text-blue-400 bg-blue-500/10 font-semibold">
                {order.customerName}
              </Badge>
              <Badge variant="outline" className="border-white/20 text-white/90">
                {order.styleName || order.styleNumber}
              </Badge>
              {order.department && (
                <span className="text-xs text-white/50 uppercase tracking-wider font-semibold">
                  • {order.department}
                </span>
              )}
            </div>
            <p className="text-xs text-white/60 mt-0.5">
              Production Order Allocation Hierarchy: Factory → Floor → Room → Table / Workstation → Position (A1..An) → Machine → Operator
            </p>
          </div>
        </div>

        {/* Action Buttons Toolbar */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            onClick={() => setIsPrintOpen(true)}
            variant="outline"
            className="border-white/10 hover:border-white/20 hover:bg-white/5 text-white text-xs h-9 px-3 rounded-xl gap-1.5 cursor-pointer shadow-sm"
          >
            <Printer className="w-3.5 h-3.5 text-blue-400" />
            <span>Print Allocation Sheets</span>
          </Button>

          <Button
            onClick={() => setIsHistoryOpen(true)}
            variant="outline"
            className="border-white/10 hover:border-white/20 hover:bg-white/5 text-white text-xs h-9 px-3 rounded-xl gap-1.5 cursor-pointer shadow-sm"
          >
            <History className="w-3.5 h-3.5 text-amber-400" />
            <span>Audit History</span>
          </Button>

          <Button
            onClick={() => { fetchTasks(); refetchResources(); onOrderUpdated(); }}
            variant="outline"
            className="border-white/10 hover:border-white/20 hover:bg-white/5 text-white text-xs h-9 px-3 rounded-xl gap-1.5 cursor-pointer shadow-sm"
          >
            <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {/* Full-Width Executive KPI Cards Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
        <div className="bg-zinc-900/80 border border-white/5 rounded-2xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold text-white/50 uppercase tracking-wider">Total Order Target</span>
            <Layers className="w-4 h-4 text-white/30" />
          </div>
          <div className="text-2xl font-black text-white font-mono">{targetQty.toLocaleString()} pcs</div>
          <div className="text-[10px] text-white/40 mt-1">Single Source: ProductionOrder DB</div>
        </div>

        <div className="bg-zinc-900/80 border border-white/5 rounded-2xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold text-blue-400 uppercase tracking-wider">Total Allocated</span>
            <Cpu className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-black text-blue-400 font-mono">{allocatedQty.toLocaleString()} pcs</div>
          <div className="text-[10px] text-white/40 mt-1">
            <strong className="text-blue-300 font-mono">{allocationPercent}%</strong> of order allocated
          </div>
        </div>

        <div className="bg-zinc-900/80 border border-white/5 rounded-2xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold text-amber-400 uppercase tracking-wider">Pending Allocation</span>
            <AlertCircle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-amber-400 font-mono">{pendingQty.toLocaleString()} pcs</div>
          <div className="text-[10px] text-white/40 mt-1">Remaining pieces to assign</div>
        </div>

        <div className="bg-zinc-900/80 border border-white/5 rounded-2xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider">Completed Output</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-emerald-400 font-mono">{completedQty.toLocaleString()} pcs</div>
          <div className="text-[10px] text-white/40 mt-1">
            <strong className="text-emerald-300 font-mono">{completionPercent}%</strong> completed
          </div>
        </div>

        <div className="col-span-2 md:col-span-1 bg-zinc-900/80 border border-white/5 rounded-2xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold text-purple-400 uppercase tracking-wider">Balance To Complete</span>
            <Clock className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-black text-purple-400 font-mono">{balanceQty.toLocaleString()} pcs</div>
          <div className="text-[10px] text-white/40 mt-1">Work in progress balance</div>
        </div>
      </div>

      {/* SECTION 1: FULL-PAGE ADD / ALLOCATE RESOURCE PANEL */}
      <div className="bg-zinc-900/80 border border-white/10 rounded-2xl p-5 sm:p-6 shadow-lg">
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white">
                Allocate Resources & Physical Workstations
              </h2>
              <p className="text-xs text-white/50">
                Assign operations, floors, rooms, machine workstations, and operators directly into the production line.
              </p>
            </div>
          </div>

          <div className="text-xs text-white/60">
            Pending to Allocate:{" "}
            <strong className="text-amber-400 font-mono font-bold text-sm">
              {pendingQty.toLocaleString()} pcs
            </strong>
          </div>
        </div>

        <form onSubmit={handleCreateAllocation} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Column 1: Operation & Shift */}
            <div className="space-y-3 p-3.5 bg-black/40 rounded-xl border border-white/5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-400 uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                1. Operation & Shift
              </div>

              <div className="space-y-1">
                <Label className="text-[11px] text-white/80">Operation *</Label>
                <Select value={selectedOperationId} onValueChange={(v: string | null) => { if (v !== null) setSelectedOperationId(v); }}>
                  <SelectTrigger className="bg-zinc-900 border-white/10 text-white text-xs h-9 w-full">
                    <SelectValue placeholder="Select Operation..." />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-white/10 text-white max-h-56">
                    {operations.map((op: any) => (
                      <SelectItem key={op.id} value={String(op.id)}>
                        {op.operationName} (SMV: {op.standardSmv || 1})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-[11px] text-white/80">Production Shift</Label>
                <Select value={selectedShiftId} onValueChange={(v: string | null) => { if (v !== null) setSelectedShiftId(v); }}>
                  <SelectTrigger className="bg-zinc-900 border-white/10 text-white text-xs h-9 w-full">
                    <SelectValue placeholder="Select Shift (Optional)..." />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-white/10 text-white">
                    {shifts.map((s: any) => (
                      <SelectItem key={s.id} value={String(s.id)}>
                        {s.shiftName} ({s.startTime} - {s.endTime})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Column 2: Physical Location Hierarchy */}
            <div className="space-y-3 p-3.5 bg-black/40 rounded-xl border border-white/5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-purple-400 uppercase tracking-wider">
                <MapPin className="w-3.5 h-3.5" />
                2. Location Hierarchy
              </div>

              <div className="space-y-1">
                <Label className="text-[11px] text-white/80">Floor</Label>
                <Select value={selectedFloorId} onValueChange={(v: string | null) => { if (v !== null) { setSelectedFloorId(v); setSelectedRoomId("all"); } }}>
                  <SelectTrigger className="bg-zinc-900 border-white/10 text-white text-xs h-9 w-full">
                    <SelectValue placeholder="All Floors" />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-white/10 text-white">
                    <SelectItem value="all">All Floors</SelectItem>
                    {floors.map(f => (
                      <SelectItem key={f.id} value={String(f.id)}>
                        {f.name} (Floor {f.floorNumber})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-[11px] text-white/80">Room</Label>
                <Select value={selectedRoomId} onValueChange={(v: string | null) => { if (v !== null) setSelectedRoomId(v); }}>
                  <SelectTrigger className="bg-zinc-900 border-white/10 text-white text-xs h-9 w-full">
                    <SelectValue placeholder="All Rooms" />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-white/10 text-white">
                    <SelectItem value="all">All Rooms</SelectItem>
                    {availableRooms.map((r: any) => (
                      <SelectItem key={r.id} value={String(r.id)}>
                        {r.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Column 3: Machine & Operator */}
            <div className="space-y-3 p-3.5 bg-black/40 rounded-xl border border-white/5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400 uppercase tracking-wider">
                <Cpu className="w-3.5 h-3.5" />
                3. Resource Assignment
              </div>

              <div className="space-y-1">
                <Label className="text-[11px] text-white/80">Machine Workstation *</Label>
                <Select value={selectedMachineId} onValueChange={(v: string | null) => { if (v !== null) setSelectedMachineId(v); }}>
                  <SelectTrigger className="bg-zinc-900 border-white/10 text-white text-xs h-9 w-full">
                    <SelectValue placeholder="Select Machine..." />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-white/10 text-white max-h-56">
                    {filteredMachines.map((m: any) => {
                      const rowLabel = m.rowIndex != null ? `Row ${m.rowIndex + 1}` : "";
                      const posLabel = m.positionIndex != null ? `Seat A${m.positionIndex + 1}` : "";
                      const loc = [rowLabel, posLabel].filter(Boolean).join(" - ");
                      return (
                        <SelectItem key={m.id} value={String(m.id)}>
                          {m.machineCode} - {m.machineName} {loc ? `(${loc})` : ""}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-[11px] text-white/80">Assigned Operator / Staff *</Label>
                <Select value={selectedWorkerId} onValueChange={(v: string | null) => { if (v !== null) setSelectedWorkerId(v); }}>
                  <SelectTrigger className="bg-zinc-900 border-white/10 text-white text-xs h-9 w-full">
                    <SelectValue placeholder="Select Worker..." />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-white/10 text-white max-h-56">
                    {workers.map((w: any) => (
                      <SelectItem key={w.id} value={String(w.id)}>
                        {w.employeeCode} - {w.firstName} {w.lastName} {w.grade?.name ? `(${w.grade.name})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Column 4: Quantity & Execution */}
            <div className="space-y-3 p-3.5 bg-black/40 rounded-xl border border-white/5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-400 uppercase tracking-wider">
                    <Clock className="w-3.5 h-3.5" />
                    4. Allocation Qty
                  </div>
                  {pendingQty > 0 && (
                    <button
                      type="button"
                      onClick={() => setTargetQuantity(pendingQty)}
                      className="text-[10px] text-blue-400 hover:underline cursor-pointer font-medium"
                    >
                      Set Max ({pendingQty})
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-[11px] text-white/80">Target (pcs) *</Label>
                    <Input
                      type="number"
                      min={1}
                      max={pendingQty > 0 ? pendingQty : undefined}
                      value={targetQuantity}
                      onChange={e => setTargetQuantity(Number(e.target.value))}
                      className="bg-zinc-900 border-white/10 text-white font-mono text-xs h-9"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-[11px] text-white/80">Est. Mins</Label>
                    <Input
                      type="number"
                      min={1}
                      value={estimatedTime}
                      onChange={e => setEstimatedTime(Number(e.target.value))}
                      className="bg-zinc-900 border-white/10 text-white font-mono text-xs h-9"
                    />
                  </div>
                </div>

                <div className="space-y-1 mt-2">
                  <Label className="text-[11px] text-white/80">Remarks / Instructions</Label>
                  <Input
                    value={remarks}
                    onChange={e => setRemarks(e.target.value)}
                    placeholder="e.g. Inspect collar seam tension"
                    className="bg-zinc-900 border-white/10 text-white text-xs h-9"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={submittingAllocation || !selectedOperationId || !selectedMachineId || !selectedWorkerId || targetQuantity <= 0}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs h-9 rounded-xl gap-2 mt-2 cursor-pointer shadow-md shadow-blue-950/40"
              >
                {submittingAllocation ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                <span>Confirm & Allocate Resource</span>
              </Button>
            </div>
          </div>
        </form>
      </div>

      {/* SECTION 2: ACTIVE ALLOCATIONS HIERARCHY TABLE */}
      <div className="bg-zinc-900/80 border border-white/10 rounded-2xl p-5 sm:p-6 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-blue-400" />
              Allocated Production Workstations & Operations ({tasks.length})
            </h2>
            <p className="text-xs text-white/50">
              Live hierarchy mapping: Factory Unit → Floor → Room → Row → Seat Position (A1..An).
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs text-white/60">
            <span>Total Pieces in Plan: <strong className="text-blue-400 font-mono">{allocatedQty.toLocaleString()}</strong></span>
            <span>•</span>
            <span>Total Completed: <strong className="text-emerald-400 font-mono">{completedQty.toLocaleString()}</strong></span>
          </div>
        </div>

        {loadingTasks ? (
          <div className="flex flex-col items-center justify-center py-20 text-white/50 gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-blue-400" />
            <span>Loading allocations...</span>
          </div>
        ) : tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center bg-white/[0.02] border border-dashed border-white/10 rounded-2xl">
            <Layers className="w-10 h-10 text-white/20 mb-3" />
            <h4 className="text-base font-semibold text-white">No Resource Allocations Yet</h4>
            <p className="text-xs text-white/50 max-w-sm mt-1 mb-3">
              Fill in the allocation form above to allocate machines, operators, and operation routing to this production order.
            </p>
          </div>
        ) : (
          <div className="border border-white/10 rounded-xl overflow-hidden bg-zinc-950/60">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-black/80 text-white/60 uppercase font-semibold text-[10px] tracking-wider border-b border-white/10">
                  <tr>
                    <th className="py-3 px-3.5"># Task ID</th>
                    <th className="py-3 px-3.5">Location Hierarchy (Floor / Room / Row / Seat)</th>
                    <th className="py-3 px-3.5">Machine</th>
                    <th className="py-3 px-3.5">Assigned Operator</th>
                    <th className="py-3 px-3.5">Operation</th>
                    <th className="py-3 px-3.5 text-right">Target Qty</th>
                    <th className="py-3 px-3.5 text-right">Done Qty</th>
                    <th className="py-3 px-3.5 text-right">Balance Qty</th>
                    <th className="py-3 px-3.5">Shift</th>
                    <th className="py-3 px-3.5">Status</th>
                    <th className="py-3 px-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono">
                  {tasks.map((task, idx) => {
                    const floorName = task.machine?.room?.floor?.name || "1st floor";
                    const roomName = task.machine?.room?.name || "Room 1";
                    const rowLabel = task.machine?.rowIndex != null ? `Row ${task.machine.rowIndex + 1}` : "Row 1";
                    const posLabel = task.machine?.positionIndex != null ? `Seat A${task.machine.positionIndex + 1}` : "Seat A1";
                    const hierarchyText = `${floorName} > ${roomName} > ${rowLabel} (${posLabel})`;

                    const machineText = task.machine ? `${task.machine.machineCode} - ${task.machine.machineName}` : `M-${task.machineId || "N/A"}`;
                    const workerText = task.worker ? `${task.worker.firstName} ${task.worker.lastName || ""}` : "Unassigned";
                    const workerCode = task.worker?.employeeCode || "";

                    const opName = task.operation?.operationName || `Op #${task.operationId}`;
                    const bal = Math.max(0, (task.targetQuantity || 0) - (task.completedQuantity || 0));

                    return (
                      <tr key={task.id || idx} className="hover:bg-white/[0.03] transition-colors">
                        <td className="py-3.5 px-3.5 font-bold text-white">
                          {task.taskId}
                        </td>
                        <td className="py-3.5 px-3.5 font-sans text-white/80">
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                            <span className="font-medium" title={hierarchyText}>{hierarchyText}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-3.5 text-white/90">
                          <div className="flex items-center gap-1.5">
                            <Cpu className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span>{machineText}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-3.5 font-sans text-white/90">
                          <div className="flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                            <span>
                              {workerCode ? <strong className="font-mono text-white/60 mr-1">{workerCode}</strong> : null}
                              {workerText}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-3.5 font-sans text-blue-400 font-semibold">
                          {opName}
                        </td>
                        <td className="py-3.5 px-3.5 text-right font-bold text-white">
                          {task.targetQuantity?.toLocaleString()}
                        </td>
                        <td className="py-3.5 px-3.5 text-right font-bold text-emerald-400">
                          {task.completedQuantity?.toLocaleString() || 0}
                        </td>
                        <td className="py-3.5 px-3.5 text-right text-white/60">
                          {bal.toLocaleString()}
                        </td>
                        <td className="py-3.5 px-3.5 font-sans text-white/70">
                          {task.shift?.shiftName || "Shift A"}
                        </td>
                        <td className="py-3.5 px-3.5 font-sans">
                          {getStatusBadge(task.status)}
                        </td>
                        <td className="py-3.5 px-3.5 text-right font-sans">
                          <DropdownMenu>
                            <DropdownMenuTrigger className="h-7 w-7 p-0 inline-flex items-center justify-center rounded-lg hover:bg-white/10 text-white/60 hover:text-white cursor-pointer border-0 bg-transparent">
                              <MoreVertical className="w-4 h-4" />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="bg-zinc-950 border-white/10 text-white">
                              <DropdownMenuItem
                                onClick={() => { setActiveTask(task); setIsSplitOpen(true); }}
                                className="text-xs cursor-pointer gap-2"
                                disabled={task.targetQuantity <= 1 || task.status === "COMPLETED"}
                              >
                                <GitFork className="w-3.5 h-3.5 text-blue-400" />
                                <span>Split Allocation</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => { setActiveTask(task); setIsTransferOpen(true); }}
                                className="text-xs cursor-pointer gap-2"
                                disabled={task.status === "COMPLETED"}
                              >
                                <ArrowRightLeft className="w-3.5 h-3.5 text-amber-400" />
                                <span>Transfer (Breakdown/Absence)</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => { setActiveTask(task); setIsCompleteOpen(true); }}
                                className="text-xs cursor-pointer gap-2"
                                disabled={task.status === "COMPLETED"}
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Mark Completed</span>
                              </DropdownMenuItem>
                              {task.status === "COMPLETED" && (
                                <DropdownMenuItem
                                  onClick={() => handleReopenTask(task)}
                                  className="text-xs cursor-pointer gap-2 text-purple-300"
                                >
                                  <RotateCcw className="w-3.5 h-3.5 text-purple-400" />
                                  <span>Reopen Task</span>
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuSeparator className="bg-white/10" />
                              <DropdownMenuItem
                                onClick={() => handleDeleteTask(task)}
                                className="text-xs cursor-pointer gap-2 text-rose-400 focus:text-rose-300"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Remove Allocation</span>
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Sub-Dialog Modals */}
      {isSplitOpen && (
        <SplitAllocationDialog
          isOpen={isSplitOpen}
          onClose={() => { setIsSplitOpen(false); setActiveTask(null); }}
          task={activeTask}
          onSuccess={() => { fetchTasks(); refetchResources(); onOrderUpdated(); }}
        />
      )}

      {isTransferOpen && (
        <TransferAllocationDialog
          isOpen={isTransferOpen}
          onClose={() => { setIsTransferOpen(false); setActiveTask(null); }}
          task={activeTask}
          onSuccess={() => { fetchTasks(); refetchResources(); onOrderUpdated(); }}
        />
      )}

      {isCompleteOpen && (
        <CompleteAllocationDialog
          isOpen={isCompleteOpen}
          onClose={() => { setIsCompleteOpen(false); setActiveTask(null); }}
          task={activeTask}
          onSuccess={() => { fetchTasks(); refetchResources(); onOrderUpdated(); }}
        />
      )}

      {isHistoryOpen && (
        <AllocationHistoryModal
          isOpen={isHistoryOpen}
          onClose={() => setIsHistoryOpen(false)}
          order={order}
        />
      )}

      {isPrintOpen && (
        <AllocationPrintModal
          isOpen={isPrintOpen}
          onClose={() => setIsPrintOpen(false)}
          order={order}
          tasks={tasks}
        />
      )}
    </div>
  );
}
