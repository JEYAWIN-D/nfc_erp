import React from 'react';
import { Cpu, Zap, User, UserCheck, UserX } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MachineDemoCardProps {
  machine: any;
  isRunning: boolean;
  isWorkerPresent: boolean;
  assignedWorker?: any;
  assignedWorkerName?: string;
  onToggle?: () => void;
  isLoading?: boolean;
}

export function MachineDemoCard({
  machine,
  isRunning,
  isWorkerPresent,
  assignedWorker,
  assignedWorkerName: fallbackWorkerName,
  onToggle,
  isLoading,
}: MachineDemoCardProps) {
  const code = machine.machineCode || `MCH-${machine.id}`;
  const name = machine.machineName || machine.name || 'Workstation';

  const workerName = assignedWorker
    ? `${assignedWorker.firstName || ''} ${assignedWorker.lastName || ''}`.trim() || assignedWorker.employeeCode
    : fallbackWorkerName;

  return (
    <div
      onClick={onToggle}
      className={cn(
        'group relative p-4 rounded-2xl border transition-all duration-200 overflow-hidden select-none flex flex-col justify-between min-w-0 bg-zinc-900/90 shadow-sm cursor-pointer',
        isRunning && 'border-emerald-500/40 shadow-emerald-950/20 bg-zinc-900 hover:border-emerald-500/60',
        isWorkerPresent && !isRunning && 'border-blue-500/30 hover:border-blue-500/50 bg-zinc-900',
        !isRunning && !isWorkerPresent && 'border-white/10 hover:border-white/20'
      )}
    >
      {/* Top state hairline */}
      <div
        className={cn(
          'absolute top-0 left-0 right-0 h-[2px] transition-colors',
          isRunning ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : isWorkerPresent ? 'bg-blue-500' : 'bg-zinc-700'
        )}
      />

      <div className="min-w-0">
        <div className="flex items-start justify-between gap-2.5 mb-3 pt-0.5">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={cn(
                'w-9 h-9 rounded-xl flex items-center justify-center font-mono font-bold text-xs transition-colors shrink-0 shadow-inner border',
                isRunning
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : isWorkerPresent
                    ? 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                    : 'bg-zinc-800 text-zinc-400 border-white/10'
              )}
            >
              <Cpu className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h4 className="text-xs font-bold text-white font-mono tracking-wider truncate">
                {code}
              </h4>
              <p className="text-[10px] text-zinc-400 truncate max-w-[120px]">{name}</p>
            </div>
          </div>

          {/* Corporate State Badge */}
          <span
            className={cn(
              'inline-flex items-center gap-1.5 text-[9px] font-bold px-2.5 py-0.5 rounded-full border uppercase tracking-wider shrink-0 shadow-xs',
              isRunning
                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 shadow-emerald-950/40'
                : isWorkerPresent
                  ? 'bg-blue-500/10 text-blue-400 border-blue-500/25'
                  : 'bg-zinc-800 text-zinc-400 border-zinc-700'
            )}
          >
            <span
              className={cn(
                'w-1.5 h-1.5 rounded-full shrink-0',
                isRunning && 'bg-emerald-400 animate-pulse',
                isWorkerPresent && !isRunning && 'bg-blue-400',
                !isRunning && !isWorkerPresent && 'bg-zinc-500'
              )}
            />
            <span>{isRunning ? 'RUNNING' : isWorkerPresent ? 'READY' : 'IDLE'}</span>
          </span>
        </div>

        <div className="flex items-center justify-between text-[10px] text-zinc-400 pt-2 border-t border-white/5 font-mono">
          <span className="text-[10px] text-zinc-400 bg-zinc-800/80 px-2 py-0.5 rounded-md border border-white/5 truncate max-w-[130px]">
            {machine.department?.name || 'Sewing Line'}
          </span>
          <span className={cn('font-semibold shrink-0', isRunning ? 'text-emerald-400' : 'text-zinc-500')}>
            {isRunning ? 'ACTIVE' : 'STANDBY'}
          </span>
        </div>
      </div>

      {/* Prominent Assigned Worker Section */}
      {workerName ? (
        <div className="mt-3 p-2.5 rounded-xl bg-zinc-950/80 border border-white/10 flex items-center gap-2.5 min-w-0 shadow-inner">
          <div
            className={cn(
              'w-7 h-7 rounded-lg flex items-center justify-center font-bold text-[10px] shrink-0 border',
              isWorkerPresent 
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' 
                : 'bg-zinc-800 text-zinc-400 border-white/10'
            )}
          >
            {workerName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <h5 className="font-bold text-white text-[11px] leading-tight truncate" title={workerName}>
              {workerName}
            </h5>
            <div className="flex items-center justify-between gap-1.5 mt-0.5">
              <span className="text-[9px] font-mono text-zinc-400 shrink-0">
                {assignedWorker?.employeeCode || 'Operator'}
              </span>
              <span
                className={cn(
                  'text-[8px] font-bold px-1.5 py-0.2 rounded-full uppercase tracking-wider shrink-0 whitespace-nowrap flex items-center gap-1 border shadow-xs',
                  isWorkerPresent 
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' 
                    : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                )}
              >
                <span className={cn("w-1 h-1 rounded-full", isWorkerPresent ? "bg-emerald-400 animate-pulse" : "bg-zinc-500")} />
                {isWorkerPresent ? 'Present' : 'Absent'}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-3 p-2.5 rounded-xl bg-zinc-950/40 border border-dashed border-white/10 text-center text-[10px] text-zinc-500">
          No operator allocated
        </div>
      )}
    </div>
  );
}
