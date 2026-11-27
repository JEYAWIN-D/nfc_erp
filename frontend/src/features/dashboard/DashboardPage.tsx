import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Users,
  Cog,
  FileText,
  Layers,
  ShieldCheck,
  RefreshCw,
  Search,
  Radio,
  Bell,
  CheckCheck,
  CheckSquare,
  AlertTriangle,
  User,
  Factory,
  Shield,
  Clock,
  Package,
  List,
  LayoutGrid,
  Award,
  AlertOctagon,
  HardDrive,
  Percent,
  Sparkles,
  ArrowUpRight,
} from "lucide-react";
import { PageContainer, PageHeader } from "@/shared/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  useDashboardOverview,
  useLiveFloorData,
  useDashboardAttendance,
  useDashboardExtended,
} from "./hooks/useDashboardData";
import { useNotificationStore } from "@/store/notification.store";
import { formatRelativeTime } from "@/shared/utils/date.utils";
import { cn } from "@/lib/utils";
import type { LiveMachineCard, AttendanceTapRecord } from "./types/dashboard.types";
import type { Notification } from "@/shared/types";

// Types mapping for notifications icons/colors
const typeConfig: Record<
  Notification["type"],
  { icon: React.ComponentType<{ className?: string }>; color: string; bg: string }
> = {
  machine: { icon: Factory, color: "text-orange-400", bg: "bg-orange-500/10 border-orange-500/20" },
  worker: { icon: User, color: "text-blue-400", bg: "bg-blue-500/10 border-blue-500/20" },
  production: { icon: Package, color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20" },
  qc: { icon: Shield, color: "text-rose-400", bg: "bg-rose-500/10 border-rose-500/20" },
  attendance: { icon: Clock, color: "text-purple-400", bg: "bg-purple-500/10 border-purple-500/20" },
  bundle: { icon: Package, color: "text-cyan-400", bg: "bg-cyan-500/10 border-cyan-500/20" },
};

const priorityBar: Record<Notification["priority"], string> = {
  high: "bg-rose-500",
  medium: "bg-amber-400",
  low: "bg-emerald-500",
};

export default function DashboardPage() {
  const [dateFilter, setDateFilter] = useState<"today" | "yesterday" | "custom">("today");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");

  const getDateRange = () => {
    if (dateFilter === "today") {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const end = new Date();
      end.setHours(23, 59, 59, 999);
      return { start: start.toISOString(), end: end.toISOString() };
    } else if (dateFilter === "yesterday") {
      const start = new Date();
      start.setDate(start.getDate() - 1);
      start.setHours(0, 0, 0, 0);
      const end = new Date();
      end.setDate(end.getDate() - 1);
      end.setHours(23, 59, 59, 999);
      return { start: start.toISOString(), end: end.toISOString() };
    } else {
      if (!customStartDate) return { start: undefined, end: undefined };
      const start = new Date(customStartDate);
      start.setHours(0, 0, 0, 0);
      const end = customEndDate ? new Date(customEndDate) : new Date();
      end.setHours(23, 59, 59, 999);
      return { start: start.toISOString(), end: end.toISOString() };
    }
  };

  const { start: filterStart, end: filterEnd } = getDateRange();

  const {
    data: overview,
    isLoading: loadingOverview,
    isRefetching: refetchingOverview,
    refetch: refetchOverview,
  } = useDashboardOverview(filterStart, filterEnd);

  const {
    data: liveFloor = [],
    isLoading: loadingFloor,
    isRefetching: refetchingFloor,
    refetch: refetchFloor,
  } = useLiveFloorData();

  const {
    data: attendanceLogs = [],
    isLoading: loadingAttendance,
    isRefetching: refetchingAttendance,
    refetch: refetchAttendance,
  } = useDashboardAttendance();

  const { notifications, markAsRead, markAllAsRead } = useNotificationStore();

  const {
    data: extendedData,
    isLoading: loadingExtended,
    isRefetching: refetchingExtended,
    refetch: refetchExtended,
  } = useDashboardExtended(filterStart, filterEnd);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "RUNNING" | "IDLE" | "OFFLINE">("ALL");
  const [viewType, setViewType] = useState<"table" | "grid">("table");
  const [activeRightTab, setActiveRightTab] = useState<"alerts" | "attendance">("alerts");
  const [dashboardView, setDashboardView] = useState<"floor" | "admin">("floor");
  const [selectedMiniMapMachine, setSelectedMiniMapMachine] = useState<any>(null);

  const handleRefresh = async () => {
    await Promise.all([
      refetchOverview(),
      refetchFloor(),
      refetchAttendance(),
      refetchExtended(),
    ]);
  };

  const filteredMachines = liveFloor.filter((machine) => {
    const matchesSearch =
      machine.machineName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      machine.machineCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (machine.workerName && machine.workerName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (machine.operation && machine.operation.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesStatus = statusFilter === "ALL" || machine.machineStatus === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const activeMachinesCount = liveFloor.filter((m) => m.machineStatus === "RUNNING").length;
  const idleMachinesCount = liveFloor.filter((m) => m.machineStatus === "IDLE").length;
  const offlineMachinesCount = liveFloor.filter((m) => m.machineStatus === "OFFLINE").length;

  return (
    <PageContainer>
      {/* ── Executive Page Header ── */}
      <PageHeader
        title="Industrial Executive Dashboard"
        description="Autonomous IoT edge telemetry, shop-floor machinery status, and live production KPI stream."
        breadcrumbs={
          <div className="flex items-center gap-2 text-xs text-white/50 font-mono">
            <LayoutDashboard className="w-3.5 h-3.5 text-emerald-400" />
            <span>/</span>
            <span className="text-white font-semibold">Overview</span>
            <span>/</span>
            <span className="text-emerald-400 font-bold">Industrial Dashboard</span>
          </div>
        }
      >
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Date Filter Selector */}
          <div className="flex items-center bg-zinc-900/90 p-1 rounded-xl border border-white/10 shadow-inner">
            <button
              onClick={() => setDateFilter("today")}
              className={cn(
                "text-xs px-3 py-1.5 font-bold font-mono rounded-lg transition-all cursor-pointer",
                dateFilter === "today"
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shadow-sm"
                  : "text-white/40 hover:text-white"
              )}
            >
              Today
            </button>
            <button
              onClick={() => setDateFilter("yesterday")}
              className={cn(
                "text-xs px-3 py-1.5 font-bold font-mono rounded-lg transition-all cursor-pointer",
                dateFilter === "yesterday"
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shadow-sm"
                  : "text-white/40 hover:text-white"
              )}
            >
              Yesterday
            </button>
            <button
              onClick={() => setDateFilter("custom")}
              className={cn(
                "text-xs px-3 py-1.5 font-bold font-mono rounded-lg transition-all cursor-pointer",
                dateFilter === "custom"
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shadow-sm"
                  : "text-white/40 hover:text-white"
              )}
            >
              Custom Date
            </button>
          </div>

          {/* Custom Date Input Fields */}
          {dateFilter === "custom" && (
            <div className="flex items-center gap-1.5 bg-zinc-900/90 border border-white/10 px-2.5 py-1 rounded-xl shadow-inner">
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="text-xs bg-transparent border-0 outline-none text-white font-mono focus:ring-0 p-0 w-28 [color-scheme:dark]"
                title="Start Date"
              />
              <span className="text-white/30 text-[10px] font-bold px-1 font-mono">TO</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="text-xs bg-transparent border-0 outline-none text-white font-mono focus:ring-0 p-0 w-28 [color-scheme:dark]"
                title="End Date"
              />
            </div>
          )}

          {/* Main Dashboard View Selector */}
          <div className="flex items-center bg-zinc-900/90 p-1 rounded-xl border border-white/10 shadow-inner">
            <button
              onClick={() => setDashboardView("floor")}
              className={cn(
                "text-xs px-3 py-1.5 font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer",
                dashboardView === "floor"
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shadow-sm"
                  : "text-white/40 hover:text-white"
              )}
            >
              <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
              <span>Live Shop Floor</span>
            </button>
            <button
              onClick={() => setDashboardView("admin")}
              className={cn(
                "text-xs px-3 py-1.5 font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer",
                dashboardView === "admin"
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shadow-sm"
                  : "text-white/40 hover:text-white"
              )}
            >
              <LayoutDashboard className="w-3.5 h-3.5 text-cyan-400" />
              <span>Admin Operations</span>
            </button>
          </div>

          {/* Refresh Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={
              loadingOverview || loadingFloor || refetchingOverview || refetchingFloor || loadingExtended
            }
            className="gap-2 bg-zinc-900/90 hover:bg-zinc-800 text-white border-white/10 hover:border-white/20 font-bold transition-all rounded-xl cursor-pointer"
          >
            <RefreshCw
              className={cn(
                "w-3.5 h-3.5",
                (refetchingOverview || refetchingFloor || refetchingAttendance || refetchingExtended) &&
                  "animate-spin"
              )}
            />
            <span>Sync Live</span>
          </Button>
        </div>
      </PageHeader>

      {/* ── 5 Executive KPI Cards Grid ── */}
      {loadingOverview ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4 mb-6">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="h-32 rounded-2xl bg-zinc-900/60 border border-white/5 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4 mb-6">
          {/* 1. Workers Card */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="relative overflow-hidden rounded-2xl border border-white/10 hover:border-white/20 bg-zinc-900/80 p-4 sm:p-5 shadow-sm backdrop-blur-sm group transition-all duration-200"
          >
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-blue-500/50 to-transparent pointer-events-none" />
            <div className="flex items-center justify-between gap-3 mb-2.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-white/40 font-mono">
                Workforce
              </span>
              <div className="w-8 h-8 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2 mb-2">
              <span className="text-2xl sm:text-3xl font-extrabold font-mono tracking-tight text-white">
                {overview?.workers.present ?? 0}
              </span>
              <span className="text-xs font-mono text-white/40">
                / {overview?.workers.total ?? 0} Present
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1 pt-2.5 border-t border-white/5 text-[10px] font-mono">
              <div>
                <span className="text-emerald-400 font-bold block">{overview?.workers.active ?? 0}</span>
                <span className="text-white/40">Active</span>
              </div>
              <div>
                <span className="text-amber-400 font-bold block">{overview?.workers.idle ?? 0}</span>
                <span className="text-white/40">Idle</span>
              </div>
              <div>
                <span className="text-rose-400 font-bold block">{overview?.workers.absent ?? 0}</span>
                <span className="text-white/40">Absent</span>
              </div>
            </div>
          </motion.div>

          {/* 2. Machines Card */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="relative overflow-hidden rounded-2xl border border-white/10 hover:border-white/20 bg-zinc-900/80 p-4 sm:p-5 shadow-sm backdrop-blur-sm group transition-all duration-200"
          >
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-purple-500/50 to-transparent pointer-events-none" />
            <div className="flex items-center justify-between gap-3 mb-2.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-white/40 font-mono">
                Machinery
              </span>
              <div className="w-8 h-8 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center shrink-0">
                <Cog className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2 mb-2">
              <span className="text-2xl sm:text-3xl font-extrabold font-mono tracking-tight text-white">
                {overview?.machines.total ?? 0}
              </span>
              <span className="text-xs font-mono text-white/40">Active Units</span>
            </div>
            <div className="grid grid-cols-3 gap-1 pt-2.5 border-t border-white/5 text-[10px] font-mono">
              <div>
                <span className="text-emerald-400 font-bold block">{overview?.machines.running ?? 0}</span>
                <span className="text-white/40">Running</span>
              </div>
              <div>
                <span className="text-amber-400 font-bold block">{overview?.machines.idle ?? 0}</span>
                <span className="text-white/40">Idle</span>
              </div>
              <div>
                <span className="text-rose-400 font-bold block">{overview?.machines.offline ?? 0}</span>
                <span className="text-white/40">Offline</span>
              </div>
            </div>
          </motion.div>

          {/* 3. Production Card */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="relative overflow-hidden rounded-2xl border border-white/10 hover:border-white/20 bg-zinc-900/80 p-4 sm:p-5 shadow-sm backdrop-blur-sm group transition-all duration-200 col-span-1"
          >
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent pointer-events-none" />
            <div className="flex items-center justify-between gap-3 mb-2.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-white/40 font-mono">
                Production
              </span>
              <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2 mb-2">
              <span className="text-2xl sm:text-3xl font-extrabold font-mono tracking-tight text-emerald-300">
                {overview
                  ? Math.round((overview.production.completed / (overview.production.planned || 1)) * 100)
                  : 0}
                %
              </span>
              <span className="text-xs font-mono text-white/40">Target Pace</span>
            </div>
            <div className="space-y-1.5 pt-2 border-t border-white/5">
              <div className="w-full bg-zinc-800 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${
                      overview
                        ? Math.min(
                            100,
                            Math.round(
                              (overview.production.completed / (overview.production.planned || 1)) * 100
                            )
                          )
                        : 0
                    }%`,
                  }}
                />
              </div>
              <div className="flex justify-between text-[10px] font-mono text-white/40">
                <span>Done: {overview?.production.completed ?? 0}</span>
                <span>Plan: {overview?.production.planned ?? 0}</span>
              </div>
            </div>
          </motion.div>

          {/* 4. Bundles Card */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="relative overflow-hidden rounded-2xl border border-white/10 hover:border-white/20 bg-zinc-900/80 p-4 sm:p-5 shadow-sm backdrop-blur-sm group transition-all duration-200"
          >
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent pointer-events-none" />
            <div className="flex items-center justify-between gap-3 mb-2.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-white/40 font-mono">
                Bundles Flow
              </span>
              <div className="w-8 h-8 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0">
                <Layers className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2 mb-2">
              <span className="text-2xl sm:text-3xl font-extrabold font-mono tracking-tight text-white">
                {overview?.bundles.inProgress ?? 0}
              </span>
              <span className="text-xs font-mono text-white/40">In Progress</span>
            </div>
            <div className="grid grid-cols-2 gap-1 pt-2.5 border-t border-white/5 text-[10px] font-mono">
              <div>
                <span className="text-cyan-400 font-bold block">{overview?.bundles.created ?? 0}</span>
                <span className="text-white/40">Queued</span>
              </div>
              <div>
                <span className="text-emerald-400 font-bold block">{overview?.bundles.completed ?? 0}</span>
                <span className="text-white/40">Completed</span>
              </div>
            </div>
          </motion.div>

          {/* 5. Quality Control Card */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="relative overflow-hidden rounded-2xl border border-white/10 hover:border-white/20 bg-zinc-900/80 p-4 sm:p-5 shadow-sm backdrop-blur-sm group transition-all duration-200"
          >
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-rose-500/50 to-transparent pointer-events-none" />
            <div className="flex items-center justify-between gap-3 mb-2.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-white/40 font-mono">
                Quality Assurance
              </span>
              <div className="w-8 h-8 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
            </div>

            {(() => {
              const pass = overview?.qc.pass ?? 0;
              const reject = overview?.qc.reject ?? 0;
              const rework = overview?.qc.rework ?? 0;
              const totalQC = pass + reject + rework;
              const passRate = totalQC > 0 ? Math.round((pass / totalQC) * 100) : 100;

              return (
                <>
                  <div className="flex items-baseline gap-2 mb-2">
                    <span className="text-2xl sm:text-3xl font-extrabold font-mono tracking-tight text-white">
                      {passRate}%
                    </span>
                    <span className="text-xs font-mono text-emerald-400">Pass Rate</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1 pt-2.5 border-t border-white/5 text-[10px] font-mono">
                    <div>
                      <span className="text-emerald-400 font-bold block">{pass}</span>
                      <span className="text-white/40">Pass</span>
                    </div>
                    <div>
                      <span className="text-amber-400 font-bold block">{rework}</span>
                      <span className="text-white/40">Rework</span>
                    </div>
                    <div>
                      <span className="text-rose-400 font-bold block">{reject}</span>
                      <span className="text-white/40">Reject</span>
                    </div>
                  </div>
                </>
              );
            })()}
          </motion.div>
        </div>
      )}

      {/* ── Main View: Floor vs Admin ── */}
      {dashboardView === "floor" ? (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          {/* Left 2 Columns: Live Shop Floor Machines */}
          <div className="xl:col-span-2 space-y-4">
            <div className="bg-zinc-900/80 border border-white/10 rounded-2xl p-5 shadow-sm backdrop-blur-sm flex flex-col max-h-[750px] relative overflow-hidden">
              <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-500/40 to-transparent pointer-events-none" />

              {/* Floor Header & Control Bar */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4 flex-shrink-0">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    <h2 className="text-sm font-extrabold tracking-tight text-white uppercase font-mono">
                      Shop Floor Edge Matrix
                    </h2>
                  </div>
                  <p className="text-[11px] text-white/40 font-sans">
                    Live operational telemetry, assigned personnel & active bundle routing
                  </p>
                </div>

                <div className="flex items-center gap-2.5 self-end md:self-auto">
                  {/* View Switcher (Table vs Grid) */}
                  <div className="flex items-center bg-zinc-950 p-1 rounded-xl border border-white/10">
                    <button
                      onClick={() => setViewType("table")}
                      className={cn(
                        "p-1.5 rounded-lg transition-all cursor-pointer",
                        viewType === "table"
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                          : "text-white/40 hover:text-white"
                      )}
                      title="Table View"
                    >
                      <List className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setViewType("grid")}
                      className={cn(
                        "p-1.5 rounded-lg transition-all cursor-pointer",
                        viewType === "grid"
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                          : "text-white/40 hover:text-white"
                      )}
                      title="Grid View"
                    >
                      <LayoutGrid className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Status Filters */}
                  <div className="flex flex-wrap items-center gap-1 bg-zinc-950 p-1 rounded-xl border border-white/10">
                    <button
                      onClick={() => setStatusFilter("ALL")}
                      className={cn(
                        "text-[10px] font-bold font-mono px-2.5 py-1 rounded-lg transition-all cursor-pointer",
                        statusFilter === "ALL"
                          ? "bg-white/10 text-white border border-white/20"
                          : "text-white/40 hover:text-white"
                      )}
                    >
                      All ({liveFloor.length})
                    </button>
                    <button
                      onClick={() => setStatusFilter("RUNNING")}
                      className={cn(
                        "text-[10px] font-bold font-mono px-2.5 py-1 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer",
                        statusFilter === "RUNNING"
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                          : "text-white/40 hover:text-white"
                      )}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      Running ({activeMachinesCount})
                    </button>
                    <button
                      onClick={() => setStatusFilter("IDLE")}
                      className={cn(
                        "text-[10px] font-bold font-mono px-2.5 py-1 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer",
                        statusFilter === "IDLE"
                          ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                          : "text-white/40 hover:text-white"
                      )}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                      Idle ({idleMachinesCount})
                    </button>
                    <button
                      onClick={() => setStatusFilter("OFFLINE")}
                      className={cn(
                        "text-[10px] font-bold font-mono px-2.5 py-1 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer",
                        statusFilter === "OFFLINE"
                          ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                          : "text-white/40 hover:text-white"
                      )}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                      Offline ({offlineMachinesCount})
                    </button>
                  </div>
                </div>
              </div>

              {/* Search Bar */}
              <div className="relative mb-4 flex-shrink-0">
                <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-white/30" />
                <Input
                  type="text"
                  placeholder="Search machine code, operator name, or operation..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 h-9 bg-zinc-950/70 border-white/10 text-white placeholder:text-white/30 rounded-xl focus-visible:ring-emerald-500/40 text-xs font-sans"
                />
              </div>

              {/* Scrollable Container with Fixed Max Height */}
              <div className="flex-1 overflow-y-auto max-h-[520px] pr-1 custom-scrollbar">
                {loadingFloor ? (
                  viewType === "table" ? (
                    <div className="space-y-2">
                      {[...Array(6)].map((_, i) => (
                        <div
                          key={i}
                          className="h-10 rounded-xl bg-zinc-950/60 animate-pulse border border-white/5"
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {[...Array(4)].map((_, i) => (
                        <div
                          key={i}
                          className="h-36 rounded-2xl bg-zinc-950/60 animate-pulse border border-white/5"
                        />
                      ))}
                    </div>
                  )
                ) : filteredMachines.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 px-4 border border-dashed rounded-2xl border-white/10 bg-zinc-950/40 text-center">
                    <Cog className="w-8 h-8 text-white/20 mb-2 animate-spin duration-10000" />
                    <span className="text-xs font-semibold text-white/60">No matching machines found</span>
                    <span className="text-[11px] text-white/30 mt-1">
                      Try adjusting your status filter or search keywords.
                    </span>
                  </div>
                ) : viewType === "table" ? (
                  /* High-Density Corporate Table View */
                  <div className="border border-white/10 rounded-xl overflow-x-auto bg-zinc-950/60 shadow-inner custom-scrollbar">
                    <table className="w-full text-left border-collapse text-xs min-w-[640px]">
                      <thead>
                        <tr className="border-b border-white/10 text-white/40 font-bold font-mono bg-zinc-950 uppercase tracking-wider text-[10px]">
                          <th className="p-3">Workstation</th>
                          <th className="p-3">Telemetry</th>
                          <th className="p-3">Assigned Operator</th>
                          <th className="p-3">Operation</th>
                          <th className="p-3 font-mono">Bundle Batch</th>
                          <th className="p-3">Shift</th>
                          <th className="p-3 text-right">Terminal Edge</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {filteredMachines.map((machine) => (
                          <tr
                            key={machine.machineCode}
                            className="hover:bg-zinc-800/40 transition-colors group"
                          >
                            <td className="p-3">
                              <span className="font-mono font-bold text-white/50 block text-[10px]">
                                {machine.machineCode}
                              </span>
                              <span className="font-bold text-white text-xs">
                                {machine.machineName}
                              </span>
                            </td>
                            <td className="p-3">
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1.5 text-[9px] font-bold font-mono px-2 py-0.5 rounded-full border uppercase tracking-wider",
                                  machine.machineStatus === "RUNNING" &&
                                    "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
                                  machine.machineStatus === "IDLE" &&
                                    "bg-amber-500/15 text-amber-300 border-amber-500/30",
                                  machine.machineStatus === "OFFLINE" &&
                                    "bg-zinc-800 text-zinc-400 border-white/10"
                                )}
                              >
                                <span
                                  className={cn(
                                    "w-1.5 h-1.5 rounded-full",
                                    machine.machineStatus === "RUNNING" && "bg-emerald-400 animate-pulse",
                                    machine.machineStatus === "IDLE" && "bg-amber-400",
                                    machine.machineStatus === "OFFLINE" && "bg-zinc-500"
                                  )}
                                />
                                {machine.machineStatus}
                              </span>
                            </td>
                            <td className="p-3">
                              {machine.workerName ? (
                                <div className="flex items-center gap-2">
                                  <div className="w-6 h-6 rounded-lg bg-zinc-800 border border-white/10 flex items-center justify-center flex-shrink-0 text-white font-bold text-[10px]">
                                    {machine.workerName.charAt(0).toUpperCase()}
                                  </div>
                                  <div className="min-w-0">
                                    <span className="font-bold text-white truncate block leading-tight">
                                      {machine.workerName}
                                    </span>
                                    <span className="text-[10px] font-mono text-white/40 leading-none">
                                      {machine.employeeCode}
                                    </span>
                                  </div>
                                </div>
                              ) : (
                                <span className="text-white/30 italic text-xs">Unassigned</span>
                              )}
                            </td>
                            <td className="p-3">
                              <span className="font-semibold text-white/80">{machine.operation || "-"}</span>
                            </td>
                            <td className="p-3 font-mono">
                              <span className="text-cyan-400 font-bold bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">
                                {machine.bundle || "-"}
                              </span>
                            </td>
                            <td className="p-3 font-mono text-white/50 text-[11px]">
                              {machine.shift || "-"}
                            </td>
                            <td className="p-3 text-right">
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 text-[9px] font-mono px-2 py-0.5 rounded-full border",
                                  machine.terminalStatus === "ONLINE"
                                    ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
                                    : "text-rose-400 bg-rose-500/10 border-rose-500/20"
                                )}
                              >
                                {machine.terminalStatus}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  /* Compact Grid View */
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <AnimatePresence mode="popLayout">
                      {filteredMachines.map((machine) => (
                        <motion.div
                          key={machine.machineCode}
                          layout
                          initial={{ opacity: 0, scale: 0.98 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.98 }}
                          transition={{ duration: 0.15 }}
                          className={cn(
                            "rounded-2xl border p-4 bg-zinc-950/80 hover:bg-zinc-900 transition-all flex flex-col justify-between shadow-sm relative overflow-hidden group border-white/10 hover:border-white/20",
                            machine.machineStatus === "RUNNING" && "border-emerald-500/30",
                            machine.machineStatus === "IDLE" && "border-amber-500/30",
                            machine.machineStatus === "OFFLINE" && "border-white/5"
                          )}
                        >
                          <div
                            className={cn(
                              "absolute left-0 top-0 bottom-0 w-1",
                              machine.machineStatus === "RUNNING" && "bg-emerald-500",
                              machine.machineStatus === "IDLE" && "bg-amber-500",
                              machine.machineStatus === "OFFLINE" && "bg-zinc-700"
                            )}
                          />

                          {/* Card Top */}
                          <div className="flex items-start justify-between gap-2 mb-3">
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono text-xs font-bold text-white/50 group-hover:text-emerald-400 transition-colors">
                                  {machine.machineCode}
                                </span>
                                <span
                                  className={cn(
                                    "w-1.5 h-1.5 rounded-full",
                                    machine.terminalStatus === "ONLINE" ? "bg-emerald-400" : "bg-rose-400"
                                  )}
                                />
                              </div>
                              <h3 className="font-bold text-sm text-white truncate max-w-[170px] mt-0.5">
                                {machine.machineName}
                              </h3>
                            </div>

                            <span
                              className={cn(
                                "text-[9px] font-bold font-mono px-2 py-0.5 rounded-full border flex items-center gap-1 shadow-sm",
                                machine.machineStatus === "RUNNING" &&
                                  "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
                                machine.machineStatus === "IDLE" &&
                                  "bg-amber-500/15 text-amber-300 border-amber-500/30",
                                machine.machineStatus === "OFFLINE" &&
                                  "bg-zinc-800 text-zinc-400 border-white/10"
                              )}
                            >
                              <span
                                className={cn(
                                  "w-1 h-1 rounded-full",
                                  machine.machineStatus === "RUNNING" && "bg-emerald-400 animate-pulse",
                                  machine.machineStatus === "IDLE" && "bg-amber-400",
                                  machine.machineStatus === "OFFLINE" && "bg-zinc-500"
                                )}
                              />
                              {machine.machineStatus}
                            </span>
                          </div>

                          {/* Card Content */}
                          <div className="space-y-2 text-xs mb-3">
                            <div className="flex items-center gap-2.5">
                              <div className="w-6 h-6 rounded-lg bg-zinc-800 border border-white/10 flex items-center justify-center flex-shrink-0 text-white font-bold text-[10px]">
                                {machine.workerName ? machine.workerName.charAt(0).toUpperCase() : "-"}
                              </div>
                              <div className="min-w-0">
                                {machine.workerName ? (
                                  <>
                                    <p className="font-bold text-white truncate leading-tight">
                                      {machine.workerName}
                                    </p>
                                    <p className="text-[10px] font-mono text-white/40 leading-none">
                                      {machine.employeeCode}
                                    </p>
                                  </>
                                ) : (
                                  <p className="text-white/30 italic text-xs">No Operator Assigned</p>
                                )}
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/5 text-[10px]">
                              <div>
                                <span className="text-white/40 block font-mono uppercase">Operation</span>
                                <span className="font-bold text-white truncate block">
                                  {machine.operation || "N/A"}
                                </span>
                              </div>
                              <div>
                                <span className="text-white/40 block font-mono uppercase">Bundle Batch</span>
                                <span className="font-bold text-cyan-300 font-mono truncate block">
                                  {machine.bundle || "None"}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Card Bottom */}
                          <div className="flex items-center justify-between text-[10px] text-white/40 bg-zinc-950 p-2 rounded-xl border border-white/5 font-mono">
                            <span>
                              Shift: <strong className="text-white">{machine.shift || "N/A"}</strong>
                            </span>
                            <span className="flex items-center gap-1 font-bold uppercase tracking-wider text-[9px] text-emerald-400">
                              <span
                                className={cn(
                                  "w-1 h-1 rounded-full",
                                  machine.terminalStatus === "ONLINE" ? "bg-emerald-400" : "bg-rose-400"
                                )}
                              />
                              NFC OK
                            </span>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Live Alerts & Clock Taps Stream */}
          <div className="space-y-4">
            <div className="bg-zinc-900/80 border border-white/10 rounded-2xl p-5 shadow-sm backdrop-blur-sm flex flex-col h-[672px] relative overflow-hidden">
              <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-amber-500/40 to-transparent pointer-events-none" />

              {/* Feed Header Switcher */}
              <div className="flex items-center justify-between mb-4 flex-shrink-0 border-b border-white/8 pb-3">
                <div className="flex bg-zinc-950 p-1 rounded-xl border border-white/10">
                  <button
                    onClick={() => setActiveRightTab("alerts")}
                    className={cn(
                      "text-[10px] font-bold font-mono px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer",
                      activeRightTab === "alerts"
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                        : "text-white/40 hover:text-white"
                    )}
                  >
                    <Bell className="w-3 h-3 text-amber-400" />
                    <span>Alerts ({notifications.length})</span>
                  </button>
                  <button
                    onClick={() => setActiveRightTab("attendance")}
                    className={cn(
                      "text-[10px] font-bold font-mono px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer",
                      activeRightTab === "attendance"
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                        : "text-white/40 hover:text-white"
                    )}
                  >
                    <Clock className="w-3 h-3 text-emerald-400 animate-pulse" />
                    <span>Clock Taps</span>
                  </button>
                </div>

                {activeRightTab === "alerts" ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={markAllAsRead}
                    className="h-8 text-[10px] font-bold font-mono text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 gap-1 rounded-lg cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Clear All
                  </Button>
                ) : (
                  <span className="text-[10px] font-bold font-mono text-emerald-400 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                    Live Feed
                  </span>
                )}
              </div>

              {/* Scrollable Lists */}
              <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                {activeRightTab === "alerts" ? (
                  notifications.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
                      <div className="w-12 h-12 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center justify-center mb-3">
                        <CheckSquare className="w-6 h-6 text-white/20" />
                      </div>
                      <p className="text-xs font-semibold text-white/60">All caught up!</p>
                      <p className="text-[10px] text-white/30 mt-1">No active system alerts detected.</p>
                    </div>
                  ) : (
                    notifications.map((alert) => {
                      const config = typeConfig[alert.type] || typeConfig.machine;
                      const Icon = config.icon;

                      return (
                        <motion.div
                          key={alert.id}
                          initial={{ opacity: 0, x: 8 }}
                          animate={{ opacity: 1, x: 0 }}
                          className={cn(
                            "relative flex gap-3 p-3 rounded-xl bg-zinc-950/70 hover:bg-zinc-950 transition-all border border-white/5 hover:border-white/10 cursor-pointer overflow-hidden group",
                            !alert.isRead && "border-amber-500/25 bg-zinc-950 shadow-xs"
                          )}
                          onClick={() => markAsRead(alert.id)}
                        >
                          <span
                            className={cn(
                              "absolute right-2.5 top-2.5 w-1.5 h-1.5 rounded-full",
                              priorityBar[alert.priority]
                            )}
                          />

                          <div
                            className={cn(
                              "flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center border",
                              config.bg
                            )}
                          >
                            <Icon className={cn("w-4 h-4", config.color)} />
                          </div>

                          <div className="flex-1 min-w-0">
                            <p
                              className={cn(
                                "text-xs font-bold truncate leading-tight text-white/90 group-hover:text-emerald-400 transition-colors",
                                !alert.isRead && "text-white font-extrabold"
                              )}
                            >
                              {alert.title}
                            </p>
                            <p className="text-[10px] text-white/50 leading-relaxed mt-1 line-clamp-2">
                              {alert.description}
                            </p>
                            <p className="text-[9px] font-mono text-white/30 mt-1 flex items-center gap-1">
                              <Clock className="w-2.5 h-2.5" />
                              {formatRelativeTime(alert.timestamp)}
                            </p>
                          </div>

                          {!alert.isRead && (
                            <div className="flex-shrink-0 mt-0.5">
                              <div className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                            </div>
                          )}
                        </motion.div>
                      );
                    })
                  )
                ) : loadingAttendance ? (
                  <div className="space-y-2">
                    {[...Array(5)].map((_, i) => (
                      <div
                        key={i}
                        className="h-12 rounded-xl bg-zinc-950/60 animate-pulse border border-white/5"
                      />
                    ))}
                  </div>
                ) : attendanceLogs.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
                    <div className="w-12 h-12 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center justify-center mb-3">
                      <Clock className="w-6 h-6 text-white/20" />
                    </div>
                    <p className="text-xs font-semibold text-white/60">No clock actions today</p>
                    <p className="text-[10px] text-white/30 mt-1">
                      NFC badge taps will appear here in real time.
                    </p>
                  </div>
                ) : (
                  attendanceLogs.map((tap) => (
                    <motion.div
                      key={tap.id}
                      initial={{ opacity: 0, x: 8 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex items-start justify-between p-3 rounded-xl bg-zinc-950/70 hover:bg-zinc-950 border border-white/5 hover:border-white/10 transition-all text-xs"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div
                          className={cn(
                            "flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center font-bold font-mono text-[10px] border",
                            tap.attendanceType === "IN"
                              ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                              : "bg-amber-500/15 text-amber-300 border-amber-500/30"
                          )}
                        >
                          {tap.attendanceType}
                        </div>

                        <div className="min-w-0">
                          <p className="font-bold text-white truncate leading-tight">
                            {tap.worker ? `${tap.worker.firstName} ${tap.worker.lastName}` : "Unknown Worker"}
                          </p>
                          <p className="text-[10px] font-mono text-white/40 mt-0.5">
                            {tap.worker?.employeeCode} • {tap.shift?.shiftName || "Shift"}
                          </p>
                          {tap.machine && (
                            <p className="text-[9px] text-cyan-400 mt-1 font-bold flex items-center gap-1 font-mono">
                              <span className="w-1 h-1 rounded-full bg-cyan-400" />
                              {tap.machine.machineCode}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="text-right flex-shrink-0 pl-1">
                        <span className="text-[9px] font-mono text-white/70 bg-white/5 px-2 py-0.5 rounded-md border border-white/10">
                          {new Date(tap.tapTime).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                          })}
                        </span>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ── Admin Operations View (4 Corporate Widgets) ── */
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {/* 1. Workforce & Efficiency Panel */}
          <div className="bg-zinc-900/80 border border-white/10 rounded-2xl p-5 shadow-sm backdrop-blur-sm flex flex-col h-[520px] relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-blue-500/40 to-transparent pointer-events-none" />
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/8 flex-shrink-0">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-400" />
                <h2 className="text-sm font-bold tracking-tight text-white uppercase font-mono">
                  Workforce &amp; Efficiency
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 flex-1 overflow-y-auto pr-1 custom-scrollbar">
              {/* Leaderboard Widget */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Award className="w-3.5 h-3.5 text-amber-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white/50 font-mono">
                    Productivity Leaderboard (Top 5)
                  </h3>
                </div>
                <div className="border border-white/10 rounded-xl overflow-hidden bg-zinc-950/60 text-xs">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-white/10 bg-zinc-950 font-bold font-mono text-white/40 text-[10px] uppercase">
                        <th className="p-2.5">Rank</th>
                        <th className="p-2.5">Operator</th>
                        <th className="p-2.5 text-center">Bundles</th>
                        <th className="p-2.5 text-right">Pass Rate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {(extendedData?.leaderboard || []).map((item, idx) => (
                        <tr key={item.employeeCode} className="hover:bg-zinc-800/40">
                          <td className="p-2.5 font-bold font-mono text-xs">
                            {idx === 0 && "🥇"}
                            {idx === 1 && "🥈"}
                            {idx === 2 && "🥉"}
                            {idx > 2 && `${idx + 1}`}
                          </td>
                          <td className="p-2.5 font-semibold text-white">{item.name}</td>
                          <td className="p-2.5 text-center font-mono font-bold text-white/70">
                            {item.completed}
                          </td>
                          <td className="p-2.5 text-right text-emerald-400 font-mono font-bold">
                            {item.passRate}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Idle Time Alerts Widget */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white/50 font-mono">
                    Idle Time Alerts (&gt;30m)
                  </h3>
                </div>
                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
                  {(extendedData?.idleAlerts || []).map((alert) => (
                    <div
                      key={alert.employeeCode}
                      className={cn(
                        "p-3 rounded-xl border flex items-center justify-between gap-3 text-xs bg-zinc-950/70 border-white/5",
                        alert.idleMinutes > 40 && "bg-rose-500/10 border-rose-500/25"
                      )}
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-white truncate">{alert.name}</p>
                        <p className="text-[10px] font-mono text-white/40 mt-0.5">
                          {alert.employeeCode} • Last: {alert.lastActive}
                        </p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <span
                          className={cn(
                            "px-2.5 py-0.5 font-bold font-mono text-[10px] rounded-full border",
                            alert.idleMinutes > 40
                              ? "bg-rose-500/20 text-rose-300 border-rose-500/30"
                              : "bg-amber-500/20 text-amber-300 border-amber-500/30"
                          )}
                        >
                          {alert.idleMinutes}m idle
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 2. Machinery & IoT Diagnostics Panel */}
          <div className="bg-zinc-900/80 border border-white/10 rounded-2xl p-5 shadow-sm backdrop-blur-sm flex flex-col h-[520px] relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-purple-500/40 to-transparent pointer-events-none" />
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/8 flex-shrink-0">
              <div className="flex items-center gap-2">
                <Cog className="w-4 h-4 text-purple-400" />
                <h2 className="text-sm font-bold tracking-tight text-white uppercase font-mono">
                  Live Machinery &amp; IoT Layout
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 flex-1 overflow-y-auto pr-1 custom-scrollbar">
              {/* Floor Layout Mini-Map Widget */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white/50 font-mono">
                    Layout Mini-Map
                  </h3>
                </div>

                {(extendedData?.floorMiniMap?.rooms || []).map((room) => (
                  <div
                    key={room.id}
                    className="space-y-2.5 bg-zinc-950/70 border border-white/10 p-3.5 rounded-xl"
                  >
                    <p className="text-[10px] font-bold font-mono uppercase tracking-wider text-white/60">
                      {room.name}
                    </p>

                    <div
                      className="grid gap-1.5"
                      style={{ gridTemplateColumns: `repeat(${room.machinesPerRow}, minmax(0, 1fr))` }}
                    >
                      {room.machines.map((mac) => (
                        <button
                          key={mac.machineCode}
                          onClick={() => setSelectedMiniMapMachine(mac)}
                          className={cn(
                            "aspect-square rounded-md border transition-all cursor-pointer relative group",
                            mac.machineStatus === "RUNNING" &&
                              "bg-emerald-500/40 border-emerald-500/60 hover:scale-110",
                            mac.machineStatus === "IDLE" &&
                              "bg-amber-500/40 border-amber-500/60 hover:scale-110",
                            mac.machineStatus === "OFFLINE" &&
                              "bg-zinc-800 border-white/10 hover:scale-110",
                            selectedMiniMapMachine?.machineCode === mac.machineCode &&
                              "ring-2 ring-emerald-400 ring-offset-1 ring-offset-zinc-950"
                          )}
                          title={`${mac.machineCode} - ${mac.machineStatus}`}
                        />
                      ))}
                    </div>

                    {selectedMiniMapMachine && (
                      <div className="mt-3 p-2.5 bg-zinc-900 border border-white/10 rounded-xl text-[10px] space-y-1">
                        <p className="font-bold text-white">
                          {selectedMiniMapMachine.machineCode} • {selectedMiniMapMachine.machineName}
                        </p>
                        <p className="text-white/40 flex items-center gap-1.5 font-mono">
                          Status:
                          <span
                            className={cn(
                              "font-bold uppercase",
                              selectedMiniMapMachine.machineStatus === "RUNNING" && "text-emerald-400",
                              selectedMiniMapMachine.machineStatus === "IDLE" && "text-amber-400",
                              selectedMiniMapMachine.machineStatus === "OFFLINE" && "text-zinc-400"
                            )}
                          >
                            {selectedMiniMapMachine.machineStatus}
                          </span>
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* NFC Scanner Diagnostics Widget */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <HardDrive className="w-3.5 h-3.5 text-purple-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white/50 font-mono">
                    Edge Diagnostics
                  </h3>
                </div>
                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
                  {(extendedData?.diagnostics || []).map((term) => (
                    <div
                      key={term.terminalCode}
                      className="border border-white/5 p-3 rounded-xl bg-zinc-950/70 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-1.5 font-bold font-mono">
                          <span className="text-white">{term.terminalCode}</span>
                          <span
                            className={cn(
                              "w-1.5 h-1.5 rounded-full",
                              term.status === "ONLINE" ? "bg-emerald-400" : "bg-rose-400"
                            )}
                          />
                        </div>
                        <p className="text-[10px] text-white/40 mt-0.5">
                          {term.name} • {term.firmware}
                        </p>
                      </div>

                      <div className="text-right">
                        {term.errorCount > 0 ? (
                          <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                            {term.errorCount} Errors
                          </span>
                        ) : (
                          <span className="text-[10px] text-emerald-400 font-mono font-bold">
                            Active OK
                          </span>
                        )}
                        <p className="text-[9px] font-mono text-white/30 mt-0.5">
                          HB: {term.lastHeartbeat}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 3. Production Planning & ETA Estimator Panel */}
          <div className="bg-zinc-900/80 border border-white/10 rounded-2xl p-5 shadow-sm backdrop-blur-sm flex flex-col h-[520px] relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-500/40 to-transparent pointer-events-none" />
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/8 flex-shrink-0">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-400" />
                <h2 className="text-sm font-bold tracking-tight text-white uppercase font-mono">
                  Production Schedule &amp; Output
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 flex-1 overflow-y-auto pr-1 custom-scrollbar">
              {/* ETA Estimator Widget */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-emerald-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white/50 font-mono">
                    Live Order Target ETA
                  </h3>
                </div>
                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
                  {(extendedData?.etaEstimator || []).map((order) => (
                    <div
                      key={order.orderNumber}
                      className="border border-white/5 p-3 rounded-xl bg-zinc-950/70 text-xs space-y-2"
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span className="text-white truncate">
                          {order.orderNumber} ({order.styleName})
                        </span>
                        <span className="text-emerald-300 font-mono text-[10px] bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md">
                          {order.speed}
                        </span>
                      </div>
                      <div className="flex justify-between text-[10px] font-mono text-white/40">
                        <span>Done: {order.completed} / {order.planned}</span>
                        <span>Pending: {order.pending}</span>
                      </div>
                      <div className="flex items-center justify-between pt-1 border-t border-white/5 text-[11px]">
                        <span className="text-white/40">Estimated Remaining:</span>
                        <span className="text-emerald-400 font-mono font-bold">{order.etaString}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Shift Comparison Widget */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5 text-cyan-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white/50 font-mono">
                    Shift Output Matrix
                  </h3>
                </div>
                <div className="space-y-3.5 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
                  {(extendedData?.shiftComparison || []).map((shift) => (
                    <div key={shift.shiftName} className="space-y-1.5 text-xs">
                      <div className="flex justify-between font-bold">
                        <span className="text-white">{shift.shiftName}</span>
                        <span className="text-white/50 font-mono">
                          {shift.completedQuantity} Pcs
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex-1 bg-zinc-800 h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.min(
                                100,
                                Math.round((shift.completedQuantity / 1800) * 100)
                              )}%`,
                            }}
                          />
                        </div>
                        <span className="text-[10px] font-bold font-mono text-emerald-400 shrink-0">
                          {shift.efficiency}% Eff
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 4. Quality Control & Defect Analysis Panel */}
          <div className="bg-zinc-900/80 border border-white/10 rounded-2xl p-5 shadow-sm backdrop-blur-sm flex flex-col h-[520px] relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-rose-500/40 to-transparent pointer-events-none" />
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/8 flex-shrink-0">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-rose-400" />
                <h2 className="text-sm font-bold tracking-tight text-white uppercase font-mono">
                  Quality Control &amp; Defect Pareto
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 flex-1 overflow-y-auto pr-1 custom-scrollbar">
              {/* Top Defect Reasons Widget */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Percent className="w-3.5 h-3.5 text-amber-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white/50 font-mono">
                    Defect Pareto Breakdown
                  </h3>
                </div>
                <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
                  {(extendedData?.topDefects || []).map((def) => (
                    <div key={def.reason} className="space-y-1.5 text-xs">
                      <div className="flex justify-between font-bold">
                        <span className="text-white">{def.reason}</span>
                        <span className="text-rose-400 font-mono font-bold">{def.percentage}%</span>
                      </div>
                      <div className="bg-zinc-800 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-rose-500 h-full rounded-full transition-all duration-300"
                          style={{ width: `${def.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* QC Quarantine Alerts Feed Widget */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <AlertOctagon className="w-3.5 h-3.5 text-rose-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white/50 font-mono">
                    Quarantine Alerts Feed
                  </h3>
                </div>
                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
                  {(extendedData?.quarantineAlerts || []).map((item) => (
                    <div
                      key={item.bundleNumber}
                      className="border border-rose-500/25 bg-rose-500/10 p-3 rounded-xl flex items-center justify-between text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-extrabold text-rose-300 font-mono tracking-tight">
                          {item.bundleNumber}
                        </p>
                        <p className="text-[10px] text-white/40 mt-0.5">
                          {item.operation} • Detected: {item.lastCheck}
                        </p>
                      </div>

                      <div className="text-right flex-shrink-0">
                        <span className="bg-rose-500/20 text-rose-300 font-bold font-mono text-[10px] px-2.5 py-0.5 rounded-full border border-rose-500/30">
                          {item.fails} Failed Checks
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </PageContainer>
  );
}
