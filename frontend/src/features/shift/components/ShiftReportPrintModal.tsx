import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { X, Printer, Download, FileText, CheckCircle2 } from "lucide-react";
import { useShiftSummaryReport } from "../hooks/useShiftMonitoring";
import { useShifts } from "../hooks/useShifts";

interface ShiftReportPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  shiftId: number;
}

export function ShiftReportPrintModal({
  isOpen,
  onClose,
  shiftId,
}: ShiftReportPrintModalProps) {
  const [printFormat, setPrintFormat] = useState<"A4" | "A3" | "THERMAL">("A4");
  const { data: report, isLoading } = useShiftSummaryReport(shiftId);
  const printRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-white/10 rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-hidden flex flex-col shadow-2xl">
        {/* Modal Top Bar */}
        <div className="px-6 py-3.5 border-b border-white/10 flex items-center justify-between bg-zinc-950 no-print">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Shift Production & QC Official Report</h3>
              <p className="text-xs text-white/50">Export ready document with factory header, metrics, and signatures</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Format toggle */}
            <div className="flex items-center rounded-lg bg-zinc-900 p-0.5 border border-white/10 text-xs">
              <button
                onClick={() => setPrintFormat("A4")}
                className={`px-3 py-1 rounded-md font-medium transition-colors ${
                  printFormat === "A4" ? "bg-white/10 text-white" : "text-white/40 hover:text-white"
                }`}
              >
                A4 Document
              </button>
              <button
                onClick={() => setPrintFormat("A3")}
                className={`px-3 py-1 rounded-md font-medium transition-colors ${
                  printFormat === "A3" ? "bg-white/10 text-white" : "text-white/40 hover:text-white"
                }`}
              >
                A3 Master Sheet
              </button>
              <button
                onClick={() => setPrintFormat("THERMAL")}
                className={`px-3 py-1 rounded-md font-medium transition-colors ${
                  printFormat === "THERMAL" ? "bg-white/10 text-white" : "text-white/40 hover:text-white"
                }`}
              >
                Thermal Slip
              </button>
            </div>

            <Button onClick={handlePrint} className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs h-8">
              <Printer className="w-3.5 h-3.5 mr-1.5" /> Print Report
            </Button>

            <button onClick={onClose} className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/5">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Document Container */}
        <div className="flex-1 overflow-y-auto p-6 bg-zinc-950/60 custom-scrollbar flex justify-center">
          {isLoading || !report ? (
            <div className="flex items-center justify-center h-64 text-sm text-white/50">
              Generating official shift report...
            </div>
          ) : (
            <div
              ref={printRef}
              id="printable-shift-report"
              className={`bg-white text-black rounded-lg shadow-xl p-8 space-y-6 transition-all ${
                printFormat === "A4"
                  ? "w-full max-w-3xl text-sm"
                  : printFormat === "A3"
                  ? "w-full max-w-4xl text-sm"
                  : "w-80 text-xs p-4"
              }`}
            >
              {/* Header */}
              <div className="border-b-2 border-black pb-4 text-center">
                <div className="text-xl font-black uppercase tracking-wider">{report.company.name}</div>
                <div className="text-xs text-neutral-600 mt-0.5">{report.company.address}</div>
                <div className="text-base font-extrabold uppercase mt-2 text-neutral-900 border-t border-b border-black/20 py-1">
                  {report.reportMeta.title}
                </div>
                <div className="flex items-center justify-between text-xs font-semibold text-neutral-700 mt-2 px-2">
                  <span>Shift: <b>{report.reportMeta.shiftName} ({report.reportMeta.shiftCode})</b></span>
                  <span>Timing: <b>{report.reportMeta.timing}</b></span>
                  <span>Date: <b>{report.reportMeta.reportingDate}</b></span>
                  <span>Supervisor: <b>{report.reportMeta.supervisor}</b></span>
                </div>
              </div>

              {/* Section 1: Production Summary */}
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wide bg-neutral-100 px-2 py-1 border border-neutral-300">
                  1. Production & Efficiency Summary
                </div>
                <table className="w-full text-xs border-collapse border border-neutral-300">
                  <thead>
                    <tr className="bg-neutral-50 text-neutral-700">
                      <th className="border border-neutral-300 p-1.5 text-left">Active Orders</th>
                      <th className="border border-neutral-300 p-1.5 text-right">Target Qty</th>
                      <th className="border border-neutral-300 p-1.5 text-right">Actual Output</th>
                      <th className="border border-neutral-300 p-1.5 text-right">Pending Qty</th>
                      <th className="border border-neutral-300 p-1.5 text-right">Efficiency</th>
                      <th className="border border-neutral-300 p-1.5 text-right">Processed Bundles</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border border-neutral-300 p-1.5 font-bold">{report.productionSummary.totalOrdersRunning} Orders</td>
                      <td className="border border-neutral-300 p-1.5 text-right font-medium">{report.productionSummary.targetQuantity} pcs</td>
                      <td className="border border-neutral-300 p-1.5 text-right font-bold text-emerald-700">{report.productionSummary.actualProduction} pcs</td>
                      <td className="border border-neutral-300 p-1.5 text-right font-semibold text-amber-700">{report.productionSummary.pendingProduction} pcs</td>
                      <td className="border border-neutral-300 p-1.5 text-right font-black text-blue-700">{report.productionSummary.efficiencyRate}</td>
                      <td className="border border-neutral-300 p-1.5 text-right">{report.productionSummary.totalBundlesProcessed}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Section 2: Machine & Downtime Summary */}
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wide bg-neutral-100 px-2 py-1 border border-neutral-300">
                  2. Machine Status & Stoppage Analysis
                </div>
                <div className="grid grid-cols-4 gap-2 text-xs">
                  <div className="p-2 border border-neutral-200 rounded">
                    <span className="text-neutral-500 block">Total Machines:</span>
                    <b className="text-sm">{report.machineSummary.totalMachines}</b>
                  </div>
                  <div className="p-2 border border-neutral-200 rounded">
                    <span className="text-neutral-500 block">Running / Active:</span>
                    <b className="text-sm text-emerald-700">{report.machineSummary.runningMachines}</b>
                  </div>
                  <div className="p-2 border border-neutral-200 rounded">
                    <span className="text-neutral-500 block">Breakdown / Maint.:</span>
                    <b className="text-sm text-rose-700">{report.machineSummary.breakdownMachines}</b>
                  </div>
                  <div className="p-2 border border-neutral-200 rounded">
                    <span className="text-neutral-500 block">Total Downtime:</span>
                    <b className="text-sm text-amber-700">{report.machineSummary.totalDowntimeMinutes} mins</b>
                  </div>
                </div>
              </div>

              {/* Section 3: Staff & Attendance Summary */}
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wide bg-neutral-100 px-2 py-1 border border-neutral-300">
                  3. Workforce & Attendance Record
                </div>
                <div className="grid grid-cols-4 gap-2 text-xs">
                  <div className="p-2 border border-neutral-200 rounded">
                    <span className="text-neutral-500 block">Total Allocated:</span>
                    <b className="text-sm">{report.employeeSummary.totalAllocated} Operators</b>
                  </div>
                  <div className="p-2 border border-neutral-200 rounded">
                    <span className="text-neutral-500 block">Present Count:</span>
                    <b className="text-sm text-emerald-700">{report.employeeSummary.presentCount}</b>
                  </div>
                  <div className="p-2 border border-neutral-200 rounded">
                    <span className="text-neutral-500 block">Absent Count:</span>
                    <b className="text-sm text-rose-700">{report.employeeSummary.absentCount}</b>
                  </div>
                  <div className="p-2 border border-neutral-200 rounded">
                    <span className="text-neutral-500 block">Overtime Count:</span>
                    <b className="text-sm text-blue-700">{report.employeeSummary.overtimeCount}</b>
                  </div>
                </div>
              </div>

              {/* Section 4: QC Summary */}
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wide bg-neutral-100 px-2 py-1 border border-neutral-300">
                  4. Quality Control & Defect Summary
                </div>
                <div className="grid grid-cols-4 gap-2 text-xs">
                  <div className="p-2 border border-neutral-200 rounded">
                    <span className="text-neutral-500 block">Active Inspectors:</span>
                    <b className="text-sm">{report.qcSummary.activeInspectors}</b>
                  </div>
                  <div className="p-2 border border-neutral-200 rounded">
                    <span className="text-neutral-500 block">Inspected Pcs:</span>
                    <b className="text-sm">{report.qcSummary.totalInspected}</b>
                  </div>
                  <div className="p-2 border border-neutral-200 rounded">
                    <span className="text-neutral-500 block">Verified Pass:</span>
                    <b className="text-sm text-emerald-700">{report.qcSummary.totalVerified}</b>
                  </div>
                  <div className="p-2 border border-neutral-200 rounded">
                    <span className="text-neutral-500 block">Defects / Rejects:</span>
                    <b className="text-sm text-rose-700">{report.qcSummary.totalDefective} ({report.qcSummary.defectRatePct}%)</b>
                  </div>
                </div>
              </div>

              {/* Section 5: Running Orders Breakdown */}
              {report.activeOrders.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs font-bold uppercase tracking-wide bg-neutral-100 px-2 py-1 border border-neutral-300">
                    5. Order-Wise Production Status
                  </div>
                  <table className="w-full text-xs border-collapse border border-neutral-300">
                    <thead>
                      <tr className="bg-neutral-50 text-neutral-700">
                        <th className="border border-neutral-300 p-1 text-left">Order #</th>
                        <th className="border border-neutral-300 p-1 text-left">Customer</th>
                        <th className="border border-neutral-300 p-1 text-left">Style Name</th>
                        <th className="border border-neutral-300 p-1 text-right">Planned Qty</th>
                        <th className="border border-neutral-300 p-1 text-right">Completed</th>
                        <th className="border border-neutral-300 p-1 text-right">Pending</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.activeOrders.map((o: any) => (
                        <tr key={o.id}>
                          <td className="border border-neutral-300 p-1 font-semibold">{o.orderNumber}</td>
                          <td className="border border-neutral-300 p-1">{o.buyerName}</td>
                          <td className="border border-neutral-300 p-1">{o.styleName}</td>
                          <td className="border border-neutral-300 p-1 text-right">{o.plannedQuantity}</td>
                          <td className="border border-neutral-300 p-1 text-right font-bold text-emerald-700">{o.completedQuantity}</td>
                          <td className="border border-neutral-300 p-1 text-right font-medium text-amber-700">{o.pendingQuantity}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Signatures & Certification */}
              <div className="pt-6 border-t-2 border-black/80 grid grid-cols-4 gap-4 text-center text-xs">
                <div>
                  <div className="h-10 border-b border-black"></div>
                  <span className="font-semibold block mt-1">Shift Supervisor</span>
                  <span className="text-[10px] text-neutral-500">Prepared By</span>
                </div>
                <div>
                  <div className="h-10 border-b border-black"></div>
                  <span className="font-semibold block mt-1">QC Quality Manager</span>
                  <span className="text-[10px] text-neutral-500">Inspected By</span>
                </div>
                <div>
                  <div className="h-10 border-b border-black"></div>
                  <span className="font-semibold block mt-1">Incoming Supervisor</span>
                  <span className="text-[10px] text-neutral-500">Handover Received</span>
                </div>
                <div>
                  <div className="h-10 border-b border-black"></div>
                  <span className="font-semibold block mt-1">Factory Manager</span>
                  <span className="text-[10px] text-neutral-500">Approved & Certified</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
