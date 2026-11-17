import React, { useState, useEffect, useMemo } from "react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useOperations } from "@/features/operation/hooks/useOperations";
import { useLivePlanningResources } from "../hooks/useLivePlanningResources";
import { useShifts } from "@/features/shift/hooks/useShifts";
import { floorService } from "@/features/factory-layout/services/floor.service";
import { planningService } from "../services/planning.service";
import type { ProductionOrder } from "@/features/production-order/types/production-order.types";
import type { Floor, Room } from "@/features/factory-layout/types/factory-layout.types";
import { toast } from "sonner";
import { Loader2, Plus, Cpu, User, MapPin, Layers, Clock, AlertCircle } from "lucide-react";

interface AddAllocationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  order: ProductionOrder;
  onSuccess: () => void;
}

export function AddAllocationDialog({
  isOpen,
  onClose,
  order,
  onSuccess
}: AddAllocationDialogProps) {
  const { data: operations = [], isLoading: loadingOps } = useOperations({ status: "ACTIVE" });
  const { data: resources, isLoading: loadingResources } = useLivePlanningResources();
  const { data: shifts = [], isLoading: loadingShifts } = useShifts();

  const [floors, setFloors] = useState<Floor[]>([]);
  const [loadingFloors, setLoadingFloors] = useState(false);

  // Form states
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
  const [submitting, setSubmitting] = useState(false);

  // Load floors on dialog open
  useEffect(() => {
    if (isOpen) {
      setLoadingFloors(true);
      floorService.getAll()
        .then(data => setFloors(data || []))
        .catch(err => console.error("Failed to load floors:", err))
        .finally(() => setLoadingFloors(false));

      setTargetQuantity(
        order.pendingAllocationQuantity && order.pendingAllocationQuantity > 0 
          ? order.pendingAllocationQuantity 
          : 100
      );
      setSelectedMachineId("");
      setSelectedWorkerId("");
      setSelectedOperationId("");
      setSelectedShiftId("");
      setRemarks("");
    }
  }, [isOpen, order]);

  // Derived rooms based on floor selection
  const availableRooms = useMemo(() => {
    if (selectedFloorId === "all") {
      return floors.flatMap(f => (f as any).rooms || []);
    }
    const floor = floors.find(f => String(f.id) === selectedFloorId);
    return (floor as any)?.rooms || [];
  }, [floors, selectedFloorId]);

  // Available machines filtered by room/floor if selected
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

  const maxAllowedQuantity = order.pendingAllocationQuantity ?? order.targetQuantity ?? 1000;

  const handleSubmit = async (e: React.FormEvent) => {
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
      toast.error("Please select an operator / staff");
      return;
    }
    if (!targetQuantity || targetQuantity <= 0) {
      toast.error("Please enter a valid target quantity (> 0)");
      return;
    }

    try {
      setSubmitting(true);
      await planningService.createTask({
        productionOrderId: Number(order.id),
        operationId: Number(selectedOperationId),
        machineId: Number(selectedMachineId),
        workerId: Number(selectedWorkerId),
        shiftId: selectedShiftId ? Number(selectedShiftId) : undefined,
        departmentId: 1, // Default stitching department
        targetQuantity: Number(targetQuantity),
        estimatedTime: Number(estimatedTime) || 60,
        remarks: remarks || `Allocated for order ${order.orderNumber}`,
      });

      toast.success("Resource allocated successfully");
      onSuccess();
      onClose();
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || "Failed to allocate resource";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={open => !open && onClose()}>
      <DialogContent className="max-w-2xl bg-zinc-950 border-white/10 text-white max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold flex items-center gap-2">
            <Plus className="w-5 h-5 text-blue-400" />
            Add Resource Allocation
          </DialogTitle>
          <DialogDescription className="text-white/60">
            Allocate floor, room, machine, operator, and operation sequence for order <strong className="text-white font-mono">{order.orderNumber}</strong>.
          </DialogDescription>
        </DialogHeader>

        {/* Order Pending Summary Banner */}
        <div className="bg-blue-950/30 border border-blue-500/20 rounded-xl p-3.5 flex items-center justify-between text-xs my-2">
          <div>
            <span className="text-white/50 block">Customer & Style:</span>
            <span className="text-white font-medium">{order.customerName} - {order.styleName || order.styleNumber}</span>
          </div>
          <div>
            <span className="text-white/50 block">Total Order Qty:</span>
            <span className="text-white font-mono font-bold">{order.targetQuantity?.toLocaleString()}</span>
          </div>
          <div>
            <span className="text-white/50 block">Pending Allocation:</span>
            <span className="text-amber-400 font-mono font-bold text-sm">
              {order.pendingAllocationQuantity?.toLocaleString() ?? 0} pcs
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {/* Operation & Shift Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs text-white/80">Operation *</Label>
              <Select value={selectedOperationId} onValueChange={(v: string | null) => { if (v !== null) setSelectedOperationId(v); }}>
                <SelectTrigger className="bg-zinc-900 border-white/10 text-white">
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

            <div className="space-y-1.5">
              <Label className="text-xs text-white/80">Production Shift</Label>
              <Select value={selectedShiftId} onValueChange={(v: string | null) => { if (v !== null) setSelectedShiftId(v); }}>
                <SelectTrigger className="bg-zinc-900 border-white/10 text-white">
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

          {/* Location Hierarchy Filter: Floor & Room */}
          <div className="p-3 bg-zinc-900/50 rounded-xl border border-white/5 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-400 uppercase tracking-wider">
              <MapPin className="w-3.5 h-3.5" />
              Location Filter (Optional)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-[11px] text-white/60">Floor</Label>
                <Select value={selectedFloorId} onValueChange={(v: string | null) => { if (v !== null) { setSelectedFloorId(v); setSelectedRoomId("all"); } }}>
                  <SelectTrigger className="bg-zinc-950 border-white/10 text-white text-xs h-9">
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
                <Label className="text-[11px] text-white/60">Room</Label>
                <Select value={selectedRoomId} onValueChange={(v: string | null) => { if (v !== null) setSelectedRoomId(v); }}>
                  <SelectTrigger className="bg-zinc-950 border-white/10 text-white text-xs h-9">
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
          </div>

          {/* Machine & Operator Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs text-white/80 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-emerald-400" />
                Target Machine *
              </Label>
              <Select value={selectedMachineId} onValueChange={(v: string | null) => { if (v !== null) setSelectedMachineId(v); }}>
                <SelectTrigger className="bg-zinc-900 border-white/10 text-white">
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

            <div className="space-y-1.5">
              <Label className="text-xs text-white/80 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-blue-400" />
                Assigned Operator / Staff *
              </Label>
              <Select value={selectedWorkerId} onValueChange={(v: string | null) => { if (v !== null) setSelectedWorkerId(v); }}>
                <SelectTrigger className="bg-zinc-900 border-white/10 text-white">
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

          {/* Allocation Quantity & Estimated Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <Label className="text-xs text-white/80">Allocation Quantity (pcs) *</Label>
                {maxAllowedQuantity > 0 && (
                  <button
                    type="button"
                    onClick={() => setTargetQuantity(maxAllowedQuantity)}
                    className="text-[10px] text-blue-400 hover:underline cursor-pointer"
                  >
                    Set Max ({maxAllowedQuantity})
                  </button>
                )}
              </div>
              <Input
                type="number"
                min={1}
                max={maxAllowedQuantity > 0 ? maxAllowedQuantity : undefined}
                value={targetQuantity}
                onChange={e => setTargetQuantity(Number(e.target.value))}
                className="bg-zinc-900 border-white/10 text-white font-mono"
                required
              />
              {targetQuantity > maxAllowedQuantity && maxAllowedQuantity > 0 && (
                <p className="text-[11px] text-amber-400 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  Quantity exceeds pending order quantity ({maxAllowedQuantity}).
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs text-white/80">Estimated Time (mins)</Label>
              <Input
                type="number"
                min={1}
                value={estimatedTime}
                onChange={e => setEstimatedTime(Number(e.target.value))}
                className="bg-zinc-900 border-white/10 text-white font-mono"
              />
            </div>
          </div>

          {/* Remarks */}
          <div className="space-y-1.5">
            <Label className="text-xs text-white/80">Remarks / Instructions (Optional)</Label>
            <Input
              value={remarks}
              onChange={e => setRemarks(e.target.value)}
              placeholder="e.g. Prioritize high-stitch quality, inspect first 50 pieces"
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
              disabled={submitting || !selectedOperationId || !selectedMachineId || !selectedWorkerId || targetQuantity <= 0}
              className="bg-blue-600 hover:bg-blue-500 text-white font-semibold cursor-pointer gap-2"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Confirm Allocation
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
