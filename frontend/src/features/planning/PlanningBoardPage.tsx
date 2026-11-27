import { useNavigate, useSearchParams } from "react-router-dom";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import type { DropResult } from "@hello-pangea/dnd";
import {
  Activity,
  Clock,
  GripVertical,
  Play,
  Search,
  Package,
  Cpu,
  FileText,
  RotateCcw,
  Layers,
  LayoutGrid,
  X,
  Sparkles,
  ArrowUpRight,
  CheckCircle2,
} from "lucide-react";
import { useLivePlanningTasks } from "./hooks/useLivePlanningTasks";
import { usePlanningMutations } from "./hooks/usePlanningMutations";
import { useShifts } from "../shift/hooks/useShifts";
import type { ProductionTask, TaskStatus } from "./types/planning.types";
import { cn } from "@/lib/utils";
import { useState, useEffect, useMemo } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { PlanningHistoryTab } from "./components/PlanningHistoryTab";
import { ProjectWisePlanningView } from "./components/ProjectWisePlanningView";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const KANBAN_COLUMNS: { id: TaskStatus; title: string; accentColor: string; badgeBg: string }[] = [
  { id: "CREATED", title: "Waiting", accentColor: "bg-zinc-500", badgeBg: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20" },
  { id: "PLANNED", title: "Planned", accentColor: "bg-blue-500", badgeBg: "bg-blue-500/10 text-blue-400 border-blue-500/20" },
  { id: "ASSIGNED", title: "Assigned", accentColor: "bg-purple-500", badgeBg: "bg-purple-500/10 text-purple-400 border-purple-500/20" },
  { id: "RUNNING", title: "Running", accentColor: "bg-emerald-500", badgeBg: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" },
  { id: "COMPLETED", title: "QC Pending", accentColor: "bg-amber-500", badgeBg: "bg-amber-500/10 text-amber-400 border-amber-500/20" },
  { id: "QC", title: "In QC", accentColor: "bg-yellow-500", badgeBg: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20" },
  { id: "TRANSFERRED", title: "Transferred", accentColor: "bg-teal-500", badgeBg: "bg-teal-500/10 text-teal-400 border-teal-500/20" },
  { id: "CLOSED", title: "Closed", accentColor: "bg-zinc-700", badgeBg: "bg-zinc-800 text-zinc-400 border-zinc-700" }
];

export default function PlanningBoardPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { data: serverTasks, isLoading: loading } = useLivePlanningTasks();
  const { data: shifts = [] } = useShifts();
  const { updateTask } = usePlanningMutations();
  
  const [tasks, setTasks] = useState<ProductionTask[]>([]);
  const [selectedOrderFilter, setSelectedOrderFilter] = useState<string>("all");
  const [selectedShiftFilter, setSelectedShiftFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeTab, setActiveTab] = useState<string>(() => {
    const viewParam = searchParams.get("view");
    if (viewParam === "project" || viewParam === "projects") return "projects";
    return "board";
  });

  useEffect(() => {
    if (serverTasks) {
      setTasks(serverTasks);
    }
  }, [serverTasks]);

  useEffect(() => {
    const urlOrderId = searchParams.get("orderId");
    if (urlOrderId) {
      setSelectedOrderFilter(urlOrderId);
    }
    const viewParam = searchParams.get("view");
    if (viewParam === "project" || viewParam === "projects") {
      setActiveTab("projects");
    }
  }, [searchParams]);

  // Extract unique orders from tasks with styleName and buyer info
  const orderOptions = useMemo(() => {
    const map = new Map<number, { id: number; orderNumber: string; buyerName: string; styleNumber: string; styleName: string }>();
    tasks.forEach((t) => {
      if (t.productionOrder) {
        map.set(t.productionOrder.id, {
          id: t.productionOrder.id,
          orderNumber: t.productionOrder.orderNumber,
          buyerName: t.productionOrder.buyerName || "",
          styleNumber: t.productionOrder.styleNumber || "",
          styleName: t.productionOrder.styleName || "",
        });
      } else if (t.productionOrderId) {
        map.set(t.productionOrderId, {
          id: t.productionOrderId,
          orderNumber: `PO-${t.productionOrderId}`,
          buyerName: "Customer",
          styleNumber: "",
          styleName: "Project",
        });
      }
    });
    return Array.from(map.values());
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (selectedOrderFilter !== "all" && String(t.productionOrderId) !== selectedOrderFilter) {
        return false;
      }
      if (selectedShiftFilter !== "all" && String(t.shiftId) !== selectedShiftFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const orderNo = (t.productionOrder?.orderNumber || `PO-${t.productionOrderId}`).toLowerCase();
        const buyer = (t.productionOrder?.buyerName || "").toLowerCase();
        const style = (t.productionOrder?.styleNumber || "").toLowerCase();
        const taskCode = (t.taskId || "").toLowerCase();
        const opName = (t.operation?.operationName || "").toLowerCase();
        const workerName = (t.worker ? `${t.worker.firstName} ${t.worker.lastName}` : "").toLowerCase();
        const machineCode = (t.machine?.machineCode || "").toLowerCase();
        const shiftName = (t.shift?.shiftName || "").toLowerCase();
        const shiftCode = (t.shift?.shiftCode || "").toLowerCase();

        return (
          orderNo.includes(q) ||
          buyer.includes(q) ||
          style.includes(q) ||
          taskCode.includes(q) ||
          opName.includes(q) ||
          workerName.includes(q) ||
          machineCode.includes(q) ||
          shiftName.includes(q) ||
          shiftCode.includes(q)
        );
      }
      return true;
    });
  }, [tasks, selectedOrderFilter, selectedShiftFilter, searchQuery]);

  const onDragEnd = async (result: DropResult) => {
    if (!result.destination) return;
    
    const { source, destination, draggableId } = result;
    if (source.droppableId === destination.droppableId) return;

    const taskId = Number(draggableId);
    const newStatus = destination.droppableId as TaskStatus;
    
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t));

    updateTask.mutate({ id: taskId, data: { status: newStatus } }, {
      onError: () => {
        if (serverTasks) setTasks(serverTasks);
      }
    });
  };

  const activeFiltersCount = [
    selectedOrderFilter !== "all",
    selectedShiftFilter !== "all",
    Boolean(searchQuery),
  ].filter(Boolean).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full w-full bg-zinc-950">
        <Activity className="w-8 h-8 text-emerald-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-zinc-950 text-white p-4 sm:p-6 overflow-hidden">
      {/* Executive Header */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 flex-shrink-0 mb-5">
        <div>
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-400 border border-blue-500/30 font-bold uppercase tracking-wider whitespace-nowrap flex items-center gap-1.5">
              <LayoutGrid className="w-3 h-3 text-blue-400" />
              Shop Floor Kanban Dispatch
            </span>
            <span className="text-xs text-zinc-400 font-mono flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              TEXNEX MES &bull; Live Board
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-2">
            Planning Board
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Drag and drop production tasks while tracking assigned orders, shifts, and machine operations.
          </p>
        </div>

        {/* Filter Controls Toolbar */}
        <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap w-full lg:w-auto">
          {/* Order Dropdown */}
          <Select value={selectedOrderFilter} onValueChange={(val) => setSelectedOrderFilter(val ?? "all")}>
            <SelectTrigger className="w-full sm:w-[220px] bg-zinc-900/80 border-white/10 hover:border-white/20 h-9.5 text-xs rounded-xl text-zinc-300">
              <Package className="w-3.5 h-3.5 text-blue-400 mr-2 flex-shrink-0" />
              <SelectValue placeholder="All Orders" />
            </SelectTrigger>
            <SelectContent className="bg-zinc-900 border-white/10 text-white text-xs max-h-72">
              <SelectItem value="all">All Orders ({tasks.length} tasks)</SelectItem>
              {orderOptions.map((opt) => (
                <SelectItem key={opt.id} value={String(opt.id)}>
                  {opt.orderNumber} &bull; {opt.buyerName || opt.styleNumber || 'Customer'}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Shift Dropdown */}
          <Select value={selectedShiftFilter} onValueChange={(val) => setSelectedShiftFilter(val ?? "all")}>
            <SelectTrigger className="w-full sm:w-[160px] bg-zinc-900/80 border-white/10 hover:border-white/20 h-9.5 text-xs rounded-xl text-zinc-300">
              <Clock className="w-3.5 h-3.5 text-emerald-400 mr-2 flex-shrink-0" />
              <SelectValue placeholder="All Shifts" />
            </SelectTrigger>
            <SelectContent className="bg-zinc-900 border-white/10 text-white text-xs">
              <SelectItem value="all">All Shifts</SelectItem>
              {shifts.map((s: any) => (
                <SelectItem key={s.id} value={String(s.id)}>
                  {s.shiftCode ? `${s.shiftCode} - ` : ''}{s.shiftName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Search Input */}
          <div className="relative w-full sm:w-56">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400" />
            <Input
              placeholder="Search order, task, operator..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-7 bg-zinc-900/80 border-white/10 hover:border-white/20 text-white placeholder:text-zinc-500 h-9.5 text-xs rounded-xl transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {activeFiltersCount > 0 && (
            <button
              onClick={() => {
                setSelectedOrderFilter("all");
                setSelectedShiftFilter("all");
                setSearchQuery("");
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/25 hover:bg-amber-500/20 rounded-xl transition-all cursor-pointer h-9.5 whitespace-nowrap shadow-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset ({activeFiltersCount})
            </button>
          )}
        </div>
      </header>

      {/* Tabs View Selector */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 flex-shrink-0">
          <TabsList className="bg-zinc-900/90 border border-white/10 p-1 rounded-xl w-fit shadow-xs">
            <TabsTrigger value="board" className="flex items-center gap-2 rounded-lg text-xs font-bold data-[state=active]:bg-blue-600 data-[state=active]:text-white">
              <LayoutGrid className="w-3.5 h-3.5" /> Kanban Board
            </TabsTrigger>
            <TabsTrigger value="projects" className="flex items-center gap-2 rounded-lg text-xs font-bold data-[state=active]:bg-blue-600 data-[state=active]:text-white">
              <Layers className="w-3.5 h-3.5" /> Project-Wise Breakdown
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2 rounded-lg text-xs font-bold data-[state=active]:bg-blue-600 data-[state=active]:text-white">
              <RotateCcw className="w-3.5 h-3.5" /> History Log
            </TabsTrigger>
          </TabsList>

          <div className="text-xs font-mono text-zinc-400 flex items-center gap-2">
            <span>Showing:</span>
            <span className="font-bold text-white px-2 py-0.5 rounded-md bg-white/5 border border-white/10">
              {filteredTasks.length} {filteredTasks.length === 1 ? 'task' : 'tasks'}
            </span>
          </div>
        </div>

        {/* Tab 1: Kanban Board with Order Categories */}
        <TabsContent value="board" className="flex-1 overflow-hidden m-0 flex flex-col">
          {/* USER-FRIENDLY ORDER CATEGORIES PILL STRIP */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-3 scrollbar-none flex-shrink-0">
            <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider shrink-0 flex items-center gap-1.5 mr-1">
              <Layers className="w-3.5 h-3.5 text-blue-400" /> Categories:
            </span>
            <button
              onClick={() => setSelectedOrderFilter("all")}
              className={cn(
                "px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-all cursor-pointer whitespace-nowrap border shadow-xs flex items-center gap-2",
                selectedOrderFilter === "all"
                  ? "bg-blue-600/15 text-blue-300 border-blue-500/40 shadow-xs ring-1 ring-blue-500/20 font-bold"
                  : "bg-zinc-900/80 hover:bg-zinc-800 text-zinc-400 hover:text-white border-white/10"
              )}
            >
              <span>All Orders</span>
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-md bg-white/10">
                {tasks.length}
              </span>
            </button>
            {orderOptions.map((opt) => {
              const isSelected = selectedOrderFilter === String(opt.id);
              const orderTaskCount = tasks.filter(t => String(t.productionOrderId) === String(opt.id) || String(t.productionOrder?.id) === String(opt.id)).length;
              return (
                <button
                  key={opt.id}
                  onClick={() => setSelectedOrderFilter(isSelected ? "all" : String(opt.id))}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-all cursor-pointer whitespace-nowrap border shadow-xs flex items-center gap-2",
                    isSelected
                      ? "bg-blue-600/20 text-blue-300 border-blue-500/50 shadow-xs ring-1 ring-blue-500/20 font-bold"
                      : "bg-zinc-900/80 hover:bg-zinc-800 text-zinc-400 hover:text-white border-white/10"
                  )}
                >
                  <span className="font-mono">{opt.orderNumber}</span>
                  {opt.buyerName && <span className="text-zinc-500 font-normal">({opt.buyerName})</span>}
                  <span className={cn(
                    "text-[10px] font-mono px-1.5 py-0.2 rounded-md font-bold",
                    isSelected ? "bg-blue-500/30 text-blue-200" : "bg-white/10 text-zinc-400"
                  )}>
                    {orderTaskCount}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Kanban Board Horizontal Track */}
          <div className="flex-1 overflow-x-auto overflow-y-hidden pb-4">
            <DragDropContext onDragEnd={onDragEnd}>
              <div className="flex gap-4 h-full min-w-max">
                {KANBAN_COLUMNS.map((column) => {
                  const columnTasks = filteredTasks.filter((t) => t.status === column.id);
                  
                  return (
                    <div 
                      key={column.id} 
                      className="w-84 flex flex-col bg-zinc-900/60 border border-white/10 rounded-2xl shadow-sm backdrop-blur-sm overflow-hidden"
                    >
                      {/* Column Header */}
                      <div className="px-4 py-3 border-b border-white/10 bg-zinc-900/90 flex items-center justify-between relative">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${column.accentColor} shrink-0`} />
                          <h3 className="font-bold text-xs uppercase tracking-wider text-zinc-200">{column.title}</h3>
                        </div>
                        <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-white/10 text-white">
                          {columnTasks.length}
                        </span>
                      </div>
                      
                      {/* Droppable Task Container */}
                      <Droppable droppableId={column.id}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.droppableProps}
                            className={cn(
                              "flex-1 p-3 overflow-y-auto space-y-3 custom-scrollbar transition-colors",
                              snapshot.isDraggingOver ? "bg-blue-500/[0.04]" : ""
                            )}
                          >
                            {columnTasks.length === 0 ? (
                              <div className="h-28 border border-dashed border-white/10 rounded-xl flex items-center justify-center text-zinc-600 text-xs font-medium">
                                No tasks in {column.title.toLowerCase()}
                              </div>
                            ) : (
                              columnTasks.map((task, index) => {
                                const orderNo = task.productionOrder?.orderNumber || (task.productionOrderId ? `PO-${task.productionOrderId}` : 'Unassigned Order');
                                const buyer = task.productionOrder?.buyerName;
                                const style = task.productionOrder?.styleNumber;
                                const workerName = task.worker ? `${task.worker.firstName} ${task.worker.lastName}` : null;

                                return (
                                  <Draggable key={task.id} draggableId={task.id.toString()} index={index}>
                                    {(provided, snapshot) => (
                                      <div
                                        ref={provided.innerRef}
                                        {...provided.draggableProps}
                                        className={cn(
                                          "bg-zinc-900/95 border rounded-2xl p-3.5 shadow-sm select-none group transition-all duration-150 relative overflow-hidden",
                                          snapshot.isDragging 
                                            ? "border-blue-500 shadow-xl shadow-blue-500/20 rotate-1 scale-105" 
                                            : "border-white/10 hover:border-white/20 hover:bg-zinc-900"
                                        )}
                                      >
                                        {/* Task Header: ID & Priority */}
                                        <div className="flex justify-between items-center mb-2.5">
                                          <div className="flex items-center gap-1.5">
                                            <div {...provided.dragHandleProps} className="text-zinc-500 hover:text-white cursor-grab active:cursor-grabbing p-0.5 rounded">
                                              <GripVertical className="w-3.5 h-3.5" />
                                            </div>
                                            <span className="text-xs font-mono font-bold text-emerald-400">{task.taskId}</span>
                                          </div>
                                          <span className={cn(
                                            "text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border shadow-xs whitespace-nowrap",
                                            task.priority > 0 
                                              ? "bg-rose-500/15 text-rose-400 border-rose-500/30 font-bold" 
                                              : "bg-blue-500/10 text-blue-400 border-blue-500/20"
                                          )}>
                                            {task.priority > 0 ? 'High' : 'Normal'}
                                          </span>
                                        </div>

                                        {/* Order Category Banner */}
                                        <div 
                                          onClick={() => {
                                            if (task.productionOrderId) {
                                              navigate(`/production-orders/${task.productionOrderId}/traceability`);
                                            }
                                          }}
                                          className="mb-2.5 p-2 bg-blue-500/10 border border-blue-500/25 hover:border-blue-500/40 rounded-xl cursor-pointer transition-colors group/order"
                                          title="View full Order Traceability"
                                        >
                                          <div className="flex items-center justify-between">
                                            <span className="text-xs font-mono font-bold text-blue-400 group-hover/order:text-blue-300 flex items-center gap-1.5">
                                              <FileText className="w-3 h-3 text-blue-400" />
                                              {orderNo}
                                            </span>
                                            <ArrowUpRight className="w-3 h-3 text-blue-400/60 opacity-0 group-hover/order:opacity-100 transition-opacity" />
                                          </div>
                                          {(buyer || style) && (
                                            <p className="text-[11px] text-zinc-300 font-medium mt-0.5 truncate">
                                              {buyer}{buyer && style ? ' &bull; ' : ''}{style}
                                            </p>
                                          )}
                                        </div>

                                        {/* Shift Info Badge */}
                                        {(task.shift || task.shiftId) && (
                                          <div className="mb-2.5 px-2.5 py-1 bg-zinc-800/80 border border-white/10 rounded-lg flex items-center justify-between text-[11px]">
                                            <span className="text-zinc-300 font-semibold flex items-center gap-1.5">
                                              <Clock className="w-3 h-3 text-emerald-400" />
                                              {task.shift?.shiftName || `Shift ${task.shiftId}`}
                                            </span>
                                            {task.shift?.startTime && task.shift?.endTime && (
                                              <span className="text-zinc-400 text-[10px] font-mono">
                                                {task.shift.startTime} - {task.shift.endTime}
                                              </span>
                                            )}
                                          </div>
                                        )}
                                        
                                        {/* Operation Name */}
                                        <div className="text-sm font-bold text-white mb-1.5">
                                          {task.operation?.operationName || "Unknown Operation"}
                                        </div>

                                        {/* Target Quantity & Estimated SMV Time */}
                                        <div className="text-xs text-zinc-400 mb-3 flex items-center justify-between font-mono">
                                          <span>Qty: <strong className="text-white">{task.targetQuantity.toLocaleString()}</strong> pcs</span>
                                          <span className="flex items-center text-zinc-300">
                                            <Clock className="w-3 h-3 mr-1 text-emerald-400" /> {task.estimatedTime}m
                                          </span>
                                        </div>
                                        
                                        {/* Worker & Machine Resources */}
                                        {(task.worker || task.machine) && (
                                          <div className="pt-2.5 border-t border-white/10 flex items-center justify-between mt-2 text-xs">
                                            {task.worker ? (
                                              <div className="flex items-center gap-1.5" title={workerName || ''}>
                                                <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center text-[10px] font-bold text-white shadow-inner flex-shrink-0">
                                                  {task.worker.firstName.charAt(0)}{task.worker.lastName.charAt(0)}
                                                </div>
                                                <span className="text-zinc-300 font-semibold truncate max-w-[110px]">
                                                  {workerName}
                                                </span>
                                              </div>
                                            ) : <div className="w-6 h-6" />}
                                            
                                            {task.machine && (
                                              <span className="text-[10px] font-mono bg-zinc-800 border border-white/10 px-2 py-0.5 rounded-md text-zinc-200 font-bold flex items-center gap-1 shadow-xs">
                                                <Cpu className="w-3 h-3 text-emerald-400" />
                                                {task.machine.machineCode}
                                              </span>
                                            )}
                                          </div>
                                        )}

                                        {/* Quick Start Production Action */}
                                        {(task.status === 'ASSIGNED' || task.status === 'PLANNED' || task.status === 'RUNNING') && task.productionOrderId && (
                                          <button
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              navigate(`/iot-demo?orderId=${task.productionOrderId}`);
                                            }}
                                            className="w-full mt-3 py-2 px-3 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-xs cursor-pointer hover:scale-[1.01] active:scale-[0.99]"
                                          >
                                            <Play className="w-3.5 h-3.5 fill-current text-emerald-400" />
                                            <span>Start Production</span>
                                          </button>
                                        )}
                                      </div>
                                    )}
                                  </Draggable>
                                );
                              })
                            )}
                            {provided.placeholder}
                          </div>
                        )}
                      </Droppable>
                    </div>
                  );
                })}
              </div>
            </DragDropContext>
          </div>
        </TabsContent>

        {/* Tab 2: Project-Wise Breakdown View */}
        <TabsContent value="projects" className="flex-1 overflow-y-auto m-0 pr-1 custom-scrollbar">
          <ProjectWisePlanningView
            tasks={filteredTasks}
            selectedOrderFilter={selectedOrderFilter}
            selectedShiftFilter={selectedShiftFilter}
          />
        </TabsContent>

        {/* Tab 3: History Log */}
        <TabsContent value="history" className="flex-1 overflow-auto m-0">
          <PlanningHistoryTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
