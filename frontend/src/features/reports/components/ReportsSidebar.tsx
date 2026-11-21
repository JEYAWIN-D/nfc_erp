import { cn } from "@/lib/utils";
import { useReportsStore, type ReportCategory } from "../store/reports.store";
import { 
  BarChart3, 
  Users, 
  Settings, 
  UserCheck, 
  ShieldCheck, 
  Package, 
  AlertTriangle, 
  Clock 
} from "lucide-react";

const CATEGORIES: { id: ReportCategory; label: string; icon: any }[] = [
  { id: "Project-Wise (Orders)", label: "Project-Wise (Orders)", icon: Package },
  { id: "Factory Overview", label: "Factory Overview", icon: BarChart3 },
  { id: "Production", label: "Production Report", icon: BarChart3 },
  { id: "Worker Performance", label: "Worker Performance", icon: Users },
  { id: "Machine Utilization", label: "Machine Utilization", icon: Settings },
  { id: "Attendance", label: "Attendance Report", icon: UserCheck },
  { id: "QC", label: "QC Report", icon: ShieldCheck },
  { id: "Bundle", label: "Bundle Report", icon: Package },
  { id: "Downtime", label: "Downtime Report", icon: AlertTriangle },
  { id: "Shift", label: "Shift Report", icon: Clock },
];

export function ReportsSidebar() {
  const store = useReportsStore();

  return (
    <div className="w-64 bg-slate-950 border-r border-slate-800 flex-shrink-0 overflow-y-auto custom-scrollbar">
      <div className="p-3 sm:p-4 space-y-1">
        <h3 className="px-2 text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Report Categories</h3>
        
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const isActive = store.activeCategory === cat.id;
          
          return (
            <button
              key={cat.id}
              onClick={() => store.setActiveCategory(cat.id)}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer",
                isActive 
                  ? "bg-blue-600/15 text-blue-400 border border-blue-500/30 shadow-sm" 
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-transparent"
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
