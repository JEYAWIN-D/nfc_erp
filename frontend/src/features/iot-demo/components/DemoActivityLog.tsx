import React from 'react';
import { Activity, Clock, CheckCircle2, Cpu, Layers, RefreshCcw, Radio } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { useIotDemoStore } from '../store/iot-demo.store';

export function DemoActivityLog() {
  const { logs, logFilter, setLogFilter } = useIotDemoStore();

  const filteredLogs = logs.filter((log) => {
    if (logFilter === 'all') return true;
    return log.category.toLowerCase() === logFilter.toLowerCase();
  });

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'ATTENDANCE':
        return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />;
      case 'MACHINE':
        return <Cpu className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />;
      case 'BUNDLE':
        return <Layers className="w-3.5 h-3.5 text-violet-400 shrink-0 mt-0.5" />;
      default:
        return <RefreshCcw className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />;
    }
  };

  const getCategoryBadge = (category: string) => {
    switch (category) {
      case 'ATTENDANCE':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25';
      case 'MACHINE':
        return 'bg-cyan-500/10 text-cyan-400 border-cyan-500/25';
      case 'BUNDLE':
        return 'bg-violet-500/10 text-violet-400 border-violet-500/25';
      default:
        return 'bg-amber-500/10 text-amber-400 border-amber-500/25';
    }
  };

  const categories = [
    { id: 'all', label: 'All' },
    { id: 'attendance', label: 'Staff' },
    { id: 'machine', label: 'Machines' },
    { id: 'bundle', label: 'Bundles' },
  ];

  return (
    <div className="flex flex-col h-full bg-zinc-900/80 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-xl shadow-2xl relative">
      {/* Top Hairline Highlight */}
      <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-500/40 to-transparent pointer-events-none" />

      {/* Header */}
      <div className="p-4 border-b border-white/8 bg-zinc-950/60 shrink-0 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
              <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-bold text-white tracking-wider uppercase">Live Activity Stream</h3>
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[9px] font-bold font-mono text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  LIVE
                </span>
              </div>
              <p className="text-[10px] text-white/40 mt-0.5">Real-time edge telemetry & NFC tap audit</p>
            </div>
          </div>
          <span className="text-[10px] bg-white/5 text-white/70 px-2 py-0.5 rounded-md border border-white/10 font-mono font-bold shrink-0">
            {logs.length} events
          </span>
        </div>

        {/* Filter Chips */}
        <div className="flex items-center gap-1.5 pt-1 overflow-x-auto hide-scrollbar">
          {categories.map((cat) => {
            const count =
              cat.id === 'all'
                ? logs.length
                : logs.filter((l) => l.category.toLowerCase() === cat.id.toLowerCase()).length;
            const active = logFilter === cat.id;

            return (
              <button
                key={cat.id}
                onClick={() => setLogFilter(cat.id as any)}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-[10px] font-bold font-mono transition-all border shrink-0 flex items-center gap-1.5 cursor-pointer',
                  active
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 shadow-sm'
                    : 'bg-zinc-900/60 border-white/5 text-white/40 hover:text-white hover:bg-zinc-800/60'
                )}
              >
                <span>{cat.label}</span>
                <span className={cn('text-[9px] px-1 py-0.2 rounded font-mono', active ? 'bg-emerald-500/30 text-emerald-200' : 'bg-white/5 text-white/30')}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Log Feed */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-2 custom-scrollbar">
        {filteredLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center px-4">
            <div className="w-12 h-12 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center justify-center mb-3">
              <Clock className="w-6 h-6 text-white/20" />
            </div>
            <p className="text-xs font-semibold text-white/60">Telemetry Stream Standby</p>
            <p className="text-[10px] text-white/30 max-w-[220px] mt-1.5 leading-relaxed">
              Tap any Worker, switch a Machine state, or complete a Bundle stage to transmit events.
            </p>
          </div>
        ) : (
          filteredLogs.map((log) => {
            const timeStr = log.timestamp ? format(new Date(log.timestamp), 'HH:mm:ss') : '--:--:--';
            return (
              <div
                key={log.id}
                className="p-3 rounded-xl bg-zinc-950/70 border border-white/5 hover:border-white/10 transition-all flex items-start gap-2.5 group relative"
              >
                {getCategoryIcon(log.category)}

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span
                      className={cn(
                        'text-[9px] font-bold font-mono px-1.5 py-0.5 rounded border uppercase tracking-wider',
                        getCategoryBadge(log.category)
                      )}
                    >
                      {log.category}
                    </span>
                    <span className="text-[10px] font-mono text-white/30 shrink-0 flex items-center gap-1">
                      <Clock className="w-2.5 h-2.5" />
                      {timeStr}
                    </span>
                  </div>

                  <p className="text-xs text-white/90 leading-snug font-sans break-words">{log.message}</p>
                  
                  {log.eventType && (
                    <p className="text-[9px] font-mono text-white/30 mt-1 truncate">
                      type: {log.eventType}
                    </p>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Bottom Footer Telemetry Status */}
      <div className="p-2.5 px-4 bg-zinc-950/80 border-t border-white/5 flex items-center justify-between text-[10px] text-white/30 font-mono shrink-0">
        <span className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          NFC Gateway v1.5.0
        </span>
        <span>MQTT / Webhook OK</span>
      </div>
    </div>
  );
}
