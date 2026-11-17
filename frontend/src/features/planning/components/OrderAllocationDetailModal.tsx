import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { planningService } from "../services/planning.service";
import type { ProductionOrder } from "@/features/production-order/types/production-order.types";
import type { ProductionTask } from "../types/planning.types";
import { 
  Plus, 
  Printer, 
  History, 
  GitFork, 
  ArrowRightLeft, 
  CheckCircle2, 
  RotateCcw, 
  Trash2, 
  MoreVertical, 
  Cpu, 
  User, 
  MapPin, 
  Layers, 
  Calendar, 
  Clock, 
  AlertCircle,
  Loader2
} from "lucide-react";
import { toast } from "sonner";
import { AddAllocationDialog } from "./AddAllocationDialog";
import { SplitAllocationDialog } from "./SplitAllocationDialog";
import { TransferAllocationDialog } from "./TransferAllocationDialog";
import { CompleteAllocationDialog } from "./CompleteAllocationDialog";
import { AllocationHistoryModal } from "./AllocationHistoryModal";
import { AllocationPrintModal } from "./AllocationPrintModal";

interface OrderAllocationDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: ProductionOrder | null;
  onOrderUpdated: () => void;
}

export function OrderAllocationDetailModal({
  isOpen,
  onClose,
  order,
  onOrderUpdated,
}: OrderAllocationDetailModalProps) {
  const [tasks, setTasks] = useState<ProductionTask[]>([]);
  const [loading, setLoading] = useState(false);

  // Sub-dialog states
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isSplitOpen, setIsSplitOpen] = useState(false);
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [isCompleteOpen, setIsCompleteOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isPrintOpen, setIsPrintOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<ProductionTask | null>(null);

  const fetchTasks = async () => {
    if (!order) return;
    try {
      setLoading(true);
      const res = await planningService.getAllTasks({ productionOrderId: Number(order.id) });
      setTasks(res || []);
    } catch (err) {
      console.error("Failed to load tasks for order:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && order) {
      fetchTasks();
    }
  }, [isOpen, order]);

  if (!order) return null;

  const targetQty = order.targetQuantity || 0;
  const allocatedQty = tasks.reduce((sum, t) => sum + (t.targetQuantity || 0), 0);
  const completedQty = tasks.reduce((sum, t) => sum + (t.completedQuantity || 0), 0);
  const pendingQty = Math.max(0, targetQty - allocatedQty);
  const balanceQty = Math.max(0, targetQty - completedQty);

  const handleSubActionSuccess = () => {
    fetchTasks();
    onOrderUpdated();
  };

  const handleDeleteTask = async (task: ProductionTask) => {
    if (!confirm(`Are you sure you want to remove allocation ${task.taskId}? Active machine assignments will be released.`)) {
      return;
    }
    const reason = prompt("Optional reason for removal:", "Allocation cancelled by planner");
    try {
      await planningService.deleteTask(task.id, reason || undefined);
      toast.success(`Task ${task.taskId} removed successfully`);
      handleSubActionSuccess();
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || "Failed to delete task");
    }
  };

  const handleReopenTask = async (task: ProductionTask) => {
    const reason = prompt("Reason for reopening task:", "QC rework / Additional pieces needed");
    try {
      await planningService.reopenTask(task.id, { reason: reason || undefined });
      toast.success(`Task ${task.taskId} reopened successfully`);
      handleSubActionSuccess();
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
    <>
      <Dialog open={isOpen} onOpenChange={open => !open && onClose()}>
        <DialogContent className="max-w-6xl bg-zinc-950 border-white/10 text-white max-h-[92vh] flex flex-col p-6 overflow-hidden">
          <DialogHeader className="shrink-0 pb-2 border-b border-white/10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <DialogTitle className="text-xl sm:text-2xl font-bold font-mono tracking-wide">
                    {order.orderNumber}
                  </DialogTitle>
                  <Badge variant="outline" className="border-blue-500/40 text-blue-400">
                    {order.customerName}
                  </Badge>
                  <Badge variant="outline" className="border-white/20 text-white/80">
                    {order.styleName || order.styleNumber}
                  </Badge>
                </div>
                <DialogDescription className="text-xs text-white/60 mt-1">
                  Manage production workflow, machine & staff allocations, transfers, splits, and printable reports.
                </DialogDescription>
              </div>

              {/* Action Buttons Toolbar */}
              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  onClick={() => setIsAddOpen(true)}
                  disabled={pendingQty === 0 && targetQty > 0}
                  className="bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs h-9 rounded-xl gap-1.5 shadow-md shadow-blue-900/20 cursor-pointer"
                  title={pendingQty === 0 ? "All order quantity is already allocated" : "Add allocation"}
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Allocation</span>
                </Button>
                <Button
                  onClick={() => setIsPrintOpen(true)}
                  variant="outline"
                  className="border-white/10 hover:border-white/20 hover:bg-white/5 text-white/80 hover:text-white text-xs h-9 px-3 rounded-xl gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Sheets</span>
                </Button>
                <Button
                  onClick={() => setIsHistoryOpen(true)}
                  variant="outline"
                  className="border-white/10 hover:border-white/20 hover:bg-white/5 text-white/80 hover:text-white text-xs h-9 px-3 rounded-xl gap-1.5 cursor-pointer"
                >
                  <History className="w-4 h-4" />
                  <span>Audit History</span>
                </Button>
              </div>
            </div>

            {/* Order Metric Counters Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-4 p-3 bg-zinc-900/80 rounded-xl border border-white/5">
              <div>
                <span className="text-[10px] text-white/40 uppercase font-semibold block">Total Order Target</span>
                <span className="text-lg font-bold text-white font-mono">{targetQty.toLocaleString()}</span>
              </div>
              <div>
                <span className="text-[10px] text-blue-400 uppercase font-semibold block">Total Allocated</span>
                <span className="text-lg font-bold text-blue-400 font-mono">{allocatedQty.toLocaleString()}</span>
              </div>
              <div>
                <span className="text-[10px] text-amber-400 uppercase font-semibold block">Pending Allocation</span>
                <span className="text-lg font-bold text-amber-400 font-mono">{pendingQty.toLocaleString()}</span>
              </div>
              <div>
                <span className="text-[10px] text-emerald-400 uppercase font-semibold block">Completed</span>
                <span className="text-lg font-bold text-emerald-400 font-mono">{completedQty.toLocaleString()}</span>
              </div>
              <div>
                <span className="text-[10px] text-purple-400 uppercase font-semibold block">Balance To Complete</span>
                <span className="text-lg font-bold text-purple-400 font-mono">{balanceQty.toLocaleString()}</span>
              </div>
            </div>
          </DialogHeader>

          {/* Allocation Hierarchy Table */}
          <div className="flex-1 overflow-y-auto my-3 pr-1">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 text-white/50 gap-2">
                <Loader2 className="w-6 h-6 animate-spin text-blue-400" />
                <span>Loading allocations...</span>
              </div>
            ) : tasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center bg-white/[0.02] border border-dashed border-white/10 rounded-2xl">
                <Layers className="w-10 h-10 text-white/20 mb-3" />
                <h4 className="text-base font-semibold text-white">No Resource Allocations Yet</h4>
                <p className="text-xs text-white/50 max-w-sm mt-1 mb-4">
                  This production order has not been allocated to machines and operators yet. Click "Add Allocation" to begin.
                </p>
                <Button
                  onClick={() => setIsAddOpen(true)}
                  className="bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs h-9 rounded-xl gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Allocate First Operation</span>
                </Button>
              </div>
            ) : (
              <div className="border border-white/10 rounded-xl overflow-hidden bg-zinc-900/50">
                <table className="w-full text-left text-xs">
                  <thead className="bg-black/60 text-white/50 uppercase font-semibold text-[10px] tracking-wider border-b border-white/10">
                    <tr>
                      <th className="py-3 px-3"># Task</th>
                      <th className="py-3 px-3">Hierarchy / Location</th>
                      <th className="py-3 px-3">Machine</th>
                      <th className="py-3 px-3">Operator</th>
                      <th className="py-3 px-3">Operation</th>
                      <th className="py-3 px-3 text-right">Target</th>
                      <th className="py-3 px-3 text-right">Done</th>
                      <th className="py-3 px-3 text-right">Balance</th>
                      <th className="py-3 px-3">Shift</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 font-mono">
                    {tasks.map((task) => {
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
                        <tr key={task.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-3 px-3 font-bold text-white">
                            {task.taskId}
                          </td>
                          <td className="py-3 px-3 font-sans text-white/70">
                            <div className="flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                              <span className="truncate max-w-[200px]" title={hierarchyText}>{hierarchyText}</span>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-white/90">
                            <div className="flex items-center gap-1.5">
                              <Cpu className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              <span className="truncate max-w-[150px]" title={machineText}>{machineText}</span>
                            </div>
                          </td>
                          <td className="py-3 px-3 font-sans text-white/90">
                            <div className="flex items-center gap-1.5">
                              <User className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                              <span className="truncate max-w-[140px]" title={workerText}>
                                {workerCode ? `${workerCode} ` : ""}{workerText}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-3 font-sans text-blue-400 font-medium">
                            {opName}
                          </td>
                          <td className="py-3 px-3 text-right font-bold text-white">
                            {task.targetQuantity?.toLocaleString()}
                          </td>
                          <td className="py-3 px-3 text-right font-bold text-emerald-400">
                            {task.completedQuantity?.toLocaleString() || 0}
                          </td>
                          <td className="py-3 px-3 text-right text-white/60">
                            {bal.toLocaleString()}
                          </td>
                          <td className="py-3 px-3 font-sans text-white/70">
                            {task.shift?.shiftName || "Shift A"}
                          </td>
                          <td className="py-3 px-3 font-sans">
                            {getStatusBadge(task.status)}
                          </td>
                          <td className="py-3 px-3 text-right font-sans">
                            <DropdownMenu>
                              <DropdownMenuTrigger className="h-7 w-7 p-0 inline-flex items-center justify-center rounded-lg hover:bg-white/10 text-white/60 hover:text-white cursor-pointer border-0 bg-transparent">
                                <MoreVertical className="w-4 h-4" />
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="bg-zinc-950 border-white/10 text-white">
                                <DropdownMenuItem
                                  onClick={() => { setSelectedTask(task); setIsSplitOpen(true); }}
                                  className="text-xs cursor-pointer gap-2"
                                  disabled={task.targetQuantity <= 1 || task.status === "COMPLETED"}
                                >
                                  <GitFork className="w-3.5 h-3.5 text-blue-400" />
                                  <span>Split Allocation</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => { setSelectedTask(task); setIsTransferOpen(true); }}
                                  className="text-xs cursor-pointer gap-2"
                                  disabled={task.status === "COMPLETED"}
                                >
                                  <ArrowRightLeft className="w-3.5 h-3.5 text-amber-400" />
                                  <span>Transfer (Breakdown/Absence)</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => { setSelectedTask(task); setIsCompleteOpen(true); }}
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
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Sub Modals */}
      {isAddOpen && (
        <AddAllocationDialog
          isOpen={isAddOpen}
          onClose={() => setIsAddOpen(false)}
          order={order}
          onSuccess={handleSubActionSuccess}
        />
      )}

      {isSplitOpen && (
        <SplitAllocationDialog
          isOpen={isSplitOpen}
          onClose={() => { setIsSplitOpen(false); setSelectedTask(null); }}
          task={selectedTask}
          onSuccess={handleSubActionSuccess}
        />
      )}

      {isTransferOpen && (
        <TransferAllocationDialog
          isOpen={isTransferOpen}
          onClose={() => { setIsTransferOpen(false); setSelectedTask(null); }}
          task={selectedTask}
          onSuccess={handleSubActionSuccess}
        />
      )}

      {isCompleteOpen && (
        <CompleteAllocationDialog
          isOpen={isCompleteOpen}
          onClose={() => { setIsCompleteOpen(false); setSelectedTask(null); }}
          task={selectedTask}
          onSuccess={handleSubActionSuccess}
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
    </>
  );
}
