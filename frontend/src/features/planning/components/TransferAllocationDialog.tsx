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
import { Textarea } from "@/components/ui/textarea";
import { useLivePlanningResources } from "../hooks/useLivePlanningResources";
import { useShifts } from "@/features/shift/hooks/useShifts";
import { planningService } from "../services/planning.service";
import type { ProductionTask } from "../types/planning.types";
import { toast } from "sonner";
import { Loader2, ArrowRightLeft, Cpu, User, AlertTriangle } from "lucide-react";

interface TransferAllocationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  task: ProductionTask | null;
  onSuccess: () => void;
}

export function TransferAllocationDialog({
  isOpen,
  onClose,
  task,
  onSuccess,
}: TransferAllocationDialogProps) {
  const { data: resources } = useLivePlanningResources();
  const { data: shifts = [] } = useShifts();

  const [targetMachineId, setTargetMachineId] = useState<string>("");
  const [targetWorkerId, setTargetWorkerId] = useState<string>("");
  const [targetShiftId, setTargetShiftId] = useState<string>("");
  const [reason, setReason] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  if (!task) return null;

  const machines = resources?.machines || [];
  const workers = resources?.workers || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!reason.trim()) {
      toast.error("Please provide a mandatory reason for the transfer (e.g., breakdown or worker absence)");
      return;
    }

    if (!targetMachineId && !targetWorkerId && !targetShiftId) {
      toast.error("Please select at least a new target machine, operator, or shift");
      return;
    }

    try {
      setSubmitting(true);
      await planningService.transferTask(task.id, {
        targetMachineId: targetMachineId ? Number(targetMachineId) : undefined,
        targetWorkerId: targetWorkerId ? Number(targetWorkerId) : undefined,
        targetShiftId: targetShiftId ? Number(targetShiftId) : undefined,
        reason: reason.trim(),
      });

      toast.success("Allocation transferred successfully and audit logged");
      onSuccess();
      onClose();
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || "Failed to transfer allocation";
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
            <ArrowRightLeft className="w-5 h-5 text-amber-400" />
            Transfer Allocation
          </DialogTitle>
          <DialogDescription className="text-white/60">
            Reassign task <strong className="text-white font-mono">{task.taskId}</strong> due to machine breakdown, worker absence, or production rebalancing.
          </DialogDescription>
        </DialogHeader>

        {/* Current Allocation Details */}
        <div className="bg-amber-950/20 border border-amber-500/20 rounded-xl p-3 text-xs space-y-1.5 my-2">
          <div className="flex justify-between">
            <span className="text-white/50">Current Machine:</span>
            <span className="text-white font-mono">{task.machine?.machineCode || "None"} - {task.machine?.machineName || "N/A"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-white/50">Current Operator:</span>
            <span className="text-white font-medium">{task.worker?.firstName ? `${task.worker.firstName} ${task.worker.lastName || ""}` : "Unassigned"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-white/50">Target Quantity:</span>
            <span className="text-amber-300 font-mono font-bold">{task.targetQuantity} pcs</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {/* Target Machine Selection */}
          <div className="space-y-1.5">
            <Label className="text-xs text-white/80 flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-emerald-400" />
              Transfer to New Machine
            </Label>
            <Select value={targetMachineId} onValueChange={(v: string | null) => { if (v !== null) setTargetMachineId(v); }}>
              <SelectTrigger className="bg-zinc-900 border-white/10 text-white">
                <SelectValue placeholder="Keep current or select new machine..." />
              </SelectTrigger>
              <SelectContent className="bg-zinc-900 border-white/10 text-white max-h-56">
                {machines.map((m: any) => (
                  <SelectItem key={m.id} value={String(m.id)}>
                    {m.machineCode} - {m.machineName} {m.room ? `(${m.room.name})` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Target Operator Selection */}
          <div className="space-y-1.5">
            <Label className="text-xs text-white/80 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-blue-400" />
              Transfer to New Operator / Staff
            </Label>
            <Select value={targetWorkerId} onValueChange={(v: string | null) => { if (v !== null) setTargetWorkerId(v); }}>
              <SelectTrigger className="bg-zinc-900 border-white/10 text-white">
                <SelectValue placeholder="Keep current or select new worker..." />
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

          {/* Target Shift Selection */}
          <div className="space-y-1.5">
            <Label className="text-xs text-white/80">New Production Shift (Optional)</Label>
            <Select value={targetShiftId} onValueChange={(v: string | null) => { if (v !== null) setTargetShiftId(v); }}>
              <SelectTrigger className="bg-zinc-900 border-white/10 text-white">
                <SelectValue placeholder="Keep current or select new shift..." />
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

          {/* Mandatory Reason */}
          <div className="space-y-1.5">
            <Label className="text-xs text-white/90 flex items-center gap-1 text-amber-400">
              <AlertTriangle className="w-3.5 h-3.5" />
              Mandatory Reason for Transfer *
            </Label>
            <Textarea
              value={reason}
              onChange={e => setReason(e.target.value)}
              placeholder="e.g. Machine motor breakdown on row 2; or Worker on sudden medical leave"
              className="bg-zinc-900 border-white/10 text-white min-h-[80px]"
              required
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
              disabled={submitting || !reason.trim() || (!targetMachineId && !targetWorkerId && !targetShiftId)}
              className="bg-amber-600 hover:bg-amber-500 text-white font-semibold cursor-pointer gap-2"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRightLeft className="w-4 h-4" />}
              Execute Transfer
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
