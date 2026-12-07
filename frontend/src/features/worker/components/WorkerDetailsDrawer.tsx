import * as React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useWorkerStore } from '../store/worker.store';
import { useWorker } from '../hooks/useWorker';
import { workerService } from '../services/worker.service';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { formatTimeToIST } from '@/shared/utils/date.utils';
import { User, Wrench, Package, Clock, Loader2 } from 'lucide-react';

export function WorkerDetailsDrawer() {
  const store = useWorkerStore();
  const queryClient = useQueryClient();
  const { data: worker, isLoading } = useWorker(store.selectedWorkerId);

  const [activeTab, setActiveTab] = React.useState('profile');
  const [updatingPresence, setUpdatingPresence] = React.useState(false);

  const handleSetPresence = async (nextStatus: 'PRESENT' | 'ON_LEAVE' | 'ABSENT') => {
    if (!worker) return;
    setUpdatingPresence(true);
    try {
      await workerService.updateAttendanceStatus(worker.dbId || worker.rawId || worker.id, nextStatus);
      toast.success(`${worker.firstName} ${worker.lastName} marked as ${nextStatus.replace('_', ' ')}`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['workers'] }),
        queryClient.invalidateQueries({ queryKey: ['planning'] }),
        queryClient.invalidateQueries({ queryKey: ['iot-demo-context'] }),
        queryClient.invalidateQueries({ queryKey: ['qc-staff'] }),
      ]);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || err?.message || 'Failed to update presence status');
    } finally {
      setUpdatingPresence(false);
    }
  };

  if (!store.isDrawerOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full sm:max-w-md lg:max-w-xl bg-card border-l border-border p-0 text-foreground overflow-hidden flex flex-col shadow-2xl">
      {isLoading || !worker ? (
        <div className="flex-1 flex flex-col items-center justify-center">
          <Loader2 className="w-8 h-8 text-blue-500 animate-spin mb-4" />
          <p className="text-muted-foreground">Loading operator details...</p>
        </div>
      ) : (
        <>
          {/* Header section with photo */}
          <div className="bg-muted/30 p-6 border-b border-border flex-shrink-0 flex justify-between items-start">
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 rounded-2xl bg-blue-500/20 border border-blue-500/40 flex items-center justify-center font-bold text-2xl text-blue-400">
                {worker.firstName[0]}{worker.lastName[0]}
              </div>
              <div>
                {/* Operator Number as primary title (no "Operator" beside it) */}
                <div className="text-xl font-mono font-black text-foreground tracking-tight">
                  {(worker.nfcCardId || worker.employeeCode || '').replace(/^Operator\s*/i, '').replace(/^OP-/i, '') || worker.employeeCode}
                </div>
                <p className="text-xs font-mono text-muted-foreground mt-0.5">
                  {worker.employeeCode} • {worker.department}
                </p>
                <p className="text-sm font-semibold text-emerald-400 mt-0.5">
                  {worker.firstName} {worker.lastName}
                </p>
                
                <div className="flex gap-2 mt-3 flex-wrap items-center">
                  <Badge variant="outline" className="bg-purple-500/10 text-purple-400 border-purple-500/30">
                    {worker.designation || 'Operator'}
                  </Badge>
                  <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20">Grade {worker.grade}</Badge>
                  <Badge variant="outline" className="text-muted-foreground border-border">{worker.primarySkill}</Badge>
                  <Badge className={worker.status === 'active' ? "bg-emerald-500/10 text-emerald-400 border-none" : "bg-amber-500/10 text-amber-400 border-none"}>
                    {worker.status.toUpperCase()}
                  </Badge>
                  <Badge
                    className={
                      (worker.attendanceStatus || 'PRESENT').toUpperCase() === 'PRESENT'
                        ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                        : "bg-red-500/15 text-red-300 border border-red-500/30"
                    }
                  >
                    {(worker.attendanceStatus || 'PRESENT').toUpperCase().replace('_', ' ')}
                  </Badge>
                </div>
                <div className="flex gap-1.5 mt-3 flex-wrap items-center">
                  {(['PRESENT', 'ON_LEAVE', 'ABSENT'] as const).map((statusOption) => {
                    const isCurrent = (worker.attendanceStatus || 'PRESENT').toUpperCase() === statusOption;
                    return (
                      <button
                        key={statusOption}
                        type="button"
                        disabled={updatingPresence || isCurrent}
                        onClick={() => handleSetPresence(statusOption)}
                        className={cn(
                          'px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border transition-colors cursor-pointer disabled:opacity-50',
                          isCurrent
                            ? statusOption === 'PRESENT'
                              ? 'bg-emerald-500 text-black border-emerald-400'
                              : 'bg-amber-500 text-black border-amber-400'
                            : 'bg-white/5 text-white/70 border-white/10 hover:bg-white/10 hover:text-white'
                        )}
                      >
                        {statusOption === 'PRESENT' ? 'Set Present' : statusOption === 'ON_LEAVE' ? 'Mark On Leave' : 'Mark Absent'}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <button onClick={() => store.setDrawerOpen(false)} className="text-muted-foreground hover:text-foreground p-2 cursor-pointer">✕</button>
          </div>

      {/* Tabs section */}
      <div className="flex-1 overflow-hidden flex flex-col">
        <div className="px-6 border-b border-border flex-shrink-0">
          <div className="flex bg-transparent h-12 w-full justify-start overflow-x-auto hide-scrollbar gap-2">
            <button
              onClick={() => setActiveTab('profile')}
              className={cn(
                "flex items-center px-3 h-12 text-sm font-medium border-b-2 gap-2 transition-colors cursor-pointer",
                activeTab === 'profile' ? "border-primary text-foreground font-bold" : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              <User className="w-4 h-4" /> Profile
            </button>
            <button
              onClick={() => setActiveTab('attendance')}
              className={cn(
                "flex items-center px-3 h-12 text-sm font-medium border-b-2 gap-2 transition-colors cursor-pointer",
                activeTab === 'attendance' ? "border-primary text-foreground font-bold" : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              <Clock className="w-4 h-4" /> Attendance
            </button>
            <button
              onClick={() => setActiveTab('assignments')}
              className={cn(
                "flex items-center px-3 h-12 text-sm font-medium border-b-2 gap-2 transition-colors cursor-pointer",
                activeTab === 'assignments' ? "border-primary text-foreground font-bold" : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              <Wrench className="w-4 h-4" /> Assignment
            </button>
            <button
              onClick={() => setActiveTab('production')}
              className={cn(
                "flex items-center px-3 h-12 text-sm font-medium border-b-2 gap-2 transition-colors cursor-pointer",
                activeTab === 'production' ? "border-primary text-foreground font-bold" : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              <Package className="w-4 h-4" /> Production
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'profile' && (
            <div className="grid grid-cols-2 gap-4">
              <ProfileField label="Employee ID" value={worker.employeeCode} />
              <ProfileField label="Role / Designation" value={worker.designation || "Operator"} />
              <ProfileField label="NFC Card ID" value={worker.nfcCardId || "Not assigned"} />
              <ProfileField label="Department" value={worker.department} />
              <ProfileField label="Primary Skill" value={worker.primarySkill} />
              <ProfileField label="Avg Bundle Speed" value={worker.avgMinutesPerBundle ? `${worker.avgMinutesPerBundle} mins / batch` : "14.5 mins / batch"} />
              <ProfileField label="Shift" value={worker.shift} />
              <ProfileField label="Gender" value={worker.gender || "Female"} />
              <ProfileField label="Phone" value={worker.phone || "N/A"} />
              <ProfileField label="Email" value={worker.email || "N/A"} />
              <ProfileField label="Emergency Contact" value={worker.emergencyContactName ? `${worker.emergencyContactName} ${worker.emergencyContactPhone ? `(${worker.emergencyContactPhone})` : ''}` : "N/A"} />
              <ProfileField label="Blood Group" value={worker.bloodGroup || "O+"} />
            </div>
          )}

          {activeTab === 'attendance' && (
            <div className="space-y-6">
              {/* Today's Timestamps */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl">
                  <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider mb-1">Work Start Time (Check-IN)</p>
                  <p className="text-lg font-bold font-mono text-emerald-300">
                    {worker.todayCheckIn ? formatTimeToIST(worker.todayCheckIn, { includeSeconds: true }) : "Not Checked IN Today"}
                  </p>
                </div>
                <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-xl">
                  <p className="text-[10px] font-bold text-amber-400 uppercase tracking-wider mb-1">Work Ending Time (Check-OUT)</p>
                  <p className="text-lg font-bold font-mono text-amber-300">
                    {worker.todayCheckOut ? formatTimeToIST(worker.todayCheckOut, { includeSeconds: true }) : "Not Checked OUT Today"}
                  </p>
                </div>
              </div>

              {/* Attendance Log History */}
              <div>
                <h3 className="text-xs font-bold text-white/70 uppercase tracking-wider mb-3">Attendance Log History</h3>
                {worker.attendanceRecords && worker.attendanceRecords.length > 0 ? (
                  <div className="space-y-2">
                    {worker.attendanceRecords.map((rec, i) => (
                      <div key={i} className="p-3 bg-white/[0.02] border border-white/[0.06] rounded-xl flex items-center justify-between text-xs">
                        <div>
                          <p className="font-semibold text-white">{rec.date}</p>
                          <p className="text-white/40">{rec.checkIn ? `Check-IN: ${rec.checkIn}` : rec.checkOut ? `Check-OUT: ${rec.checkOut}` : 'Logged'}</p>
                        </div>
                        <Badge className={rec.checkIn ? "bg-emerald-500/10 text-emerald-400 border-none" : "bg-amber-500/10 text-amber-400 border-none"}>
                          {rec.checkIn ? 'Check-IN' : 'Check-OUT'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-white/50 text-sm text-center py-8">
                    <Clock className="w-8 h-8 mx-auto mb-3 opacity-20" />
                    No attendance logs recorded yet.
                  </div>
                )}
              </div>
            </div>
          )}
          
          {activeTab === 'assignments' && (
            <div className="space-y-6">
              {/* Current Active Assignment */}
              {worker.currentAssignment ? (
                <div className="p-4 border border-emerald-500/20 bg-emerald-500/5 rounded-xl">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-wider">Current Active Assignment</h3>
                    <Badge className="bg-emerald-500/20 text-emerald-300 border-none text-[10px]">ACTIVE</Badge>
                  </div>
                  <p className="text-white font-bold text-base">Machine {worker.currentAssignment.machineId}</p>
                  <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-emerald-500/10 text-xs">
                    <div>
                      <span className="text-white/40 block">Operation</span>
                      <span className="text-white font-medium">{worker.currentAssignment.operation}</span>
                    </div>
                    <div>
                      <span className="text-white/40 block">Order / Project</span>
                      <span className="text-white font-medium">{worker.currentAssignment.productionOrder || 'N/A'} ({worker.currentAssignment.project})</span>
                    </div>
                    <div>
                      <span className="text-white/40 block mt-2">Work Start Time</span>
                      <span className="text-emerald-400 font-mono font-semibold">
                        {worker.currentAssignment.checkInTime ? formatTimeToIST(worker.currentAssignment.checkInTime) : 'Not Checked IN'}
                      </span>
                    </div>
                    <div>
                      <span className="text-white/40 block mt-2">Work Ending Time</span>
                      <span className="text-amber-400 font-mono font-semibold">
                        {worker.currentAssignment.checkOutTime ? formatTimeToIST(worker.currentAssignment.checkOutTime) : 'In Progress'}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-6 text-white/50 text-sm bg-white/[0.02] border border-white/[0.05] rounded-xl">
                  <Wrench className="w-6 h-6 mx-auto mb-2 opacity-30" />
                  No active machine assignment.
                </div>
              )}

              {/* Worker Daily Work History */}
              <div>
                <h3 className="text-xs font-bold text-white/70 uppercase tracking-wider mb-3">Daily Operations & Task History</h3>
                {worker.history && worker.history.length > 0 ? (
                  <div className="space-y-2.5">
                    {worker.history.map((item) => (
                      <div key={item.id} className="p-3.5 bg-white/[0.02] border border-white/[0.06] rounded-xl text-xs space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-white text-sm">{item.operationName}</span>
                          <span className="text-white/40 text-[10px] font-mono">{item.date}</span>
                        </div>
                        <div className="flex items-center gap-3 text-white/60">
                          <span>Order: <strong className="text-white">{item.productionOrder}</strong></span>
                          <span>·</span>
                          <span>Machine: <strong className="text-blue-400 font-mono">{item.machineCode}</strong></span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] pt-1 text-white/40 border-t border-white/5">
                          <span>Start: <strong className="text-emerald-400 font-mono">{item.startTime || '—'}</strong></span>
                          <span>End: <strong className="text-amber-400 font-mono">{item.endTime || 'In Progress'}</strong></span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-white/40 text-xs text-center py-6 italic">No previous work history recorded.</div>
                )}
              </div>
            </div>
          )}
          
          {activeTab === 'production' && (
            <div className="text-white/50 text-sm text-center py-12">
              <Package className="w-8 h-8 mx-auto mb-3 opacity-20" />
              Daily production targets and completed pieces will appear here.
            </div>
          )}
        </div>
      </div>
        </>
      )}
    </div>
  );
}

function ProfileField({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-muted/30 border border-border p-3 rounded-lg">
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">{label}</p>
      <p className="text-sm font-medium text-foreground">{value}</p>
    </div>
  );
}
