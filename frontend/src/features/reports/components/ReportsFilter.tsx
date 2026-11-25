import { RotateCcw, Calendar, Users, Settings, LayoutGrid, Clock, Package, Search, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useReportsStore } from "../store/reports.store";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useProductionOrders } from "../../production-order/hooks/useProductionOrderData";

function sv(setter: (v: string) => void) {
  return (v: string | null) => setter(v ?? "");
}

export function ReportsFilter() {
  const store = useReportsStore();
  const { orders = [] } = useProductionOrders();

  return (
    <div className="flex items-center gap-2.5 px-4 sm:px-6 py-2.5 border-b border-slate-800 bg-slate-900/60 flex-wrap text-xs">
      
      {/* Search Input */}
      <div className="relative flex items-center min-w-[200px] flex-1 sm:flex-initial">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
        <input
          type="text"
          value={store.searchQuery}
          onChange={(e) => store.setSearchQuery(e.target.value)}
          placeholder="Search by PO#, style, buyer..."
          className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
        />
      </div>

      {/* Project / Order Filter */}
      <div className="flex items-center gap-1.5 border-r border-slate-800 pr-2.5">
        <Package className="w-3.5 h-3.5 text-blue-400 shrink-0" />
        <Select value={store.projectFilter} onValueChange={sv(store.setProjectFilter)}>
          <SelectTrigger className="w-[170px] bg-slate-950 border-slate-800 h-8 text-xs text-slate-200">
            <span className="text-slate-500 mr-1">Project:</span>
            <SelectValue placeholder="All Projects" />
          </SelectTrigger>
          <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
            <SelectItem value="all">All Projects</SelectItem>
            {orders.map((order: any) => (
              <SelectItem key={order.id} value={String(order.id)}>
                {order.orderNumber} ({order.buyerName || order.customerName || 'PO'})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Status Filter */}
      <div className="flex items-center gap-1.5 border-r border-slate-800 pr-2.5">
        <Select value={store.statusFilter} onValueChange={sv(store.setStatusFilter)}>
          <SelectTrigger className="w-[125px] bg-slate-950 border-slate-800 h-8 text-xs text-slate-200">
            <span className="text-slate-500 mr-1">Status:</span>
            <SelectValue placeholder="All" />
          </SelectTrigger>
          <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="RUNNING">Running</SelectItem>
            <SelectItem value="PLANNED">Planned</SelectItem>
            <SelectItem value="COMPLETED">Completed</SelectItem>
            <SelectItem value="DRAFT">Draft</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Date Filter */}
      <div className="flex items-center gap-1.5 border-r border-slate-800 pr-2.5">
        <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <Select value={store.dateFilter} onValueChange={sv(store.setDateFilter)}>
          <SelectTrigger className="w-[125px] bg-slate-950 border-slate-800 h-8 text-xs text-slate-200">
            <span className="text-slate-500 mr-1">Date:</span>
            <SelectValue placeholder="Range" />
          </SelectTrigger>
          <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
            <SelectItem value="all">All Time</SelectItem>
            <SelectItem value="today">Today</SelectItem>
            <SelectItem value="yesterday">Yesterday</SelectItem>
            <SelectItem value="this_week">This Week</SelectItem>
            <SelectItem value="this_month">This Month</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Sort By Filter */}
      <div className="flex items-center gap-1.5 border-r border-slate-800 pr-2.5">
        <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <Select value={store.sortBy} onValueChange={sv(store.setSortBy)}>
          <SelectTrigger className="w-[145px] bg-slate-950 border-slate-800 h-8 text-xs text-slate-200">
            <span className="text-slate-500 mr-1">Sort:</span>
            <SelectValue placeholder="Sort By" />
          </SelectTrigger>
          <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
            <SelectItem value="orderNumber">Order Number</SelectItem>
            <SelectItem value="buyerName">Buyer / Customer</SelectItem>
            <SelectItem value="plannedQuantity">Target Quantity</SelectItem>
            <SelectItem value="completedQuantity">Completed Output</SelectItem>
            <SelectItem value="completionRate">Completion %</SelectItem>
            <SelectItem value="defectRate">Defect Rate %</SelectItem>
            <SelectItem value="status">Status</SelectItem>
          </SelectContent>
        </Select>
        
        {/* Toggle Asc/Desc */}
        <button
          type="button"
          onClick={store.toggleSortOrder}
          className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
          title={store.sortOrder === 'asc' ? 'Ascending Order (Click for Descending)' : 'Descending Order (Click for Ascending)'}
        >
          {store.sortOrder === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-blue-400" /> : <ArrowDown className="w-3.5 h-3.5 text-blue-400" />}
        </button>
      </div>

      {/* Reset Filter Button */}
      <button 
        onClick={store.resetFilters}
        className="flex items-center gap-1.5 text-slate-400 hover:text-white text-xs px-2.5 py-1.5 rounded-lg hover:bg-slate-800 transition-colors ml-auto cursor-pointer"
        title="Reset all filters and sorting"
      >
        <RotateCcw className="w-3 h-3" /> Reset
      </button>

    </div>
  );
}
