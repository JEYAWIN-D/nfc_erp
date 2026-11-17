import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Cpu,
  ExternalLink,
  FileText,
  Layers,
  Package,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import type { ProductionTask, TaskStatus } from "../types/planning.types";
import { usePlanningMutations } from "../hooks/usePlanningMutations";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface ProjectWisePlanningViewProps {
  tasks: ProductionTask[];
  selectedOrderFilter?: string;
  selectedShiftFilter?: string;
}

const STATUS_CONFIG: Record<TaskStatus, { label: string; color: string; border: string; bg: string }> = {
  CREATED: { label: "Waiting", color: "text-zinc-400", border: "border-zinc-700", bg: "bg-zinc-800/80" },
  PLANNED: { label: "Planned", color: "text-blue-400", border: "border-blue-500/30", bg: "bg-blue-500/10" },
  ASSIGNED: { label: "Assigned", color: "text-purple-400", border: "border-purple-500/30", bg: "bg-purple-500/10" },
  ACCEPTED: { label: "Accepted", color: "text-indigo-400", border: "border-indigo-500/30", bg: "bg-indigo-500/10" },
  RUNNING: { label: "Running", color: "text-emerald-400", border: "border-emerald-500/40", bg: "bg-emerald-500/15" },
  COMPLETED: { label: "QC Pending", color: "text-amber-400", border: "border-amber-500/30", bg: "bg-amber-500/10" },
  QC: { label: "In QC", color: "text-yellow-400", border: "border-yellow-500/30", bg: "bg-yellow-500/10" },
  TRANSFERRED: { label: "Transferred", color: "text-teal-400", border: "border-teal-500/30", bg: "bg-teal-500/10" },
  CLOSED: { label: "Closed", color: "text-zinc-500", border: "border-zinc-800", bg: "bg-zinc-900/60" },
};

const ALL_STATUSES: TaskStatus[] = [
  "CREATED",
  "PLANNED",
  "ASSIGNED",
  "RUNNING",
  "COMPLETED",
  "QC",
  "CLOSED",
];

