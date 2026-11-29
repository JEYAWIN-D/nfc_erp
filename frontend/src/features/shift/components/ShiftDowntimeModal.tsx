import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X, Wrench, AlertTriangle } from "lucide-react";
import { useShiftMutations } from "../hooks/useShiftMonitoring";
import { useShifts } from "../hooks/useShifts";
import { useMachines } from "@/features/machine/hooks/useMachines";

interface ShiftDowntimeModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultMachineId?: number;
  defaultShiftId?: number;
}

export function ShiftDowntimeModal({
  isOpen,
  onClose,
  defaultMachineId,
  defaultShiftId,
}: ShiftDowntimeModalProps) {
  const { createDowntime } = useShiftMutations();
  const { data: rawShifts = [] } = useShifts();
  const { data: machines = [] } = useMachines();

  // Strictly filter only General Shift and Custom Shift
  const shifts = rawShifts.filter((s: any) => {
    const name = (s.shiftName || "").toLowerCase();
    const code = (s.shiftCode || "").toLowerCase();
    return name.includes("general") || name.includes("custom") || code.includes("gen") || code.includes("cust");
  });

  const [machineId, setMachineId] = useState<number | "">(defaultMachineId || "");
  const [shiftId, setShiftId] = useState<number | "">(defaultShiftId || (shifts[0]?.id as number) || "");
  const [downtimeType, setDowntimeType] = useState<
    "BREAKDOWN" | "MAINTENANCE" | "IDLE" | "SHIFT_CHANGE" | "POWER_FAILURE" | "MATERIAL_SHORTAGE" | "OTHER"
  >("BREAKDOWN");
  const [reason, setReason] = useState<string>("Needle breakage / Thread tension issue");
  const [reportedBy, setReportedBy] = useState<string>("Floor Operator");
  const [correctiveAction, setCorrectiveAction] = useState<string>("");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!machineId || !shiftId) return;

    await createDowntime.mutateAsync({
      machineId: Number(machineId),
      shiftId: Number(shiftId),
      downtimeType,
      reason,
      reportedBy,
      correctiveAction: correctiveAction || null,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-card border border-border text-card-foreground rounded-2xl max-w-lg w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-muted/40">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-rose-500/10 text-rose-500 border border-rose-500/20">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">Log Machine Stoppage / Downtime</h3>
              <p className="text-xs text-muted-foreground">Capture breakdown, maintenance, idle, and corrective actions</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Machine *</Label>
              <select
                value={machineId}
                onChange={(e) => setMachineId(Number(e.target.value))}
                required
                className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-rose-500"
              >
                <option value="">-- Select Machine --</option>
                {machines.map((m: any) => (
                  <option key={m.id} value={m.id}>
                    {m.machineCode} — {m.machineName}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Shift *</Label>
              <select
                value={shiftId}
                onChange={(e) => setShiftId(Number(e.target.value))}
                required
                className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-rose-500"
              >
                <option value="">-- Select Shift --</option>
                {shifts.map((s: any) => (
                  <option key={s.id} value={s.id}>
                    {s.shiftName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Downtime Category *</Label>
            <select
              value={downtimeType}
              onChange={(e) => setDowntimeType(e.target.value as any)}
              className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-rose-500"
            >
              <option value="BREAKDOWN">Machine Breakdown (Mechanical / Electrical)</option>
              <option value="MAINTENANCE">Scheduled Maintenance</option>
              <option value="IDLE">Idle / No Operator</option>
              <option value="SHIFT_CHANGE">Shift Handover Stoppage</option>
              <option value="MATERIAL_SHORTAGE">Material / Thread Shortage</option>
              <option value="POWER_FAILURE">Power Failure</option>
              <option value="OTHER">Other Issue</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Detailed Stoppage Reason *</Label>
            <Input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Motor heating up, belt broken, needle jam"
              required
              className="bg-background border-border text-foreground"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Reported By *</Label>
            <Input
              value={reportedBy}
              onChange={(e) => setReportedBy(e.target.value)}
              placeholder="Operator / Supervisor Name"
              required
              className="bg-background border-border text-foreground"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Initial Corrective Action (Optional)</Label>
            <Input
              value={correctiveAction}
              onChange={(e) => setCorrectiveAction(e.target.value)}
              placeholder="e.g. Technician notified, needle replaced"
              className="bg-background border-border text-foreground"
            />
          </div>

          {/* Footer buttons */}
          <div className="pt-3 border-t border-border flex items-center justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose} className="border-border text-muted-foreground">
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createDowntime.isPending}
              className="bg-rose-600 hover:bg-rose-500 font-semibold text-white shadow-lg shadow-rose-600/20"
            >
              {createDowntime.isPending ? "Logging..." : "Log Downtime"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
