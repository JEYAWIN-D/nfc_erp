import React, { useState } from 'react';
import {
  FileText,
  BarChart3,
  Building2,
  Users,
  Download,
  Printer,
  Calendar,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  MapPin,
  TrendingUp,
  PieChart,
  Layers
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { formatTimeToIST } from '@/shared/utils/date.utils';
import {
  useQCProjectReport,
  useQCFactoryReport,
  useQCStaffAllocationReport
} from '../hooks/useQCData';
import { useProductionOrders } from '../../production-order/hooks/useProductionOrderData';

export function QCReportsView() {
  const [activeReportTab, setActiveReportTab] = useState<'PROJECT' | 'FACTORY' | 'STAFF'>('PROJECT');

  // Orders for project report selector
  const { orders = [] } = useProductionOrders();
  const [selectedOrderId, setSelectedOrderId] = useState<number | undefined>(() => {
    return orders.length > 0 ? Number(orders[0].id) : undefined;
  });

  // Queries
  const { data: projectReport, isLoading: loadingProject } = useQCProjectReport(selectedOrderId);
  const { data: factoryReport, isLoading: loadingFactory } = useQCFactoryReport();
  const { data: staffReport = [], isLoading: loadingStaff } = useQCStaffAllocationReport();

  const handlePrint = () => {
    window.print();
  };

  const exportCSV = (data: any[], filename: string) => {
    if (!data || data.length === 0) {
      toast.info('No data available to export.');
      return;
    }
    const headers = Object.keys(data[0]).join(',');
    const rows = data.map((row) =>
      Object.values(row)
        .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
        .join(',')
    );
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${filename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`${filename}.csv exported successfully!`);
  };

  return (
    <div className="space-y-6">
      {/* ── Sub-Nav Switcher & Export Actions ── */}
      <div className="bg-zinc-900 border border-white/10 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-lg print:hidden">
        <div className="flex items-center gap-1.5 bg-zinc-950 p-1 rounded-xl border border-white/5">
          <button
            type="button"
            onClick={() => setActiveReportTab('PROJECT')}
            className={cn(
              'px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer',
              activeReportTab === 'PROJECT'
                ? 'bg-purple-600 text-white shadow-md'
                : 'text-white/60 hover:text-white hover:bg-white/5'
            )}
          >
            <FileText className="w-4 h-4" />
            Project QC Report
          </button>
          <button
            type="button"
            onClick={() => setActiveReportTab('FACTORY')}
            className={cn(
              'px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer',
              activeReportTab === 'FACTORY'
                ? 'bg-purple-600 text-white shadow-md'
                : 'text-white/60 hover:text-white hover:bg-white/5'
            )}
          >
            <Building2 className="w-4 h-4" />
            Factory-Wide Quality Matrix
          </button>
          <button
            type="button"
            onClick={() => setActiveReportTab('STAFF')}
            className={cn(
              'px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer',
              activeReportTab === 'STAFF'
                ? 'bg-purple-600 text-white shadow-md'
                : 'text-white/60 hover:text-white hover:bg-white/5'
            )}
          >
            <Users className="w-4 h-4" />
            QC Staff Allocation & Performance
          </button>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={handlePrint}
            className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors border border-white/10 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-purple-400" />
            Print Report
          </button>

          <button
            type="button"
            onClick={() => {
              if (activeReportTab === 'PROJECT') {
                exportCSV(projectReport?.sessions || [], `Project_QC_Report_${selectedOrderId || 'All'}`);
              } else if (activeReportTab === 'FACTORY') {
                exportCSV(factoryReport?.defectPareto || [], 'Factory_Wide_Quality_Pareto');
              } else {
                exportCSV(staffReport, 'QC_Staff_Performance_Report');
              }
            }}
            className="px-3.5 py-2 rounded-xl bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 text-xs font-bold flex items-center gap-1.5 border border-purple-500/30 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* ── 1. Project QC Report ── */}
      {activeReportTab === 'PROJECT' && (
        <div className="space-y-6">
          {/* Project Selector Bar */}
          <div className="bg-zinc-900 border border-white/10 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md">
            <div className="flex items-center gap-3">
              <label className="text-xs font-bold uppercase text-white/70">
                Select Production Project:
              </label>
              <select
                value={selectedOrderId || ''}
                onChange={(e) => setSelectedOrderId(Number(e.target.value))}
                className="bg-zinc-950 border border-purple-500/30 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-purple-400"
              >
                {orders.map((o: any) => (
                  <option key={o.id} value={o.id}>
                    {o.orderNumber} — {o.customerName} ({o.styleNumber})
                  </option>
                ))}
              </select>
            </div>

            {projectReport && (
              <div className="text-xs text-white/50">
                Project Target: <strong className="text-white font-mono">{projectReport.project?.plannedQuantity} pcs</strong>
              </div>
            )}
          </div>

          {/* Project KPI Cards */}
          {projectReport ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="bg-zinc-900 border border-white/10 p-4 rounded-2xl">
                  <span className="text-[10px] text-white/40 uppercase font-bold">Total Inspections</span>
                  <div className="text-2xl font-black font-mono text-white mt-1">
                    {projectReport.summary?.totalInspections || 0}
                  </div>
                </div>

                <div className="bg-zinc-900 border border-white/10 p-4 rounded-2xl">
                  <span className="text-[10px] text-white/40 uppercase font-bold">Pieces Sampled</span>
                  <div className="text-2xl font-black font-mono text-purple-300 mt-1">
                    {projectReport.summary?.totalPiecesChecked || 0}
                  </div>
                </div>

                <div className="bg-zinc-900 border border-emerald-500/20 p-4 rounded-2xl">
                  <span className="text-[10px] text-emerald-400 uppercase font-bold">Verified / Passed</span>
                  <div className="text-2xl font-black font-mono text-emerald-300 mt-1">
                    {projectReport.summary?.verifiedPieces || 0}
                  </div>
                </div>

                <div className="bg-zinc-900 border border-rose-500/20 p-4 rounded-2xl">
                  <span className="text-[10px] text-rose-400 uppercase font-bold">Defective Pcs</span>
                  <div className="text-2xl font-black font-mono text-rose-300 mt-1">
                    {projectReport.summary?.defectivePieces || 0}
                  </div>
                </div>

                <div className="bg-zinc-900 border border-emerald-500/30 p-4 rounded-2xl">
                  <span className="text-[10px] text-emerald-400 uppercase font-bold">Pass Rate</span>
                  <div className="text-2xl font-black font-mono text-emerald-300 mt-1">
                    {projectReport.summary?.passRate?.toFixed(1) || '0.0'}%
                  </div>
                </div>

                <div className="bg-zinc-900 border border-rose-500/30 p-4 rounded-2xl">
                  <span className="text-[10px] text-rose-400 uppercase font-bold">Defect Rate</span>
                  <div className="text-2xl font-black font-mono text-rose-300 mt-1">
                    {projectReport.summary?.failureRate?.toFixed(1) || '0.0'}%
                  </div>
                </div>
              </div>

              {/* Defect Pareto Breakdown */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-zinc-900 border border-white/10 rounded-2xl p-5 space-y-4">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-purple-400" />
                    Project Defect Records Logged
                  </h3>

                  {projectReport.defects?.length === 0 ? (
                    <div className="py-8 text-center text-xs text-white/40 italic">
                      No defects recorded for this production project yet.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {projectReport.defects.slice(0, 6).map((d: any, idx: number) => {
                        return (
                          <div key={idx} className="p-3 bg-zinc-950 border border-white/5 rounded-xl flex items-center justify-between">
                            <div>
                              <div className="text-xs font-bold text-white">{d.categoryName || d.defectName || 'Defect'}</div>
                              <div className="text-[10px] text-white/50">{d.garmentLocation || 'General'} • {d.severity}</div>
                            </div>
                            <div className="text-right">
                              <span className="text-xs font-mono font-bold text-rose-300">{d.defectQty} pcs</span>
                              <div className="text-[10px] text-white/40 font-mono">{d.status}</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Assigned QC Inspectors on this project */}
                <div className="bg-zinc-900 border border-white/10 rounded-2xl p-5 space-y-4">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Users className="w-4 h-4 text-indigo-400" />
                    QC Inspector Performance Breakdown
                  </h3>

                  <div className="space-y-2">
                    {projectReport.staffPerformance?.length === 0 ? (
                      <div className="py-8 text-center text-xs text-white/40 italic">
                        No inspection sessions completed on this project yet.
                      </div>
                    ) : (
                      projectReport.staffPerformance.map((st: any, idx: number) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl bg-zinc-950 border border-white/5 flex items-center justify-between"
                        >
                          <div>
                            <div className="text-xs font-bold text-white">
                              {st.qcStaffName}
                            </div>
                            <div className="text-[10px] text-white/50 font-mono">
                              Code: {st.staffCode} • {st.durationMinutes} min total
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 font-mono text-[10px]">
                              {st.inspections} audits
                            </span>
                            <div className="text-[10px] text-rose-300 font-mono mt-0.5">
                              {st.defectsFound} defects found
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Recent Inspection Sessions for Project */}
              <div className="bg-zinc-900 border border-white/10 rounded-2xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-white">Recent Inspection Session Logs</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-white/80">
                    <thead className="bg-zinc-950 text-[10px] uppercase font-bold text-white/40">
                      <tr>
                        <th className="py-2.5 px-3">Session #</th>
                        <th className="py-2.5 px-3">Bundle</th>
                        <th className="py-2.5 px-3">Inspector</th>
                        <th className="py-2.5 px-3">Position</th>
                        <th className="py-2.5 px-3 text-center">Checked</th>
                        <th className="py-2.5 px-3 text-center">Verified</th>
                        <th className="py-2.5 px-3 text-center">Defect</th>
                        <th className="py-2.5 px-3">Result</th>
                        <th className="py-2.5 px-3 text-right">Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {projectReport.sessions?.slice(0, 10).map((s: any) => (
                        <tr key={s.id} className="hover:bg-white/[0.02]">
                          <td className="py-2.5 px-3 font-mono font-bold text-white">{s.sessionNumber}</td>
                          <td className="py-2.5 px-3 font-mono text-purple-300">{s.bundle?.bundleNumber || 'BND-N/A'}</td>
                          <td className="py-2.5 px-3">{s.qcStaff ? `${s.qcStaff.firstName} ${s.qcStaff.lastName}` : 'Inspector'}</td>
                          <td className="py-2.5 px-3">{s.position || 'A1'}</td>
                          <td className="py-2.5 px-3 text-center font-mono">{s.totalChecked || s.piecesChecked || 0}</td>
                          <td className="py-2.5 px-3 text-center font-mono text-emerald-300">{s.verifiedQty || 0}</td>
                          <td className="py-2.5 px-3 text-center font-mono text-rose-300">{s.defectiveQty || 0}</td>
                          <td className="py-2.5 px-3">
                            <span className={cn('px-2 py-0.5 rounded text-[10px] font-bold font-mono', s.overallResult === 'PASS' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300')}>
                              {s.overallResult}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right text-[10px] text-white/40 font-mono">
                            {formatTimeToIST(s.firstTapTime)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-white/40">Select a project to load quality report.</div>
          )}
        </div>
      )}

      {/* ── 2. Factory-Wide QC Report ── */}
      {activeReportTab === 'FACTORY' && (
        <div className="space-y-6">
          {/* Factory Totals */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-zinc-900 border border-white/10 p-5 rounded-2xl">
              <span className="text-xs text-white/50 uppercase font-bold">Total Inspections</span>
              <div className="text-3xl font-black font-mono text-white mt-1">
                {factoryReport?.summary?.totalInspections || 0}
              </div>
            </div>

            <div className="bg-zinc-900 border border-white/10 p-5 rounded-2xl">
              <span className="text-xs text-white/50 uppercase font-bold">Total Pieces Checked</span>
              <div className="text-3xl font-black font-mono text-purple-300 mt-1">
                {factoryReport?.summary?.totalPiecesChecked || 0}
              </div>
            </div>

            <div className="bg-zinc-900 border border-emerald-500/30 p-5 rounded-2xl">
              <span className="text-xs text-emerald-400 uppercase font-bold">Factory Pass Rate</span>
              <div className="text-3xl font-black font-mono text-emerald-300 mt-1">
                {factoryReport?.summary?.overallPassRate?.toFixed(1) || '0.0'}%
              </div>
            </div>

            <div className="bg-zinc-900 border border-rose-500/30 p-5 rounded-2xl">
              <span className="text-xs text-rose-400 uppercase font-bold">Defective Pieces</span>
              <div className="text-3xl font-black font-mono text-rose-300 mt-1">
                {factoryReport?.summary?.defectivePieces || 0}
              </div>
            </div>
          </div>

          {/* Defect Pareto Table */}
          <div className="bg-zinc-900 border border-white/10 rounded-2xl p-5 space-y-4 shadow-lg">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Building2 className="w-4 h-4 text-purple-400" />
              Factory Defect Frequency Pareto
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-white/80">
                <thead className="bg-zinc-950 text-[10px] uppercase font-bold text-white/40">
                  <tr>
                    <th className="py-3 px-4">Defect Category Name</th>
                    <th className="py-3 px-4 text-center">Occurrences</th>
                    <th className="py-3 px-4 text-right">Pareto Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {!factoryReport?.defectPareto || factoryReport.defectPareto.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="py-6 text-center text-white/40 italic">
                        No defects logged across factory yet.
                      </td>
                    </tr>
                  ) : (
                    factoryReport.defectPareto.map((item: any, idx: number) => {
                      const totalDefects = factoryReport.summary?.defectivePieces || 1;
                      const pct = Math.min(100, Math.round((item.count / totalDefects) * 100));
                      return (
                        <tr key={idx} className="hover:bg-white/[0.02]">
                          <td className="py-3 px-4 font-bold text-white">{item.name}</td>
                          <td className="py-3 px-4 text-center font-mono font-bold text-rose-300">{item.count} pcs</td>
                          <td className="py-3 px-4 text-right font-mono text-purple-300">{pct}%</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── 3. QC Staff Allocation & Performance Report ── */}
      {activeReportTab === 'STAFF' && (
        <div className="space-y-6">
          <div className="bg-zinc-900 border border-white/10 rounded-2xl p-5 space-y-4 shadow-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-purple-400" />
                <h3 className="text-sm font-bold text-white">
                  QC Staff Allocation & Performance Leaderboard
                </h3>
              </div>
              <span className="text-xs text-white/50 font-mono">
                {staffReport.length} Registered Inspectors
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-white/80">
                <thead className="bg-zinc-950 text-[10px] uppercase font-bold text-white/40">
                  <tr>
                    <th className="py-3 px-4">Inspector</th>
                    <th className="py-3 px-4">Staff ID & Card</th>
                    <th className="py-3 px-4">Project</th>
                    <th className="py-3 px-4">Assigned Location</th>
                    <th className="py-3 px-4">Shift</th>
                    <th className="py-3 px-4 text-center">Inspections</th>
                    <th className="py-3 px-4 text-center">Defects Found</th>
                    <th className="py-3 px-4 text-center">Avg Duration</th>
                    <th className="py-3 px-4 text-center">Pass Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {staffReport.map((staff: any) => (
                    <tr key={staff.allocationId || staff.staffId} className="hover:bg-white/[0.02]">
                      <td className="py-3 px-4 font-bold text-white">{staff.staffName}</td>
                      <td className="py-3 px-4 font-mono text-white/60">
                        {staff.employeeCode} • <span className="text-purple-300">{staff.nfcCardId}</span>
                      </td>
                      <td className="py-3 px-4 font-mono">{staff.orderNumber || 'Unassigned'}</td>
                      <td className="py-3 px-4">
                        <span className="text-white/80">{staff.positions?.join(', ') || staff.unitName || 'Line'}</span>
                      </td>
                      <td className="py-3 px-4 text-white/60">{staff.shiftName || 'Shift A'}</td>
                      <td className="py-3 px-4 text-center font-mono font-bold text-white">{staff.inspectionsConducted || 0}</td>
                      <td className="py-3 px-4 text-center font-mono font-bold text-rose-300">{staff.defectsFound || 0}</td>
                      <td className="py-3 px-4 text-center font-mono text-purple-300">
                        {staff.avgDurationSeconds ? `${Math.round(staff.avgDurationSeconds / 60)} min` : '< 1 min'}
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-bold text-emerald-300">
                        {staff.passRate?.toFixed(1) || '0.0'}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
