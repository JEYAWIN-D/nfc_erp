import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X, Calendar, Layers, Clock, MapPin, Users, Target } from "lucide-react";
import { useShiftMutations } from "../hooks/useShiftMonitoring";
import { useShifts, isAllowedShift } from "../hooks/useShifts";
import { useProductionOrders } from "@/features/production-order/hooks/useProductionOrderData";
import { useFactoryData } from "@/features/factory/hooks/useFactoryData";

interface ShiftSchedulingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ShiftSchedulingModal({ isOpen, onClose }: ShiftSchedulingModalProps) {
  const { createSchedule } = useShiftMutations();
  const { data: rawShifts = [] } = useShifts();
  const shifts = rawShifts.filter(isAllowedShift);
  const { orders = [] } = useProductionOrders();
  const { config } = useFactoryData();
  const floors = config?.buildings?.[0]?.floors || [];

  const [productionOrderId, setProductionOrderId] = useState<number | "">("");
  const [shiftId, setShiftId] = useState<number | "">("");
  const [scheduleDate, setScheduleDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState<string>("");
  const [recurrence, setRecurrence] = useState<"ONCE" | "DAILY" | "WEEKLY" | "ALTERNATING">("ONCE");
  const [factoryName, setFactoryName] = useState<string>("Main Factory");
  const [unitName, setUnitName] = useState<string>("Unit 1");
  const [floorId, setFloorId] = useState<number | "">("");
  const [productionRow, setProductionRow] = useState<string>("Row A (A1-A10)");
  const [targetQuantity, setTargetQuantity] = useState<number>(500);
  const [assignedSupervisor, setAssignedSupervisor] = useState<string>("Production Supervisor");
  const [remarks, setRemarks] = useState<string>("");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productionOrderId || !shiftId) return;

    await createSchedule.mutateAsync({
      productionOrderId: Number(productionOrderId),
      shiftId: Number(shiftId),
      scheduleDate,
      endDate: endDate || null,
      recurrence,
      factoryName,
      unitName,
      floorId: floorId ? Number(floorId) : null,
      productionRow,
      targetQuantity: Number(targetQuantity),
      assignedSupervisor,
      remarks,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-card border border-border text-card-foreground rounded-2xl max-w-xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-muted/30">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">Schedule Production Order to Shift</h3>
              <p className="text-xs text-muted-foreground">Supports Single, Multiple, Alternating, and Recurring Shift Scenarios (A - F)</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* Order selection */}
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-blue-500" /> Production Order *
            </Label>
            <select
              value={productionOrderId}
              onChange={(e) => setProductionOrderId(Number(e.target.value))}
              required
              className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-emerald-500"
            >
              <option value="">-- Choose Production Order --</option>
              {orders.map((o: any) => (
                <option key={o.id} value={o.id}>
                  {o.orderNumber} — {o.styleName} ({o.buyerName}) • Planned: {o.plannedQuantity} pcs
                </option>
              ))}
            </select>
          </div>

          {/* Shift selection & Recurrence */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-500" /> Target Shift *
              </Label>
              <select
                value={shiftId}
                onChange={(e) => setShiftId(Number(e.target.value))}
                required
                className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-emerald-500"
              >
                <option value="">-- Choose Shift --</option>
                {shifts.map((s: any) => (
                  <option key={s.id} value={s.id}>
                    {s.shiftName} ({s.startTime} - {s.endTime})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Allocation Pattern (Scenario)</Label>
              <select
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as any)}
                className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-emerald-500"
              >
                <option value="ONCE">Single Shift (Scenario A)</option>
                <option value="DAILY">Daily Multi-Shift (Scenario B)</option>
                <option value="WEEKLY">Weekly Recurring</option>
                <option value="ALTERNATING">Alternating Day/Night (Scenario C)</option>
              </select>
            </div>
          </div>

          {/* Date range */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Start Date *</Label>
              <Input
                type="date"
                value={scheduleDate}
                onChange={(e) => setScheduleDate(e.target.value)}
                required
                className="bg-background border-border text-foreground"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">End Date (Optional for recurring)</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-background border-border text-foreground"
              />
            </div>
          </div>

          {/* Location & Row */}
          <div className="p-3.5 rounded-xl bg-muted/40 border border-border space-y-3">
            <Label className="text-xs text-emerald-500 font-semibold flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" /> Production Location & Row Allocation
            </Label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-[11px] text-muted-foreground block mb-1">Factory / Unit</Label>
                <Input
                  value={`${factoryName} / ${unitName}`}
                  onChange={(e) => setFactoryName(e.target.value)}
                  className="bg-background border-border text-xs text-foreground h-8"
                />
              </div>
              <div>
                <Label className="text-[11px] text-muted-foreground block mb-1">Floor</Label>
                <select
                  value={floorId}
                  onChange={(e) => setFloorId(Number(e.target.value))}
                  className="w-full bg-background border border-border rounded-lg px-2.5 py-1 text-xs text-foreground h-8 focus:outline-none"
                >
                  <option value="">-- Choose Floor --</option>
                  {floors.map((f: any) => (
                    <option key={f.id} value={f.id}>
                      {f.name} (Floor {f.floorNumber})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <Label className="text-[11px] text-muted-foreground block mb-1">Assigned Production Row (e.g. A1, A2, Row A)</Label>
              <Input
                value={productionRow}
                onChange={(e) => setProductionRow(e.target.value)}
                placeholder="e.g. Row A (A1-A10)"
                className="bg-background border-border text-xs text-foreground h-8"
              />
            </div>
          </div>

          {/* Targets & Supervisor */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-rose-500" /> Shift Target Qty (pcs) *
              </Label>
              <Input
                type="number"
                value={targetQuantity}
                onChange={(e) => setTargetQuantity(Number(e.target.value))}
                min={0}
                required
                className="bg-background border-border text-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-purple-500" /> Assigned Supervisor
              </Label>
              <Input
                type="text"
                value={assignedSupervisor}
                onChange={(e) => setAssignedSupervisor(e.target.value)}
                placeholder="Supervisor Name"
                className="bg-background border-border text-foreground"
              />
            </div>
          </div>

          {/* Remarks */}
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Operation / Shift Schedule Notes</Label>
            <Input
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Operation: Stitching run in morning shift, finishing in night shift"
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
              disabled={createSchedule.isPending}
              className="bg-emerald-600 hover:bg-emerald-500 font-semibold text-white shadow-lg shadow-emerald-600/20"
            >
              {createSchedule.isPending ? "Scheduling..." : "Confirm Shift Allocation"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