export function ProjectWisePlanningView({
  tasks,
  selectedOrderFilter = "all",
  selectedShiftFilter = "all",
}: ProjectWisePlanningViewProps) {
  const navigate = useNavigate();
  const { updateTask } = usePlanningMutations();

  const [expandedProjects, setExpandedProjects] = useState<Record<number, boolean>>({});
  const [projectSearch, setProjectSearch] = useState<string>("");
  const [viewMode, setViewMode] = useState<"pipeline" | "cards">("pipeline");

  // Group tasks by Project (ProductionOrder)
  const projectGroups = useMemo(() => {
    const map = new Map<number, {
      projectId: number;
      orderNumber: string;
      projectName: string;
      buyerName: string;
      styleNumber: string;
      color?: string;
      size?: string;
      plannedQuantity: number;
      completedQuantity: number;
      priority: number;
      orderStatus: string;
      plannedStartDate?: string;
      plannedEndDate?: string;
      tasks: ProductionTask[];
    }>();

    tasks.forEach((task) => {
      const order = task.productionOrder;
      const orderId = order?.id || task.productionOrderId || 0;

      if (!map.has(orderId)) {
        map.set(orderId, {
          projectId: orderId,
          orderNumber: order?.orderNumber || (orderId ? `PO-${orderId}` : "Unassigned"),
          projectName: order?.styleName || order?.styleNumber || (order?.orderNumber ? `Project ${order.orderNumber}` : "Standard Project"),
          buyerName: order?.buyerName || "General Customer",
          styleNumber: order?.styleNumber || "N/A",
          color: order?.color,
          size: order?.size,
          plannedQuantity: order?.plannedQuantity || task.targetQuantity || 0,
          completedQuantity: order?.completedQuantity || 0,
          priority: order?.priority ?? task.priority ?? 0,
          orderStatus: (order?.status || "PLANNED").toString().toUpperCase(),
          plannedStartDate: order?.plannedStartDate,
          plannedEndDate: order?.plannedEndDate,
          tasks: [],
        });
      }

      map.get(orderId)!.tasks.push(task);
    });

    // Sort tasks in each project by sequenceOrder or id
    map.forEach((proj) => {
      proj.tasks.sort((a, b) => {
        const seqA = a.priority ?? 0;
        const seqB = b.priority ?? 0;
        if (seqA !== seqB) return seqA - seqB;
        return a.id - b.id;
      });
    });

    return Array.from(map.values()).sort((a, b) => b.projectId - a.projectId);
  }, [tasks]);

  // Filter project groups by active search query
  const filteredProjects = useMemo(() => {
    return projectGroups.filter((p) => {
      if (selectedOrderFilter !== "all" && String(p.projectId) !== selectedOrderFilter) {
        return false;
      }
      if (projectSearch.trim()) {
        const q = projectSearch.toLowerCase();
        const matchName = p.projectName.toLowerCase().includes(q);
        const matchOrder = p.orderNumber.toLowerCase().includes(q);
        const matchBuyer = p.buyerName.toLowerCase().includes(q);
        const matchStyle = p.styleNumber.toLowerCase().includes(q);
        const matchTasks = p.tasks.some(
          (t) =>
            (t.operation?.operationName || "").toLowerCase().includes(q) ||
            (t.worker ? `${t.worker.firstName} ${t.worker.lastName}` : "").toLowerCase().includes(q) ||
            (t.machine?.machineCode || "").toLowerCase().includes(q)
        );
        return matchName || matchOrder || matchBuyer || matchStyle || matchTasks;
      }
      return true;
    });
  }, [projectGroups, selectedOrderFilter, projectSearch]);

  // Auto-expand all projects by default or on first load
  const isAllExpanded = useMemo(() => {
    if (filteredProjects.length === 0) return false;
    return filteredProjects.every((p) => expandedProjects[p.projectId] !== false);
  }, [filteredProjects, expandedProjects]);

  const toggleExpandAll = () => {
    const nextState = !isAllExpanded;
    const updated: Record<number, boolean> = {};
    filteredProjects.forEach((p) => {
      updated[p.projectId] = nextState;
    });
    setExpandedProjects(updated);
  };

  const toggleProject = (projectId: number) => {
    setExpandedProjects((prev) => ({
      ...prev,
      [projectId]: prev[projectId] === false ? true : false,
    }));
  };

  const handleStatusChange = (taskId: number, newStatus: TaskStatus) => {
    updateTask.mutate(
      { id: taskId, data: { status: newStatus } },
      {
        onSuccess: () => {
          toast.success(`Task status updated to ${STATUS_CONFIG[newStatus]?.label || newStatus}`);
        },
        onError: () => {
          toast.error("Failed to update task status.");
        },
      }
    );
  };

  // Aggregate stats across all shown projects
  const aggregateStats = useMemo(() => {
    let totalPlannedQty = 0;
    let totalCompletedQty = 0;
    let totalTasksCount = 0;
    let runningTasksCount = 0;
    let completedTasksCount = 0;
    const workersSet = new Set<number>();
    const machinesSet = new Set<number>();

    filteredProjects.forEach((p) => {
      totalPlannedQty += p.plannedQuantity;
      totalCompletedQty += p.completedQuantity;
      totalTasksCount += p.tasks.length;
      p.tasks.forEach((t) => {
        if (t.status === "RUNNING") runningTasksCount++;
        if (t.status === "CLOSED" || t.status === "COMPLETED") completedTasksCount++;
        if (t.workerId) workersSet.add(t.workerId);
        if (t.machineId) machinesSet.add(t.machineId);
      });
    });

    const completionRate = totalPlannedQty > 0 ? Math.round((totalCompletedQty / totalPlannedQty) * 100) : 0;

    return {
      totalPlannedQty,
      totalCompletedQty,
      totalTasksCount,
      runningTasksCount,
      completedTasksCount,
      activeWorkers: workersSet.size,
      activeMachines: machinesSet.size,
      completionRate,
    };
  }, [filteredProjects]);

  if (filteredProjects.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-white/40 border border-dashed border-white/10 rounded-2xl bg-zinc-900/30">
        <Package className="w-12 h-12 mb-3 text-white/20" />
        <h3 className="text-base font-semibold text-white/80">No Projects Found</h3>
        <p className="text-xs text-white/40 mt-1 max-w-sm text-center">
          {projectSearch
            ? "No projects or tasks match your search filter."
            : "No production orders or planned tasks available."}
        </p>
        {projectSearch && (
          <button
            onClick={() => setProjectSearch("")}
            className="mt-4 px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-xs text-white font-medium rounded-lg border border-white/10 transition-all flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Clear Filter
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Overview Metric Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-zinc-900/70 border border-white/10 rounded-xl p-3">
          <span className="text-[11px] text-white/50 block font-medium uppercase tracking-wider">Active Projects</span>
          <div className="text-xl font-bold text-white mt-1 flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-blue-400" />
            {filteredProjects.length}
          </div>
        </div>

        <div className="bg-zinc-900/70 border border-white/10 rounded-xl p-3">
          <span className="text-[11px] text-white/50 block font-medium uppercase tracking-wider">Total Operations</span>
          <div className="text-xl font-bold text-white mt-1 flex items-center gap-1.5">
            <CheckSquare className="w-4 h-4 text-purple-400" />
            {aggregateStats.totalTasksCount}
          </div>
        </div>

        <div className="bg-zinc-900/70 border border-white/10 rounded-xl p-3">
          <span className="text-[11px] text-white/50 block font-medium uppercase tracking-wider">Running in IoT</span>
          <div className="text-xl font-bold text-emerald-400 mt-1 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            {aggregateStats.runningTasksCount} tasks
          </div>
        </div>

        <div className="bg-zinc-900/70 border border-white/10 rounded-xl p-3">
          <span className="text-[11px] text-white/50 block font-medium uppercase tracking-wider">Overall Output</span>
          <div className="text-xl font-bold text-white mt-1">
            {aggregateStats.totalCompletedQty} <span className="text-xs text-white/40">/ {aggregateStats.totalPlannedQty} pcs</span>
          </div>
        </div>

        <div className="bg-zinc-900/70 border border-white/10 rounded-xl p-3">
          <span className="text-[11px] text-white/50 block font-medium uppercase tracking-wider">Allocated Workers</span>
          <div className="text-xl font-bold text-blue-400 mt-1 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-blue-400" />
            {aggregateStats.activeWorkers}
          </div>
        </div>

        <div className="bg-zinc-900/70 border border-white/10 rounded-xl p-3">
          <span className="text-[11px] text-white/50 block font-medium uppercase tracking-wider">Engaged Machines</span>
          <div className="text-xl font-bold text-teal-400 mt-1 flex items-center gap-1.5">
            <Cpu className="w-4 h-4 text-teal-400" />
            {aggregateStats.activeMachines}
          </div>
        </div>
      </div>

      {/* Project Controls Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-zinc-900/40 border border-white/10 p-3 rounded-xl">
        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/40" />
            <input
              type="text"
              placeholder="Search style, buyer, operator, machine..."
              value={projectSearch}
              onChange={(e) => setProjectSearch(e.target.value)}
              className="w-full bg-zinc-800/80 border border-white/10 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white placeholder:text-white/30 focus:outline-none focus:border-blue-500/50"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          {/* Mode Switcher */}
          <div className="flex items-center bg-zinc-800 border border-white/10 rounded-lg p-0.5 text-xs">
            <button
              onClick={() => setViewMode("pipeline")}
              className={cn(
                "px-2.5 py-1 rounded font-medium transition-all",
                viewMode === "pipeline" ? "bg-blue-600 text-white shadow-sm" : "text-white/60 hover:text-white"
              )}
            >
              Sequence Pipeline
            </button>
            <button
              onClick={() => setViewMode("cards")}
              className={cn(
                "px-2.5 py-1 rounded font-medium transition-all",
                viewMode === "cards" ? "bg-blue-600 text-white shadow-sm" : "text-white/60 hover:text-white"
              )}
            >
              Task Cards
            </button>
          </div>

          {/* Expand/Collapse All */}
          <button
            onClick={toggleExpandAll}
            className="flex items-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 text-white/70 hover:text-white px-3 py-1.5 rounded-lg text-xs font-medium border border-white/10 transition-all"
          >
            {isAllExpanded ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" /> Collapse All
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" /> Expand All
              </>
            )}
          </button>
        </div>
      </div>

      {/* Projects List */}
      <div className="space-y-6">
        {filteredProjects.map((project) => {
          const isExpanded = expandedProjects[project.projectId] !== false;
          const completionPct = project.plannedQuantity > 0
            ? Math.min(100, Math.round((project.completedQuantity / project.plannedQuantity) * 100))
            : 0;

          // Project status counts
          const waitingCount = project.tasks.filter((t) => t.status === "CREATED").length;
          const plannedCount = project.tasks.filter((t) => t.status === "PLANNED").length;
          const assignedCount = project.tasks.filter((t) => t.status === "ASSIGNED").length;
          const runningCount = project.tasks.filter((t) => t.status === "RUNNING").length;
          const qcCount = project.tasks.filter((t) => t.status === "COMPLETED" || t.status === "QC").length;
          const closedCount = project.tasks.filter((t) => t.status === "CLOSED").length;

          return (
            <div
              key={project.projectId}
              className="bg-zinc-900/60 border border-white/10 rounded-2xl overflow-hidden shadow-xl transition-all"
            >
              {/* Project Card Header */}
              <div
                onClick={() => toggleProject(project.projectId)}
                className="p-4 sm:p-5 bg-gradient-to-r from-zinc-900 to-zinc-900/80 hover:bg-zinc-800/40 cursor-pointer border-b border-white/5 transition-colors select-none"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left: Project identity */}
                  <div className="flex items-start gap-3.5">
                    <button
                      className="mt-1 p-1 rounded-md text-white/40 hover:text-white hover:bg-white/5 transition-colors"
                      aria-label="Toggle Project Details"
                    >
                      {isExpanded ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                    </button>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded">
                          {project.orderNumber}
                        </span>
                        <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                          {project.projectName}
                        </h2>
                        <span
                          className={cn(
                            "text-[10px] uppercase font-bold px-2 py-0.5 rounded border",
                            project.orderStatus === "RUNNING" || project.orderStatus === "IN_PROGRESS"
                              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                              : project.orderStatus === "CLOSED" || project.orderStatus === "COMPLETED"
                              ? "bg-purple-500/10 text-purple-400 border-purple-500/20"
                              : "bg-blue-500/10 text-blue-400 border-blue-500/20"
                          )}
                        >
                          {project.orderStatus}
                        </span>
                        {project.priority > 0 && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-500/20 text-red-400 border border-red-500/30">
                            High Priority
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 sm:gap-4 text-xs text-white/50 mt-1.5 flex-wrap">
                        <span className="flex items-center gap-1 font-medium text-white/70">
                          <Building2 className="w-3.5 h-3.5 text-white/40" />
                          {project.buyerName}
                        </span>
                        <span className="text-white/30">•</span>
                        <span>Style: <strong className="text-white/70 font-mono">{project.styleNumber}</strong></span>
                        {project.color && (
                          <>
                            <span className="text-white/30">•</span>
                            <span>Color: <strong className="text-white/70">{project.color}</strong></span>
                          </>
                        )}
                        {project.size && (
                          <>
                            <span className="text-white/30">•</span>
                            <span>Size: <strong className="text-white/70">{project.size}</strong></span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Center: Progress & Production Pieces */}
                  <div className="flex items-center gap-6 self-start lg:self-center ml-8 lg:ml-0 flex-wrap">
                    <div className="w-48 sm:w-56">
                      <div className="flex items-center justify-between text-xs font-mono mb-1">
                        <span className="text-white/60">Progress</span>
                        <span className="font-bold text-emerald-400">{completionPct}%</span>
                      </div>
                      <div className="h-2 w-full bg-zinc-800 rounded-full overflow-hidden border border-white/10 shadow-inner">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                          style={{ width: `${completionPct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-white/40 font-mono mt-0.5">
                        <span>{project.completedQuantity} pcs done</span>
                        <span>{project.plannedQuantity} pcs target</span>
                      </div>
                    </div>

                    {/* Task Status Counters */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {runningCount > 0 && (
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          {runningCount} Running
                        </span>
                      )}
                      {assignedCount > 0 && (
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                          {assignedCount} Assigned
                        </span>
                      )}
                      {plannedCount > 0 && (
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                          {plannedCount} Planned
                        </span>
                      )}
                      {qcCount > 0 && (
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          {qcCount} QC
                        </span>
                      )}
                      {closedCount > 0 && (
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-zinc-800 text-white/60 border border-white/10">
                          {closedCount} Closed
                        </span>
                      )}
                    </div>

                    {/* Quick Link Buttons */}
                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => navigate(`/planning?orderId=${project.projectId}`)}
                        className="px-2.5 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-blue-400 border border-blue-500/30 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all"
                        title="Open in Smart Planning Center"
                      >
                        <Sparkles className="w-3.5 h-3.5" /> Plan
                      </button>
                      <button
                        onClick={() => navigate(`/iot-demo?orderId=${project.projectId}`)}
                        className="px-2.5 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all"
                        title="Start IoT Production Simulation"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" /> Execute
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Project Body (Expanded Tasks) */}
              {isExpanded && (
                <div className="p-4 sm:p-6 bg-zinc-950/40 space-y-4">
                  {project.tasks.length === 0 ? (
                    <div className="p-8 text-center text-white/40 border border-dashed border-white/10 rounded-xl">
                      <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-30" />
                      <p className="text-xs">No tasks have been planned for this project yet.</p>
                      <button
                        onClick={() => navigate(`/planning?orderId=${project.projectId}`)}
                        className="mt-3 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-lg transition-all"
                      >
                        Generate Plan in Planning Center
                      </button>
                    </div>
                  ) : viewMode === "pipeline" ? (
                    /* Mode 1: Sequence Pipeline */
                    <div className="space-y-3">
                      <div className="text-xs font-semibold text-white/50 uppercase tracking-wider px-1 flex items-center justify-between">
                        <span>Production Operation Flow ({project.tasks.length} steps)</span>
                        <span className="text-[11px] text-white/30 font-normal">
                          Ordered by sequential execution routing
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                        {project.tasks.map((task, idx) => {
                          const statusInfo = STATUS_CONFIG[task.status] || STATUS_CONFIG.PLANNED;
                          const workerName = task.worker
                            ? `${task.worker.firstName} ${task.worker.lastName}`
                            : null;

                          return (
                            <div
                              key={task.id}
                              className={cn(
                                "p-3.5 rounded-xl border bg-zinc-900/80 transition-all hover:border-white/20 relative group",
                                task.status === "RUNNING"
                                  ? "border-emerald-500/50 shadow-emerald-500/10 shadow-lg"
                                  : "border-white/10"
                              )}
                            >
                              {/* Top Bar: Step Number & Status Selector */}
                              <div className="flex items-center justify-between gap-2 mb-2">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] font-mono font-bold bg-white/5 text-white/70 px-1.5 py-0.5 rounded border border-white/10">
                                    Step {String(idx + 1).padStart(2, "0")}
                                  </span>
                                  <span className="text-xs font-mono font-bold text-white/40">
                                    {task.taskId}
                                  </span>
                                </div>

                                {/* Status Selector */}
                                <select
                                  value={task.status}
                                  onChange={(e) => handleStatusChange(task.id, e.target.value as TaskStatus)}
                                  className={cn(
                                    "text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border cursor-pointer outline-none transition-all",
                                    statusInfo.bg,
                                    statusInfo.color,
                                    statusInfo.border
                                  )}
                                >
                                  {ALL_STATUSES.map((st) => (
                                    <option key={st} value={st} className="bg-zinc-900 text-white font-sans">
                                      {STATUS_CONFIG[st]?.label || st}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              {/* Operation Name */}
                              <div className="text-sm font-bold text-white mb-2 flex items-center justify-between">
                                <span className="truncate" title={task.operation?.operationName}>
                                  {task.operation?.operationName || "Unknown Operation"}
                                </span>
                                {task.operation?.operationCode && (
                                  <span className="text-[10px] font-mono text-white/40 ml-2 shrink-0">
                                    {task.operation.operationCode}
                                  </span>
                                )}
                              </div>

                              {/* Target Quantity & Estimated Minutes */}
                              <div className="flex items-center justify-between text-xs text-white/50 mb-3 bg-black/30 px-2.5 py-1.5 rounded-lg border border-white/5">
                                <span>Target: <strong className="text-white">{task.targetQuantity}</strong> pcs</span>
                                <span className="flex items-center gap-1 font-mono text-white/70">
                                  <Clock className="w-3 h-3 text-emerald-400" />
                                  {task.estimatedTime}m
                                </span>
                              </div>

                              {/* Assigned Resources: Operator & Machine */}
                              <div className="pt-2 border-t border-white/5 space-y-1.5 text-xs">
                                {/* Operator */}
                                <div className="flex items-center justify-between">
                                  <span className="text-white/40 text-[11px] flex items-center gap-1">
                                    <Users className="w-3 h-3 text-blue-400" /> Operator:
                                  </span>
                                  {task.worker ? (
                                    <span className="text-white/90 font-medium truncate max-w-[150px]">
                                      {workerName}
                                    </span>
                                  ) : (
                                    <span className="text-amber-400/80 italic text-[11px]">Unassigned</span>
                                  )}
                                </div>

                                {/* Machine */}
                                <div className="flex items-center justify-between">
                                  <span className="text-white/40 text-[11px] flex items-center gap-1">
                                    <Cpu className="w-3 h-3 text-teal-400" /> Machine:
                                  </span>
                                  {task.machine ? (
                                    <span className="text-white/90 font-mono font-medium">
                                      {task.machine.machineCode}
                                    </span>
                                  ) : (
                                    <span className="text-amber-400/80 italic text-[11px]">Unassigned</span>
                                  )}
                                </div>

                                {/* Shift */}
                                {(task.shift || task.shiftId) && (
                                  <div className="flex items-center justify-between text-[11px]">
                                    <span className="text-white/40 flex items-center gap-1">
                                      <Clock className="w-3 h-3 text-emerald-400" /> Shift:
                                    </span>
                                    <span className="text-emerald-400/90 font-semibold truncate max-w-[150px]">
                                      {task.shift?.shiftName || `Shift ${task.shiftId}`}
                                    </span>
                                  </div>
                                )}
                              </div>

                              {/* Start Production Button if running or ready */}
                              {(task.status === "ASSIGNED" || task.status === "PLANNED" || task.status === "RUNNING") && (
                                <button
                                  onClick={() => navigate(`/iot-demo?orderId=${project.projectId}`)}
                                  className="w-full mt-3 py-1 px-2 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-all"
                                >
                                  <Play className="w-3 h-3 fill-current" />
                                  {task.status === "RUNNING" ? "Monitor IoT Stream" : "Start IoT Run"}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    /* Mode 2: Card Grid by Status */
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {project.tasks.map((task, idx) => {
                        const statusInfo = STATUS_CONFIG[task.status] || STATUS_CONFIG.PLANNED;
                        return (
                          <div
                            key={task.id}
                            className="p-3 bg-zinc-900 border border-white/10 rounded-xl space-y-2 hover:border-white/20 transition-all"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-mono text-emerald-400 font-bold">{task.taskId}</span>
                              <span className={cn("px-1.5 py-0.5 rounded text-[10px] font-bold uppercase", statusInfo.bg, statusInfo.color)}>
                                {statusInfo.label}
                              </span>
                            </div>
                            <div className="text-sm font-semibold text-white truncate">
                              {task.operation?.operationName || "Operation"}
                            </div>
                            <div className="text-xs text-white/50 flex items-center justify-between">
                              <span>Target: {task.targetQuantity} pcs</span>
                              <span>{task.estimatedTime}m</span>
                            </div>
                            <div className="text-xs text-white/60 pt-2 border-t border-white/5 flex items-center justify-between">
                              <span>{task.worker ? `${task.worker.firstName} ${task.worker.lastName}` : "No worker"}</span>
                              <span className="font-mono">{task.machine?.machineCode || "No machine"}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
