import { useState, useId } from "react";
import { Printer, Download, FileSpreadsheet, X, CheckSquare, Layers, Clock, ShieldCheck, Cpu } from "lucide-react";
import { useReportsStore, type PrintOrientation } from "../store/reports.store";

interface ReportPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  reportData: any;
  title?: string;
}

export function ReportPrintModal({ isOpen, onClose, reportData, title = "Project Production & Quality Audit Report" }: ReportPrintModalProps) {
  const { printOrientation, setPrintOrientation } = useReportsStore();
  const [includeCharts, setIncludeCharts] = useState(true);
  const [includeShifts, setIncludeShifts] = useState(true);
  const [includeOperations, setIncludeOperations] = useState(true);
  const [includeQC, setIncludeQC] = useState(true);
  const [includeSignatures, setIncludeSignatures] = useState(true);
  const printContainerId = useId().replace(/:/g, "_");

  if (!isOpen) return null;

  const handlePrint = () => {
    // Dynamic page orientation inject
    const styleId = "dynamic-print-orientation-style";
    let styleEl = document.getElementById(styleId);
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }

    let pageSize = "A4 portrait";
    if (printOrientation === "landscape") pageSize = "A4 landscape";
    else if (printOrientation === "a3") pageSize = "A3 landscape";
    else if (printOrientation === "thermal") pageSize = "80mm auto";

    styleEl.innerHTML = `
      @page {
        size: ${pageSize};
        margin: ${printOrientation === 'thermal' ? '3mm' : '8mm'};
      }
      @media print {
        body * {
          visibility: hidden !important;
        }
        #${printContainerId}, #${printContainerId} * {
          visibility: visible !important;
        }
        #${printContainerId} {
          position: absolute !important;
          left: 0 !important;
          top: 0 !important;
          width: 100% !important;
          background: white !important;
          color: black !important;
          padding: 0 !important;
          box-shadow: none !important;
        }
      }
    `;

    window.print();
  };

  const projects = Array.isArray(reportData?.data) ? reportData.data : (reportData ? [reportData] : []);
  const summary = reportData?.summary || {
    totalOrders: projects.length,
    totalPlannedQuantity: projects.reduce((acc: number, p: any) => acc + (p.plannedQuantity || 0), 0),
    totalCompletedQuantity: projects.reduce((acc: number, p: any) => acc + (p.completedQuantity || 0), 0),
    totalInspected: projects.reduce((acc: number, p: any) => acc + (p.qcStats?.totalChecked || 0), 0),
    totalDefects: projects.reduce((acc: number, p: any) => acc + (p.qcStats?.totalDefects || 0), 0),
    overallCompletionRate: 0,
    overallDefectRate: 0,
  };

  const getContainerWidth = () => {
    switch (printOrientation) {
      case "landscape": return "w-[960px]";
      case "a3": return "w-[1200px]";
      case "thermal": return "w-[360px]";
      default: return "w-[760px]"; // portrait
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-hidden">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-6xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Modal Toolbar Header */}
        <div className="px-5 py-4 border-b border-slate-800 bg-slate-900/90 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400"><Printer className="w-4 h-4" /></span>
              <h2 className="text-base sm:text-lg font-bold text-slate-100">Print &amp; PDF Report Generator</h2>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">Select orientation, customize sections, and print or export directly.</p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Orientation Pills */}
            <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setPrintOrientation("portrait")}
                className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${printOrientation === 'portrait' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
              >
                📄 A4 Portrait
              </button>
              <button
                type="button"
                onClick={() => setPrintOrientation("landscape")}
                className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${printOrientation === 'landscape' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
              >
                📜 A4 Landscape
              </button>
              <button
                type="button"
                onClick={() => setPrintOrientation("a3")}
                className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${printOrientation === 'a3' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
              >
                📰 A3 Master
              </button>
              <button
                type="button"
                onClick={() => setPrintOrientation("thermal")}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer ${printOrientation === 'thermal' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
              >
                🏷️ Thermal (80mm)
              </button>
            </div>

            {/* Print & Action Buttons */}
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-lg shadow-blue-900/30 transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4" /> Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Section Toggles Ribbon */}
        <div className="px-5 py-2.5 bg-slate-950/70 border-b border-slate-800 flex items-center gap-4 text-xs overflow-x-auto custom-scrollbar shrink-0">
          <span className="text-slate-500 font-semibold uppercase tracking-wider text-[10px]">Include in Report:</span>
          <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer select-none">
            <input type="checkbox" checked={includeCharts} onChange={e => setIncludeCharts(e.target.checked)} className="rounded border-slate-700 bg-slate-800 text-blue-500" />
            <span>Graphs &amp; Velocity</span>
          </label>
          <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer select-none">
            <input type="checkbox" checked={includeShifts} onChange={e => setIncludeShifts(e.target.checked)} className="rounded border-slate-700 bg-slate-800 text-blue-500" />
            <span>Shift Execution</span>
          </label>
          <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer select-none">
            <input type="checkbox" checked={includeOperations} onChange={e => setIncludeOperations(e.target.checked)} className="rounded border-slate-700 bg-slate-800 text-blue-500" />
            <span>Operations &amp; Seating</span>
          </label>
          <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer select-none">
            <input type="checkbox" checked={includeQC} onChange={e => setIncludeQC(e.target.checked)} className="rounded border-slate-700 bg-slate-800 text-blue-500" />
            <span>Quality &amp; Defects</span>
          </label>
          <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer select-none">
            <input type="checkbox" checked={includeSignatures} onChange={e => setIncludeSignatures(e.target.checked)} className="rounded border-slate-700 bg-slate-800 text-blue-500" />
            <span>Signatures</span>
          </label>
        </div>

        {/* Preview Scroll Canvas */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-slate-950 flex justify-center custom-scrollbar">
          
          {/* Printable Sheet Shell */}
          <div
            id={printContainerId}
            className={`bg-white text-slate-900 rounded-lg shadow-xl p-6 sm:p-8 transition-all ${getContainerWidth()} text-xs font-sans print:shadow-none print:w-full print:p-0`}
          >
            {/* Report Header Block */}
            <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-slate-900 text-amber-400 font-black text-xl flex items-center justify-center tracking-tighter">
                  D
                </div>
                <div>
                  <h1 className="text-xl font-black text-slate-900 tracking-tight">TEXNEX SMART GARMENTS ERP</h1>
                  <p className="text-[10px] text-slate-600 font-semibold tracking-wider uppercase">Powered by DASA Tech Software Solutions • Factory Production &amp; QC System</p>
                </div>
              </div>
              <div className="text-right">
                <span className="inline-block px-2.5 py-0.5 rounded bg-slate-900 text-white font-bold text-[10px] uppercase tracking-wider mb-1">
                  Official Travel Report
                </span>
                <p className="text-[10px] text-slate-500 font-mono">Date: {new Date().toLocaleDateString('en-GB')} {new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</p>
                <p className="text-[10px] text-slate-500 font-medium">Layout: {printOrientation.toUpperCase()}</p>
              </div>
            </div>

            {/* Document Title */}
            <div className="text-center py-2 bg-slate-100 rounded-md border border-slate-200 mb-4">
              <h2 className="text-sm font-extrabold uppercase tracking-wide text-slate-800">{title}</h2>
            </div>

            {/* Overall Executive Scorecard */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg mb-5">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500">Total Projects</span>
                <p className="text-base font-extrabold text-slate-900">{summary.totalOrders}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500">Planned Quantity</span>
                <p className="text-base font-extrabold text-slate-900">{summary.totalPlannedQuantity.toLocaleString()} Pcs</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500">Completed Output</span>
                <p className="text-base font-extrabold text-emerald-700">{summary.totalCompletedQuantity.toLocaleString()} Pcs</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500">QC Defect Rate</span>
                <p className="text-base font-extrabold text-slate-900">{summary.overallDefectRate}%</p>
              </div>
            </div>

            {/* Charts Visual Block (if included) */}
            {includeCharts && printOrientation !== "thermal" && (
              <div className="mb-6 p-4 border border-slate-200 rounded-lg bg-slate-50/50">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <span>📊 Production Progress &amp; Defect Velocity</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-center">
                  <div className="p-3 bg-white rounded border border-slate-200">
                    <span className="text-[11px] font-semibold text-slate-700 block mb-2">Order Target vs Output Completion</span>
                    <div className="space-y-2">
                      {projects.slice(0, 4).map((p: any) => (
                        <div key={p.id} className="text-left">
                          <div className="flex justify-between text-[10px] text-slate-600 mb-0.5">
                            <span className="font-mono font-bold">{p.orderNumber}</span>
                            <span>{p.completedQuantity} / {p.plannedQuantity} ({p.completionRate}%)</span>
                          </div>
                          <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                            <div className="bg-emerald-600 h-full rounded-full" style={{ width: `${Math.min(100, p.completionRate)}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-3 bg-white rounded border border-slate-200">
                    <span className="text-[11px] font-semibold text-slate-700 block mb-2">Quality Audit Severity Classification</span>
                    <div className="flex items-center justify-around h-20 pt-2">
                      <div className="text-center">
                        <span className="block text-sm font-black text-amber-600">
                          {projects.reduce((acc: number, p: any) => acc + (p.qcStats?.severityCounts?.MINOR || 0), 0)}
                        </span>
                        <span className="text-[10px] text-slate-500 font-semibold uppercase">Minor</span>
                      </div>
                      <div className="text-center">
                        <span className="block text-sm font-black text-orange-600">
                          {projects.reduce((acc: number, p: any) => acc + (p.qcStats?.severityCounts?.MAJOR || 0), 0)}
                        </span>
                        <span className="text-[10px] text-slate-500 font-semibold uppercase">Major</span>
                      </div>
                      <div className="text-center">
                        <span className="block text-sm font-black text-rose-600">
                          {projects.reduce((acc: number, p: any) => acc + (p.qcStats?.severityCounts?.CRITICAL || 0), 0)}
                        </span>
                        <span className="text-[10px] text-slate-500 font-semibold uppercase">Critical</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Projects Loop */}
            {projects.map((project: any, index: number) => (
              <div key={project.id || index} className="mb-6 pb-6 border-b border-slate-300 last:border-b-0">
                {/* Project Header */}
                <div className="flex items-center justify-between bg-slate-100 p-2.5 rounded border border-slate-300 mb-3">
                  <div>
                    <span className="font-mono font-black text-sm text-slate-900 mr-2">{project.orderNumber}</span>
                    <span className="text-slate-700 font-bold">{project.buyerName}</span>
                    <span className="text-slate-500 text-[11px] ml-1.5">Style: {project.styleNumber}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-200 text-slate-800 uppercase">
                      {project.status}
                    </span>
                    <span className="text-[11px] font-bold text-emerald-800">
                      {project.completedQuantity} / {project.plannedQuantity} Pcs ({project.completionRate}%)
                    </span>
                  </div>
                </div>

                {/* Shift Matrix */}
                {includeShifts && project.shiftBreakdown && project.shiftBreakdown.length > 0 && (
                  <div className="mb-3">
                    <span className="text-[10px] font-bold text-slate-700 uppercase tracking-wider block mb-1">Shift Production Matrix</span>
                    <table className="w-full border-collapse border border-slate-300 text-left text-[10px]">
                      <thead>
                        <tr className="bg-slate-200 font-bold text-slate-800">
                          <th className="border border-slate-300 p-1.5">Shift Name</th>
                          <th className="border border-slate-300 p-1.5">Planned Units</th>
                          <th className="border border-slate-300 p-1.5">Active Operators</th>
                          <th className="border border-slate-300 p-1.5">Engaged Machines</th>
                        </tr>
                      </thead>
                      <tbody>
                        {project.shiftBreakdown.map((s: any, idx: number) => (
                          <tr key={idx} className="even:bg-slate-50">
                            <td className="border border-slate-300 p-1.5 font-semibold">{s.shiftName}</td>
                            <td className="border border-slate-300 p-1.5">{s.plannedUnits} Pcs</td>
                            <td className="border border-slate-300 p-1.5">{s.workerCount}</td>
                            <td className="border border-slate-300 p-1.5">{s.machineCount}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Operations & Seating */}
                {includeOperations && project.operationsBreakdown && project.operationsBreakdown.length > 0 && (
                  <div className="mb-3">
                    <span className="text-[10px] font-bold text-slate-700 uppercase tracking-wider block mb-1">Operation Routing Sequence &amp; Machine Seating</span>
                    <table className="w-full border-collapse border border-slate-300 text-left text-[10px]">
                      <thead>
                        <tr className="bg-slate-200 font-bold text-slate-800">
                          <th className="border border-slate-300 p-1 w-8 text-center">#</th>
                          <th className="border border-slate-300 p-1">Operation</th>
                          <th className="border border-slate-300 p-1 w-12 text-center">SMV</th>
                          <th className="border border-slate-300 p-1">Machine / Seat</th>
                          <th className="border border-slate-300 p-1">Assigned Operator</th>
                          <th className="border border-slate-300 p-1">Shift</th>
                          <th className="border border-slate-300 p-1 w-16 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {project.operationsBreakdown.map((op: any, idx: number) => (
                          <tr key={idx} className="even:bg-slate-50">
                            <td className="border border-slate-300 p-1 text-center font-bold">{op.sequence || idx + 1}</td>
                            <td className="border border-slate-300 p-1 font-semibold">{op.operationName}</td>
                            <td className="border border-slate-300 p-1 text-center font-mono">{op.smv}</td>
                            <td className="border border-slate-300 p-1 font-mono font-bold">{op.machineCode}</td>
                            <td className="border border-slate-300 p-1">{op.workerName}</td>
                            <td className="border border-slate-300 p-1">{op.shiftName}</td>
                            <td className="border border-slate-300 p-1 text-center font-bold uppercase text-[9px]">{op.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* QC Audit */}
                {includeQC && project.qcStats && (
                  <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-[10px] flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-800">Inline Quality Control Audit:</span>
                      <span className="ml-2">Inspected: <strong>{project.qcStats.totalChecked}</strong></span>
                      <span className="ml-2 text-emerald-800 font-bold">Passed: {project.qcStats.totalPassed} ({project.qcStats.passRate}%)</span>
                      <span className="ml-2 text-rose-800 font-bold">Defects: {project.qcStats.totalDefects} ({project.qcStats.defectRate}%)</span>
                      <span className="ml-2 text-amber-800">Rework: {project.qcStats.totalRework}</span>
                    </div>
                  </div>
                )}
              </div>
            ))}

            {/* 4-Tier Formal Approval Signatures */}
            {includeSignatures && printOrientation !== "thermal" && (
              <div className="pt-6 mt-6 border-t-2 border-slate-900 grid grid-cols-4 gap-4 text-center">
                <div className="border-t border-slate-400 pt-2">
                  <p className="font-bold text-[10px] text-slate-800 uppercase">Planning Officer</p>
                  <p className="text-[9px] text-slate-400 mt-4">Signature &amp; Date</p>
                </div>
                <div className="border-t border-slate-400 pt-2">
                  <p className="font-bold text-[10px] text-slate-800 uppercase">Floor Supervisor</p>
                  <p className="text-[9px] text-slate-400 mt-4">Signature &amp; Date</p>
                </div>
                <div className="border-t border-slate-400 pt-2">
                  <p className="font-bold text-[10px] text-slate-800 uppercase">QC Manager</p>
                  <p className="text-[9px] text-slate-400 mt-4">Signature &amp; Date</p>
                </div>
                <div className="border-t border-slate-400 pt-2">
                  <p className="font-bold text-[10px] text-slate-800 uppercase">General Manager</p>
                  <p className="text-[9px] text-slate-400 mt-4">Signature &amp; Date</p>
                </div>
              </div>
            )}

            {/* Footer */}
            <div className="text-center text-[9px] text-slate-500 pt-4 mt-4 border-t border-slate-200">
              TEXNEX Smart Garments ERP • ISO 9001:2015 Apparel MES Certified • Powered by DASA Tech Software Solutions
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
