import { useState } from 'react';
import { X, Printer, Download, FileSpreadsheet, CheckSquare, Square, Building2, ShieldCheck, Clock, Award } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import type { OrderTraceabilityData } from '../services/productionOrder.service';

interface PrintOrderReportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  data?: OrderTraceabilityData;
  traceabilityData?: OrderTraceabilityData;
}

export function PrintOrderReportDialog({ isOpen, onClose, data: directData, traceabilityData }: PrintOrderReportDialogProps) {
  const data = traceabilityData || directData;

  const [selectedSections, setSelectedSections] = useState({
    executiveSummary: true,
    shiftReports: true,
    timeline: true,
    staffWork: true,
    bundleLifecycle: true,
    inlineQC: true,
    timeAnalytics: true
  });

  if (!isOpen || !data) return null;

  const { order, kpis, timeline, bundles, staff, qc, analytics, dateShifts = [] } = data;

  const applyReportPreset = (preset: 'A' | 'B' | 'C' | 'D' | 'E' | 'F') => {
    if (preset === 'A') {
      setSelectedSections({
        executiveSummary: true,
        shiftReports: true,
        timeline: false,
        staffWork: false,
        bundleLifecycle: false,
        inlineQC: true,
        timeAnalytics: true
      });
      toast.info('Applied Report A: Executive Summary');
    } else if (preset === 'B') {
      setSelectedSections({
        executiveSummary: true,
        shiftReports: true,
        timeline: false,
        staffWork: true,
        bundleLifecycle: false,
        inlineQC: true,
        timeAnalytics: false
      });
      toast.info('Applied Report B: Complete Shift Report');
    } else if (preset === 'C') {
      setSelectedSections({
        executiveSummary: false,
        shiftReports: false,
        timeline: false,
        staffWork: true,
        bundleLifecycle: true,
        inlineQC: false,
        timeAnalytics: false
      });
      toast.info('Applied Report C: Staff-Wise Detailed Report');
    } else if (preset === 'D') {
      setSelectedSections({
        executiveSummary: false,
        shiftReports: false,
        timeline: false,
        staffWork: false,
        bundleLifecycle: true,
        inlineQC: true,
        timeAnalytics: false
      });
      toast.info('Applied Report D: Bundle-Wise Detailed Report');
    } else if (preset === 'E') {
      setSelectedSections({
        executiveSummary: false,
        shiftReports: true,
        timeline: false,
        staffWork: false,
        bundleLifecycle: false,
        inlineQC: true,
        timeAnalytics: false
      });
      toast.info('Applied Report E: Complete QC Report');
    } else if (preset === 'F') {
      setSelectedSections({
        executiveSummary: true,
        shiftReports: true,
        timeline: true,
        staffWork: true,
        bundleLifecycle: true,
        inlineQC: true,
        timeAnalytics: true
      });
      toast.info('Applied Report F: Complete Order History');
    }
  };

  const toggleSection = (key: keyof typeof selectedSections) => {
    setSelectedSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = () => {
    const rows = [
      ['DASA TECH - Garment Manufacturing Traceability Report'],
      ['Order Number', order.orderNumber],
      ['Buyer / Customer', order.customerName],
      ['Style Number', order.styleNumber],
      ['Color / Size', `${order.color} / ${order.size}`],
      ['Planned Quantity', order.plannedQuantity],
      ['Completed Quantity', kpis.completedQty],
      ['Completion %', `${kpis.completionPercentage}%`],
      ['Total Production Hours', kpis.totalProductionHours],
      ['Total QC Hours', kpis.totalQCHours],
      ['Verified Pass Qty', kpis.verifiedQty],
      ['Defective Qty', kpis.defectiveQty],
      ['Rework Qty', kpis.reworkQty],
      ['Report Generated At', new Date().toISOString()],
      [],
      ['BUNDLE-WISE DETAILED BREAKDOWN'],
      ['Bundle #', 'Quantity', 'Completed', 'Status', 'QC Status', 'NFC Tag', 'Operator', 'Machine', 'Working Mins'],
      ...bundles.map(b => [
        b.bundleNumber,
        b.quantity,
        b.completedQuantity,
        b.status,
        b.qcStatus,
        b.tagCode,
        b.workerName,
        b.machineCode,
        b.workingMinutes
      ]),
      [],
      ['STAFF WORK HISTORY'],
      ['Staff Name', 'Employee Code', 'NFC ID', 'Bundles Handled', 'Pieces Produced', 'Hours Worked', 'Efficiency %'],
      ...staff.map(s => [
        s.name,
        s.employeeCode,
        s.nfcCardId,
        s.bundlesHandled,
        s.piecesProduced,
        s.hoursWorked,
        `${s.efficiency}%`
      ])
    ];

    const csvContent = "data:text/csv;charset=utf-8," + rows.map(e => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `DASA_TECH_Order_${order.orderNumber}_Traceability_Report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Traceability report exported as CSV spreadsheet!');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
      <div className="w-full max-w-5xl bg-zinc-950 border border-white/10 rounded-2xl shadow-2xl flex flex-col max-h-[96vh] overflow-hidden">
        {/* Action Toolbar (Hidden during browser print) */}
        <div className="print:hidden flex flex-wrap items-center justify-between p-4 border-b border-white/10 bg-zinc-900/80 gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-bold text-white/50 uppercase tracking-wider mr-1">Presets:</span>
              {(['A', 'B', 'C', 'D', 'E', 'F'] as const).map(p => (
                <button
                  key={p}
                  type="button"
                  onClick={() => applyReportPreset(p)}
                  className="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-300 font-semibold cursor-pointer border border-white/5"
                  title={`Report ${p}`}
                >
                  Report {p}
                </button>
              ))}
            </div>

            <div className="h-4 w-px bg-white/10 hidden sm:block" />

            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-bold text-white/50 uppercase tracking-wider mr-1">
                Sections:
              </span>
              {Object.entries({
                executiveSummary: 'Summary',
                shiftReports: 'Shifts',
                timeline: 'Timeline',
                staffWork: 'Staff',
                bundleLifecycle: 'Bundles',
                inlineQC: 'Inline QC',
                timeAnalytics: 'Analytics'
              }).map(([key, label]) => {
                const active = selectedSections[key as keyof typeof selectedSections];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleSection(key as keyof typeof selectedSections)}
                    className={`flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-blue-500/10 text-blue-400 border-blue-500/30'
                        : 'bg-zinc-800 text-white/40 border-white/5 hover:text-white/70'
                    }`}
                  >
                    {active ? <CheckSquare className="w-3 h-3" /> : <Square className="w-3 h-3" />}
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportCSV}
              className="h-8 border-white/10 text-white/80 hover:text-white gap-1.5 text-xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              Export CSV / Excel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handlePrint}
              className="h-8 bg-blue-600 hover:bg-blue-500 text-white gap-1.5 text-xs font-semibold shadow-lg shadow-blue-600/20"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Report (A4)
            </Button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/10 text-white/50 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-10 bg-white text-zinc-900 print:p-0 print:m-0 print:overflow-visible">
          {/* Corporate Header - DASA TECH */}
          <div className="border-b-2 border-zinc-900 pb-6 mb-8 flex justify-between items-start">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded bg-zinc-900 text-white flex items-center justify-center font-black text-sm">
                  D
                </div>
                <h1 className="text-2xl font-black tracking-tight text-zinc-900">
                  DASA TECH
                </h1>
              </div>
              <p className="text-xs uppercase tracking-widest text-zinc-500 font-semibold mt-0.5">
                Garment Manufacturing & Industrial Intelligence Systems
              </p>
              <p className="text-xs text-zinc-600 mt-1">
                Main Plant: Unit 1 Sewing Floor, Room 1 • Factory ID: DASA-MFG-01
              </p>
            </div>

            <div className="text-right">
              <span className="inline-block px-3 py-1 bg-zinc-100 border border-zinc-300 rounded text-xs font-bold text-zinc-800 uppercase tracking-wider">
                Official Traceability Audit Report
              </span>
              <p className="text-xs text-zinc-600 mt-2">
                <strong>Generated:</strong> {new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </p>
              <p className="text-xs text-zinc-600">
                <strong>Doc Ref:</strong> DASA-TRC-{order.orderNumber}
              </p>
            </div>
          </div>

          {/* Section 1: Executive Order Summary */}
          {selectedSections.executiveSummary && (
            <div className="mb-8">
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900 border-b border-zinc-200 pb-1.5 mb-3 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-zinc-700" />
                1. Executive Order Summary & Specifications
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-lg bg-zinc-50 border border-zinc-200 text-xs">
                <div>
                  <span className="text-zinc-500 block">Order Number</span>
                  <span className="font-bold text-sm text-zinc-900 font-mono">{order.orderNumber}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Buyer / Customer</span>
                  <span className="font-bold text-sm text-zinc-900">{order.customerName}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Style Number & Name</span>
                  <span className="font-semibold text-zinc-900">{order.styleNumber} ({order.styleName})</span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Color / Size</span>
                  <span className="font-semibold text-zinc-900">{order.color} • Size {order.size}</span>
                </div>

                <div>
                  <span className="text-zinc-500 block">Planned Quantity</span>
                  <span className="font-bold text-base text-zinc-900">{order.plannedQuantity} pcs</span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Completed Quantity</span>
                  <span className="font-bold text-base text-emerald-700">{kpis.completedQty} pcs ({kpis.completionPercentage}%)</span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Target Timeline</span>
                  <span className="font-medium text-zinc-800">
                    {new Date(order.plannedStartDate).toLocaleDateString()} — {new Date(order.plannedEndDate).toLocaleDateString()}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Production Status</span>
                  <span className="inline-block px-2 py-0.5 mt-0.5 rounded font-bold uppercase text-[11px] bg-zinc-200 text-zinc-800">
                    {order.status}
                  </span>
                </div>
              </div>

              {/* KPI Strip */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mt-3 text-center text-xs">
                <div className="p-2.5 rounded bg-zinc-100 border border-zinc-200">
                  <span className="text-zinc-500 text-[10px] block">TOTAL BUNDLES</span>
                  <span className="font-bold text-base text-zinc-900">{kpis.totalBundles}</span>
                </div>
                <div className="p-2.5 rounded bg-zinc-100 border border-zinc-200">
                  <span className="text-zinc-500 text-[10px] block">STAFF INVOLVED</span>
                  <span className="font-bold text-base text-zinc-900">{kpis.totalStaffInvolved}</span>
                </div>
                <div className="p-2.5 rounded bg-zinc-100 border border-zinc-200">
                  <span className="text-zinc-500 text-[10px] block">PROD HOURS</span>
                  <span className="font-bold text-base text-zinc-900">{kpis.totalProductionHours}h</span>
                </div>
                <div className="p-2.5 rounded bg-zinc-100 border border-zinc-200">
                  <span className="text-zinc-500 text-[10px] block">QC HOURS</span>
                  <span className="font-bold text-base text-zinc-900">{kpis.totalQCHours}h</span>
                </div>
                <div className="p-2.5 rounded bg-zinc-100 border border-zinc-200">
                  <span className="text-zinc-500 text-[10px] block">QC PASS RATE</span>
                  <span className="font-bold text-base text-emerald-700">{kpis.qcPassRate}%</span>
                </div>
                <div className="p-2.5 rounded bg-zinc-100 border border-zinc-200">
                  <span className="text-zinc-500 text-[10px] block">PRODUCTIVITY</span>
                  <span className="font-bold text-base text-blue-700">{kpis.overallProductivity}%</span>
                </div>
              </div>
            </div>
          )}

          {/* Section: Historical Shift-Wise Operational Log (Report B) */}
          {selectedSections.shiftReports && (
            <div className="mb-8">
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900 border-b border-zinc-200 pb-1.5 mb-3 flex items-center gap-2">
                <Clock className="w-4 h-4 text-zinc-700" />
                Historical Shift-Wise Manufacturing Log ({dateShifts.length} Shifts)
              </h2>
              <table className="w-full text-left text-xs border border-zinc-200 border-collapse">
                <thead className="bg-zinc-100 text-zinc-700 uppercase font-bold text-[10px]">
                  <tr>
                    <th className="p-2 border border-zinc-200">Date</th>
                    <th className="p-2 border border-zinc-200">Shift Name</th>
                    <th className="p-2 border border-zinc-200">Staff Count</th>
                    <th className="p-2 border border-zinc-200">Bundles</th>
                    <th className="p-2 border border-zinc-200">Produced</th>
                    <th className="p-2 border border-zinc-200">QC Verified</th>
                    <th className="p-2 border border-zinc-200">Defects</th>
                    <th className="p-2 border border-zinc-200">Rework</th>
                    <th className="p-2 border border-zinc-200">Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {dateShifts.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-4 text-center text-zinc-500 border border-zinc-200">
                        No shift activities logged.
                      </td>
                    </tr>
                  ) : (
                    dateShifts.map((ds: any, idx: number) => (
                      <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-zinc-50'}>
                        <td className="p-2 border border-zinc-200 font-mono font-bold text-zinc-900">{ds.formattedDate}</td>
                        <td className="p-2 border border-zinc-200 text-zinc-800">{ds.shiftName} ({ds.shiftCode})</td>
                        <td className="p-2 border border-zinc-200 text-zinc-800">{ds.totalStaffPresent}</td>
                        <td className="p-2 border border-zinc-200 text-zinc-800">{ds.totalBundlesHandled}</td>
                        <td className="p-2 border border-zinc-200 font-bold text-emerald-700">{ds.totalPiecesProduced} pcs</td>
                        <td className="p-2 border border-zinc-200 text-zinc-800">{ds.totalQCInspected} pcs</td>
                        <td className="p-2 border border-zinc-200 text-rose-600 font-bold">{ds.totalDefects}</td>
                        <td className="p-2 border border-zinc-200 text-amber-600 font-bold">{ds.totalRework}</td>
                        <td className="p-2 border border-zinc-200 text-zinc-800">{ds.productionDurationHours}h</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Section 2: Bundle Lifecycle Breakdown */}
          {selectedSections.bundleLifecycle && (
            <div className="mb-8">
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900 border-b border-zinc-200 pb-1.5 mb-3 flex items-center gap-2">
                <Award className="w-4 h-4 text-zinc-700" />
                2. Bundle Production & Inline Tracking
              </h2>
              <table className="w-full text-left text-xs border border-zinc-200">
                <thead className="bg-zinc-100 border-b border-zinc-200 text-zinc-700 uppercase font-semibold text-[10px]">
                  <tr>
                    <th className="p-2">Bundle #</th>
                    <th className="p-2">NFC Tag</th>
                    <th className="p-2">Total Qty</th>
                    <th className="p-2">Completed</th>
                    <th className="p-2">Operator</th>
                    <th className="p-2">Machine</th>
                    <th className="p-2">Run Mins</th>
                    <th className="p-2">Status</th>
                    <th className="p-2">QC State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {bundles.map(b => (
                    <tr key={b.id}>
                      <td className="p-2 font-bold font-mono text-zinc-900">{b.bundleNumber}</td>
                      <td className="p-2 font-mono text-zinc-600">{b.tagCode}</td>
                      <td className="p-2 font-medium">{b.quantity} pcs</td>
                      <td className="p-2 font-bold text-emerald-700">{b.completedQuantity} pcs</td>
                      <td className="p-2">{b.workerName}</td>
                      <td className="p-2 font-mono">{b.machineCode}</td>
                      <td className="p-2">{b.workingMinutes}m</td>
                      <td className="p-2 font-semibold uppercase text-[10px]">{b.status}</td>
                      <td className="p-2 font-semibold uppercase text-[10px] text-purple-700">{b.qcStatus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Section 3: Staff Workforce & Attendance */}
          {selectedSections.staffWork && (
            <div className="mb-8">
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900 border-b border-zinc-200 pb-1.5 mb-3 flex items-center gap-2">
                <Clock className="w-4 h-4 text-zinc-700" />
                3. Staff Workforce Allocation & Productivity
              </h2>
              <table className="w-full text-left text-xs border border-zinc-200">
                <thead className="bg-zinc-100 border-b border-zinc-200 text-zinc-700 uppercase font-semibold text-[10px]">
                  <tr>
                    <th className="p-2">Employee Name</th>
                    <th className="p-2">Staff Code</th>
                    <th className="p-2">NFC Card ID</th>
                    <th className="p-2">Designation</th>
                    <th className="p-2">Bundles Handled</th>
                    <th className="p-2">Produced</th>
                    <th className="p-2">Clock Hours</th>
                    <th className="p-2">Efficiency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {staff.map(s => (
                    <tr key={s.staffId}>
                      <td className="p-2 font-bold text-zinc-900">{s.name}</td>
                      <td className="p-2 font-mono">{s.employeeCode}</td>
                      <td className="p-2 font-mono text-zinc-600">{s.nfcCardId}</td>
                      <td className="p-2">{s.designation}</td>
                      <td className="p-2">{s.bundlesHandled} bundles</td>
                      <td className="p-2 font-bold text-emerald-700">{s.piecesProduced} pcs</td>
                      <td className="p-2">{s.hoursWorked}h</td>
                      <td className="p-2 font-bold text-blue-700">{s.efficiency}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Section 4: Inline QC & Defect Records */}
          {selectedSections.inlineQC && (
            <div className="mb-8">
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900 border-b border-zinc-200 pb-1.5 mb-3 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-zinc-700" />
                4. Inline Quality Control & Defect Analysis
              </h2>
              <div className="grid grid-cols-4 gap-2 mb-3 text-center text-xs">
                <div className="p-2 rounded bg-emerald-50 border border-emerald-200">
                  <span className="text-emerald-700 font-bold text-base block">{kpis.verifiedQty} pcs</span>
                  <span className="text-emerald-600 text-[10px]">Verified Pass</span>
                </div>
                <div className="p-2 rounded bg-amber-50 border border-amber-200">
                  <span className="text-amber-700 font-bold text-base block">{kpis.defectiveQty} pcs</span>
                  <span className="text-amber-600 text-[10px]">Defective Identified</span>
                </div>
                <div className="p-2 rounded bg-blue-50 border border-blue-200">
                  <span className="text-blue-700 font-bold text-base block">{kpis.reworkQty} pcs</span>
                  <span className="text-blue-600 text-[10px]">Rework Required</span>
                </div>
                <div className="p-2 rounded bg-rose-50 border border-rose-200">
                  <span className="text-rose-700 font-bold text-base block">{kpis.rejectedQty} pcs</span>
                  <span className="text-rose-600 text-[10px]">Scrapped / Rejected</span>
                </div>
              </div>

              {qc.sessions.length > 0 ? (
                <table className="w-full text-left text-xs border border-zinc-200">
                  <thead className="bg-zinc-100 border-b border-zinc-200 text-zinc-700 uppercase font-semibold text-[10px]">
                    <tr>
                      <th className="p-2">Session #</th>
                      <th className="p-2">QC Inspector</th>
                      <th className="p-2">NFC UID</th>
                      <th className="p-2">Duration</th>
                      <th className="p-2">Pass Qty</th>
                      <th className="p-2">Defect Qty</th>
                      <th className="p-2">Rework Qty</th>
                      <th className="p-2">Overall Result</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200">
                    {qc.sessions.map(qs => (
                      <tr key={qs.id}>
                        <td className="p-2 font-mono font-bold">{qs.sessionNumber}</td>
                        <td className="p-2">{qs.qcStaffName}</td>
                        <td className="p-2 font-mono text-zinc-600">{qs.nfcCardId}</td>
                        <td className="p-2">{qs.durationMinutes} mins</td>
                        <td className="p-2 font-bold text-emerald-700">{qs.verifiedQty}</td>
                        <td className="p-2 text-amber-700">{qs.defectiveQty}</td>
                        <td className="p-2 text-blue-700">{qs.reworkQty}</td>
                        <td className="p-2 font-bold uppercase text-[10px]">{qs.overallResult}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="text-xs text-zinc-500 italic">No formal inline QC check recorded yet.</p>
              )}
            </div>
          )}

          {/* Section 5: Complete Chronological Timeline */}
          {selectedSections.timeline && (
            <div className="mb-8">
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900 border-b border-zinc-200 pb-1.5 mb-3">
                5. Complete Manufacturing Audit Timeline
              </h2>
              <div className="space-y-2 text-xs">
                {timeline.map((evt) => (
                  <div key={evt.id} className="p-2 rounded bg-zinc-50 border border-zinc-200 flex items-start justify-between">
                    <div>
                      <span className="font-bold text-zinc-900 mr-2">{evt.title}</span>
                      <span className="text-zinc-600">{evt.description}</span>
                    </div>
                    <span className="text-[10px] font-mono text-zinc-500 whitespace-nowrap ml-4">
                      {new Date(evt.timestamp).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section: Historical Shift-Wise Operational Log (Report B) */}
          {selectedSections.shiftReports && (
            <div className="mb-8">
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900 border-b border-zinc-200 pb-1.5 mb-3 flex items-center gap-2">
                <Clock className="w-4 h-4 text-zinc-700" />
                Historical Shift-Wise Manufacturing Log ({dateShifts.length} Shifts)
              </h2>
              <table className="w-full text-left text-xs border border-zinc-200 border-collapse">
                <thead className="bg-zinc-100 text-zinc-700 uppercase font-bold text-[10px]">
                  <tr>
                    <th className="p-2 border border-zinc-200">Date</th>
                    <th className="p-2 border border-zinc-200">Shift Name</th>
                    <th className="p-2 border border-zinc-200">Staff Count</th>
                    <th className="p-2 border border-zinc-200">Bundles</th>
                    <th className="p-2 border border-zinc-200">Produced</th>
                    <th className="p-2 border border-zinc-200">QC Verified</th>
                    <th className="p-2 border border-zinc-200">Defects</th>
                    <th className="p-2 border border-zinc-200">Rework</th>
                    <th className="p-2 border border-zinc-200">Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {dateShifts.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-4 text-center text-zinc-500 border border-zinc-200">
                        No shift activities logged.
                      </td>
                    </tr>
                  ) : (
                    dateShifts.map((ds: any, idx: number) => (
                      <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-zinc-50'}>
                        <td className="p-2 border border-zinc-200 font-mono font-bold text-zinc-900">{ds.formattedDate}</td>
                        <td className="p-2 border border-zinc-200 text-zinc-800">{ds.shiftName} ({ds.shiftCode})</td>
                        <td className="p-2 border border-zinc-200 text-zinc-800">{ds.totalStaffPresent}</td>
                        <td className="p-2 border border-zinc-200 text-zinc-800">{ds.totalBundlesHandled}</td>
                        <td className="p-2 border border-zinc-200 font-bold text-emerald-700">{ds.totalPiecesProduced} pcs</td>
                        <td className="p-2 border border-zinc-200 text-zinc-800">{ds.totalQCInspected} pcs</td>
                        <td className="p-2 border border-zinc-200 text-rose-600 font-bold">{ds.totalDefects}</td>
                        <td className="p-2 border border-zinc-200 text-amber-600 font-bold">{ds.totalRework}</td>
                        <td className="p-2 border border-zinc-200 text-zinc-800">{ds.productionDurationHours}h</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Corporate Sign-Off Block */}
          <div className="border-t-2 border-zinc-300 pt-6 mt-12 grid grid-cols-3 gap-8 text-center text-xs">
            <div>
              <div className="h-12 border-b border-zinc-400 mb-1"></div>
              <span className="font-bold text-zinc-900 block">Prepared By</span>
              <span className="text-zinc-500 text-[10px]">Operations & IoT Lead</span>
            </div>
            <div>
              <div className="h-12 border-b border-zinc-400 mb-1"></div>
              <span className="font-bold text-zinc-900 block">Quality Assurance Sign-Off</span>
              <span className="text-zinc-500 text-[10px]">QC Department Supervisor</span>
            </div>
            <div>
              <div className="h-12 border-b border-zinc-400 mb-1"></div>
              <span className="font-bold text-zinc-900 block">Factory Management Approval</span>
              <span className="text-zinc-500 text-[10px]">Plant Production Director</span>
            </div>
          </div>

          {/* Confidentiality Footer */}
          <div className="mt-8 pt-4 border-t border-zinc-200 text-center text-[10px] text-zinc-400">
            DASA TECH Confidential • Manufacturing Intelligence System • All records cryptographically tied to IoT hardware NFC logs
          </div>
        </div>
      </div>
    </div>
  );
}
