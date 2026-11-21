import React, { useState } from "react";
import { useAttendanceStore } from "../store/attendance.store";
import { useAttendanceRecords } from "../hooks/useAttendanceData";
import { useWorkersData } from "@/features/worker/hooks/useWorkersData";
import { attendanceService } from "../services/attendance.service";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { UserCheck, Clock, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";

export function ManualAttendanceDialog() {
  const store = useAttendanceStore();
  const { refetch } = useAttendanceRecords();
  const { workers } = useWorkersData();

  const [selectedWorkerId, setSelectedWorkerId] = useState<string>("");
  const [attendanceType, setAttendanceType] = useState<"IN" | "OUT">("IN");
  const [tapTime, setTapTime] = useState<string>(
    new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false })
  );
  const [remarks, setRemarks] = useState<string>("Manual entry by Supervisor");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWorkerId) {
      setErrorMsg("Please select a worker");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const now = new Date();
      if (tapTime) {
        const [h, m] = tapTime.split(":").map(Number);
        if (!isNaN(h) && !isNaN(m)) {
          now.setHours(h, m, 0, 0);
        }
      }

      await attendanceService.recordManualAttendance({
        workerId: selectedWorkerId,
        attendanceType,
        tapTime: now.toISOString(),
        remarks,
      });

      setSuccessMsg(`Attendance (${attendanceType}) successfully recorded!`);
      await refetch();
      setTimeout(() => {
        store.setManualModalOpen(false);
        setSuccessMsg(null);
        setSelectedWorkerId("");
      }, 1000);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || err.message || "Failed to record manual attendance");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={store.isManualModalOpen} onOpenChange={store.setManualModalOpen}>
      <DialogContent className="sm:max-w-[480px] bg-zinc-950 border-white/10 p-0 overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-white/10 bg-zinc-900/50 flex items-center gap-3">
          <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-lg">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <DialogTitle className="text-white font-bold">Manual Attendance Entry</DialogTitle>
            <DialogDescription className="text-white/50 text-xs mt-0.5">
              Record a manual Clock-IN or Clock-OUT for any worker.
            </DialogDescription>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          {errorMsg && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-md flex items-center gap-2 text-rose-400 text-xs">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-md flex items-center gap-2 text-emerald-400 text-xs">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-white/70 block mb-1.5">Select Worker</label>
            <Select value={selectedWorkerId || ""} onValueChange={(v) => setSelectedWorkerId(v ?? "")}>
              <SelectTrigger className="bg-zinc-900/60 border-white/10 h-10 text-white">
                <SelectValue placeholder="Search or select worker" />
              </SelectTrigger>
              <SelectContent className="max-h-60 bg-zinc-900 border-white/10 text-white">
                {workers
                  .filter((w) => w.status !== "terminated" && w.status !== "inactive")
                  .map((w) => {
                    const val = String(w.rawId ?? w.id);
                    return (
                      <SelectItem key={val} value={val} className="focus:bg-white/10">
                        {w.employeeCode} - {w.firstName} {w.lastName} ({w.department || "Sewing"})
                      </SelectItem>
                    );
                  })}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-white/70 block mb-1.5">Event Type</label>
              <Select
                value={attendanceType}
                onValueChange={(v) => setAttendanceType((v as "IN" | "OUT") || "IN")}
              >
                <SelectTrigger className="bg-zinc-900/60 border-white/10 h-10 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-zinc-900 border-white/10 text-white">
                  <SelectItem value="IN" className="focus:bg-emerald-500/20 text-emerald-400 font-semibold">
                    Clock IN (Entry)
                  </SelectItem>
                  <SelectItem value="OUT" className="focus:bg-rose-500/20 text-rose-400 font-semibold">
                    Clock OUT (Exit)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-xs font-semibold text-white/70 block mb-1.5 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-white/40" /> Time (HH:MM)
              </label>
              <Input
                type="time"
                value={tapTime}
                onChange={(e) => setTapTime(e.target.value)}
                className="bg-zinc-900/60 border-white/10 h-10 text-white font-mono"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-white/70 block mb-1.5">Reason / Remarks</label>
            <Input
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Card not readable, forgotten card"
              className="bg-zinc-900/60 border-white/10 h-10 text-white"
            />
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-white/10">
            <button
              type="button"
              onClick={() => store.setManualModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-white/70 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded-md transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-5 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded-md shadow-lg shadow-blue-900/20 transition-all active:scale-95"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <UserCheck className="w-4 h-4" />
                  Record Attendance
                </>
              )}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
