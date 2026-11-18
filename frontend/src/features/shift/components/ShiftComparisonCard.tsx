import { Clock, TrendingUp, Users, Cpu, AlertTriangle, CheckCircle2 } from "lucide-react";

interface ShiftComparisonCardProps {
  shifts: Array<{
    shiftId: number;
    shiftName: string;
    shiftCode: string;
    startTime: string;
    endTime: string;
    isOvernight?: boolean;
    output: number;
    target: number;
    efficiency: number;
    workersPresent: number;
    machinesActive: number;
    downtimeMinutes: number;
    defectCount: number;
  }>;
}

export function ShiftComparisonCard({ shifts }: ShiftComparisonCardProps) {
  if (shifts.length === 0) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-emerald-400" />
          Shift-Wise Production & Performance Comparison
        </h3>
        <span className="text-xs text-white/50">Comparative analysis of active shifts</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {shifts.map((s) => {
          let effColor = "text-emerald-400";
          let barBg = "bg-emerald-500";
          if (s.efficiency < 75) {
            effColor = "text-rose-400";
            barBg = "bg-rose-500";
          } else if (s.efficiency < 90) {
            effColor = "text-amber-400";
            barBg = "bg-amber-500";
          }

          return (
            <div
              key={s.shiftId}
              className="p-4 rounded-2xl bg-zinc-900 border border-white/10 hover:border-white/20 transition-all shadow-lg flex flex-col justify-between space-y-4"
            >
              {/* Header */}
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-sm font-extrabold text-white flex items-center gap-2">
                    {s.shiftName}
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-white/70 font-mono">
                      {s.shiftCode}
                    </span>
                  </div>
                  <div className="text-xs text-white/50 flex items-center gap-1.5 mt-0.5">
                    <Clock className="w-3.5 h-3.5 text-blue-400" />
                    {s.startTime} – {s.endTime}
                    {s.isOvernight && (
                      <span className="text-[10px] text-purple-300 bg-purple-500/20 px-1.5 rounded">
                        Next Day
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-right">
                  <div className={`text-xl font-black ${effColor}`}>{s.efficiency}%</div>
                  <div className="text-[10px] text-white/40 uppercase tracking-wider">Efficiency</div>
                </div>
              </div>

              {/* Progress bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-white/70">
                  <span>Actual Production: <b>{s.output} pcs</b></span>
                  <span>Target: <b>{s.target} pcs</b></span>
                </div>
                <div className="h-2 w-full bg-zinc-950 rounded-full overflow-hidden border border-white/5">
                  <div
                    className={`h-full ${barBg} rounded-full transition-all duration-500`}
                    style={{ width: `${Math.min(100, s.efficiency)}%` }}
                  ></div>
                </div>
              </div>

              {/* Metrics grid */}
              <div className="grid grid-cols-4 gap-2 pt-2 border-t border-white/5 text-center text-xs">
                <div className="p-1.5 rounded-lg bg-zinc-950/60 border border-white/5">
                  <span className="text-[10px] text-white/40 block">Workers</span>
                  <b className="text-white text-xs flex items-center justify-center gap-1 mt-0.5">
                    <Users className="w-3 h-3 text-cyan-400" /> {s.workersPresent}
                  </b>
                </div>

                <div className="p-1.5 rounded-lg bg-zinc-950/60 border border-white/5">
                  <span className="text-[10px] text-white/40 block">Machines</span>
                  <b className="text-white text-xs flex items-center justify-center gap-1 mt-0.5">
                    <Cpu className="w-3 h-3 text-emerald-400" /> {s.machinesActive}
                  </b>
                </div>

                <div className="p-1.5 rounded-lg bg-zinc-950/60 border border-white/5">
                  <span className="text-[10px] text-white/40 block">Downtime</span>
                  <b className="text-amber-400 text-xs flex items-center justify-center gap-1 mt-0.5">
                    {s.downtimeMinutes}m
                  </b>
                </div>

                <div className="p-1.5 rounded-lg bg-zinc-950/60 border border-white/5">
                  <span className="text-[10px] text-white/40 block">QC Defects</span>
                  <b className="text-rose-400 text-xs flex items-center justify-center gap-1 mt-0.5">
                    {s.defectCount}
                  </b>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
