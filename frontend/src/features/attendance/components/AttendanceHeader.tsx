import { Download, Upload, FileText, UserPlus, Radio } from "lucide-react";
import { useAttendanceStore } from "../store/attendance.store";
import { cn } from "@/lib/utils";

export function AttendanceHeader() {
  const store = useAttendanceStore();

  return (
    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 px-6 py-4 bg-zinc-950 border-b border-white/10 flex-shrink-0">
      <div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 uppercase tracking-wider">
            Workforce Presence
          </span>
          <h1 className="text-xl font-extrabold text-white tracking-tight">
            Attendance Tracking Console
          </h1>
        </div>
        <p className="text-xs text-white/40 mt-0.5 font-sans">
          Live NFC badge telemetry, shift rosters, overtime metrics &amp; manual attendance overrides
        </p>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <button
          onClick={store.toggleLivePanel}
          className={cn(
            "flex items-center gap-2 px-3 py-1.5 text-xs font-bold font-mono rounded-xl border transition-all cursor-pointer",
            store.isLivePanelOpen
              ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30 shadow-sm"
              : "bg-zinc-900 border-white/10 text-white/60 hover:text-white hover:bg-zinc-800"
          )}
        >
          <Radio className={cn("w-3.5 h-3.5", store.isLivePanelOpen && "animate-pulse text-emerald-400")} />
          <span>Live Taps Feed</span>
        </button>

        <div className="w-px h-5 bg-white/10 mx-1 hidden sm:block" />

        <button className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white/70 hover:text-white text-xs font-semibold rounded-xl border border-white/10 transition-colors cursor-pointer">
          <FileText className="w-3.5 h-3.5 text-white/40" />
          <span>Report</span>
        </button>
        <button className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white/70 hover:text-white text-xs font-semibold rounded-xl border border-white/10 transition-colors cursor-pointer">
          <Download className="w-3.5 h-3.5 text-white/40" />
          <span>Export</span>
        </button>
        <button
          onClick={() => store.setManualModalOpen(true)}
          className="flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold font-mono rounded-xl shadow-lg shadow-blue-950/30 transition-all cursor-pointer active:scale-95"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Manual Entry</span>
        </button>
      </div>
    </div>
  );
}
