import { Search, RotateCcw, Filter, X } from "lucide-react";
import { useProductionOrderStore } from "../store/production-order.store";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useProductionOrders } from "../hooks/useProductionOrderData";

function sv(setter: (v: string) => void) {
  return (v: string | null) => setter(v ?? "");
}

export function ProductionOrderFilter() {
  const store = useProductionOrderStore();
  const { orders } = useProductionOrders();

  const CUSTOMERS = Array.from(new Set(orders.map(o => o.customerName))).filter(Boolean);
  const DEPARTMENTS = Array.from(new Set(orders.map(o => o.department))).filter(Boolean);

  const activeFiltersCount = [
    store.customerFilter !== "all",
    store.departmentFilter !== "all",
    store.statusFilter !== "all",
    store.priorityFilter !== "all",
    Boolean(store.searchQuery),
  ].filter(Boolean).length;

  return (
    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-white/10 bg-zinc-950/90 flex-shrink-0">
      {/* Search Bar */}
      <div className="relative w-full lg:w-72">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
        <Input
          placeholder="Search order #, style, customer..."
          value={store.searchQuery}
          onChange={(e) => store.setSearchQuery(e.target.value)}
          className="pl-9 pr-8 bg-zinc-900/80 border-white/10 hover:border-white/20 focus:border-blue-500/50 text-white placeholder:text-zinc-500 text-xs h-9 rounded-xl transition-all"
        />
        {store.searchQuery && (
          <button
            onClick={() => store.setSearchQuery("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Dropdown Filters & Controls */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* Customer Select */}
        <Select value={store.customerFilter} onValueChange={sv(store.setCustomerFilter)}>
          <SelectTrigger className="w-[160px] bg-zinc-900/80 border-white/10 hover:border-white/20 h-9 text-xs rounded-xl text-zinc-300">
            <span className="text-zinc-500 mr-1">Customer:</span>
            <SelectValue placeholder="All" />
          </SelectTrigger>
          <SelectContent className="bg-zinc-900 border-white/10 text-white">
            <SelectItem value="all">All Customers</SelectItem>
            {CUSTOMERS.map((c) => (
              <SelectItem key={c} value={c}>{c}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Department Select */}
        <Select value={store.departmentFilter} onValueChange={sv(store.setDepartmentFilter)}>
          <SelectTrigger className="w-[165px] bg-zinc-900/80 border-white/10 hover:border-white/20 h-9 text-xs rounded-xl text-zinc-300">
            <span className="text-zinc-500 mr-1">Dept:</span>
            <SelectValue placeholder="All" />
          </SelectTrigger>
          <SelectContent className="bg-zinc-900 border-white/10 text-white">
            <SelectItem value="all">All Departments</SelectItem>
            {DEPARTMENTS.map((d) => (
              <SelectItem key={d} value={d}>{d}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Status Select */}
        <Select value={store.statusFilter} onValueChange={sv(store.setStatusFilter)}>
          <SelectTrigger className="w-[150px] bg-zinc-900/80 border-white/10 hover:border-white/20 h-9 text-xs rounded-xl text-zinc-300">
            <span className="text-zinc-500 mr-1">Status:</span>
            <SelectValue placeholder="All" />
          </SelectTrigger>
          <SelectContent className="bg-zinc-900 border-white/10 text-white">
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="planned">Planned</SelectItem>
            <SelectItem value="ready_for_production">Ready For Prod</SelectItem>
            <SelectItem value="running">Running</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="paused">Paused</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="delayed">Delayed</SelectItem>
          </SelectContent>
        </Select>

        {/* Priority Select */}
        <Select value={store.priorityFilter} onValueChange={sv(store.setPriorityFilter)}>
          <SelectTrigger className="w-[145px] bg-zinc-900/80 border-white/10 hover:border-white/20 h-9 text-xs rounded-xl text-zinc-300">
            <span className="text-zinc-500 mr-1">Priority:</span>
            <SelectValue placeholder="All" />
          </SelectTrigger>
          <SelectContent className="bg-zinc-900 border-white/10 text-white">
            <SelectItem value="all">All Priorities</SelectItem>
            <SelectItem value="low">Low</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="urgent">Urgent</SelectItem>
          </SelectContent>
        </Select>

        {/* Reset Button */}
        {activeFiltersCount > 0 ? (
          <button
            onClick={store.resetFilters}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/25 hover:bg-amber-500/20 rounded-xl transition-all cursor-pointer whitespace-nowrap"
            title="Reset active filters"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset ({activeFiltersCount})</span>
          </button>
        ) : (
          <button
            onClick={store.resetFilters}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-zinc-500 hover:text-zinc-300 hover:bg-white/5 rounded-xl transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        )}
      </div>
    </div>
  );
}
