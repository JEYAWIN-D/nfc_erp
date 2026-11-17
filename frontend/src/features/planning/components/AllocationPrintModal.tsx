import React, { useState, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { ProductionOrder } from "@/features/production-order/types/production-order.types";
import type { ProductionTask } from "../types/planning.types";
import { Printer, Download, Filter, Building2, MapPin, Layers, Users, Cpu } from "lucide-react";

interface AllocationPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: ProductionOrder | null;
  tasks: ProductionTask[];
}

type ReportType =
  | "ORDER_WISE"
  | "UNIT_WISE"
  | "FLOOR_WISE"
  | "ROOM_WISE"
  | "WORKSTATION_WISE"
  | "POSITION_WISE"
  | "MACHINE_WISE"
  | "STAFF_WISE";

export function AllocationPrintModal({
  isOpen,
  onClose,
  order,
  tasks,
}: AllocationPrintModalProps) {
  const [reportType, setReportType] = useState<ReportType>("ORDER_WISE");
  const [floorFilter, setFloorFilter] = useState<string>("ALL");
  const [roomFilter, setRoomFilter] = useState<string>("ALL");
  const [shiftFilter, setShiftFilter] = useState<string>("ALL");

  if (!order) return null;

  // Extract distinct floors and rooms from tasks
  const distinctFloors = useMemo(() => {
    const set = new Set<string>();
    tasks.forEach(t => {
      const fName = t.machine?.room?.floor?.name;
      if (fName) set.add(fName);
    });
    return Array.from(set);
  }, [tasks]);

  const distinctRooms = useMemo(() => {
    const set = new Set<string>();
    tasks.forEach(t => {
      const rName = t.machine?.room?.name;
      if (rName) set.add(rName);
    });
    return Array.from(set);
  }, [tasks]);

  const distinctShifts = useMemo(() => {
    const set = new Set<string>();
    tasks.forEach(t => {
      const sName = t.shift?.shiftName;
      if (sName) set.add(sName);
    });
    return Array.from(set);
  }, [tasks]);

  // Filter tasks based on selections
  const filteredTasks = useMemo(() => {
    return tasks.filter(t => {
      if (floorFilter !== "ALL" && t.machine?.room?.floor?.name !== floorFilter) return false;
      if (roomFilter !== "ALL" && t.machine?.room?.name !== roomFilter) return false;
      if (shiftFilter !== "ALL" && t.shift?.shiftName !== shiftFilter) return false;
      return true;
    });
  }, [tasks, floorFilter, roomFilter, shiftFilter]);

  const handlePrint = () => {
    window.print();
  };

  const getReportTitle = () => {
    switch (reportType) {
      case "ORDER_WISE": return "ORDER-WISE COMPLETE ALLOCATION REPORT";
      case "UNIT_WISE": return "UNIT-WISE ALLOCATION SHEET";
      case "FLOOR_WISE": return "FLOOR-WISE PRODUCTION ALLOCATION SHEET";
      case "ROOM_WISE": return "ROOM-WISE SEWING ALLOCATION SHEET";
      case "WORKSTATION_WISE": return "WORKSTATION / ROW-WISE ALLOCATION SHEET";
      case "POSITION_WISE": return "POSITION-WISE (A1-An) SEAT ALLOCATION SHEET";
      case "MACHINE_WISE": return "MACHINE-WISE DEPLOYMENT REPORT";
      case "STAFF_WISE": return "STAFF / OPERATOR ALLOCATION ROSTER";
    }
  };

  const totalFilteredQuantity = filteredTasks.reduce((acc, t) => acc + (t.targetQuantity || 0), 0);
  const totalFilteredCompleted = filteredTasks.reduce((acc, t) => acc + (t.completedQuantity || 0), 0);

  return (
    <Dialog open={isOpen} onOpenChange={open => !open && onClose()}>
      <DialogContent className="max-w-5xl bg-zinc-950 border-white/10 text-white max-h-[95vh] overflow-y-auto print:max-w-none print:w-full print:h-auto print:overflow-visible print:border-none print:bg-white print:text-black print:p-0">
        <DialogHeader className="print:hidden">
          <div className="flex items-center justify-between gap-4">
            <DialogTitle className="text-xl font-bold flex items-center gap-2">
              <Printer className="w-5 h-5 text-blue-400" />
              Location-Wise Allocation Printing
            </DialogTitle>
            <div className="flex items-center gap-2">
              <Button
                onClick={handlePrint}
                className="bg-blue-600 hover:bg-blue-500 text-white font-semibold cursor-pointer gap-2"
              >
                <Printer className="w-4 h-4" />
                Print Sheet (A4)
              </Button>
            </div>
          </div>
        </DialogHeader>

        {/* Filters and Report Selection Toolbar (Hidden on print) */}
        <div className="p-4 bg-zinc-900 border border-white/5 rounded-xl space-y-3 print:hidden my-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-white/60">Report Sheet Type</label>
              <Select value={reportType} onValueChange={(v: string | null) => { if (v !== null) setReportType(v as ReportType); }}>
                <SelectTrigger className="bg-zinc-950 border-white/10 text-white text-xs h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-zinc-900 border-white/10 text-white">
                  <SelectItem value="ORDER_WISE">1. Order-Wise Complete Report</SelectItem>
                  <SelectItem value="UNIT_WISE">2. Unit-Wise Allocation Sheet</SelectItem>
                  <SelectItem value="FLOOR_WISE">3. Floor-Wise Allocation Sheet</SelectItem>
                  <SelectItem value="ROOM_WISE">4. Room-Wise Allocation Sheet</SelectItem>
                  <SelectItem value="WORKSTATION_WISE">5. Workstation / Row-Wise Sheet</SelectItem>
                  <SelectItem value="POSITION_WISE">6. Position-Wise (A1..An) Sheet</SelectItem>
                  <SelectItem value="MACHINE_WISE">7. Machine-Wise Deployment Sheet</SelectItem>
                  <SelectItem value="STAFF_WISE">8. Staff-Wise Roster Sheet</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-white/60">Filter Floor</label>
              <Select value={floorFilter} onValueChange={(v: string | null) => { if (v !== null) setFloorFilter(v); }}>
                <SelectTrigger className="bg-zinc-950 border-white/10 text-white text-xs h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-zinc-900 border-white/10 text-white">
                  <SelectItem value="ALL">All Floors</SelectItem>
                  {distinctFloors.map(f => (
                    <SelectItem key={f} value={f}>{f}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-white/60">Filter Room</label>
              <Select value={roomFilter} onValueChange={(v: string | null) => { if (v !== null) setRoomFilter(v); }}>
                <SelectTrigger className="bg-zinc-950 border-white/10 text-white text-xs h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-zinc-900 border-white/10 text-white">
                  <SelectItem value="ALL">All Rooms</SelectItem>
                  {distinctRooms.map(r => (
                    <SelectItem key={r} value={r}>{r}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-white/60">Filter Shift</label>
              <Select value={shiftFilter} onValueChange={(v: string | null) => { if (v !== null) setShiftFilter(v); }}>
                <SelectTrigger className="bg-zinc-950 border-white/10 text-white text-xs h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-zinc-900 border-white/10 text-white">
                  <SelectItem value="ALL">All Shifts</SelectItem>
                  {distinctShifts.map(s => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Printable Sheet Container */}
        <div className="printable-report bg-white text-black p-6 sm:p-8 rounded-xl shadow-md border border-zinc-200 print:shadow-none print:border-none print:p-2 font-sans text-xs">
          {/* Header */}
          <div className="border-b-2 border-black pb-4 mb-4">
            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-lg font-black tracking-tight uppercase">
                  NFC APPAREL MANUFACTURING CORP.
                </h1>
                <p className="text-[11px] text-zinc-600 font-medium">
                  Unit 1 — Main Production Facility • Quality & Execution Systems
                </p>
                <h2 className="text-sm font-bold uppercase mt-2 text-blue-900 tracking-wide">
                  {getReportTitle()}
                </h2>
              </div>
              <div className="text-right text-[11px] text-zinc-600">
                <div>Printed Date: <strong>{new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" })}</strong></div>
                <div>Status: <strong className="uppercase">ACTIVE ISSUED</strong></div>
              </div>
            </div>

            {/* Order Metadata Strip */}
            <div className="grid grid-cols-4 gap-2 mt-4 p-2.5 bg-zinc-100 rounded border border-zinc-300 text-[11px]">
              <div>
                <span className="text-zinc-500 block">Production Order:</span>
                <strong className="font-mono text-xs">{order.orderNumber}</strong>
              </div>
              <div>
                <span className="text-zinc-500 block">Customer / Buyer:</span>
                <strong className="text-xs">{order.customerName}</strong>
              </div>
              <div>
                <span className="text-zinc-500 block">Style / Product:</span>
                <strong className="text-xs">{order.styleName || order.styleNumber}</strong>
              </div>
              <div>
                <span className="text-zinc-500 block">Total Order Target:</span>
                <strong className="font-mono text-xs">{order.targetQuantity?.toLocaleString()} pcs</strong>
              </div>
            </div>

            {/* Summary counters strip */}
            <div className="flex justify-between items-center mt-2 px-1 text-[11px] text-zinc-700">
              <div>Allocated Quantity: <strong className="font-mono">{totalFilteredQuantity.toLocaleString()} pcs</strong></div>
              <div>Completed Quantity: <strong className="font-mono">{totalFilteredCompleted.toLocaleString()} pcs</strong></div>
              <div>Total Allocated Allocations: <strong className="font-mono">{filteredTasks.length}</strong></div>
              <div>Shift: <strong className="font-mono">{shiftFilter}</strong></div>
            </div>
          </div>

          {/* Allocation Table */}
          <div className="overflow-x-auto my-4">
            <table className="w-full border-collapse border border-zinc-400 text-[10px] leading-tight">
              <thead>
                <tr className="bg-zinc-200 text-black uppercase font-bold text-center">
                  <th className="border border-zinc-400 p-1.5 w-8">#</th>
                  <th className="border border-zinc-400 p-1.5 text-left">Location (Floor / Room / Row / Seat)</th>
                  <th className="border border-zinc-400 p-1.5 text-left">Machine</th>
                  <th className="border border-zinc-400 p-1.5 text-left">Assigned Operator</th>
                  <th className="border border-zinc-400 p-1.5 text-left">Operation</th>
                  <th className="border border-zinc-400 p-1.5 text-right w-16">Target Qty</th>
                  <th className="border border-zinc-400 p-1.5 text-right w-16">Done Qty</th>
                  <th className="border border-zinc-400 p-1.5 text-right w-16">Bal Qty</th>
                  <th className="border border-zinc-400 p-1.5 w-16">Shift</th>
                  <th className="border border-zinc-400 p-1.5 w-16">Status</th>
                  <th className="border border-zinc-400 p-1.5 text-left">Remarks</th>
                </tr>
              </thead>
              <tbody>
                {filteredTasks.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="border border-zinc-400 p-4 text-center text-zinc-500 italic">
                      No matching allocation records found for the selected filters.
                    </td>
                  </tr>
                ) : (
                  filteredTasks.map((t, idx) => {
                    const floorName = t.machine?.room?.floor?.name || "1st floor";
                    const roomName = t.machine?.room?.name || "Room 1";
                    const rowLabel = t.machine?.rowIndex != null ? `Row ${t.machine.rowIndex + 1}` : "Row 1";
                    const posLabel = t.machine?.positionIndex != null ? `Seat A${t.machine.positionIndex + 1}` : "Seat A1";
                    const loc = `${floorName} > ${roomName} > ${rowLabel} (${posLabel})`;

                    const mCode = t.machine?.machineCode || `M-${t.machineId || "N/A"}`;
                    const mName = t.machine?.machineName || "Sewing Machine";

                    const wName = t.worker ? `${t.worker.firstName} ${t.worker.lastName || ""}`.trim() : "Unassigned";
                    const wCode = t.worker?.employeeCode || "";

                    const opName = t.operation?.operationName || `Operation #${t.operationId}`;
                    const smv = t.operation?.standardSmv ? `(SMV: ${t.operation.standardSmv})` : "";

                    const target = t.targetQuantity || 0;
                    const done = t.completedQuantity || 0;
                    const balance = Math.max(0, target - done);

                    return (
                      <tr key={t.id || idx} className="hover:bg-zinc-50">
                        <td className="border border-zinc-400 p-1 text-center font-mono">{idx + 1}</td>
                        <td className="border border-zinc-400 p-1 font-medium">{loc}</td>
                        <td className="border border-zinc-400 p-1 font-mono">{mCode} - {mName}</td>
                        <td className="border border-zinc-400 p-1">{wCode ? `${wCode} - ` : ""}{wName}</td>
                        <td className="border border-zinc-400 p-1">{opName} {smv}</td>
                        <td className="border border-zinc-400 p-1 text-right font-mono font-bold">{target.toLocaleString()}</td>
                        <td className="border border-zinc-400 p-1 text-right font-mono text-emerald-800">{done.toLocaleString()}</td>
                        <td className="border border-zinc-400 p-1 text-right font-mono">{balance.toLocaleString()}</td>
                        <td className="border border-zinc-400 p-1 text-center font-mono">{t.shift?.shiftName || "Shift A"}</td>
                        <td className="border border-zinc-400 p-1 text-center font-mono uppercase text-[9px] font-semibold">{t.status}</td>
                        <td className="border border-zinc-400 p-1 text-zinc-600 italic text-[9px]">{t.remarks || "-"}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              <tfoot>
                <tr className="bg-zinc-200 font-bold text-black">
                  <td colSpan={5} className="border border-zinc-400 p-1.5 text-right uppercase">
                    Total Filtered Quantities:
                  </td>
                  <td className="border border-zinc-400 p-1.5 text-right font-mono">{totalFilteredQuantity.toLocaleString()}</td>
                  <td className="border border-zinc-400 p-1.5 text-right font-mono">{totalFilteredCompleted.toLocaleString()}</td>
                  <td className="border border-zinc-400 p-1.5 text-right font-mono">{Math.max(0, totalFilteredQuantity - totalFilteredCompleted).toLocaleString()}</td>
                  <td colSpan={3} className="border border-zinc-400 p-1.5"></td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Verification & Sign-off Section */}
          <div className="mt-8 pt-4 border-t-2 border-black grid grid-cols-3 gap-6 text-center text-[10px]">
            <div>
              <div className="h-12 border-b border-dashed border-zinc-400 mb-1"></div>
              <p className="font-bold uppercase">Prepared By</p>
              <p className="text-zinc-500">Floor Supervisor</p>
            </div>
            <div>
              <div className="h-12 border-b border-dashed border-zinc-400 mb-1"></div>
              <p className="font-bold uppercase">Verified By</p>
              <p className="text-zinc-500">Planning & Allocation Manager</p>
            </div>
            <div>
              <div className="h-12 border-b border-dashed border-zinc-400 mb-1"></div>
              <p className="font-bold uppercase">Approved By</p>
              <p className="text-zinc-500">Head of Production</p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
