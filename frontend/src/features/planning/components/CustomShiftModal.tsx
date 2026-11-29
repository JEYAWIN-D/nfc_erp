import React, { useState } from "react";
import { X, Clock, Plus, Sparkles, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useCreateShift } from "@/features/shift/hooks/useCreateShift";
import { useQueryClient } from "@tanstack/react-query";

interface CustomShiftModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingShifts?: any[];
  onShiftCreatedAndSelected?: (newShiftId: number) => void;
}

export function CustomShiftModal({
  isOpen,
  onClose,
  existingShifts = [],
  onShiftCreatedAndSelected,
}: CustomShiftModalProps) {
  const createMutation = useCreateShift();
  const queryClient = useQueryClient();

  const nextCodeNum = existingShifts.filter((s: any) =>
    (s.shiftCode || "").toUpperCase().startsWith("CUST")
  ).length + 2;

  const [shiftName, setShiftName] = useState(`Custom Shift ${nextCodeNum}`);
  const [shiftCode, setShiftCode] = useState(`CUST-0${nextCodeNum}`);
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("16:30");
  const [breakStart, setBreakStart] = useState("12:30");
  const [breakEnd, setBreakEnd] = useState("13:00");
  const [workingHours, setWorkingHours] = useState(8);
  const [remarks, setRemarks] = useState("Custom shift created from Planning Center");

  if (!isOpen) return null;

  const handleApplyPreset = (name: string, code: string, start: string, end: string, bStart: string, bEnd: string) => {
    setShiftName(name);
    setShiftCode(code);
    setStartTime(start);
    setEndTime(end);
    setBreakStart(bStart);
    setBreakEnd(bEnd);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Strict validation: Only General Shift or Custom Shift allowed
    const lowerName = shiftName.toLowerCase();
    if (!lowerName.includes("custom") && !lowerName.includes("general")) {
      toast.error("Only General Shift or Custom Shift naming is permitted.");
      return;
    }

    try {
      const payload: any = {
        shiftName: shiftName.trim(),
        shiftCode: shiftCode.trim().toUpperCase(),
        startTime,
        endTime,
        breakStart,
        breakEnd,
        gracePeriodMinutes: 15,
        workingHours: Number(workingHours) || 8,
        actualWorkingHours: Number(workingHours) || 8,
        overtimeEnabled: false,
        overtimeThresholdMinutes: 30,
        factoryName: "Main Factory",
        unitName: "Unit 1",
        shiftSupervisor: "Shift Supervisor",
        isOvernight: false,
        status: "ACTIVE",
        remarks,
      };

      const created = await createMutation.mutateAsync(payload);
      queryClient.invalidateQueries({ queryKey: ["shifts"] });
      queryClient.invalidateQueries({ queryKey: ["planning", "resources"] });

      if (created?.id && onShiftCreatedAndSelected) {
        onShiftCreatedAndSelected(Number(created.id));
      }
      toast.success(`Created & selected "${payload.shiftName}"`);
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || "Failed to create custom shift");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-card border border-border text-card-foreground rounded-2xl max-w-lg w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-muted/30">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">Configure Custom Shift</h3>
              <p className="text-xs text-muted-foreground">Add and schedule custom shift hours for production planning</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Presets */}
        <div className="px-6 pt-4">
          <Label className="text-xs text-muted-foreground block mb-2">Quick Presets</Label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleApplyPreset("Custom Shift 1", "CUST-01", "08:00", "16:30", "12:30", "13:00")}
              className="px-3 py-2 text-left rounded-xl bg-muted/50 hover:bg-muted border border-border text-xs transition-colors cursor-pointer"
            >
              <div className="font-semibold text-foreground">Custom Shift 1</div>
              <div className="text-[11px] text-muted-foreground font-mono">08:00 – 16:30 (8 hrs)</div>
            </button>
            <button
              type="button"
              onClick={() => handleApplyPreset("Custom Shift 2", "CUST-02", "10:00", "18:30", "13:30", "14:00")}
              className="px-3 py-2 text-left rounded-xl bg-muted/50 hover:bg-muted border border-border text-xs transition-colors cursor-pointer"
            >
              <div className="font-semibold text-foreground">Custom Shift 2</div>
              <div className="text-[11px] text-muted-foreground font-mono">10:00 – 18:30 (8 hrs)</div>
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Shift Name *</Label>
              <Input
                value={shiftName}
                onChange={(e) => setShiftName(e.target.value)}
                placeholder="e.g. Custom Shift 2"
                required
                className="bg-background border-border text-foreground"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Shift Code *</Label>
              <Input
                value={shiftCode}
                onChange={(e) => setShiftCode(e.target.value)}
                placeholder="e.g. CUST-02"
                required
                className="bg-background border-border text-foreground font-mono uppercase"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Start Time *</Label>
              <Input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                className="bg-background border-border text-foreground font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">End Time *</Label>
              <Input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
                className="bg-background border-border text-foreground font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Break Start (Optional)</Label>
              <Input
                type="time"
                value={breakStart}
                onChange={(e) => setBreakStart(e.target.value)}
                className="bg-background border-border text-foreground font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Break End (Optional)</Label>
              <Input
                type="time"
                value={breakEnd}
                onChange={(e) => setBreakEnd(e.target.value)}
                className="bg-background border-border text-foreground font-mono"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Working Hours</Label>
            <Input
              type="number"
              step="0.5"
              value={workingHours}
              onChange={(e) => setWorkingHours(Number(e.target.value))}
              min={1}
              max={24}
              className="bg-background border-border text-foreground font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Notes / Scope</Label>
            <Input
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. For urgent order planning"
              className="bg-background border-border text-foreground"
            />
          </div>

          {/* Footer buttons */}
          <div className="pt-3 border-t border-border flex items-center justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="border-border text-muted-foreground"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending}
              className="bg-emerald-600 hover:bg-emerald-500 font-semibold text-white shadow-lg shadow-emerald-600/20"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              {createMutation.isPending ? "Creating..." : "Create & Select Shift"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
