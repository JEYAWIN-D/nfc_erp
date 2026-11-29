import { useMemo } from 'react';
import { createColumnHelper } from '@tanstack/react-table';
import { MoreHorizontal, User, Loader2 } from 'lucide-react';

import { useWorkerStore } from '../store/worker.store';
import { useWorkers } from '../hooks/useWorkers';
import type { WorkerData } from '../types/worker.types';

import { Badge } from '@/components/ui/badge';
import { DataTable } from '@/shared/components/ui/DataTable';

const columnHelper = createColumnHelper<WorkerData>();

export function WorkersTable() {
  const { data: workers = [], isLoading, error } = useWorkers();
  const store = useWorkerStore();

  // Apply filters
  const filteredWorkers = useMemo(() => workers.filter((w) => {
    if (store.departmentFilter !== 'all' && w.department !== store.departmentFilter) return false;
    if (store.gradeFilter !== 'all' && w.grade !== store.gradeFilter) return false;
    if (store.statusFilter !== 'all' && w.status !== store.statusFilter) return false;
    if (store.designationFilter && store.designationFilter !== 'all') {
      const wDes = (w.designation || 'Operator').toLowerCase();
      const filterVal = store.designationFilter.toLowerCase();
      if (!wDes.includes(filterVal)) return false;
    }
    if (store.searchQuery) {
      const q = store.searchQuery.toLowerCase();
      if (!w.firstName.toLowerCase().includes(q) && 
          !w.lastName.toLowerCase().includes(q) &&
          !w.employeeCode.toLowerCase().includes(q) &&
          !(w.designation || '').toLowerCase().includes(q)) {
        return false;
      }
    }
    return true;
  }), [
    workers,
    store.departmentFilter,
    store.gradeFilter,
    store.statusFilter,
    store.designationFilter,
    store.searchQuery
  ]);

  const columns = [
    columnHelper.accessor('firstName', {
      header: 'Operator',
      cell: (info) => {
        const worker = info.row.original;
        const initials = `${worker.firstName?.[0] || 'O'}${worker.lastName?.[0] || 'P'}`;
        // Extract raw number without "Operator " prefix
        const operatorNumber = (worker.nfcCardId || worker.employeeCode || '')
          .replace(/^Operator\s*/i, '')
          .replace(/^OP-/i, '');

        return (
          <div className="flex items-center gap-3 py-1">
            <div className="w-9 h-9 rounded-full bg-blue-500/15 border border-blue-500/30 flex items-center justify-center font-bold text-blue-400 text-xs shrink-0">
              {initials}
            </div>
            <div className="flex flex-col min-w-0">
              {/* Only the number (no "Operator" beside it) */}
              <span className="font-mono font-bold text-sm text-foreground tracking-tight">
                {operatorNumber || worker.employeeCode}
              </span>
              {/* Employee code */}
              <span className="font-mono text-[11px] text-muted-foreground">
                {worker.employeeCode}
              </span>
              {/* Personal name under code */}
              <span className="font-semibold text-xs text-emerald-400 dark:text-emerald-300 truncate">
                {worker.firstName} {worker.lastName}
              </span>
            </div>
          </div>
        );
      }
    }),
    columnHelper.accessor('designation', {
      header: 'Role / Designation',
      cell: (info) => {
        const val = info.getValue() || 'Operator';
        const lower = val.toLowerCase();
        let badgeClass = 'bg-muted text-muted-foreground border-border';
        if (lower.includes('qc') || lower.includes('quality')) {
          badgeClass = 'bg-purple-500/10 text-purple-400 border-purple-500/30';
        } else if (lower.includes('supervisor')) {
          badgeClass = 'bg-amber-500/10 text-amber-400 border-amber-500/30';
        } else if (lower.includes('leader')) {
          badgeClass = 'bg-blue-500/10 text-blue-400 border-blue-500/30';
        } else if (lower.includes('tech') || lower.includes('mechanic')) {
          badgeClass = 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30';
        } else if (lower.includes('cutter')) {
          badgeClass = 'bg-rose-500/10 text-rose-400 border-rose-500/30';
        }
        return (
          <Badge variant="outline" className={`text-xs font-medium ${badgeClass}`}>
            {val}
          </Badge>
        );
      }
    }),
    columnHelper.accessor('department', {
      header: 'Department',
      cell: (info) => <span className="text-foreground/90 font-medium text-xs">{info.getValue()}</span>
    }),
    columnHelper.accessor('grade', {
      header: 'Grade',
      cell: (info) => <Badge className="bg-muted text-foreground hover:bg-muted/80 border border-border text-xs font-mono">{info.getValue()}</Badge>
    }),
    columnHelper.accessor('shift', {
      header: 'Shift',
      cell: (info) => {
        const val = info.getValue();
        // Replace legacy shift name with General or Custom shift if present
        let displayShift = val;
        if (!val || val === 'Morning' || val === 'Morning Shift A' || val === 'Evening' || val === 'Evening Shift B' || val === 'Night' || val === 'Night Shift C' || val === 'General 24H Production Shift') {
          displayShift = 'General Shift';
        }
        return <span className="text-muted-foreground text-xs font-medium">{displayShift}</span>;
      }
    }),
    columnHelper.display({
      id: 'assignment',
      header: 'Assignment',
      cell: ({ row }) => {
        const assignment = row.original.currentAssignment;
        if (!assignment) return <span className="text-muted-foreground/50 italic text-xs">Unassigned</span>;
        return (
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span className="text-emerald-400 font-mono text-xs font-semibold">{assignment.machineId}</span>
          </div>
        );
      }
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: (info) => {
        const val = info.getValue();
        if (val === 'active') return <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-none text-xs">Active</Badge>;
        if (val === 'inactive') return <Badge className="bg-muted text-muted-foreground border border-border shadow-none text-xs">Inactive</Badge>;
        return <Badge className="bg-amber-500/10 text-amber-400 border border-amber-500/20 shadow-none text-xs">On Leave</Badge>;
      }
    }),
    columnHelper.display({
      id: 'actions',
      cell: () => (
        <button className="p-2 hover:bg-muted rounded-md transition-colors text-muted-foreground hover:text-foreground">
          <MoreHorizontal className="w-4 h-4" />
        </button>
      )
    })
  ];

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-card p-6 min-h-[400px]">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin mb-4" />
        <p className="text-muted-foreground">Loading operators...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-card p-6 min-h-[400px]">
        <p className="text-rose-400">Failed to load operators</p>
      </div>
    );
  }

  return (
    <DataTable 
      columns={columns as any}
      data={filteredWorkers}
      onRowClick={(row) => store.setSelectedWorker(row.id)}
      emptyIcon={<User className="w-8 h-8 opacity-40 mb-2" />}
      emptyMessage="No operators found."
    />
  );
}
