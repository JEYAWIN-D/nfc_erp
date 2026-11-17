import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLivePlanningResources } from "../hooks/useLivePlanningResources";
import { useShifts } from "@/features/shift/hooks/useShifts";
import { planningService } from "../services/planning.service";
import type { ProductionTask } from "../types/planning.types";
import { toast } from "sonner";
import { Loader2, GitFork, Cpu, User, AlertCircle } from "lucide-react";

interface SplitAllocationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  task: ProductionTask | null;
  onSuccess: () => void;
}

export function SplitAllocationDialog({
  isOpen,
  onClose,
  task,
  onSuccess,
}: SplitAllocationDialogProps) {
  const { data: resources } = useLivePlanningResources();
  const { data: shifts = [] } = useShifts();

  const [splitQuantity, setSplitQuantity] = useState<number>(() => {
    return task ? Math.floor(task.targetQuantity / 2) : 10;
  });
  const [targetMachineId, setTargetMachineId] = useState<string>("");
  const [targetWorkerId, setTargetWorkerId] = useState<string>("");
  const [targetShiftId, setTargetShiftId] = useState<string>("");
  const [reason, setReason] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  if (!task) return null;

  const currentQty = task.targetQuantity;
  const remainingQty = currentQty - (Number(splitQuantity) || 0);

  const machines = resources?.machines || [];
  const workers = resources?.workers || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (splitQuantity <= 0 || splitQuantity >= currentQty) {
      toast.error(`Split quantity must be between 1 and ${currentQty - 1}`);
      return;
    }

    try {
      setSubmitting(true);
      await planningService.splitTask(task.id, {
        splitQuantity: Number(splitQuantity),
        targetMachineId: targetMachineId ? Number(targetMachineId) : undefined,
        targetWorkerId: targetWorkerId ? Number(targetWorkerId) : undefined,
        targetShiftId: targetShiftId ? Number(targetShiftId) : undefined,
        reason: reason || "Load balancing split",
      });

      toast.success(`Task split successfully: ${remainingQty} pcs retained, ${splitQuantity} pcs to new allocation`);
      onSuccess();
      onClose();
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || "Failed to split allocation";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={open => !open && onClose()}>
      <DialogContent className="max-w-lg bg-zinc-950 border-white/10 text-white">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold flex items-center gap-2">
            <GitFork className="w-5 h-5 text-blue-400" />
            Split Allocation
          </DialogTitle>
          <DialogDescription className="text-white/60">
            Split target quantity from task <strong className="text-white font-mono">{task.taskId}</strong> across another machine or operator.
          </DialogDescription>
        </DialogHeader>

        {/* Current Allocation Snapshot */}
        <div className="bg-zinc-900 border border-white/5 rounded-xl p-3 text-xs space-y-1.5 my-2">
          <div className="flex justify-between">
            <span className="text-white/50">Current Target Quantity:</span>
            <span className="font-mono font-bold text-white">{currentQty} pcs</span>
          </div>
          <div className="flex justify-between">
            <span className="text-white/50">Operation:</span>
            <span className="text-blue-400 font-medium">{task.operation?.operationName || `Op #${task.operationId}`}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-white/50">Current Machine & Operator:</span>
            <span className="text-white/90">
              {task.machine?.machineName || `Machine #${task.machineId}`} • {task.worker?.firstName || `Worker #${task.workerId}`}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {/* Split Quantity Input */}
          <div className="space-y-1.5">
            <Label className="text-xs text-white/80">Split Quantity to New Task (pcs) *</Label>
            <Input
              type="number"
              min={1}
              max={currentQty - 1}
              value={splitQuantity}
              onChange={e => setSplitQuantity(Number(e.target.value))}
              className="bg-zinc-900 border-white/10 text-white font-mono text-base"
              required
            />
            <div className="flex justify-between text-xs text-white/50 px-1 pt-1">
              <span>Original will retain: <strong className="text-emerald-400 font-mono">{remainingQty} pcs</strong></span>
              <span>New allocation: <strong className="text-blue-400 font-mono">{splitQuantity} pcs</strong></span>
            </div>
          </div>

          {/* Target Machine Selection */}
          <div className="space-y-1.5">
            <Label className="text-xs text-white/80 flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-emerald-400" />
              Target Machine for Split Quantity (Optional)
            </Label>
            <Select value={targetMachineId} onValueChange={(v: string | null) => { if (v !== null) setTargetMachineId(v); }}>
              <SelectTrigger className="bg-zinc-900 border-white/10 text-white">
                <SelectValue placeholder="Keep Same Machine or Select New..." />
              </SelectTrigger>
              <SelectContent className="bg-zinc-900 border-white/10 text-white max-h-56">
                {machines.map((m: any) => (
                  <SelectItem key={m.id} value={String(m.id)}>
                    {m.machineCode} - {m.machineName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Target Operator Selection */}
          <div className="space-y-1.5">
            <Label className="text-xs text-white/80 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-blue-400" />
              Target Operator for Split Quantity (Optional)
            </Label>
            <Select value={targetWorkerId} onValueChange={(v: string | null) => { if (v !== null) setTargetWorkerId(v); }}>
              <SelectTrigger className="bg-zinc-900 border-white/10 text-white">
                <SelectValue placeholder="Keep Same Operator or Select New..." />
              </SelectTrigger>
              <SelectContent className="bg-zinc-900 border-white/10 text-white max-h-56">
                {workers.map((w: any) => (
                  <SelectItem key={w.id} value={String(w.id)}>
                    {w.employeeCode} - {w.firstName} {w.lastName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Reason for Split */}
          <div className="space-y-1.5">
            <Label className="text-xs text-white/80">Reason / Justification</Label>
            <Input
              value={reason}
              onChange={e => setReason(e.target.value)}
              placeholder="e.g. Accelerated production deadline, parallel line execution"
              className="bg-zinc-900 border-white/10 text-white"
            />
          </div>

          <DialogFooter className="pt-4 border-t border-white/10">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              disabled={submitting}
              className="text-white/60 hover:text-white"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting || splitQuantity <= 0 || splitQuantity >= currentQty}
              className="bg-blue-600 hover:bg-blue-500 text-white font-semibold cursor-pointer gap-2"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <GitFork className="w-4 h-4" />}
              Execute Split
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
