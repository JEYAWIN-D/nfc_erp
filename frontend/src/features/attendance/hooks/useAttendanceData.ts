import { useMemo } from "react";
import { useTodayAttendances } from "./useAttendances";
import { useWorkersData } from "@/features/worker/hooks/useWorkersData";
import type { AttendanceRecord, NFCEvent, AttendanceStats } from "../types/attendance.types";

export function useAttendanceRecords() {
  const { data: queryData, isLoading: isAttendanceLoading, refetch, isRefetching } = useTodayAttendances();
  const { workers, isLoading: isWorkersLoading } = useWorkersData();
  
  const records = useMemo<AttendanceRecord[]>(() => {
    const todayStr = new Date().toISOString().split("T")[0];
    const tapMap = new Map<string, AttendanceRecord>();

    (queryData?.data || []).forEach(record => {
      tapMap.set(String(record.workerId), record);
      if (record.employeeCode) tapMap.set(record.employeeCode, record);
    });

    if (workers && workers.length > 0) {
      return workers
        .filter(w => w.status !== "terminated" && w.status !== "inactive")
        .map(w => {
          const workerKey = String(w.rawId ?? w.id);
          const existing = tapMap.get(workerKey) || tapMap.get(w.employeeCode);

          const attStatus = String(w.attendanceStatus || '').toUpperCase();
          const isExplicitLeave = w.status === "on_leave" || attStatus === 'ON_LEAVE';

          if (existing) {
            return {
              ...existing,
              status: isExplicitLeave && !w.isCheckedInToday ? "on_leave" : existing.status,
              workerName: existing.workerName !== 'Unknown' ? existing.workerName : `${w.firstName} ${w.lastName}`,
              employeeCode: w.employeeCode || existing.employeeCode,
              department: w.department || existing.department,
              shift: w.shift || existing.shift,
              nfcCardId: w.nfcCardId || existing.nfcCardId,
              machineId: existing.machineId || w.currentAssignment?.machineId,
              machineName: existing.machineName || w.currentAssignment?.machineId || '—',
            };
          }

          return {
            id: `att_${workerKey}_${todayStr}`,
            workerId: workerKey,
            employeeCode: w.employeeCode,
            workerName: `${w.firstName} ${w.lastName}`,
            department: w.department || "Sewing",
            shift: w.shift || "Morning Shift",
            machineId: w.currentAssignment?.machineId,
            machineName: w.currentAssignment?.machineId || "—",
            date: todayStr,
            status: isExplicitLeave ? "on_leave" : ("absent" as const),
            isLate: false,
            nfcCardId: w.nfcCardId || "NFC-000000",
            workingHours: 0,
            overtimeHours: 0,
          } as AttendanceRecord;
        });
    }

    return queryData?.data || [];
  }, [queryData?.data, workers]);

  const stats = useMemo<AttendanceStats>(() => {
    const total = records.length;
    const present = records.filter(a => a.status === "present" || a.status === "late").length;
    const absent = records.filter(a => a.status === "absent").length;
    const late = records.filter(a => a.isLate).length;
    const onLeave = records.filter(a => a.status === "on_leave").length;
    const checkedOut = records.filter(a => !!a.checkOut).length;
    const overtime = records.filter(a => (a.overtimeHours || 0) > 0).length;
    
    const attendancePercentage = total > 0 ? Math.round((present / (total - onLeave || 1)) * 100) : 0;

    return {
      total,
      present,
      absent,
      late,
      onLeave,
      checkedOut,
      overtime,
      attendancePercentage
    };
  }, [records]);

  return {
    records,
    stats,
    isLoading: isAttendanceLoading || isWorkersLoading,
    refetch,
    isRefetching
  };
}

export function useLiveAttendanceFeed() {
  const { data: queryData, isLoading } = useTodayAttendances();
  const liveEvents: NFCEvent[] = queryData?.raw || [];

  return { liveEvents, isLoading };
}
