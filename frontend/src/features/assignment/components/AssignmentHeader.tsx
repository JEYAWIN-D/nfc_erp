import { Plus, Download, Upload, History, Copy, ClipboardList } from "lucide-react";
import { useAssignmentStore } from "../store/assignment.store";

export function AssignmentHeader() {
  const store = useAssignmentStore();

  return (
    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 px-6 py-4 bg-zinc-950 border-b border-white/10 flex-shrink-0">
      <div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 uppercase tracking-wider">
            Resource Scheduling
          </span>
          <h1 className="text-xl font-extrabold text-white tracking-tight">
            Worker Machine Assignments
          </h1>
        </div>
        <p className="text-xs text-white/40 mt-0.5 font-sans">
          Manage operator allocations across production lines, operation routing, and shift workstations
        </p>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <button className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white/70 hover:text-white text-xs font-semibold rounded-xl border border-white/10 transition-colors cursor-pointer">
          <History className="w-3.5 h-3.5 text-white/40" />
          <span>History</span>
        </button>
        <button className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white/70 hover:text-white text-xs font-semibold rounded-xl border border-white/10 transition-colors cursor-pointer">
          <Download className="w-3.5 h-3.5 text-white/40" />
          <span>Export</span>
        </button>
        <button 
          onClick={() => store.setAddDialogOpen(true)}
          className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold font-mono rounded-xl shadow-lg shadow-emerald-950/30 transition-all cursor-pointer active:scale-95"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Assignment</span>
        </button>
      </div>
    </div>
  );
}
