import React from 'react';
import { UserCheck, UserX, Clock, ArrowRight, ShieldCheck, Wrench, Cpu } from 'lucide-react';
import { cn } from '@/lib/utils';

interface WorkerDemoCardProps {
  worker: any;
  latestAttendance?: {
    attendanceType: string;
    tapTime?: string | Date;
  } | null;
  isPresent?: boolean;
  operationName?: string;
  machineCode?: string;
  activeBundleNumber?: string;
  avgMinutesPerBundle?: number;
  isCompleted?: boolean;
  onOpenModal: () => void;
  isLoading: boolean;
}

export function WorkerDemoCard({
  worker,
  latestAttendance,
  operationName,
  machineCode,
  activeBundleNumber,
  avgMinutesPerBundle,
  onOpenModal,
  isLoading,
}: WorkerDemoCardProps) {
  const name = `${worker.firstName || ''} ${worker.lastName || ''}`.trim() || worker.employeeCode;

  // State calculation:
  // 'IN' -> Present (Emerald)
  // 'OUT' -> Checked-OUT (Rose)
  // undefined/null/other -> Assigned (Blue/Slate)
  const attendanceType = latestAttendance?.attendanceType;
  const isCheckedIn = attendanceType === 'IN';
  const isCheckedOut = attendanceType === 'OUT';
  const isAssigned = !isCheckedIn && !isCheckedOut;

  const formatTime = (timeVal?: string | Date) => {
    if (!timeVal) return '';
    try {
      const date = new Date(timeVal);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    } catch {
      return '';
    }
  };

  const tapTimeStr = formatTime(latestAttendance?.tapTime);

  return (
    <div
      onClick={() => !isLoading && onOpenModal()}
      className={cn(
        'group relative p-4 rounded-2xl border transition-all duration-200 cursor-pointer overflow-hidden select-none flex flex-col justify-between min-w-0 bg-zinc-900/90 shadow-sm',
        isCheckedIn && 'border-emerald-500/40 hover:border-emerald-500/70 shadow-emerald-950/20 bg-zinc-900',
        isCheckedOut && 'border-rose-500/30 hover:border-rose-500/60 bg-zinc-900/80',
        isAssigned && 'border-white/10 hover:border-blue-500/40 hover:bg-zinc-900',
        isLoading && 'opacity-60 pointer-events-none'
      )}
    >
      {/* Top state hairline */}
      <div
        className={cn(
          'absolute top-0 left-0 right-0 h-[2px] transition-colors',
          isCheckedIn && 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]',
          isCheckedOut && 'bg-rose-500',
          isAssigned && 'bg-blue-500/40 group-hover:bg-blue-500'
        )}
      />

      {/* Header Info: Avatar, Name, Code, and Status Badge */}
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-2.5 mb-3 pt-0.5">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={cn(
                'w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 shadow-inner border',
                isCheckedIn && 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
                isCheckedOut && 'bg-rose-500/15 text-rose-300 border-rose-500/30',
                isAssigned && 'bg-blue-500/15 text-blue-300 border-blue-500/30'
              )}
            >
              {name.charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0 flex-1">
              <h4
                className="text-xs font-bold text-white group-hover:text-blue-300 transition-colors truncate leading-tight"
                title={name}
              >
                {name}
              </h4>
              <p className="text-[10px] font-mono text-zinc-400 mt-0.5">{worker.employeeCode}</p>
            </div>
          </div>

          {/* Corporate Status Pill */}
          <span
            className={cn(
              'inline-flex items-center gap-1.5 text-[9px] font-bold px-2.5 py-0.5 rounded-full border uppercase tracking-wider shrink-0 whitespace-nowrap shadow-xs',
              isCheckedIn && 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
              isCheckedOut && 'bg-rose-500/15 text-rose-400 border-rose-500/30',
              isAssigned && 'bg-blue-500/10 text-blue-400 border-blue-500/25'
            )}
          >
            <span
              className={cn(
                'w-1.5 h-1.5 rounded-full shrink-0',
                isCheckedIn && 'bg-emerald-400 animate-pulse',
                isCheckedOut && 'bg-rose-400',
                isAssigned && 'bg-blue-400'
              )}
            />
            <span>{isCheckedIn ? 'Present' : isCheckedOut ? 'Checked-OUT' : 'Assigned'}</span>
          </span>
        </div>

        {/* Operation & Machine Stack */}
        <div className="space-y-1.5 pt-2.5 border-t border-white/5 text-xs">
          <div className="flex items-center justify-between text-[11px] gap-2">
            <span className="text-zinc-400 truncate flex items-center gap-1">
              <Wrench className="w-3 h-3 text-zinc-500" />
              {operationName || 'Operation'}
            </span>
            {machineCode && (
              <span className="font-mono text-[10px] font-semibold bg-zinc-800 border border-white/10 px-2 py-0.5 rounded-md text-zinc-300 shrink-0 flex items-center gap-1 shadow-xs">
                <Cpu className="w-2.5 h-2.5 text-blue-400" />
                {machineCode}
              </span>
            )}
          </div>

          {/* Performance & Active Bundle */}
          <div className="flex items-center justify-between text-[10px] text-zinc-400 font-mono pt-1">
            <span className="flex items-center gap-1">
              <Clock className="w-2.5 h-2.5 text-zinc-500" />
              Avg: <strong className="text-zinc-200">{avgMinutesPerBundle}m</strong>/bdl
            </span>
            {activeBundleNumber ? (
              <span className="text-emerald-400 font-bold bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md">
                Active: {activeBundleNumber}
              </span>
            ) : tapTimeStr ? (
              <span className="text-zinc-500">Tap: {tapTimeStr}</span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Footer Prompt */}
      <div className="mt-3 pt-2.5 border-t border-white/5 flex items-center justify-between text-[10px] text-zinc-400 group-hover:text-blue-300 transition-colors">
        <span className="font-medium">Check-IN / Select Bundle</span>
        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
      </div>
    </div>
  );
}
