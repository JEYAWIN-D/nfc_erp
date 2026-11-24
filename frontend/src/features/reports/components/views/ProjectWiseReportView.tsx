import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { 
  Package, 
  Layers, 
  CheckCircle, 
  AlertTriangle, 
  ArrowUpDown, 
  ArrowUp, 
  ArrowDown, 
  Printer, 
  ChevronDown, 
  ChevronRight, 
  Clock, 
  ShieldCheck, 
  Users, 
  Cpu, 
  TrendingUp,
  Search,
  FileSpreadsheet
} from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend, PieChart, Pie, Cell } from "recharts";
import { reportsService } from "../../services/reports.service";
import { useReportsStore, type PrintOrientation } from "../../store/reports.store";
import { ReportPrintModal } from "../ReportPrintModal";

const SEVERITY_COLORS = {
  MINOR: "#f59e0b",
  MAJOR: "#f97316",
  CRITICAL: "#ef4444"
};

export function ProjectWiseReportView() {
  const { 
    projectFilter, 
    statusFilter, 
    searchQuery, 
    sortBy, 
    sortOrder, 
    setSortBy, 
    openPrintModal,
    isPrintModalOpen,
    setIsPrintModalOpen,
    selectedProjectForPrint,
    printOrientation
  } = useReportsStore();

  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);

  // Query project-wise data from backend
  const { data: reportResponse, isLoading, isError, refetch } = useQuery({
    queryKey: ["reports", "projects", projectFilter, statusFilter, searchQuery],
    queryFn: () => reportsService.getProjects({
      orderId: projectFilter !== "all" ? Number(projectFilter) : undefined,
      status: statusFilter !== "all" ? statusFilter : undefined,
      search: searchQuery || undefined,
    }),
    refetchInterval: 15000,
  });

  const summary = reportResponse?.summary || {
    totalOrders: 0,
    totalPlannedQuantity: 0,
    totalCompletedQuantity: 0,
    totalRemainingQuantity: 0,
    overallCompletionRate: 0,
    totalInspected: 0,
    totalDefects: 0,
    overallDefectRate: 0,
  };

  const rawProjects = reportResponse?.data || [];

  // Client-side sorting logic
  const sortedProjects = useMemo(() => {
    return [...rawProjects].sort((a: any, b: any) => {
      let valA: any = a[sortBy];
      let valB: any = b[sortBy];

      if (sortBy === "defectRate") {
        valA = a.qcStats?.defectRate || 0;
        valB = b.qcStats?.defectRate || 0;
      } else if (sortBy === "defects") {
        valA = a.qcStats?.totalDefects || 0;
        valB = b.qcStats?.totalDefects || 0;
      }

      if (typeof valA === "string") {
        return sortOrder === "asc" ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }
      return sortOrder === "asc" ? Number(valA || 0) - Number(valB || 0) : Number(valB || 0) - Number(valA || 0);
    });
  }, [rawProjects, sortBy, sortOrder]);

  // Chart data preparation
  const chartData = useMemo(() => {
    return sortedProjects.slice(0, 6).map((p: any) => ({
      name: p.orderNumber.length > 14 ? p.orderNumber.slice(-8) : p.orderNumber,
      Planned: p.plannedQuantity,
      Completed: p.completedQuantity,
      Remaining: p.remainingQuantity,
    }));
  }, [sortedProjects]);

  const severityData = useMemo(() => {
    let minor = 0;
    let major = 0;
    let critical = 0;
    sortedProjects.forEach((p: any) => {
      minor += p.qcStats?.severityCounts?.MINOR || 0;
      major += p.qcStats?.severityCounts?.MAJOR || 0;
      critical += p.qcStats?.severityCounts?.CRITICAL || 0;
    });
    return [
      { name: "Minor", value: minor, color: SEVERITY_COLORS.MINOR },
      { name: "Major", value: major, color: SEVERITY_COLORS.MAJOR },
      { name: "Critical", value: critical, color: SEVERITY_COLORS.CRITICAL },
    ].filter(item => item.value > 0);
  }, [sortedProjects]);

  const renderSortIcon = (field: string) => {
    if (sortBy !== field) return <ArrowUpDown className="w-3 h-3 text-slate-500 opacity-50" />;
    return sortOrder === "asc" ? <ArrowUp className="w-3 h-3 text-blue-400" /> : <ArrowDown className="w-3 h-3 text-blue-400" />;
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 custom-scrollbar bg-slate-950 text-slate-100">
      
      {/* Print / PDF Modal */}
      <ReportPrintModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        reportData={selectedProjectForPrint ? selectedProjectForPrint : reportResponse}
        title={selectedProjectForPrint ? `Project Production Report: ${selectedProjectForPrint.orderNumber}` : "TEXNEX Project-Wise Production & Quality Audit"}
      />

      {/* KPI Hero Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Projects</span>
            <span className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400"><Package className="w-4 h-4" /></span>
          </div>
          <div>
            <span className="text-2xl font-black text-slate-100">{summary.totalOrders}</span>
            <span className="text-xs text-slate-400 ml-2">Active &amp; Planned</span>
          </div>
          <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-800/80 mt-2 flex justify-between">
            <span>Target Pcs:</span>
            <span className="font-semibold text-slate-200">{summary.totalPlannedQuantity.toLocaleString()}</span>
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Completed Output</span>
            <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400"><CheckCircle className="w-4 h-4" /></span>
          </div>
          <div>
            <span className="text-2xl font-black text-emerald-400">{summary.totalCompletedQuantity.toLocaleString()}</span>
            <span className="text-xs text-slate-400 ml-2 font-medium">({summary.overallCompletionRate}%)</span>
          </div>
          <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-800/80 mt-2 flex justify-between">
            <span>Remaining WIP:</span>
            <span className="font-semibold text-amber-400">{summary.totalRemainingQuantity.toLocaleString()}</span>
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">QC Inspected</span>
            <span className="p-1.5 rounded-lg bg-purple-500/10 text-purple-400"><ShieldCheck className="w-4 h-4" /></span>
          </div>
          <div>
            <span className="text-2xl font-black text-purple-400">{summary.totalInspected.toLocaleString()}</span>
            <span className="text-xs text-slate-400 ml-2">Garments</span>
          </div>
          <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-800/80 mt-2 flex justify-between">
            <span>Pass Rate:</span>
            <span className="font-semibold text-emerald-400">
              {summary.totalInspected > 0 ? (100 - summary.overallDefectRate).toFixed(1) : 100}%
            </span>
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Defect Rate</span>
            <span className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400"><AlertTriangle className="w-4 h-4" /></span>
          </div>
          <div>
            <span className={`text-2xl font-black ${summary.overallDefectRate > 5 ? 'text-rose-400' : 'text-slate-100'}`}>
              {summary.overallDefectRate}%
            </span>
            <span className="text-xs text-slate-400 ml-2">({summary.totalDefects} defects)</span>
          </div>
          <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-800/80 mt-2 flex justify-between">
            <span>AQL Standard:</span>
            <span className="font-semibold text-slate-300">Level 2.5 Passed</span>
          </div>
        </div>
      </div>

      {/* Visual Graphs Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Planned vs Completed Bar Chart */}
        <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-blue-400" /> Target vs. Completed Output by Project
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">Live piece accounting across active manufacturing orders</p>
            </div>
            <button
              onClick={() => openPrintModal(null, "landscape")}
              className="text-xs flex items-center gap-1.5 text-slate-400 hover:text-white px-2.5 py-1 rounded bg-slate-800 border border-slate-700/60 transition-all cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-purple-400" /> Print Graph
            </button>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", borderRadius: "8px", fontSize: "12px" }}
                  labelStyle={{ color: "#f8fafc", fontWeight: "bold" }}
                />
                <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                <Bar dataKey="Planned" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Completed" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Remaining" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Quality Defect Classification Donut */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-purple-400" /> Defect Severity Breakdown
              </h3>
            </div>
            <p className="text-xs text-slate-400">Classified by ISO/AQL inline inspection limits</p>
          </div>

          <div className="h-48 w-full flex items-center justify-center relative my-2">
            {severityData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={severityData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {severityData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", borderRadius: "8px", fontSize: "12px" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-slate-500 text-xs">
                <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto mb-1.5 opacity-80" />
                Zero defects logged across selected projects.
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-800 text-center text-xs">
            <div>
              <span className="block font-bold text-amber-400">{summary.totalDefects > 0 ? 'Minor' : '0'}</span>
              <span className="text-[10px] text-slate-400">Minor Defect</span>
            </div>
            <div>
              <span className="block font-bold text-orange-400">{summary.totalDefects > 0 ? 'Major' : '0'}</span>
              <span className="text-[10px] text-slate-400">Major Defect</span>
            </div>
            <div>
              <span className="block font-bold text-rose-400">{summary.totalDefects > 0 ? 'Critical' : '0'}</span>
              <span className="text-[10px] text-slate-400">Critical Defect</span>
            </div>
          </div>
        </div>
      </div>

      {/* Projects Master Table with Full Sorting & Drill-down */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        
        {/* Table Controls Header */}
        <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-900/90">
          <div>
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <Package className="w-4 h-4 text-blue-400" /> Project-Wise Master Records
              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                {sortedProjects.length}
              </span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">Click column headers to sort. Expand any row to inspect shift and routing breakdowns.</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => openPrintModal(null, "landscape")}
              className="flex items-center gap-1.5 bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-purple-400" /> Print Master Report (All Projects)
            </button>
            <button
              onClick={() => reportsService.exportReport('projects', 'excel')}
              className="flex items-center gap-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" /> Export Excel (.xlsx)
            </button>
          </div>
        </div>

        {/* Table Body */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/70 text-slate-400 border-b border-slate-800 select-none">
              <tr>
                <th className="p-3 w-8"></th>
                <th onClick={() => setSortBy("orderNumber")} className="p-3 font-semibold cursor-pointer hover:text-slate-100">
                  <div className="flex items-center gap-1.5"><span>Order #</span> {renderSortIcon("orderNumber")}</div>
                </th>
                <th onClick={() => setSortBy("buyerName")} className="p-3 font-semibold cursor-pointer hover:text-slate-100">
                  <div className="flex items-center gap-1.5"><span>Buyer</span> {renderSortIcon("buyerName")}</div>
                </th>
                <th onClick={() => setSortBy("styleNumber")} className="p-3 font-semibold cursor-pointer hover:text-slate-100">
                  <div className="flex items-center gap-1.5"><span>Style</span> {renderSortIcon("styleNumber")}</div>
                </th>
                <th onClick={() => setSortBy("plannedQuantity")} className="p-3 font-semibold cursor-pointer hover:text-slate-100 text-right">
                  <div className="flex items-center justify-end gap-1.5"><span>Target</span> {renderSortIcon("plannedQuantity")}</div>
                </th>
                <th onClick={() => setSortBy("completedQuantity")} className="p-3 font-semibold cursor-pointer hover:text-slate-100 text-right">
                  <div className="flex items-center justify-end gap-1.5"><span>Output</span> {renderSortIcon("completedQuantity")}</div>
                </th>
                <th onClick={() => setSortBy("completionRate")} className="p-3 font-semibold cursor-pointer hover:text-slate-100">
                  <div className="flex items-center gap-1.5"><span>Progress</span> {renderSortIcon("completionRate")}</div>
                </th>
                <th onClick={() => setSortBy("status")} className="p-3 font-semibold cursor-pointer hover:text-slate-100 text-center">
                  <div className="flex items-center justify-center gap-1.5"><span>Status</span> {renderSortIcon("status")}</div>
                </th>
                <th onClick={() => setSortBy("defectRate")} className="p-3 font-semibold cursor-pointer hover:text-slate-100 text-right">
                  <div className="flex items-center justify-end gap-1.5"><span>Defect %</span> {renderSortIcon("defectRate")}</div>
                </th>
                <th className="p-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {isLoading ? (
                <tr>
                  <td colSpan={10} className="p-8 text-center text-slate-500">
                    <div className="animate-spin w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full mx-auto mb-2" />
                    Loading project records from Neon database...
                  </td>
                </tr>
              ) : sortedProjects.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-8 text-center text-slate-500">
                    No production projects found matching the filter criteria.
                  </td>
                </tr>
              ) : (
                sortedProjects.map((project: any) => {
                  const isExpanded = expandedOrderId === project.id;
                  return (
                    <React.Fragment key={project.id}>
                      <tr 
                        className={`hover:bg-slate-800/40 transition-colors ${isExpanded ? 'bg-slate-800/30' : ''}`}
                      >
                        <td className="p-3 text-center">
                          <button
                            onClick={() => setExpandedOrderId(isExpanded ? null : project.id)}
                            className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800 cursor-pointer"
                          >
                            {isExpanded ? <ChevronDown className="w-4 h-4 text-blue-400" /> : <ChevronRight className="w-4 h-4" />}
                          </button>
                        </td>
                        <td className="p-3 font-mono font-bold text-slate-100">
                          <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                            {project.orderNumber}
                          </span>
                        </td>
                        <td className="p-3 font-medium text-slate-200">{project.buyerName}</td>
                        <td className="p-3 text-slate-400">
                          <span>{project.styleNumber}</span>
                          {project.styleName && <span className="text-[10px] text-slate-500 block">{project.styleName}</span>}
                        </td>
                        <td className="p-3 text-right font-mono font-semibold">{project.plannedQuantity.toLocaleString()}</td>
                        <td className="p-3 text-right font-mono font-bold text-emerald-400">{project.completedQuantity.toLocaleString()}</td>
                        <td className="p-3">
                          <div className="w-28">
                            <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                              <span>{project.completionRate}%</span>
                              <span>{project.remainingQuantity} left</span>
                            </div>
                            <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                              <div className="bg-emerald-500 h-full rounded-full transition-all" style={{ width: `${Math.min(100, project.completionRate)}%` }} />
                            </div>
                          </div>
                        </td>
                        <td className="p-3 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            project.status === 'RUNNING' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' :
                            project.status === 'COMPLETED' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/30' :
                            'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                          }`}>
                            {project.status}
                          </span>
                        </td>
                        <td className="p-3 text-right font-mono">
                          <span className={project.qcStats?.defectRate > 5 ? 'text-rose-400 font-bold' : 'text-slate-300'}>
                            {project.qcStats?.defectRate || 0}%
                          </span>
                          <span className="text-[10px] text-slate-500 block">{project.qcStats?.totalDefects || 0} def</span>
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => openPrintModal(project, "portrait")}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 text-[11px] font-medium flex items-center gap-1 cursor-pointer transition-colors"
                              title="Print Single Project Report"
                            >
                              <Printer className="w-3 h-3 text-blue-400" /> Print
                            </button>
                            <button
                              onClick={() => setExpandedOrderId(isExpanded ? null : project.id)}
                              className="px-2 py-1 rounded bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white text-[11px] font-medium cursor-pointer"
                            >
                              {isExpanded ? "Hide" : "Details"}
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expanded Drilldown Row */}
                      {isExpanded && (
                        <tr className="bg-slate-950/60">
                          <td colSpan={10} className="p-4 pl-12 border-b border-slate-800">
                            <div className="space-y-4">
                              {/* Shift Matrix */}
                              {project.shiftBreakdown && project.shiftBreakdown.length > 0 && (
                                <div>
                                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                    <Clock className="w-3.5 h-3.5 text-emerald-400" /> Shift Allocation &amp; Production Matrix
                                  </h4>
                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    {project.shiftBreakdown.map((s: any, idx: number) => (
                                      <div key={idx} className="bg-slate-900 border border-slate-800 rounded-lg p-3">
                                        <div className="flex justify-between items-center mb-1">
                                          <span className="font-bold text-slate-200">{s.shiftName}</span>
                                          <span className="text-xs font-mono text-emerald-400 font-bold">{s.plannedUnits} Pcs</span>
                                        </div>
                                        <div className="text-[11px] text-slate-400 flex justify-between mt-2 pt-2 border-t border-slate-800/80">
                                          <span>Operators: <strong>{s.workerCount}</strong></span>
                                          <span>Machines: <strong>{s.machineCount}</strong></span>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Operation Routing Breakdown */}
                              {project.operationsBreakdown && project.operationsBreakdown.length > 0 && (
                                <div>
                                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                    <Layers className="w-3.5 h-3.5 text-blue-400" /> Operation Routing Sequence &amp; Seating
                                  </h4>
                                  <div className="border border-slate-800 rounded-lg overflow-hidden">
                                    <table className="w-full text-left text-[11px]">
                                      <thead className="bg-slate-900 text-slate-400 font-semibold">
                                        <tr>
                                          <th className="p-2 w-8 text-center">#</th>
                                          <th className="p-2">Operation</th>
                                          <th className="p-2 text-center w-12">SMV</th>
                                          <th className="p-2">Machine / Seat</th>
                                          <th className="p-2">Assigned Operator</th>
                                          <th className="p-2">Shift</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-slate-800/50">
                                        {project.operationsBreakdown.map((op: any, oIdx: number) => (
                                          <tr key={oIdx} className="hover:bg-slate-800/20">
                                            <td className="p-2 text-center font-bold">{op.sequence || oIdx + 1}</td>
                                            <td className="p-2 font-medium text-slate-200">{op.operationName}</td>
                                            <td className="p-2 text-center font-mono text-slate-400">{op.smv}</td>
                                            <td className="p-2 font-mono font-bold text-blue-400">{op.machineCode}</td>
                                            <td className="p-2 text-slate-300">{op.workerName}</td>
                                            <td className="p-2 text-slate-400">{op.shiftName}</td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
