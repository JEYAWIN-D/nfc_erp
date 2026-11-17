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
import { planningService } from "../services/planning.service";
import type { ProductionTask } from "../types/planning.types";
import { toast } from "sonner";
import { Loader2, CheckCircle2 } from "lucide-react";

interface CompleteAllocationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  task: ProductionTask | null;
  onSuccess: () => void;
}

export function CompleteAllocationDialog({
  isOpen,
  onClose,
  task,
  onSuccess,
}: CompleteAllocationDialogProps) {
  const [completedQuantity, setCompletedQuantity] = useState<number>(() => {
    return task?.targetQuantity || 0;
  });
  const [remarks, setRemarks] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  if (!task) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setSubmitting(true);
      await planningService.completeTask(task.id, {
        completedQuantity: Number(completedQuantity),
        remarks: remarks || `Completed task ${task.taskId}`,
      });

      toast.success(`Task ${task.taskId} marked as completed`);
      onSuccess();
      onClose();
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || "Failed to complete task";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={open => !open && onClose()}>
      <DialogContent className="max-w-md bg-zinc-950 border-white/10 text-white">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            Complete Task Allocation
          </DialogTitle>
          <DialogDescription className="text-white/60">
            Record completion for task <strong className="text-white font-mono">{task.taskId}</strong> ({task.operation?.operationName || "Operation"}).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label className="text-xs text-white/80">Completed Pieces (pcs) *</Label>
            <Input
              type="number"
              min={0}
              value={completedQuantity}
              onChange={e => setCompletedQuantity(Number(e.target.value))}
              className="bg-zinc-900 border-white/10 text-white font-mono text-base"
              required
            />
            <p className="text-[11px] text-white/50">
              Planned target was <strong className="text-white font-mono">{task.targetQuantity} pcs</strong>.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-white/80">Completion Remarks (Optional)</Label>
            <Input
              value={remarks}
              onChange={e => setRemarks(e.target.value)}
              placeholder="e.g. Batch completed on time, 100% QA pass"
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
              disabled={submitting}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer gap-2"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              Mark Completed
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
