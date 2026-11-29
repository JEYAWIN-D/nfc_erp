import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Clock,
  Layers,
  Users,
  Cpu,
  ShieldCheck,
  AlertTriangle,
  ArrowRightLeft,
  Calendar,
  Printer,
  Plus,
  RefreshCw,
  TrendingUp,
  Search,
  CheckCircle2,
  AlertOctagon,
  ChevronRight,
  Filter,
} from "lucide-react";
import {
  useShiftDashboard,
  useShiftHierarchy,
  useShiftStaff,
  useShiftBundles,
  useShiftQC,
  useShiftHandovers,
  useShiftSchedules,
  useShiftDowntimes,
  useShiftAlerts,
  useShiftMutations,
} from "./hooks/useShiftMonitoring";
import { useShifts, isAllowedShift } from "./hooks/useShifts";
import { useShiftStore } from "./store/shift.store";
import { ShiftTable } from "./components/ShiftTable";
import { ShiftForm } from "./components/ShiftForm";
import { ShiftDetailsDrawer } from "./components/ShiftDetailsDrawer";
import { ShiftHierarchyDrilldown } from "./components/ShiftHierarchyDrilldown";
import { ShiftComparisonCard } from "./components/ShiftComparisonCard";
import { ShiftSchedulingModal } from "./components/ShiftSchedulingModal";
import { ShiftReallocateStaffModal } from "./components/ShiftReallocateStaffModal";
import { ShiftDowntimeModal } from "./components/ShiftDowntimeModal";
import { ShiftHandoverDetailedModal } from "./components/ShiftHandoverDetailedModal";
import { ShiftReportPrintModal } from "./components/ShiftReportPrintModal";
import type { ShiftStaffMember } from "./types/shift.types";

