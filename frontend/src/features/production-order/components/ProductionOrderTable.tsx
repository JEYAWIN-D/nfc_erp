import { useState, useMemo } from "react";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useNavigate } from "react-router-dom";
import { 
  ChevronLeft, 
  ChevronRight, 
  ChevronUp, 
  ChevronDown, 
  MoreHorizontal, 
  Eye, 
  FileEdit, 
  Trash2, 
  RefreshCw, 
  Play, 
  Wand2, 
  Activity,
  Calendar,
  Layers,
  ArrowUpRight
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useProductionOrderStore } from "../store/production-order.store";
import { useProductionOrders } from "../hooks/useProductionOrderData";
import { useUpdateProductionOrderStatus, useDeleteProductionOrder } from "../hooks/useProductionOrdersHooks";
import type { ProductionOrder } from "../types/production-order.types";
import { OrderStatusBadge, OrderPriorityBadge, ProgressBar } from "./ProductionOrderUIHelpers";

const columnHelper = createColumnHelper<ProductionOrder>();

export function ProductionOrderTable() {
  const navigate = useNavigate();
  const { orders, isLoading, isRefetching, refetch } = useProductionOrders();
  const updateStatusMutation = useUpdateProductionOrderStatus();
  const deleteOrderMutation = useDeleteProductionOrder();
  const store = useProductionOrderStore();
  const [sorting, setSorting] = useState<{ id: string; desc: boolean }[]>([]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (store.customerFilter !== "all" && o.customerName !== store.customerFilter) return false;
      if (store.departmentFilter !== "all" && o.department !== store.departmentFilter) return false;
      if (store.statusFilter !== "all" && o.status !== store.statusFilter) return false;
      if (store.priorityFilter !== "all" && o.priority !== store.priorityFilter) return false;
      
      if (store.searchQuery) {
        const q = store.searchQuery.toLowerCase();
        return (
          o.orderNumber.toLowerCase().includes(q) || 
          o.styleNumber.toLowerCase().includes(q) ||
          (o.customerName && o.customerName.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [orders, store.searchQuery, store.customerFilter, store.departmentFilter, store.statusFilter, store.priorityFilter]);

  const columns = useMemo(() => [
    columnHelper.accessor("orderNumber", {
      header: "Order #",
      cell: (info) => (
        <div 
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/production-orders/${info.row.original.id}/traceability`);
          }}
          className="group flex items-center gap-1.5 cursor-pointer"
          title="Click to view full Order Traceability & History"
        >
          <span className="font-mono text-sm font-bold text-white group-hover:text-blue-400 group-hover:underline transition-colors">
            {info.getValue()}
          </span>
          <ArrowUpRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-blue-400 transition-colors opacity-0 group-hover:opacity-100" />
        </div>
      ),
    }),
    columnHelper.accessor("customerName", {
      header: "Customer / Style",
      cell: (info) => (
        <div className="flex flex-col">
          <span className="text-sm font-semibold text-zinc-100">{info.getValue()}</span>
          {info.row.original.styleNumber && (
            <span className="text-[11px] font-mono text-zinc-400 mt-0.5">
              {info.row.original.styleNumber}
            </span>
          )}
        </div>
      )
    }),
    columnHelper.accessor("department", {
      header: "Department",
      cell: (info) => (
        <span className="inline-block px-2.5 py-1 rounded-lg bg-zinc-800/80 border border-white/10 text-xs font-medium text-zinc-300">
          {info.getValue() || "Sewing"}
        </span>
      ),
    }),
    columnHelper.display({
      id: "progress",
      header: "Progress & Target",
      cell: (info) => {
        const o = info.row.original;
        return (
          <div className="w-36 sm:w-44">
            <ProgressBar target={o.targetQuantity} completed={o.completedQuantity} defective={o.defectiveQuantity} />
          </div>
        );
      }
    }),
    columnHelper.accessor("dueDate", {
      header: "Due Date",
      cell: (info) => {
        const dateVal = new Date(info.getValue());
        const isPast = dateVal < new Date();
        return (
          <div className="flex items-center gap-1.5 text-xs font-mono text-zinc-300">
            <Calendar className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            <span className={cn(isPast && info.row.original.status !== 'completed' ? "text-amber-400 font-semibold" : "")}>
              {dateVal.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
          </div>
        );
      },
    }),
    columnHelper.accessor("priority", {
      header: "Priority",
      cell: (info) => <OrderPriorityBadge priority={info.getValue()} />,
    }),
    columnHelper.accessor("status", {
      header: "Status",
      cell: (info) => <OrderStatusBadge status={info.getValue()} />,
    }),
    columnHelper.display({
      id: "actions",
      header: "",
      cell: (info) => {
        const order = info.row.original;
        return (
          <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
            {/* Primary Action: Traceability */}
            <button
              onClick={() => navigate(`/production-orders/${order.id}/traceability`)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 hover:bg-emerald-500/20 hover:border-emerald-500/40 rounded-xl transition-all cursor-pointer shadow-xs whitespace-nowrap"
              title="View Complete Order History & NFC Traceability"
            >
              <Activity className="w-3.5 h-3.5 text-emerald-400" />
              <span>Traceability</span>
            </button>

            {/* Secondary Action: Plan Order */}
            <button
              onClick={() => {
                localStorage.setItem('planning_selected_order', JSON.stringify(String(order.id)));
                navigate(`/planning/center?orderId=${order.id}`);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-blue-500/10 text-blue-400 border border-blue-500/25 hover:bg-blue-500/20 hover:border-blue-500/40 rounded-xl transition-all cursor-pointer shadow-xs whitespace-nowrap"
              title="Open Production Planning for this order"
            >
              <Wand2 className="w-3.5 h-3.5 text-blue-400" />
              <span>
                {order.status === 'running' || order.status === 'in_progress' || order.status === 'ready_for_production'
                  ? 'Edit Plan'
                  : 'Plan Order'}
              </span>
            </button>

            {/* More Actions Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger
                className="p-2 hover:bg-white/10 rounded-xl transition-colors text-zinc-400 hover:text-white outline-none flex items-center justify-center cursor-pointer border border-transparent hover:border-white/10"
              >
                <MoreHorizontal className="w-4 h-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 bg-zinc-900 border-white/10 text-white rounded-xl shadow-xl">
                <DropdownMenuItem 
                  onClick={() => navigate(`/production-orders/${order.id}/traceability`)}
                  className="hover:bg-emerald-500/20 focus:bg-emerald-500/20 text-emerald-400 font-semibold cursor-pointer rounded-lg"
                >
                  <Activity className="w-4 h-4 mr-2" /> Traceability & History
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => store.setSelectedOrder(order.id)}
                  className="hover:bg-white/10 focus:bg-white/10 cursor-pointer rounded-lg"
                >
                  <Eye className="w-4 h-4 mr-2 text-zinc-400" /> View Details
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    localStorage.setItem('planning_selected_order', JSON.stringify(String(order.id)));
                    navigate(`/planning/center?orderId=${order.id}`);
                  }}
                  className="hover:bg-blue-500/20 focus:bg-blue-500/20 text-blue-400 font-semibold cursor-pointer rounded-lg"
                >
                  <Wand2 className="w-4 h-4 mr-2" /> Production Planning
                </DropdownMenuItem>
                {(order.status === 'ready_for_production' || order.status === 'planned' || order.status === 'running') && (
                  <DropdownMenuItem 
                    onClick={() => navigate(`/iot-demo?orderId=${order.id}`)}
                    className="hover:bg-emerald-500/20 focus:bg-emerald-500/20 text-emerald-400 font-semibold cursor-pointer rounded-lg"
                  >
                    <Play className="w-4 h-4 mr-2" /> Start Production
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem 
                  className="hover:bg-white/10 focus:bg-white/10 cursor-pointer rounded-lg" 
                  onClick={() => store.setEditModalOpen(true, order.id)}
                >
                  <FileEdit className="w-4 h-4 mr-2 text-zinc-400" /> Edit Order
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-white/10" />
                <DropdownMenuItem 
                  className="hover:bg-amber-500/20 focus:bg-amber-500/20 text-amber-400 cursor-pointer rounded-lg" 
                  onClick={() => { 
                    setTimeout(() => {
                      if(confirm(`Close Order ${order.orderNumber}?`)) {
                        updateStatusMutation.mutate({ id: order.id, status: "CLOSED" });
                      }
                    }, 100);
                  }}
                >
                  <RefreshCw className="w-4 h-4 mr-2" /> Close Order
                </DropdownMenuItem>
                <DropdownMenuItem 
                  className="hover:bg-rose-500/20 focus:bg-rose-500/20 text-rose-400 cursor-pointer rounded-lg" 
                  onClick={() => { 
                    setTimeout(() => {
                      if(confirm(`Are you sure you want to DELETE Order ${order.orderNumber}?\n\nThis will release all assigned workers and machines so they become available again, and archive order history.`)) {
                        deleteOrderMutation.mutate(order.id);
                      }
                    }, 100);
                  }}
                >
                  <Trash2 className="w-4 h-4 mr-2" /> Delete Order (Release Resources)
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      },
    }),
  ], [store, updateStatusMutation, deleteOrderMutation, navigate]);

  const table = useReactTable({
    data: filteredOrders,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 15 } },
  });

  return (
    <div className="flex-1 overflow-hidden flex flex-col bg-zinc-950 relative">
      {/* Table Top Bar */}
      <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-white/10 bg-zinc-950/80 backdrop-blur-sm">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-bold text-white tracking-wide uppercase">Orders</h2>
          <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-zinc-400">
            {filteredOrders.length} {filteredOrders.length === 1 ? "order" : "orders"}
          </span>
        </div>
        
        <button
          onClick={() => refetch()}
          disabled={isRefetching}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-zinc-900/80 hover:bg-zinc-800 text-zinc-300 hover:text-white rounded-xl border border-white/10 transition-colors disabled:opacity-50 cursor-pointer shadow-xs"
        >
          <RefreshCw className={cn("w-3.5 h-3.5 text-zinc-400", isRefetching && "animate-spin text-emerald-400")} />
          <span>{isRefetching ? "Refreshing..." : "Refresh"}</span>
        </button>
      </div>

      {isLoading && (
        <div className="absolute inset-0 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center z-20">
          <RefreshCw className="w-6 h-6 text-emerald-400 animate-spin" />
        </div>
      )}

      {/* Main Table */}
      <div className="flex-1 overflow-auto custom-scrollbar">
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 z-10 bg-zinc-900/95 backdrop-blur-md border-b border-white/10 shadow-sm">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className="px-4 py-3 text-[11px] font-bold text-zinc-400 uppercase tracking-wider whitespace-nowrap cursor-pointer hover:text-white transition-colors"
                    onClick={header.column.getToggleSortingHandler()}
                  >
                    <div className="flex items-center gap-1.5">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {{
                        asc: <ChevronUp className="w-3.5 h-3.5 text-blue-400" />,
                        desc: <ChevronDown className="w-3.5 h-3.5 text-blue-400" />,
                      }[header.column.getIsSorted() as string] ?? null}
                    </div>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={(e) => {
                    const target = e.target as HTMLElement;
                    if (target.closest('button') || target.closest('[role="menuitem"]')) return;
                    store.setSelectedOrder(row.original.id);
                  }}
                  className="group hover:bg-white/[0.03] transition-colors cursor-pointer"
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3.5 whitespace-nowrap text-sm">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} className="px-4 py-16 text-center text-zinc-500">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Layers className="w-8 h-8 text-zinc-600" />
                    <p className="text-sm font-medium text-zinc-400">No production orders found matching your criteria.</p>
                    <p className="text-xs text-zinc-600">Try adjusting your filters or create a new order.</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-t border-white/10 bg-zinc-950/90 flex-shrink-0">
        <div className="text-xs text-zinc-400 font-mono">
          Showing <span className="text-white font-semibold">{table.getRowModel().rows.length}</span> of{" "}
          <span className="text-white font-semibold">{table.getFilteredRowModel().rows.length}</span> orders
        </div>
        <div className="flex items-center gap-1.5">
          <button
            className="p-1.5 rounded-lg border border-white/10 bg-zinc-900/60 hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed text-zinc-300 hover:text-white transition-colors cursor-pointer"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            title="Previous Page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono font-medium text-zinc-400 px-2">
            Page {table.getState().pagination.pageIndex + 1} of {Math.max(table.getPageCount(), 1)}
          </span>
          <button
            className="p-1.5 rounded-lg border border-white/10 bg-zinc-900/60 hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed text-zinc-300 hover:text-white transition-colors cursor-pointer"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            title="Next Page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
