import { Search, RotateCcw } from 'lucide-react';
import { useWorkerStore } from '../store/worker.store';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export function WorkersFilter() {
  const store = useWorkerStore();

  return (
    <div className="flex flex-col md:flex-row items-start md:items-center gap-4 px-4 sm:px-6 py-4 border-b border-white/[0.05] bg-zinc-950 flex-shrink-0">
      
      {/* Search */}
      <div className="relative w-full md:w-80">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
        <Input
          placeholder="Search worker by name or code..."
          value={store.searchQuery}
          onChange={(e) => store.setSearchQuery(e.target.value)}
          className="pl-9 bg-zinc-900/50 border-white/10 text-white placeholder:text-white/30 h-10 w-full"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full md:w-auto">
        
        {/* Role / Designation Filter */}
        <Select value={store.designationFilter} onValueChange={(v) => store.setDesignationFilter(v || 'all')}>
          <SelectTrigger className="w-[160px] bg-zinc-900/50 border-white/10 h-10 text-sm">
            <span className="text-white/40 mr-1">Role:</span>
            <SelectValue placeholder="All" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            <SelectItem value="Operator">Operator</SelectItem>
            <SelectItem value="QC">QC Inspector</SelectItem>
            <SelectItem value="Supervisor">Supervisor</SelectItem>
            <SelectItem value="Leader">Line Leader</SelectItem>
            <SelectItem value="Technician">Technician</SelectItem>
            <SelectItem value="Cutter">Cutter</SelectItem>
            <SelectItem value="Helper">Helper</SelectItem>
          </SelectContent>
        </Select>

        <Select value={store.departmentFilter} onValueChange={(v) => store.setDepartmentFilter(v || 'all')}>
          <SelectTrigger className="w-[170px] bg-zinc-900/50 border-white/10 h-10 text-sm">
            <span className="text-white/40 mr-1">Department:</span>
            <SelectValue placeholder="All" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Depts</SelectItem>
            <SelectItem value="Quality Control">Quality Control</SelectItem>
            <SelectItem value="Sewing">Sewing</SelectItem>
            <SelectItem value="Stitching">Stitching</SelectItem>
            <SelectItem value="Cutting">Cutting</SelectItem>
            <SelectItem value="Finishing">Finishing</SelectItem>
            <SelectItem value="Packing">Packing</SelectItem>
            <SelectItem value="Maintenance">Maintenance</SelectItem>
          </SelectContent>
        </Select>

        <Select value={store.gradeFilter} onValueChange={(v) => store.setGradeFilter(v || 'all')}>
          <SelectTrigger className="w-[140px] bg-zinc-900/50 border-white/10 h-10 text-sm">
            <span className="text-white/40 mr-1">Grade:</span>
            <SelectValue placeholder="All" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="A">Grade A</SelectItem>
            <SelectItem value="B">Grade B</SelectItem>
            <SelectItem value="C">Grade C</SelectItem>
            <SelectItem value="D">Grade D</SelectItem>
          </SelectContent>
        </Select>

        <Select value={store.statusFilter} onValueChange={(v) => store.setStatusFilter(v || 'all')}>
          <SelectTrigger className="w-[150px] bg-zinc-900/50 border-white/10 h-10 text-sm">
            <span className="text-white/40 mr-1">Status:</span>
            <SelectValue placeholder="All" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="on_leave">On Leave</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>

        <button
          onClick={store.resetFilters}
          className="flex items-center gap-2 px-3 py-2 text-sm text-white/50 hover:text-white transition-colors h-10 rounded-md hover:bg-white/5 whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4" />
          Reset Filters
        </button>
      </div>
    </div>
  );
}
