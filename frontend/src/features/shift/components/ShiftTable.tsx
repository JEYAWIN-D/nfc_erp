import { useState } from "react";
import { 
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  flexRender,
  createColumnHelper
} from "@tanstack/react-table";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { 
  Search, 
  MoreHorizontal, 
  Edit, 
  Trash2, 
  Eye, 
  ArrowUpDown,
  RefreshCw
} from "lucide-react";
import { useShiftStore } from "../store/shift.store";
import type { Shift } from "../types/shift.types";
import { useShifts } from "../hooks/useShifts";
import { useDeleteShift } from "../hooks/useDeleteShift";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const columnHelper = createColumnHelper<Shift>();

export function ShiftTable() {
  const { setSelectedShift, setDrawerOpen, setFormOpen } = useShiftStore();
  const [globalFilter, setGlobalFilter] = useState("");
  const queryClient = useQueryClient();

  const { data: shifts = [], isLoading, isRefetching, refetch } = useShifts();
  const deleteMutation = useDeleteShift();

  const handleDelete = (id: string | number) => {
    if (window.confirm("Are you sure you want to delete this shift?")) {
      deleteMutation.mutate(String(id));
    }
  };

  const columns = [
    columnHelper.accessor("shiftCode", {
      header: ({ column }) => (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} className="p-0 hover:bg-transparent">
          Code <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: info => <span className="font-mono font-medium text-emerald-400">{info.getValue()}</span>,
    }),
    columnHelper.accessor("shiftName", {
      header: "Shift Name",
      cell: info => <span className="font-semibold text-white">{info.getValue()}</span>,
    }),
    columnHelper.accessor(row => `${row.startTime} - ${row.endTime}`, {
      id: "schedule",
      header: "Schedule",
      cell: info => <span className="text-zinc-300 whitespace-nowrap">{info.getValue()}</span>,
    }),
    columnHelper.accessor((row: any) => row.attendanceCount ?? row._count?.attendances ?? 0, {
      id: "attendanceCount",
      header: "Attendance",
      cell: info => {
        const row: any = info.row.original;
        const total = row.assignedWorkers || row._count?.assignments || 1;
        const count = row.attendanceCount ?? row._count?.attendances ?? 0;
        const pct = Math.min(100, Math.round((count / Math.max(1, total)) * 100));
        return (
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold">{count}/{total}</span>
            <Badge variant="secondary" className="text-xs bg-white/10 text-white">{pct}%</Badge>
          </div>
        );
      },
    }),
    columnHelper.accessor((row: any) => row.productionCompleted ?? 0, {
      id: "productionCompleted",
      header: "Production",
      cell: info => {
        const row: any = info.row.original;
        const target = row.productionTarget || 600;
        const completed = row.productionCompleted ?? 0;
        const pct = Math.round((completed / target) * 100);
        return (
          <div className="flex flex-col gap-1 w-24">
            <div className="flex justify-between text-xs">
              <span className="text-emerald-400 font-semibold">{completed}</span>
              <span className="text-zinc-500">{target}</span>
            </div>
            <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
              <div 
                className={cn("h-full transition-all", pct >= 100 ? "bg-emerald-500" : pct > 50 ? "bg-amber-500" : "bg-red-500")}
                style={{ width: `${Math.min(100, pct)}%` }}
              />
            </div>
          </div>
        );
      },
    }),
    columnHelper.accessor("status", {
      header: "Status",
      cell: info => {
        const status = (info.getValue() || "ACTIVE").toUpperCase();
        return (
          <Badge variant="outline" className={cn(
            status === "ACTIVE" ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30" : 
            status === "COMPLETED" ? "bg-blue-500/10 text-blue-400 border-blue-500/30" :
            "bg-amber-500/10 text-amber-400 border-amber-500/30"
          )}>
            {status}
          </Badge>
        );
      },
    }),
    columnHelper.display({
      id: "actions",
      cell: (props) => {
        const shift = props.row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center justify-center h-8 w-8 rounded-md hover:bg-muted text-muted-foreground transition-colors outline-none focus-visible:ring-1 focus-visible:ring-ring">
              <MoreHorizontal className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-zinc-900 border-zinc-800 text-white">
              <DropdownMenuItem onClick={() => { setSelectedShift(shift); setDrawerOpen(true); }} className="hover:bg-zinc-800 cursor-pointer">
                <Eye className="mr-2 h-4 w-4" /> View Details
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => { setSelectedShift(shift); setFormOpen(true); }} className="hover:bg-zinc-800 cursor-pointer">
                <Edit className="mr-2 h-4 w-4" /> Edit
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleDelete(shift.id!)} className="text-red-500 hover:bg-red-500/10 hover:text-red-500 cursor-pointer">
                <Trash2 className="mr-2 h-4 w-4" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    })
  ];

  const table = useReactTable({
    data: shifts,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    state: {
      globalFilter,
    },
    onGlobalFilterChange: setGlobalFilter,
  });

  return (
    <div className="bg-card border border-border rounded-xl flex flex-col overflow-hidden shadow-sm">
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="relative w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search shifts..."
            value={globalFilter ?? ""}
            onChange={e => setGlobalFilter(e.target.value)}
            className="pl-9 bg-background border-border text-sm"
          />
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          className="border-zinc-800 hover:bg-zinc-800"
          onClick={() => refetch()}
          disabled={isRefetching}
        >
          <RefreshCw className={cn("w-4 h-4 mr-2", isRefetching && "animate-spin")} />
          Refresh
        </Button>
      </div>
      
      <div className="overflow-x-auto relative">
        {isLoading && (
          <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-10">
            <RefreshCw className="w-6 h-6 text-emerald-500 animate-spin" />
          </div>
        )}
        <Table>
          <TableHeader className="bg-muted/50">
            {table.getHeaderGroups().map(headerGroup => (
              <TableRow key={headerGroup.id} className="border-border hover:bg-transparent">
                {headerGroup.headers.map(header => (
                  <TableHead key={header.id} className="text-muted-foreground">
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map(row => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                  className="border-border hover:bg-muted/50 cursor-pointer"
                  onClick={() => {
                    setSelectedShift(row.original);
                    setDrawerOpen(true);
                  }}
                >
                  {row.getVisibleCells().map(cell => (
                    <TableCell key={cell.id} onClick={(e) => {
                      if (cell.column.id === 'actions') {
                        e.stopPropagation();
                      }
                    }}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                  No shifts found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
