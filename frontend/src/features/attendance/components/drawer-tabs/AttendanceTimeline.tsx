import { LogIn, LogOut, Settings, Coffee, Radio, Cpu } from "lucide-react";
import { useWorkerAttendances } from "../../hooks/useAttendances";

export function AttendanceTimeline({ workerId }: { workerId: string }) {
  const { data: rawAttendances = [], isLoading } = useWorkerAttendances(workerId);

  const realEvents = (rawAttendances || []).map((att: any, idx: number) => {
    const isCheckIn = att.attendanceType === 'IN' || att.attendanceType === 'CHECK_IN';
    const tapDate = new Date(att.tapTime);
    return {
      id: att.id || idx,
      time: tapDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      date: tapDate.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }),
      type: isCheckIn ? "check_in" : "check_out",
      title: isCheckIn ? "Staff NFC Clock-In" : "Staff NFC Clock-Out",
      location: `Terminal ${att.terminal?.terminalCode || att.terminalId || 'A2'} · Machine ${att.machine?.machineCode || (att.machineId ? `MCH-${att.machineId}` : '1')}`,
      shift: att.shift?.shiftName || 'Morning Shift A',
      nfcUid: att.nfcUid || '13395F06'
    };
  });

  const getIcon = (type: string) => {
    switch (type) {
      case "check_in": return <LogIn className="w-4 h-4 text-emerald-400" />;
      case "check_out": return <LogOut className="w-4 h-4 text-amber-400" />;
      default: return <Radio className="w-4 h-4 text-cyan-400" />;
    }
  };

  if (isLoading) {
    return (
      <div className="py-12 flex flex-col items-center justify-center space-y-2">
        <div className="w-6 h-6 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
        <p className="text-xs text-zinc-500">Loading historical NFC tap events...</p>
      </div>
    );
  }

  if (realEvents.length === 0) {
    return (
      <div className="p-8 text-center rounded-xl bg-zinc-900/40 border border-white/5 space-y-2">
        <Radio className="w-8 h-8 text-zinc-600 mx-auto" />
        <p className="text-xs font-semibold text-zinc-400">No Historical Tap Events</p>
        <p className="text-[11px] text-zinc-600">NFC badge tap events for this worker will appear here chronologically.</p>
      </div>
    );
  }

  return (
    <div className="relative pl-4 space-y-5">
      <div className="absolute top-2 bottom-2 left-[21px] w-0.5 bg-white/10" />
      {realEvents.map((event) => (
        <div key={event.id} className="relative pl-10">
          <div className="absolute left-[-1px] top-0 w-8 h-8 rounded-full bg-zinc-950 border border-white/10 flex items-center justify-center z-10 shadow-md">
            {getIcon(event.type)}
          </div>
          <div className="bg-zinc-900/60 p-3.5 rounded-xl border border-white/5 hover:border-white/10 transition-colors">
            <div className="flex justify-between items-start mb-1.5">
              <div>
                <p className="text-sm font-bold text-white flex items-center gap-2">
                  <span>{event.title}</span>
                  <span className="text-[10px] text-zinc-400 font-normal">({event.shift})</span>
                </p>
                <p className="text-[10px] text-zinc-500 mt-0.5">{event.date}</p>
              </div>
              <span className="text-[11px] text-emerald-400 font-mono font-semibold bg-zinc-950 px-2 py-0.5 rounded border border-white/5">
                {event.time}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-white/50 pt-1 border-t border-white/5">
              <Cpu className="w-3.5 h-3.5 text-blue-400 shrink-0" />
              <span className="font-mono text-[11px] text-zinc-300">{event.location}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
