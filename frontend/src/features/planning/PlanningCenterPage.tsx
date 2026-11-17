import React, { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { 
  Building2, 
  Users, 
  Cpu, 
  Layers, 
  Search, 
  Filter, 
  RotateCcw, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Plus, 
  Printer, 
  Activity,
  Package,
  CalendarCheck
} from "lucide-react";
import { useProductionOrders } from "../production-order/hooks/useProductionOrderData";
import { useLivePlanningResources } from "./hooks/useLivePlanningResources";
import { usePlanningDashboard } from "./hooks/usePlanning";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PlanningOrderCard } from "./components/PlanningOrderCard";
import { OrderAllocationDetailModal } from "./components/OrderAllocationDetailModal";
import { AllocationPrintModal } from "./components/AllocationPrintModal";
import type { ProductionOrder } from "../production-order/types/production-order.types";
import { cn } from "@/lib/utils";

export default function PlanningCenterPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { orders = [], isLoading: loadingOrders, refetch: refetchOrders } = useProductionOrders();
  const { data: resources, isLoading: loadingResources, refetch: refetchResources } = useLivePlanningResources();
  const { data: metrics, isLoading: loadingMetrics, refetch: refetchMetrics } = usePlanningDashboard();

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");

  // Selected Order for Detail Modal
  const [selectedOrder, setSelectedOrder] = useState<ProductionOrder | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Selected Order for Direct Print
  const [printOrder, setPrintOrder] = useState<ProductionOrder | null>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  // Check URL query param for orderId
  useEffect(() => {
    const urlOrderId = searchParams.get("orderId");
    if (urlOrderId && orders.length > 0) {
      const match = orders.find(o => o.id === urlOrderId || o.orderNumber === urlOrderId);
      if (match) {
        setSelectedOrder(match);
        setIsDetailModalOpen(true);
      }
    }
  }, [searchParams, orders]);

  // Overall KPIs calculated from live DB orders
  const kpis = useMemo(() => {
    let totalTargetQty = 0;
    let totalAllocatedQty = 0;
    let totalCompletedQty = 0;
    let totalPendingQty = 0;

    let notAllocatedCount = 0;
    let partiallyAllocatedCount = 0;
    let fullyAllocatedCount = 0;
    let inProgressCount = 0;
    let completedCount = 0;

    orders.forEach(o => {
      const target = o.targetQuantity || 0;
      const allocated = o.totalAllocatedQuantity ?? 0;
      const done = o.completedQuantity || 0;
      const pending = o.pendingAllocationQuantity ?? Math.max(0, target - allocated);

      totalTargetQty += target;
      totalAllocatedQty += allocated;
      totalCompletedQty += done;
      totalPendingQty += pending;

      if (done >= target && target > 0) {
        completedCount++;
      } else if (done > 0) {
        inProgressCount++;
      } else if (allocated >= target && target > 0) {
        fullyAllocatedCount++;
      } else if (allocated > 0) {
        partiallyAllocatedCount++;
      } else {
        notAllocatedCount++;
      }
    });

    const overallProgress = totalTargetQty > 0 
      ? Math.round((totalCompletedQty / totalTargetQty) * 100) 
      : 0;

    const overallAllocation = totalTargetQty > 0 
      ? Math.round((totalAllocatedQty / totalTargetQty) * 100) 
      : 0;

    return {
      totalOrders: orders.length,
      totalTargetQty,
      totalAllocatedQty,
      totalPendingQty,
      totalCompletedQty,
      overallProgress,
      overallAllocation,
      notAllocatedCount,
      partiallyAllocatedCount,
      fullyAllocatedCount,
      inProgressCount,
      completedCount
    };
  }, [orders]);

  // Filtered orders list
  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      // Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const numMatch = (o.orderNumber || "").toLowerCase().includes(q);
        const custMatch = (o.customerName || "").toLowerCase().includes(q);
        const styleMatch = (o.styleName || o.styleNumber || "").toLowerCase().includes(q);
        if (!numMatch && !custMatch && !styleMatch) return false;
      }

      // Priority filter
      if (priorityFilter !== "ALL" && (o.priority || "").toLowerCase() !== priorityFilter.toLowerCase()) {
        return false;
      }

      // Status filter
      if (statusFilter !== "ALL") {
        const rawStatus = (o.allocationStatus || o.status || "").toUpperCase();
        const target = o.targetQuantity || 0;
        const allocated = o.totalAllocatedQuantity ?? 0;
        const done = o.completedQuantity || 0;

        if (statusFilter === "NOT_ALLOCATED" && (allocated > 0 || done > 0)) return false;
        if (statusFilter === "PARTIALLY_ALLOCATED" && (allocated === 0 || allocated >= target)) return false;
        if (statusFilter === "FULLY_ALLOCATED" && (allocated < target || done >= target)) return false;
        if (statusFilter === "IN_PROGRESS" && (done === 0 || done >= target)) return false;
        if (statusFilter === "COMPLETED" && done < target) return false;
      }

      return true;
    });
  }, [orders, searchQuery, statusFilter, priorityFilter]);

  const handleRefresh = () => {
    refetchOrders();
    refetchResources();
    refetchMetrics();
  };

  const handleManageAllocations = (order: ProductionOrder) => {
    setSelectedOrder(order);
    setIsDetailModalOpen(true);
  };

  const handleDirectPrint = (order: ProductionOrder) => {
    setPrintOrder(order);
    setIsPrintModalOpen(true);
  };

  const handleOrderUpdated = () => {
    refetchOrders();
    refetchResources();
  };

  // Resource counts
  const totalWorkers = resources?.workers?.length || 0;
  const busyWorkers = resources?.workers?.filter((w: any) => w.assignments && w.assignments.length > 0).length || 0;
  const availWorkers = Math.max(0, totalWorkers - busyWorkers);

  const totalMachines = resources?.machines?.length || 0;
  const busyMachines = resources?.machines?.filter((m: any) => m.assignments && m.assignments.length > 0).length || 0;
  const availMachines = Math.max(0, totalMachines - busyMachines);

  return (
    <div className="flex flex-col h-full bg-zinc-950 text-white overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <CalendarCheck className="w-6 h-6 text-blue-400" />
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Production Planning & Allocation
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-white/60 mt-1">
            Real-time synchronization with Production Orders, multi-level hierarchy allocation, machine & operator balancing.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={handleRefresh}
            variant="outline"
            className="border-white/10 hover:border-white/20 hover:bg-white/5 text-white text-xs h-9 gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Sync Data</span>
          </Button>
        </div>
      </div>

      {/* Top KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
        {/* Total Orders Card */}
        <div className="bg-zinc-900/70 border border-white/5 rounded-2xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-white/50 uppercase tracking-wider">Production Orders</span>
            <Layers className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-black text-white font-mono">{kpis.totalOrders}</div>
          <div className="text-[10px] text-white/40 mt-1 flex items-center gap-1.5 flex-wrap">
            <span className="text-amber-400 font-semibold">{kpis.partiallyAllocatedCount + kpis.notAllocatedCount} pending</span>
            <span>•</span>
            <span className="text-emerald-400 font-semibold">{kpis.inProgressCount + kpis.completedCount} active</span>
          </div>
        </div>

        {/* Order Quantities */}
        <div className="bg-zinc-900/70 border border-white/5 rounded-2xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-white/50 uppercase tracking-wider">Order Target Qty</span>
            <Package className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-black text-white font-mono">{kpis.totalTargetQty.toLocaleString()}</div>
          <div className="text-[10px] text-white/40 mt-1">
            Allocated: <strong className="text-blue-400 font-mono">{kpis.totalAllocatedQty.toLocaleString()}</strong> ({kpis.overallAllocation}%)
          </div>
        </div>

        {/* Pending Allocation */}
        <div className="bg-zinc-900/70 border border-white/5 rounded-2xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-white/50 uppercase tracking-wider">Pending Allocation</span>
            <AlertCircle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-amber-400 font-mono">{kpis.totalPendingQty.toLocaleString()}</div>
          <div className="text-[10px] text-white/40 mt-1">
            Balance pieces needing allocation
          </div>
        </div>

        {/* Operators Availability */}
        <div className="bg-zinc-900/70 border border-white/5 rounded-2xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-white/50 uppercase tracking-wider">Staff / Operators</span>
            <Users className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-black text-white font-mono">
            {availWorkers} <span className="text-xs font-normal text-white/40">/ {totalWorkers}</span>
          </div>
          <div className="text-[10px] text-white/40 mt-1">
            <strong className="text-emerald-400">{availWorkers} available</strong> • {busyWorkers} busy
          </div>
        </div>

        {/* Machines Availability */}
        <div className="col-span-2 sm:col-span-1 bg-zinc-900/70 border border-white/5 rounded-2xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-white/50 uppercase tracking-wider">Machines</span>
            <Cpu className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-white font-mono">
            {availMachines} <span className="text-xs font-normal text-white/40">/ {totalMachines}</span>
          </div>
          <div className="text-[10px] text-white/40 mt-1">
            <strong className="text-emerald-400">{availMachines} available</strong> • {busyMachines} busy
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 bg-zinc-900/60 border border-white/5 rounded-2xl space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search box */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
            <Input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by order #, customer, or style..."
              className="pl-9 bg-zinc-950 border-white/10 text-white text-xs h-9"
            />
          </div>

          {/* Priority filter */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-white/50 whitespace-nowrap">Priority:</span>
            <Select value={priorityFilter} onValueChange={(v: string | null) => { if (v !== null) setPriorityFilter(v); }}>
              <SelectTrigger className="bg-zinc-950 border-white/10 text-white text-xs h-9 w-[130px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-zinc-900 border-white/10 text-white">
                <SelectItem value="ALL">All Priorities</SelectItem>
                <SelectItem value="urgent">Urgent</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Status Tabs */}
        <div className="overflow-x-auto pb-1">
          <Tabs value={statusFilter} onValueChange={setStatusFilter} className="w-auto">
            <TabsList className="bg-zinc-950 border border-white/10 p-0.5 h-8">
              <TabsTrigger value="ALL" className="text-xs h-7 data-[state=active]:bg-blue-600 data-[state=active]:text-white">
                All Orders ({orders.length})
              </TabsTrigger>
              <TabsTrigger value="NOT_ALLOCATED" className="text-xs h-7 data-[state=active]:bg-blue-600 data-[state=active]:text-white">
                Not Allocated ({kpis.notAllocatedCount})
              </TabsTrigger>
              <TabsTrigger value="PARTIALLY_ALLOCATED" className="text-xs h-7 data-[state=active]:bg-blue-600 data-[state=active]:text-white">
                Partially Allocated ({kpis.partiallyAllocatedCount})
              </TabsTrigger>
              <TabsTrigger value="FULLY_ALLOCATED" className="text-xs h-7 data-[state=active]:bg-blue-600 data-[state=active]:text-white">
                Fully Allocated ({kpis.fullyAllocatedCount})
              </TabsTrigger>
              <TabsTrigger value="IN_PROGRESS" className="text-xs h-7 data-[state=active]:bg-blue-600 data-[state=active]:text-white">
                In Progress ({kpis.inProgressCount})
              </TabsTrigger>
              <TabsTrigger value="COMPLETED" className="text-xs h-7 data-[state=active]:bg-blue-600 data-[state=active]:text-white">
                Completed ({kpis.completedCount})
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      {/* Production Order Cards Grid */}
      {loadingOrders ? (
        <div className="flex flex-col items-center justify-center py-24 text-white/50 gap-2">
          <div className="w-8 h-8 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
          <span className="text-sm">Loading synchronized production orders...</span>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center bg-zinc-900/30 border border-dashed border-white/10 rounded-2xl">
          <AlertCircle className="w-12 h-12 text-white/20 mb-3" />
          <h3 className="text-base font-bold text-white">No Matching Production Orders</h3>
          <p className="text-xs text-white/50 max-w-md mt-1 mb-4">
            No production orders match your active search and status filter. Try clearing filters to view all orders.
          </p>
          <Button
            onClick={() => { setSearchQuery(""); setStatusFilter("ALL"); setPriorityFilter("ALL"); }}
            variant="outline"
            className="border-white/10 text-xs h-8"
          >
            Reset Filters
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredOrders.map(order => (
            <PlanningOrderCard
              key={order.id}
              order={order}
              onManageAllocations={handleManageAllocations}
              onPrint={handleDirectPrint}
            />
          ))}
        </div>
      )}

      {/* Order Allocation Detail Modal */}
      {selectedOrder && (
        <OrderAllocationDetailModal
          isOpen={isDetailModalOpen}
          onClose={() => { setIsDetailModalOpen(false); setSelectedOrder(null); }}
          order={selectedOrder}
          onOrderUpdated={handleOrderUpdated}
        />
      )}

      {/* Direct Allocation Print Modal */}
      {printOrder && (
        <AllocationPrintModal
          isOpen={isPrintModalOpen}
          onClose={() => { setIsPrintModalOpen(false); setPrintOrder(null); }}
          order={printOrder}
          tasks={printOrder.productionTasks || []}
        />
      )}
    </div>
  );
}
