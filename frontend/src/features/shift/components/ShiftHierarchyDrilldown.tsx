import { useState } from "react";
import {
  Building2,
  ChevronDown,
  ChevronRight,
  Cpu,
  Layers,
  User,
  Wrench,
  AlertOctagon,
  CheckCircle2,
  Clock,
} from "lucide-react";
import type { ShiftHierarchyFloor } from "../types/shift.types";

interface ShiftHierarchyDrilldownProps {
  floors: ShiftHierarchyFloor[];
  isLoading: boolean;
  onSelectMachine?: (machineId: number) => void;
}

export function ShiftHierarchyDrilldown({
  floors,
  isLoading,
  onSelectMachine,
}: ShiftHierarchyDrilldownProps) {
  const [expandedFloors, setExpandedFloors] = useState<Record<number, boolean>>({ 1: true });
  const [expandedHalls, setExpandedHalls] = useState<Record<number, boolean>>({ 1: true, 2: true });

  const toggleFloor = (floorId: number) => {
    setExpandedFloors((prev) => ({ ...prev, [floorId]: !prev[floorId] }));
  };

  const toggleHall = (roomId: number) => {
    setExpandedHalls((prev) => ({ ...prev, [roomId]: !prev[roomId] }));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12 text-sm text-white/50">
        Loading live factory production hierarchy...
      </div>
    );
  }

  if (floors.length === 0) {
    return (
      <div className="p-12 text-center text-sm text-white/40">
        No factory floor layout configured for active shift.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {floors.map((floor) => {
        const isFloorExpanded = expandedFloors[floor.floorId] ?? true;
        const totalMachines = floor.halls.reduce(
          (acc, h) => acc + h.rows.reduce((rAcc, r) => rAcc + r.totalMachines, 0),
          0
        );
        const runningMachines = floor.halls.reduce(
          (acc, h) => acc + h.rows.reduce((rAcc, r) => rAcc + r.runningMachines, 0),
          0
        );

        return (
          <div
            key={floor.floorId}
            className="rounded-2xl border border-white/10 bg-zinc-900/80 overflow-hidden shadow-lg"
          >
            {/* Floor Header */}
            <div
              onClick={() => toggleFloor(floor.floorId)}
              className="px-5 py-3.5 bg-zinc-950/70 flex items-center justify-between cursor-pointer hover:bg-zinc-950 transition-colors select-none"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">{floor.floorName}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-white/70">
                      Floor {floor.floorNumber}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-purple-500/15 border border-purple-500/30 text-purple-300 font-medium">
                      {floor.factoryName} • {floor.unitName}
                    </span>
                  </div>
                  <div className="text-xs text-white/50 mt-0.5">
                    {floor.halls.length} Hall(s) • {totalMachines} Machines •{" "}
                    <b className="text-emerald-400">{runningMachines} Running</b>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-xs text-white/50 hidden sm:block">Click to collapse/expand</div>
                {isFloorExpanded ? (
                  <ChevronDown className="w-5 h-5 text-white/40" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-white/40" />
                )}
              </div>
            </div>

            {/* Floor Content: Halls */}
            {isFloorExpanded && (
              <div className="p-5 space-y-5 border-t border-white/5">
                {floor.halls.map((hall) => {
                  const isHallExpanded = expandedHalls[hall.roomId] ?? true;

                  return (
                    <div
                      key={hall.roomId}
                      className="rounded-xl border border-white/5 bg-zinc-950/50 overflow-hidden"
                    >
                      {/* Hall Header */}
                      <div
                        onClick={() => toggleHall(hall.roomId)}
                        className="px-4 py-2.5 bg-zinc-900/60 flex items-center justify-between cursor-pointer hover:bg-zinc-900 transition-colors select-none"
                      >
                        <div className="flex items-center gap-2">
                          {isHallExpanded ? (
                            <ChevronDown className="w-4 h-4 text-white/40" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-white/40" />
                          )}
                          <span className="text-xs font-bold text-white uppercase tracking-wider">
                            {hall.hallName}
                          </span>
                          <span className="text-[11px] text-white/40">
                            ({hall.rows.length} Production Rows)
                          </span>
                        </div>
                      </div>

                      {/* Hall Content: Rows */}
                      {isHallExpanded && (
                        <div className="p-4 space-y-4">
                          {hall.rows.map((row) => (
                            <div key={row.rowName} className="space-y-2">
                              {/* Row Label */}
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2 text-xs font-bold text-cyan-400">
                                  <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
                                  {row.rowName}
                                  <span className="text-[11px] font-normal text-white/40">
                                    ({row.totalMachines} machines • {row.runningMachines} active)
                                  </span>
                                </div>
                              </div>

                              {/* Machine Cards Grid */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
                                {row.machines.map((machine) => {
                                  let statusBg = "bg-zinc-900/90 border-white/10";
                                  let badgeColor = "bg-zinc-800 text-white/70";
                                  let indicatorColor = "bg-zinc-500";

                                  if (machine.status === "RUNNING") {
                                    statusBg = "bg-emerald-950/20 border-emerald-500/30";
                                    badgeColor = "bg-emerald-500/20 text-emerald-300 border-emerald-500/30";
                                    indicatorColor = "bg-emerald-400 animate-pulse";
                                  } else if (machine.status === "BREAKDOWN") {
                                    statusBg = "bg-rose-950/30 border-rose-500/40";
                                    badgeColor = "bg-rose-500/20 text-rose-300 border-rose-500/30";
                                    indicatorColor = "bg-rose-500 animate-ping";
                                  } else if (machine.status === "MAINTENANCE") {
                                    statusBg = "bg-purple-950/20 border-purple-500/30";
                                    badgeColor = "bg-purple-500/20 text-purple-300 border-purple-500/30";
                                    indicatorColor = "bg-purple-400";
                                  } else {
                                    // IDLE
                                    statusBg = "bg-amber-950/10 border-amber-500/20";
                                    badgeColor = "bg-amber-500/15 text-amber-300 border-amber-500/20";
                                    indicatorColor = "bg-amber-400";
                                  }

                                  return (
                                    <div
                                      key={machine.id}
                                      onClick={() => onSelectMachine?.(machine.id)}
                                      className={`p-3 rounded-xl border ${statusBg} flex flex-col justify-between transition-all hover:scale-[1.01] hover:border-white/20 cursor-pointer shadow-sm`}
                                    >
                                      {/* Machine header */}
                                      <div className="flex items-center justify-between mb-2">
                                        <div className="flex items-center gap-1.5">
                                          <span
                                            className={`w-2 h-2 rounded-full ${indicatorColor}`}
                                          ></span>
                                          <span className="text-xs font-bold text-white">
                                            {machine.machineCode}
                                          </span>
                                        </div>
                                        <span
                                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded border uppercase tracking-wider ${badgeColor}`}
                                        >
                                          {machine.status}
                                        </span>
                                      </div>

                                      {/* Machine Type */}
                                      <div className="text-[11px] text-white/50 truncate mb-2">
                                        {machine.machineName} ({machine.machineType})
                                      </div>

                                      {/* Operator Details */}
                                      <div className="p-2 rounded-lg bg-black/40 border border-white/5 space-y-1 text-xs">
                                        <div className="flex items-center justify-between text-white/70">
                                          <span className="flex items-center gap-1 text-[11px]">
                                            <User className="w-3 h-3 text-cyan-400" /> Operator:
                                          </span>
                                          <span className="font-semibold text-white truncate max-w-[120px]">
                                            {machine.operator?.name || "Unassigned"}
                                          </span>
                                        </div>

                                        {machine.operation && (
                                          <div className="flex items-center justify-between text-[11px] text-white/60">
                                            <span className="flex items-center gap-1">
                                              <Wrench className="w-3 h-3 text-amber-400" /> Operation:
                                            </span>
                                            <span className="font-medium text-amber-300 truncate max-w-[120px]">
                                              {machine.operation.name}
                                            </span>
                                          </div>
                                        )}

                                        {machine.currentOrder && (
                                          <div className="flex items-center justify-between text-[11px] text-white/60 border-t border-white/5 pt-1">
                                            <span className="flex items-center gap-1">
                                              <Layers className="w-3 h-3 text-blue-400" /> Order:
                                            </span>
                                            <span className="font-semibold text-blue-300 truncate max-w-[120px]">
                                              {machine.currentOrder.orderNumber}
                                            </span>
                                          </div>
                                        )}

                                        {machine.activeBundle && (
                                          <div className="flex items-center justify-between text-[10px] text-emerald-400/90 pt-0.5">
                                            <span>Bundle: {machine.activeBundle.bundleNumber}</span>
                                            <span>
                                              {machine.activeBundle.completedQuantity} / {machine.activeBundle.quantity} pcs
                                            </span>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