export default function ShiftsPage() {
  const { setFormOpen, setSelectedShift } = useShiftStore();

  // Selected shift filter: undefined means All Shifts
  const [selectedShiftId, setSelectedShiftId] = useState<number | undefined>(undefined);
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split("T")[0]);

  // Active Tab
  type TabType =
    | "monitoring"
    | "schedules"
    | "orders"
    | "staff"
    | "machines"
    | "bundles"
    | "qc"
    | "handovers"
    | "alerts"
    | "master";

  const [activeTab, setActiveTab] = useState<TabType>("monitoring");

  // Modals state
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [isDowntimeOpen, setIsDowntimeOpen] = useState(false);
  const [isHandoverOpen, setIsHandoverOpen] = useState(false);
  const [isPrintOpen, setIsPrintOpen] = useState(false);
  const [selectedStaffForReallocate, setSelectedStaffForReallocate] = useState<ShiftStaffMember | null>(null);

  // Queries
  const { data: shifts = [] } = useShifts();
  const { data: dashboard, isLoading: isDashboardLoading, refetch: refetchDashboard } = useShiftDashboard(
    selectedShiftId,
    selectedDate
  );
  const { data: hierarchy = [], isLoading: isHierarchyLoading } = useShiftHierarchy(selectedShiftId);
  const { data: staffList = [], isLoading: isStaffLoading } = useShiftStaff(selectedShiftId, selectedDate);
  const { data: bundles = [], isLoading: isBundlesLoading } = useShiftBundles(selectedShiftId);
  const { data: qcData, isLoading: isQCLoading } = useShiftQC(selectedShiftId, selectedDate);
  const { data: handovers = [], isLoading: isHandoversLoading } = useShiftHandovers({
    shiftId: selectedShiftId,
  });
  const { data: schedules = [], isLoading: isSchedulesLoading } = useShiftSchedules({
    shiftId: selectedShiftId,
  });
  const { data: downtimes = [], isLoading: isDowntimesLoading } = useShiftDowntimes({
    shiftId: selectedShiftId,
  });
  const { data: alerts = [], isLoading: isAlertsLoading } = useShiftAlerts({
    shiftId: selectedShiftId,
  });

  const { resolveDowntime, acknowledgeHandover, resolveAlert, deleteSchedule } = useShiftMutations();

  // Search filter
  const [searchTerm, setSearchTerm] = useState("");

  const kpis = dashboard?.kpis || {
    activeFactories: 1,
    activeOrders: 0,
    activeShifts: shifts.length,
    employeesWorking: 0,
    machinesRunning: 0,
    machinesIdle: 0,
    machinesBreakdown: 0,
    totalMachines: 0,
    productionToday: 0,
    targetProduction: 0,
    pendingProduction: 0,
    qcDefects: 0,
    currentDowntimeMinutes: 0,
    efficiencyPct: 0,
  };

  const handleAddShift = () => {
    setSelectedShift(null);
    setFormOpen(true);
  };

  return (
    <div className="flex flex-col h-full bg-background text-foreground overflow-y-auto p-6 space-y-6">
      {/* 1. TOP HEADER & SHIFT SELECTOR */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black tracking-tight text-white flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-gradient-to-tr from-cyan-600 to-blue-500 text-white shadow-lg shadow-cyan-500/20">
                <Clock className="w-5 h-5" />
              </span>
              Shift-Wise Production Monitoring & Management System
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-semibold animate-pulse">
              ● Live Sync
            </span>
          </div>
          <p className="text-xs text-white/50 mt-1">
            End-to-End Traceability across Factory, Floor, Room, Row (A1, A2...), Machine, Operator, Bundle, QC & Handover.
          </p>
        </div>

        {/* Global Controls & Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Shift selector dropdown */}
          <div className="flex items-center gap-1.5 bg-zinc-900 border border-white/10 rounded-xl px-3 py-1.5 text-xs">
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-white/50">Shift:</span>
            <select
              value={selectedShiftId || ""}
              onChange={(e) => setSelectedShiftId(e.target.value ? Number(e.target.value) : undefined)}
              className="bg-transparent text-white font-bold focus:outline-none cursor-pointer"
            >
              <option value="" className="bg-zinc-900 text-white">
                All Active Shifts ({shifts.length})
              </option>
              {shifts.map((s: any) => (
                <option key={s.id} value={s.id} className="bg-zinc-900 text-white">
                  {s.shiftName} ({s.startTime} - {s.endTime})
                </option>
              ))}
            </select>
          </div>

          {/* Date Picker */}
          <div className="flex items-center gap-1.5 bg-zinc-900 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white">
            <Calendar className="w-3.5 h-3.5 text-emerald-400" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent text-white font-semibold focus:outline-none cursor-pointer"
            />
          </div>

          {/* Action Modals */}
          <Button
            onClick={() => setIsScheduleOpen(true)}
            className="bg-blue-600 hover:bg-blue-500 text-white text-xs h-9 px-3.5 font-bold shadow-lg shadow-blue-600/20"
          >
            <Calendar className="w-3.5 h-3.5 mr-1.5" />
            Schedule Order
          </Button>

          <Button
            onClick={() => setIsDowntimeOpen(true)}
            variant="outline"
            className="border-rose-500/30 text-rose-300 hover:bg-rose-500/10 text-xs h-9 px-3"
          >
            <AlertTriangle className="w-3.5 h-3.5 mr-1.5 text-rose-400" />
            Log Stoppage
          </Button>

          <Button
            onClick={() => setIsHandoverOpen(true)}
            variant="outline"
            className="border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/10 text-xs h-9 px-3 font-semibold"
          >
            <ArrowRightLeft className="w-3.5 h-3.5 mr-1.5 text-cyan-400" />
            End-of-Shift Handover
          </Button>

          <Button
            onClick={() => setIsPrintOpen(true)}
            variant="outline"
            className="border-white/10 text-white/80 hover:text-white hover:bg-white/5 text-xs h-9 px-3"
          >
            <Printer className="w-3.5 h-3.5 mr-1.5 text-purple-400" />
            Print Report
          </Button>
        </div>
      </div>

      {/* 2. REAL-TIME KPI STRIP */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
        {/* KPI 1: Active Orders */}
        <div className="p-3.5 rounded-2xl bg-zinc-900/80 border border-white/10 hover:border-white/20 shadow-sm flex flex-col justify-between backdrop-blur-sm relative overflow-hidden group transition-all">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-blue-500/50 to-transparent pointer-events-none" />
          <span className="text-[10px] font-bold font-mono text-white/50 uppercase tracking-wider flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-blue-400" /> Orders
          </span>
          <div className="text-xl sm:text-2xl font-extrabold font-mono text-white mt-1">
            {kpis.activeOrders}{" "}
            <span className="text-[10px] font-mono font-normal text-white/40">Active</span>
          </div>
          <div className="text-[10px] font-mono text-white/40 mt-1">Across all lines</div>
        </div>

        {/* KPI 2: Operators Working */}
        <div className="p-3.5 rounded-2xl bg-zinc-900/80 border border-white/10 hover:border-white/20 shadow-sm flex flex-col justify-between backdrop-blur-sm relative overflow-hidden group transition-all">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent pointer-events-none" />
          <span className="text-[10px] font-bold font-mono text-white/50 uppercase tracking-wider flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-cyan-400" /> Operators
          </span>
          <div className="text-xl sm:text-2xl font-extrabold font-mono text-cyan-300 mt-1">
            {kpis.employeesWorking}{" "}
            <span className="text-[10px] font-mono font-normal text-white/40">Staff</span>
          </div>
          <div className="text-[10px] font-mono text-emerald-400 mt-1">Present on floor</div>
        </div>

        {/* KPI 3: Machines Status */}
        <div className="p-3.5 rounded-2xl bg-zinc-900/80 border border-white/10 hover:border-white/20 shadow-sm flex flex-col justify-between backdrop-blur-sm relative overflow-hidden group transition-all">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent pointer-events-none" />
          <span className="text-[10px] font-bold font-mono text-white/50 uppercase tracking-wider flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-emerald-400" /> Machines
          </span>
          <div className="text-xl sm:text-2xl font-extrabold font-mono text-emerald-300 mt-1">
            {kpis.machinesRunning}{" "}
            <span className="text-[10px] font-mono font-normal text-white/40">/ {kpis.totalMachines}</span>
          </div>
          <div className="text-[10px] font-mono text-white/40 mt-1 flex items-center gap-1.5">
            <span className="text-amber-400 font-bold">{kpis.machinesIdle} Idle</span>
            <span className="text-rose-400 font-bold">{kpis.machinesBreakdown} Down</span>
          </div>
        </div>

        {/* KPI 4: Output vs Target */}
        <div className="p-3.5 rounded-2xl bg-zinc-900/80 border border-white/10 hover:border-white/20 shadow-sm flex flex-col justify-between backdrop-blur-sm relative overflow-hidden group transition-all">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent pointer-events-none" />
          <span className="text-[10px] font-bold font-mono text-white/50 uppercase tracking-wider flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" /> Output Today
          </span>
          <div className="text-xl sm:text-2xl font-extrabold font-mono text-white mt-1">
            {kpis.productionToday}{" "}
            <span className="text-[10px] font-mono font-normal text-white/40">/ {kpis.targetProduction}</span>
          </div>
          <div className="w-full bg-zinc-950 h-1.5 rounded-full mt-1.5 overflow-hidden border border-white/5">
            <div
              className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, kpis.efficiencyPct)}%` }}
            ></div>
          </div>
        </div>

        {/* KPI 5: Pending Production */}
        <div className="p-3.5 rounded-2xl bg-zinc-900/80 border border-white/10 hover:border-white/20 shadow-sm flex flex-col justify-between backdrop-blur-sm relative overflow-hidden group transition-all">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-amber-500/50 to-transparent pointer-events-none" />
          <span className="text-[10px] font-bold font-mono text-white/50 uppercase tracking-wider flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-400" /> Pending Work
          </span>
          <div className="text-xl sm:text-2xl font-extrabold font-mono text-amber-300 mt-1">
            {kpis.pendingProduction}{" "}
            <span className="text-[10px] font-mono font-normal text-white/40">pcs</span>
          </div>
          <div className="text-[10px] font-mono text-white/40 mt-1">Carried to next shift</div>
        </div>

        {/* KPI 6: QC Defects */}
        <div className="p-3.5 rounded-2xl bg-zinc-900/80 border border-white/10 hover:border-white/20 shadow-sm flex flex-col justify-between backdrop-blur-sm relative overflow-hidden group transition-all">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-rose-500/50 to-transparent pointer-events-none" />
          <span className="text-[10px] font-bold font-mono text-white/50 uppercase tracking-wider flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-rose-400" /> Defects
          </span>
          <div className="text-xl sm:text-2xl font-extrabold font-mono text-rose-300 mt-1">
            {kpis.qcDefects}{" "}
            <span className="text-[10px] font-mono font-normal text-white/40">Defects</span>
          </div>
          <div className="text-[10px] font-mono text-white/40 mt-1">Inspection logs</div>
        </div>

        {/* KPI 7: Efficiency Rate */}
        <div className="p-3.5 rounded-2xl bg-zinc-900/80 border border-white/10 hover:border-white/20 shadow-sm flex flex-col justify-between backdrop-blur-sm relative overflow-hidden group transition-all">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent pointer-events-none" />
          <span className="text-[10px] font-bold font-mono text-white/50 uppercase tracking-wider flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-cyan-400" /> Efficiency
          </span>
          <div className="text-xl sm:text-2xl font-extrabold font-mono text-cyan-300 mt-1">{kpis.efficiencyPct}%</div>
          <div className="text-[10px] font-mono text-white/40 mt-1">{kpis.currentDowntimeMinutes}m stoppage</div>
        </div>
      </div>

      {/* 3. NAVIGATION TAB BAR */}
      <div className="flex items-center overflow-x-auto gap-2 border-b border-white/10 pb-2 custom-scrollbar">
        {[
          { id: "monitoring", label: "Live Monitoring", icon: Cpu, count: null },
          { id: "schedules", label: "Shift Scheduling", icon: Calendar, count: schedules.length },
          { id: "orders", label: "Production Orders", icon: Layers, count: dashboard?.activeOrders?.length },
          { id: "staff", label: "Operators & Attendance", icon: Users, count: staffList.length },
          { id: "machines", label: "Machines & Downtime", icon: AlertTriangle, count: downtimes.filter((d: any) => d.status === "ACTIVE").length },
          { id: "bundles", label: "Bundle Continuity", icon: Layers, count: bundles.length },
          { id: "qc", label: "Shift QC Monitoring", icon: ShieldCheck, count: qcData?.summary?.activeInspectors },
          { id: "handovers", label: "Shift Handover Log", icon: ArrowRightLeft, count: handovers.length },
          { id: "alerts", label: "Exceptions & Alerts", icon: AlertOctagon, count: alerts.length },
          { id: "master", label: "Shift Master CRUD", icon: Clock, count: shifts.length },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as TabType)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                isActive
                  ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 shadow-md shadow-cyan-500/10"
                  : "text-white/60 hover:text-white hover:bg-white/5 border border-transparent"
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
              {tab.count !== null && tab.count !== undefined && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                    isActive ? "bg-cyan-500/30 text-white" : "bg-white/10 text-white/50"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 4. TAB CONTENTS */}

      {/* TAB 1: LIVE MONITORING */}
      {activeTab === "monitoring" && (
        <div className="space-y-6">
          {/* Shift Comparison */}
          {dashboard?.shiftComparison && (
            <ShiftComparisonCard
              shifts={dashboard.shiftComparison.filter(isAllowedShift)}
            />
          )}

          {/* Hierarchical Live Drilldown */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-cyan-400" />
                  Live Factory & Production Hierarchy
                </h3>
                <p className="text-xs text-white/50">
                  Factory &rarr; Unit &rarr; Floor &rarr; Hall &rarr; Production Row &rarr; Machine &rarr; Operator &rarr; Order &rarr; Bundle
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetchDashboard()}
                className="border-white/10 text-xs text-white/70 hover:text-white h-7"
              >
                <RefreshCw className="w-3 h-3 mr-1.5" /> Refresh
              </Button>
            </div>

            <ShiftHierarchyDrilldown
              floors={hierarchy}
              isLoading={isHierarchyLoading}
              onSelectMachine={(mId) => {
                setIsDowntimeOpen(true);
              }}
            />
          </div>
        </div>
      )}

      {/* TAB 2: SHIFT SCHEDULING & ALLOCATION (SCENARIOS A - F) */}
      {activeTab === "schedules" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Shift Production Schedules</h3>
              <p className="text-xs text-white/50">
                Covers Scenario A (Single Shift), Scenario B (Multi-Shift), Scenario C (Alternating), Scenario D (Operation-based), Scenario E (Staff changes), Scenario F (Machine changes)
              </p>
            </div>
            <Button
              onClick={() => setIsScheduleOpen(true)}
              className="bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white h-8"
            >
              <Plus className="w-3.5 h-3.5 mr-1" /> New Schedule Allocation
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {schedules.map((sch: any) => (
              <div
                key={sch.id}
                className="p-4 rounded-2xl bg-zinc-900 border border-white/10 space-y-3 shadow-lg"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-mono text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">
                      {sch.scheduleCode}
                    </span>
                    <div className="text-sm font-bold text-white mt-1">
                      {sch.productionOrder?.orderNumber || "PO-001"}
                    </div>
                    <div className="text-xs text-white/50">
                      {sch.productionOrder?.styleName} ({sch.productionOrder?.buyerName})
                    </div>
                  </div>
                  <Badge variant="outline" className="text-[10px] bg-blue-500/10 text-blue-300 border-blue-500/20">
                    {sch.recurrence}
                  </Badge>
                </div>

                <div className="p-2.5 rounded-xl bg-zinc-950/70 border border-white/5 text-xs space-y-1">
                  <div className="flex justify-between text-white/70">
                    <span>Assigned Shift:</span>
                    <b className="text-white">{sch.shift?.shiftName}</b>
                  </div>
                  <div className="flex justify-between text-white/70">
                    <span>Target Row:</span>
                    <b className="text-emerald-400">{sch.productionRow || "Row A"}</b>
                  </div>
                  <div className="flex justify-between text-white/70">
                    <span>Date:</span>
                    <span className="text-white/60">{sch.scheduleDate?.split("T")[0]}</span>
                  </div>
                  <div className="flex justify-between text-white/70">
                    <span>Shift Target:</span>
                    <b className="text-white font-mono">{sch.targetQuantity} pcs</b>
                  </div>
                </div>

                {sch.remarks && (
                  <div className="text-[11px] text-white/40 italic">Note: {sch.remarks}</div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-white/5 text-xs">
                  <span className="text-[11px] text-white/40">Supervisor: {sch.assignedSupervisor || "General"}</span>
                  <button
                    onClick={() => deleteSchedule.mutate(sch.id)}
                    className="text-rose-400 hover:text-rose-300 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: PRODUCTION ORDERS */}
      {activeTab === "orders" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white">Active Production Orders in Shift</h3>
            <span className="text-xs text-white/50">Real-time order progress & stage tracking</span>
          </div>

          <div className="rounded-2xl border border-white/10 bg-zinc-900 overflow-hidden shadow-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-950 text-white/60 border-b border-white/10">
                <tr>
                  <th className="p-3.5">Order Number</th>
                  <th className="p-3.5">Buyer / Customer</th>
                  <th className="p-3.5">Style / Product</th>
                  <th className="p-3.5 text-right">Planned Qty</th>
                  <th className="p-3.5 text-right">Completed Qty</th>
                  <th className="p-3.5 text-right">Pending Qty</th>
                  <th className="p-3.5 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {(dashboard?.activeOrders || []).map((o: any) => (
                  <tr key={o.id} className="hover:bg-white/[0.02]">
                    <td className="p-3.5 font-bold text-cyan-400 font-mono">{o.orderNumber}</td>
                    <td className="p-3.5 text-white/80">{o.buyerName}</td>
                    <td className="p-3.5 text-white font-medium">{o.styleName}</td>
                    <td className="p-3.5 text-right font-mono text-white/80">{o.plannedQuantity}</td>
                    <td className="p-3.5 text-right font-mono font-bold text-emerald-400">{o.completedQuantity}</td>
                    <td className="p-3.5 text-right font-mono text-amber-400 font-semibold">{o.pendingQuantity}</td>
                    <td className="p-3.5 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/15 border border-blue-500/30 text-blue-300">
                        {o.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: OPERATORS & ATTENDANCE */}
      {activeTab === "staff" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Shift Workforce & Attendance Live Monitor</h3>
              <p className="text-xs text-white/50">Real-time attendance, machine assignment, login/logout, and shift reallocation</p>
            </div>
            <div className="flex items-center gap-2">
              <Input
                placeholder="Search worker by name or code..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-zinc-900 border-white/10 text-xs w-64 h-8"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-zinc-900 overflow-hidden shadow-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-950 text-white/60 border-b border-white/10">
                <tr>
                  <th className="p-3.5">Employee</th>
                  <th className="p-3.5">Department</th>
                  <th className="p-3.5">Assigned Shift</th>
                  <th className="p-3.5">Machine & Row</th>
                  <th className="p-3.5">Operation</th>
                  <th className="p-3.5 text-center">Attendance</th>
                  <th className="p-3.5 text-right">Hours</th>
                  <th className="p-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {staffList
                  .filter(
                    (s: any) =>
                      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                      s.employeeCode.toLowerCase().includes(searchTerm.toLowerCase())
                  )
                  .map((staff: any) => (
                    <tr key={staff.id} className="hover:bg-white/[0.02]">
                      <td className="p-3.5">
                        <div className="font-bold text-white">{staff.name}</div>
                        <div className="text-[10px] text-white/40 font-mono">{staff.employeeCode}</div>
                      </td>
                      <td className="p-3.5 text-white/70">{staff.department || "Sewing"}</td>
                      <td className="p-3.5">
                        <Badge variant="outline" className="bg-cyan-500/10 text-cyan-300 border-cyan-500/20 text-[10px]">
                          {staff.shift}
                        </Badge>
                      </td>
                      <td className="p-3.5">
                        <div className="font-semibold text-white">{staff.machineNumber}</div>
                        <div className="text-[10px] text-emerald-400 font-mono">{staff.productionRow}</div>
                      </td>
                      <td className="p-3.5 text-white/80">{staff.operation}</td>
                      <td className="p-3.5 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            staff.attendanceStatus === "PRESENT"
                              ? "bg-emerald-500/15 border border-emerald-500/30 text-emerald-300"
                              : "bg-rose-500/15 border border-rose-500/30 text-rose-300"
                          }`}
                        >
                          {staff.attendanceStatus}
                        </span>
                      </td>
                      <td className="p-3.5 text-right font-mono text-white/80">{staff.hoursWorked} hrs</td>
                      <td className="p-3.5 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedStaffForReallocate(staff)}
                          className="border-white/10 text-xs text-cyan-300 hover:bg-cyan-500/10 h-7"
                        >
                          <ArrowRightLeft className="w-3 h-3 mr-1" /> Reallocate
                        </Button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: MACHINES & DOWNTIME */}
      {activeTab === "machines" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Machine Monitoring & Stoppage Tracking</h3>
              <p className="text-xs text-white/50">Capture machine breakdown duration, idle reason, and maintenance</p>
            </div>
            <Button
              onClick={() => setIsDowntimeOpen(true)}
              className="bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white h-8"
            >
              <AlertTriangle className="w-3.5 h-3.5 mr-1" /> Report Machine Stoppage
            </Button>
          </div>

          <div className="rounded-2xl border border-white/10 bg-zinc-900 overflow-hidden shadow-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-950 text-white/60 border-b border-white/10">
                <tr>
                  <th className="p-3.5">Machine Code</th>
                  <th className="p-3.5">Shift</th>
                  <th className="p-3.5">Downtime Type</th>
                  <th className="p-3.5">Reason</th>
                  <th className="p-3.5">Start Time</th>
                  <th className="p-3.5">Duration</th>
                  <th className="p-3.5">Reported By</th>
                  <th className="p-3.5 text-center">Status</th>
                  <th className="p-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {downtimes.map((d: any) => (
                  <tr key={d.id} className="hover:bg-white/[0.02]">
                    <td className="p-3.5 font-bold text-white">{d.machine?.machineCode || "MCH-001"}</td>
                    <td className="p-3.5 text-white/70">{d.shift?.shiftName}</td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 border border-rose-500/30 text-rose-300">
                        {d.downtimeType}
                      </span>
                    </td>
                    <td className="p-3.5 text-white/90">{d.reason}</td>
                    <td className="p-3.5 text-white/60">{d.startTime?.split("T")[1]?.slice(0, 5)}</td>
                    <td className="p-3.5 font-mono text-amber-300 font-semibold">{d.durationMinutes || 15} mins</td>
                    <td className="p-3.5 text-white/70">{d.reportedBy}</td>
                    <td className="p-3.5 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          d.status === "ACTIVE"
                            ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                            : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                        }`}
                      >
                        {d.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      {d.status === "ACTIVE" && (
                        <Button
                          size="sm"
                          onClick={() =>
                            resolveDowntime.mutate({
                              id: d.id,
                              payload: { correctiveAction: "Repaired by mechanical team" },
                            })
                          }
                          className="bg-emerald-600 hover:bg-emerald-500 text-xs h-7 px-2.5 text-white"
                        >
                          Resolve
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 6: BUNDLE CONTINUITY */}
      {activeTab === "bundles" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Cross-Shift Bundle Tracking & Continuity</h3>
              <p className="text-xs text-white/50">
                Incomplete bundles carry over exact pending quantities into the next shift without reset or duplicate count
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-zinc-900 overflow-hidden shadow-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-950 text-white/60 border-b border-white/10">
                <tr>
                  <th className="p-3.5">Bundle #</th>
                  <th className="p-3.5">Order</th>
                  <th className="p-3.5">Current Operation</th>
                  <th className="p-3.5">Machine & Operator</th>
                  <th className="p-3.5 text-right">Total Qty</th>
                  <th className="p-3.5 text-right">Completed</th>
                  <th className="p-3.5 text-right">Pending Carryover</th>
                  <th className="p-3.5 text-center">QC Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {bundles.map((b: any) => (
                  <tr key={b.id} className="hover:bg-white/[0.02]">
                    <td className="p-3.5 font-bold font-mono text-cyan-400">{b.bundleNumber}</td>
                    <td className="p-3.5">
                      <div className="font-semibold text-white">{b.orderNumber}</div>
                      <div className="text-[10px] text-white/40">{b.styleName}</div>
                    </td>
                    <td className="p-3.5 text-white/80">{b.currentOperation}</td>
                    <td className="p-3.5">
                      <div className="text-white font-medium">{b.machineNumber}</div>
                      <div className="text-[10px] text-white/50">{b.operatorName}</div>
                    </td>
                    <td className="p-3.5 text-right font-mono text-white/70">{b.quantity}</td>
                    <td className="p-3.5 text-right font-mono font-bold text-emerald-400">{b.completedQuantity}</td>
                    <td className="p-3.5 text-right font-mono font-bold text-amber-400">{b.pendingQuantity} pcs</td>
                    <td className="p-3.5 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/15 border border-purple-500/30 text-purple-300">
                        {b.qcStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 7: SHIFT QC MONITORING */}
      {activeTab === "qc" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Shift Quality Control Monitoring</h3>
              <p className="text-xs text-white/50">Dedicated QC inspectors, live inspection sessions, and defect analysis per shift</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="p-4 rounded-xl bg-zinc-900 border border-white/10">
              <span className="text-xs text-white/50 block">Inspectors Active:</span>
              <b className="text-xl font-bold text-white">{qcData?.summary?.activeInspectors || 0}</b>
            </div>
            <div className="p-4 rounded-xl bg-zinc-900 border border-white/10">
              <span className="text-xs text-white/50 block">Inspected Pieces:</span>
              <b className="text-xl font-bold text-white">{qcData?.summary?.totalInspected || 0}</b>
            </div>
            <div className="p-4 rounded-xl bg-zinc-900 border border-white/10">
              <span className="text-xs text-white/50 block">Passed Quantity:</span>
              <b className="text-xl font-bold text-emerald-400">{qcData?.summary?.totalVerified || 0}</b>
            </div>
            <div className="p-4 rounded-xl bg-zinc-900 border border-white/10">
              <span className="text-xs text-white/50 block">Defect Rate:</span>
              <b className="text-xl font-bold text-rose-400">{qcData?.summary?.defectRatePct || 0}%</b>
            </div>
          </div>

          {/* QC Inspectors list */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white/70">
              Assigned QC Inspectors in Shift
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {(qcData?.inspectors || []).map((insp: any) => (
                <div key={insp.id} className="p-3 rounded-xl bg-zinc-900 border border-white/10 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <b className="text-white font-bold">{insp.name}</b>
                    <span className="text-[10px] text-purple-300 font-mono">{insp.staffId}</span>
                  </div>
                  <div className="text-white/50">{insp.designation} • {insp.shift}</div>
                  <div className="text-[11px] text-emerald-400">{insp.location}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 8: SHIFT HANDOVERS */}
      {activeTab === "handovers" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Shift Handover & Continuity Logs</h3>
              <p className="text-xs text-white/50">12-Point mandatory handover reports submitted at end of each shift</p>
            </div>
            <Button
              onClick={() => setIsHandoverOpen(true)}
              className="bg-cyan-600 hover:bg-cyan-500 text-xs font-bold text-white h-8"
            >
              <Plus className="w-3.5 h-3.5 mr-1" /> Submit New Handover
            </Button>
          </div>

          <div className="space-y-3">
            {handovers.map((ho: any) => (
              <div
                key={ho.id}
                className="p-4 rounded-2xl bg-zinc-900 border border-white/10 space-y-3 shadow-lg"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-cyan-400">{ho.handoverCode}</span>
                      <span className="text-xs font-bold text-white">• {ho.shift?.shiftName}</span>
                    </div>
                    <div className="text-xs text-white/50 mt-0.5">
                      Date: {ho.handoverDate?.split("T")[0]} • Outgoing: <b>{ho.outgoingSupervisor}</b>
                      {ho.incomingSupervisor && <> &rarr; Incoming: <b>{ho.incomingSupervisor}</b></>}
                    </div>
                  </div>

                  <Badge
                    variant="outline"
                    className={`text-xs font-bold ${
                      ho.status === "ACKNOWLEDGED"
                        ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                        : "bg-amber-500/15 text-amber-300 border-amber-500/30"
                    }`}
                  >
                    {ho.status}
                  </Badge>
                </div>

                {/* Quantitative summary */}
                <div className="grid grid-cols-4 gap-2 text-xs text-center">
                  <div className="p-2 rounded-lg bg-zinc-950/70 border border-white/5">
                    <span className="text-[10px] text-white/40 block">Output</span>
                    <b className="text-emerald-400">{ho.completedUnits} pcs</b>
                  </div>
                  <div className="p-2 rounded-lg bg-zinc-950/70 border border-white/5">
                    <span className="text-[10px] text-white/40 block">Pending Bundles</span>
                    <b className="text-amber-400">{ho.pendingBundles}</b>
                  </div>
                  <div className="p-2 rounded-lg bg-zinc-950/70 border border-white/5">
                    <span className="text-[10px] text-white/40 block">QC Verified</span>
                    <b className="text-white">{ho.qcVerifiedBundles}</b>
                  </div>
                  <div className="p-2 rounded-lg bg-zinc-950/70 border border-white/5">
                    <span className="text-[10px] text-white/40 block">Staff Present</span>
                    <b className="text-white">{ho.totalStaffPresent}</b>
                  </div>
                </div>

                {/* Qualitative notes */}
                <div className="p-3 rounded-xl bg-zinc-950/50 border border-white/5 text-xs space-y-1.5 text-white/80">
                  {ho.handoverNotes && <div><b>Instructions:</b> {ho.handoverNotes}</div>}
                  {ho.machineStatusNotes && <div><b>Machine Status:</b> {ho.machineStatusNotes}</div>}
                  {ho.workTransferred && <div><b>Work Transferred:</b> {ho.workTransferred}</div>}
                  {ho.nextShiftTargets && <div className="text-cyan-300 font-medium"><b>Next Shift Target:</b> {ho.nextShiftTargets}</div>}
                </div>

                {ho.status === "PENDING" && (
                  <div className="flex justify-end pt-2 border-t border-white/5">
                    <Button
                      size="sm"
                      onClick={() =>
                        acknowledgeHandover.mutate({
                          id: ho.id,
                          payload: { incomingSupervisor: "Incoming Supervisor", notes: "Reviewed & received in order" },
                        })
                      }
                      className="bg-emerald-600 hover:bg-emerald-500 text-xs h-7 text-white font-bold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                      Acknowledge Handover as Incoming Supervisor
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 9: EXCEPTIONS & ALERTS */}
      {activeTab === "alerts" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white">Shift Production Exceptions & Alerts</h3>
            <span className="text-xs text-white/50">Auto-detected delays, breakdowns, missing handovers, and conflicts</span>
          </div>

          <div className="space-y-2.5">
            {alerts.map((al: any) => (
              <div
                key={al.id}
                className="p-4 rounded-xl bg-zinc-900 border border-white/10 flex items-center justify-between shadow-lg"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`p-2 rounded-lg ${
                      al.severity === "CRITICAL"
                        ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                        : "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                    }`}
                  >
                    <AlertOctagon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white">{al.title}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-white/70 font-semibold">
                        {al.alertType}
                      </span>
                    </div>
                    <p className="text-xs text-white/60 mt-0.5">{al.message}</p>
                    <div className="text-[10px] text-white/40 mt-1">
                      Reported: {al.createdAt?.split("T")[0]} • Shift: {al.shift?.shiftName || "All Shifts"}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      resolveAlert.mutate({
                        id: al.id,
                        payload: { resolutionNotes: "Resolved by floor supervisor", resolvedBy: "Supervisor" },
                      })
                    }
                    className="border-white/10 text-xs text-emerald-400 hover:bg-emerald-500/10 h-7"
                  >
                    Resolve
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 10: SHIFT MASTER CONFIGURATION CRUD */}
      {activeTab === "master" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Shift Master Configuration</h3>
              <p className="text-xs text-white/50">Define working hours, overnight shifts, breaks, grace periods, and overtime rules</p>
            </div>
            <Button
              onClick={handleAddShift}
              className="bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white h-8"
            >
              <Plus className="w-3.5 h-3.5 mr-1" /> Add New Shift
            </Button>
          </div>

          <ShiftTable />
        </div>
      )}

      {/* MODALS */}
      <ShiftForm />
      <ShiftDetailsDrawer />
      <ShiftSchedulingModal isOpen={isScheduleOpen} onClose={() => setIsScheduleOpen(false)} />
      <ShiftReallocateStaffModal
        isOpen={!!selectedStaffForReallocate}
        onClose={() => setSelectedStaffForReallocate(null)}
        staffMember={selectedStaffForReallocate}
      />
      <ShiftDowntimeModal isOpen={isDowntimeOpen} onClose={() => setIsDowntimeOpen(false)} />
      <ShiftHandoverDetailedModal isOpen={isHandoverOpen} onClose={() => setIsHandoverOpen(false)} defaultShiftId={selectedShiftId} />
      <ShiftReportPrintModal
        isOpen={isPrintOpen}
        onClose={() => setIsPrintOpen(false)}
        shiftId={selectedShiftId || (shifts[0]?.id as number) || 1}
      />
    </div>
  );
}
