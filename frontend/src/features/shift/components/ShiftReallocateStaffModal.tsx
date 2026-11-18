import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X, ArrowRightLeft, ShieldAlert } from "lucide-react";
import { useShiftMutations } from "../hooks/useShiftMonitoring";
import { useShifts } from "../hooks/useShifts";
import { useMachines } from "@/features/machine/hooks/useMachines";
import { useOperations } from "@/features/operation/hooks/useOperations";
import type { ShiftStaffMember } from "../types/shift.types";

interface ShiftReallocateStaffModalProps {
  isOpen: boolean;
  onClose: () => void;
  staffMember?: ShiftStaffMember | null;
}

export function ShiftReallocateStaffModal({
  isOpen,
  onClose,
  staffMember,
}: ShiftReallocateStaffModalProps) {
  const { reallocateStaff } = useShiftMutations();
  const { data: shifts = [] } = useShifts();
  const { data: machines = [] } = useMachines();
  const { data: operations = [] } = useOperations();

  const [targetShiftId, setTargetShiftId] = useState<number | "">("");
  const [targetMachineId, setTargetMachineId] = useState<number | "">("");
  const [targetOperationId, setTargetOperationId] = useState<number | "">("");
  const [reason, setReason] = useState<string>("Absent worker replacement");
  const [authorizedBy, setAuthorizedBy] = useState<string>("Floor Supervisor");

  if (!isOpen || !staffMember) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetShiftId) return;

    await reallocateStaff.mutateAsync({
      workerId: staffMember.id,
      targetShiftId: Number(targetShiftId),
      targetMachineId: targetMachineId ? Number(targetMachineId) : null,
      targetOperationId: targetOperationId ? Number(targetOperationId) : null,
      reason,
      authorizedBy,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-white/10 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-zinc-950/80">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Reallocate Operator / Change Shift</h3>
              <p className="text-xs text-white/50">Safe reallocation with automatic double-booking prevention</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-white/40 hover:text-white hover:bg-white/5">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* Current Operator Details */}
          <div className="p-3.5 rounded-xl bg-zinc-950 border border-white/10">
            <div className="text-xs font-semibold text-white/70">Selected Operator:</div>
            <div className="text-sm font-bold text-white mt-0.5">
              {staffMember.name} ({staffMember.employeeCode})
            </div>
            <div className="text-xs text-white/50 mt-1 flex items-center gap-3">
              <span>Current Shift: <b className="text-cyan-400">{staffMember.shift}</b></span>
              <span>Machine: <b className="text-amber-400">{staffMember.machineNumber}</b></span>
            </div>
          </div>

          {/* Target Shift */}
          <div className="space-y-1.5">
            <Label className="text-xs text-white/70">Target Shift *</Label>
            <select
              value={targetShiftId}
              onChange={(e) => setTargetShiftId(Number(e.target.value))}
              required
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
            >
              <option value="">-- Choose New Shift --</option>
              {shifts.map((s: any) => (
                <option key={s.id} value={s.id}>
                  {s.shiftName} ({s.startTime} - {s.endTime})
                </option>
              ))}
            </select>
          </div>

          {/* Target Machine */}
          <div className="space-y-1.5">
            <Label className="text-xs text-white/70">Target Machine (Optional / Retain/Change)</Label>
            <select
              value={targetMachineId}
              onChange={(e) => setTargetMachineId(Number(e.target.value))}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
            >
              <option value="">-- Keep Current or Unassigned --</option>
              {machines.map((m: any) => (
                <option key={m.id} value={m.id}>
                  {m.machineCode} — {m.machineName}
                </option>
              ))}
            </select>
          </div>

          {/* Target Operation */}
          <div className="space-y-1.5">
            <Label className="text-xs text-white/70">Target Operation</Label>
            <select
              value={targetOperationId}
              onChange={(e) => setTargetOperationId(Number(e.target.value))}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
            >
              <option value="">-- Select Operation --</option>
              {operations.map((op: any) => (
                <option key={op.id} value={op.id}>
                  {op.operationCode} — {op.operationName}
                </option>
              ))}
            </select>
          </div>

          {/* Reason */}
          <div className="space-y-1.5">
            <Label className="text-xs text-white/70">Reason for Reallocation *</Label>
            <Input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Absent worker replacement, emergency production rush"
              required
              className="bg-zinc-950 border-white/10 text-white"
            />
          </div>

          {/* Authorized By */}
          <div className="space-y-1.5">
            <Label className="text-xs text-white/70">Authorized By (Supervisor Name)</Label>
            <Input
              value={authorizedBy}
              onChange={(e) => setAuthorizedBy(e.target.value)}
              className="bg-zinc-950 border-white/10 text-white"
            />
          </div>

          {/* Alert notice */}
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
            <div>
              <b>Conflict Prevention:</b> Moving this operator will automatically release their previous machine assignment to prevent overlapping or duplicate operator assignments.
            </div>
          </div>

          {/* Footer buttons */}
          <div className="pt-3 border-t border-white/10 flex items-center justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose} className="border-white/10 text-white/70">
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={reallocateStaff.isPending}
              className="bg-cyan-600 hover:bg-cyan-500 font-semibold text-white shadow-lg shadow-cyan-600/20"
            >
              {reallocateStaff.isPending ? "Reallocating..." : "Confirm Reallocation"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
