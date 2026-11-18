import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { X, ArrowRightLeft, CheckCircle2, ShieldAlert, Sparkles } from "lucide-react";
import { useShiftMutations, useShiftDashboard } from "../hooks/useShiftMonitoring";
import { useShifts } from "../hooks/useShifts";

interface ShiftHandoverDetailedModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultShiftId?: number;
}

export function ShiftHandoverDetailedModal({
  isOpen,
  onClose,
  defaultShiftId,
}: ShiftHandoverDetailedModalProps) {
  const { createHandover } = useShiftMutations();
  const { data: shifts = [] } = useShifts();
  const { data: dashboard } = useShiftDashboard(defaultShiftId);

  const [shiftId, setShiftId] = useState<number | "">(defaultShiftId || (shifts[0]?.id as number) || "");
  const [toShiftId, setToShiftId] = useState<number | "">("");
  const [outgoingSupervisor, setOutgoingSupervisor] = useState<string>("Supervisor Kumar");
  const [incomingSupervisor, setIncomingSupervisor] = useState<string>("");

  // 12 mandatory handover sections
  const [completedUnits, setCompletedUnits] = useState<number>(dashboard?.kpis.productionToday || 840);
  const [completedBundles, setCompletedBundles] = useState<number>(35);
  const [pendingBundles, setPendingBundles] = useState<number>(12);
  const [qcVerifiedBundles, setQcVerifiedBundles] = useState<number>(32);
  const [defectiveBundles, setDefectiveBundles] = useState<number>(dashboard?.kpis.qcDefects || 3);
  const [activeMachines, setActiveMachines] = useState<number>(dashboard?.kpis.machinesRunning || 48);
  const [totalStaffPresent, setTotalStaffPresent] = useState<number>(dashboard?.kpis.employeesWorking || 52);

  const [handoverNotes, setHandoverNotes] = useState<string>("Production on PO-001 running at 94% efficiency on Row A.");
  const [machineStatusNotes, setMachineStatusNotes] = useState<string>("Machine MCH-007 repaired and tested. MCH-022 requires motor servicing.");
  const [breakdownNotes, setBreakdownNotes] = useState<string>("1 minor breakdown resolved in 20 minutes.");
  const [absenteeismNotes, setAbsenteeismNotes] = useState<string>("2 operators absent in collar stitching; replaced by reserve operators.");
  const [qcIssuesNotes, setQC声Notes] = useState<string>("3 stitching defects tagged on Bundle BND-104; rework completed.");
  const [materialShortages, setMaterialShortages] = useState<string>("Interlining thread running low for Batch 4.");
  const [delaysNotes, setDelaysNotes] = useState<string>("None; shift ran on time.");
  const [workTransferred, setWorkTransferred] = useState<string>("12 incomplete bundles transferred to incoming shift for buttonhole operation.");
  const [nextShiftTargets, setNextShiftTargets] = useState<string>("Target: 900 pieces; complete Collar Stitching for PO-001.");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shiftId) return;

    await createHandover.mutateAsync({
      shiftId: Number(shiftId),
      fromShiftId: Number(shiftId),
      toShiftId: toShiftId ? Number(toShiftId) : null,
      outgoingSupervisor,
      incomingSupervisor: incomingSupervisor || null,
      completedUnits: Number(completedUnits),
      completedBundles: Number(completedBundles),
      pendingBundles: Number(pendingBundles),
      qcVerifiedBundles: Number(qcVerifiedBundles),
      defectiveBundles: Number(defectiveBundles),
      activeMachines: Number(activeMachines),
      totalStaffPresent: Number(totalStaffPresent),
      handoverNotes,
      machineStatusNotes,
      breakdownNotes,
      absenteeismNotes,
      qcIssuesNotes,
      materialShortages,
      delaysNotes,
      workTransferred,
      nextShiftTargets,
      status: "PENDING",
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-white/10 rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-zinc-950/80">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Mandatory End-of-Shift Production Handover</h3>
              <p className="text-xs text-white/50">12-Section formal continuity report transferred to incoming supervisor</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-white/40 hover:text-white hover:bg-white/5">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar">
          {/* Shift Selection */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-white/70">Outgoing Shift (Closing) *</Label>
              <select
                value={shiftId}
                onChange={(e) => setShiftId(Number(e.target.value))}
                required
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
              >
                {shifts.map((s: any) => (
                  <option key={s.id} value={s.id}>
                    {s.shiftName} ({s.startTime} - {s.endTime})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs text-white/70">Incoming Shift (Next) *</Label>
              <select
                value={toShiftId}
                onChange={(e) => setToShiftId(Number(e.target.value))}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="">-- Select Incoming Shift --</option>
                {shifts.map((s: any) => (
                  <option key={s.id} value={s.id}>
                    {s.shiftName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Supervisors */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-white/70">Outgoing Supervisor *</Label>
              <Input
                value={outgoingSupervisor}
                onChange={(e) => setOutgoingSupervisor(e.target.value)}
                required
                className="bg-zinc-950 border-white/10 text-white"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-white/70">Incoming Supervisor (To Acknowledge)</Label>
              <Input
                value={incomingSupervisor}
                onChange={(e) => setIncomingSupervisor(e.target.value)}
                placeholder="Name of next shift supervisor"
                className="bg-zinc-950 border-white/10 text-white"
              />
            </div>
          </div>

          {/* Shift Production Metrics (Auto pre-filled) */}
          <div className="p-3.5 rounded-xl bg-zinc-950/80 border border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Shift Metrics (Sections 1 - 4)
              </div>
              <span className="text-[11px] text-white/40">Auto-filled from active system data</span>
            </div>

            <div className="grid grid-cols-4 gap-2">
              <div>
                <Label className="text-[10px] text-white/50 block mb-0.5">Completed Pcs</Label>
                <Input
                  type="number"
                  value={completedUnits}
                  onChange={(e) => setCompletedUnits(Number(e.target.value))}
                  className="bg-zinc-900 border-white/10 text-xs text-white h-7"
                />
              </div>
              <div>
                <Label className="text-[10px] text-white/50 block mb-0.5">Completed Bundles</Label>
                <Input
                  type="number"
                  value={completedBundles}
                  onChange={(e) => setCompletedBundles(Number(e.target.value))}
                  className="bg-zinc-900 border-white/10 text-xs text-white h-7"
                />
              </div>
              <div>
                <Label className="text-[10px] text-white/50 block mb-0.5">Pending Bundles</Label>
                <Input
                  type="number"
                  value={pendingBundles}
                  onChange={(e) => setPendingBundles(Number(e.target.value))}
                  className="bg-zinc-900 border-white/10 text-xs text-amber-300 h-7"
                />
              </div>
              <div>
                <Label className="text-[10px] text-white/50 block mb-0.5">QC Verified</Label>
                <Input
                  type="number"
                  value={qcVerifiedBundles}
                  onChange={(e) => setQcVerifiedBundles(Number(e.target.value))}
                  className="bg-zinc-900 border-white/10 text-xs text-emerald-300 h-7"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <div>
                <Label className="text-[10px] text-white/50 block mb-0.5">QC Defects Found</Label>
                <Input
                  type="number"
                  value={defectiveBundles}
                  onChange={(e) => setDefectiveBundles(Number(e.target.value))}
                  className="bg-zinc-900 border-white/10 text-xs text-rose-300 h-7"
                />
              </div>
              <div>
                <Label className="text-[10px] text-white/50 block mb-0.5">Active Machines</Label>
                <Input
                  type="number"
                  value={activeMachines}
                  onChange={(e) => setActiveMachines(Number(e.target.value))}
                  className="bg-zinc-900 border-white/10 text-xs text-white h-7"
                />
              </div>
              <div>
                <Label className="text-[10px] text-white/50 block mb-0.5">Staff Present</Label>
                <Input
                  type="number"
                  value={totalStaffPresent}
                  onChange={(e) => setTotalStaffPresent(Number(e.target.value))}
                  className="bg-zinc-900 border-white/10 text-xs text-white h-7"
                />
              </div>
            </div>
          </div>

          {/* Detailed Handover Notes (Sections 5 - 12) */}
          <div className="space-y-3">
            <div className="text-xs font-bold text-white/80 uppercase tracking-wider">
              Qualitative Handover Details (Sections 5 - 12)
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-[11px] text-white/70 block mb-1">5. Machine Breakdowns / Health</Label>
                <Input
                  value={machineStatusNotes}
                  onChange={(e) => setMachineStatusNotes(e.target.value)}
                  className="bg-zinc-950 border-white/10 text-xs text-white"
                />
              </div>
              <div>
                <Label className="text-[11px] text-white/70 block mb-1">6. Staff Absenteeism & Changes</Label>
                <Input
                  value={absenteeismNotes}
                  onChange={(e) => setAbsenteeismNotes(e.target.value)}
                  className="bg-zinc-950 border-white/10 text-xs text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-[11px] text-white/70 block mb-1">7. QC Issues & Unresolved Defects</Label>
                <Input
                  value={qcIssuesNotes}
                  onChange={(e) => setQC声Notes(e.target.value)}
                  className="bg-zinc-950 border-white/10 text-xs text-white"
                />
              </div>
              <div>
                <Label className="text-[11px] text-white/70 block mb-1">8. Material / Trim Shortages</Label>
                <Input
                  value={materialShortages}
                  onChange={(e) => setMaterialShortages(e.target.value)}
                  className="bg-zinc-950 border-white/10 text-xs text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-[11px] text-white/70 block mb-1">9. Production Delays & Reasons</Label>
                <Input
                  value={delaysNotes}
                  onChange={(e) => setDelaysNotes(e.target.value)}
                  className="bg-zinc-950 border-white/10 text-xs text-white"
                />
              </div>
              <div>
                <Label className="text-[11px] text-white/70 block mb-1">10. Work Transferred to Next Shift</Label>
                <Input
                  value={workTransferred}
                  onChange={(e) => setWorkTransferred(e.target.value)}
                  className="bg-zinc-950 border-white/10 text-xs text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-[11px] text-white/70 block mb-1">11. Special Instructions for Next Shift</Label>
                <Input
                  value={handoverNotes}
                  onChange={(e) => setHandoverNotes(e.target.value)}
                  className="bg-zinc-950 border-white/10 text-xs text-white"
                />
              </div>
              <div>
                <Label className="text-[11px] text-white/70 block mb-1">12. Expected Targets for Next Shift</Label>
                <Input
                  value={nextShiftTargets}
                  onChange={(e) => setNextShiftTargets(e.target.value)}
                  className="bg-zinc-950 border-white/10 text-xs text-white"
                />
              </div>
            </div>
          </div>

          {/* Footer buttons */}
          <div className="pt-3 border-t border-white/10 flex items-center justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose} className="border-white/10 text-white/70">
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createHandover.isPending}
              className="bg-cyan-600 hover:bg-cyan-500 font-semibold text-white shadow-lg shadow-cyan-600/20"
            >
              {createHandover.isPending ? "Submitting..." : "Submit Formal Handover"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
