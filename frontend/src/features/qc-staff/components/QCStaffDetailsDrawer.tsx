import React from 'react';
import { X, ShieldCheck, User, Phone, Mail, Award, MapPin, Clock, CreditCard, Calendar, Activity, CheckCircle, AlertCircle, Layers, FileText } from 'lucide-react';
import { useQCStaffDetails } from '../hooks/useQCStaff';

interface QCStaffDetailsDrawerProps {
  staffId: number | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit: () => void;
}

export function QCStaffDetailsDrawer({ staffId, isOpen, onClose, onEdit }: QCStaffDetailsDrawerProps) {
  const { data: staff, isLoading } = useQCStaffDetails(staffId || undefined);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity" onClick={onClose} />
      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-zinc-900 border-l border-white/10 shadow-2xl flex flex-col">
          {/* Drawer Header */}
          <div className="px-6 py-5 border-b border-white/10 bg-zinc-950/80 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-white">QC Inspector Profile</h3>
                <p className="text-xs text-white/50">Comprehensive quality inspector details & assignment history</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Drawer Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center h-48 space-y-3">
                <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
                <p className="text-xs text-white/40">Loading inspector profile...</p>
              </div>
            ) : !staff ? (
              <p className="text-sm text-white/50 text-center py-10">Staff member not found.</p>
            ) : (
              <>
                {/* RFID Badge Card Preview */}
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-purple-900/60 via-zinc-900 to-indigo-950/80 border border-purple-500/30 p-5 shadow-xl">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider bg-purple-500/30 text-purple-200 border border-purple-400/30">
                        {staff.employmentStatus}
                      </span>
                      <h4 className="mt-2 text-lg font-black text-white">{staff.name}</h4>
                      <p className="text-xs text-purple-300 font-semibold">{staff.designation}</p>
                    </div>
                    <div className="text-right font-mono">
                      <p className="text-xs text-white/40">STAFF ID</p>
                      <p className="text-sm font-black text-purple-300">{staff.staffId}</p>
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 text-pink-300 font-mono">
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>{staff.nfcCardId || 'NO RFID CARD'}</span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        staff.status === 'ACTIVE'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-red-500/20 text-red-300 border border-red-500/30'
                      }`}
                    >
                      {staff.status}
                    </span>
                  </div>
                </div>

                {/* Key Metrics */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="p-3 rounded-xl bg-zinc-950 border border-white/10 text-center">
                    <p className="text-[10px] font-bold text-white/50 uppercase">Active Plans</p>
                    <p className="text-lg font-black text-white mt-0.5">
                      {staff.allocations?.filter((a: any) => a.status === 'ACTIVE').length || 0}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-zinc-950 border border-white/10 text-center">
                    <p className="text-[10px] font-bold text-white/50 uppercase">Inspections</p>
                    <p className="text-lg font-black text-purple-400 mt-0.5">
                      {staff.inspectionSessions?.length || 0}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-zinc-950 border border-white/10 text-center">
                    <p className="text-[10px] font-bold text-white/50 uppercase">Defects</p>
                    <p className="text-lg font-black text-amber-400 mt-0.5">
                      {staff.defectsDetected?.length || 0}
                    </p>
                  </div>
                </div>

                {/* Information Breakdown */}
                <div className="space-y-3">
                  <h5 className="text-xs font-bold text-white/60 uppercase tracking-wider">Contact & Location</h5>
                  <div className="p-4 rounded-xl bg-zinc-950 border border-white/10 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-white/50 flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-blue-400" />
                        Phone:
                      </span>
                      <span className="font-medium text-white">{staff.phone || '—'}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-white/50 flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-blue-400" />
                        Email:
                      </span>
                      <span className="font-medium text-white">{staff.email || '—'}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-white/50 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                        Location:
                      </span>
                      <span className="font-medium text-white">
                        {staff.unitName} {staff.floor ? `• Floor ${staff.floor.floorNumber}` : ''} {staff.hallName ? `• ${staff.hallName}` : ''}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-white/50 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-cyan-400" />
                        Assigned Shift:
                      </span>
                      <span className="font-medium text-white">
                        {staff.assignedShift ? `${staff.assignedShift.shiftName} (${staff.assignedShift.startTime} - ${staff.assignedShift.endTime})` : 'Rotational / Unset'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-white/50 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                        Joining Date:
                      </span>
                      <span className="font-medium text-white">
                        {new Date(staff.joiningDate).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Active Project Allocations */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h5 className="text-xs font-bold text-white/60 uppercase tracking-wider">Project Allocations</h5>
                    <span className="text-[11px] text-purple-400 font-semibold">
                      {staff.allocations?.length || 0} total
                    </span>
                  </div>
                  {(!staff.allocations || staff.allocations.length === 0) ? (
                    <div className="p-4 rounded-xl bg-zinc-950/60 border border-white/5 text-center text-xs text-white/40">
                      No project allocations currently active. Ready for planning assignment.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {staff.allocations.map((alloc: any) => (
                        <div
                          key={alloc.id}
                          className="p-3 rounded-xl bg-zinc-950 border border-white/10 flex items-center justify-between"
                        >
                          <div>
                            <p className="text-xs font-extrabold text-white">
                              {alloc.productionOrder?.orderNumber || 'Production Plan'}
                            </p>
                            <p className="text-[11px] text-white/50">
                              {alloc.productionOrder?.styleName} • {alloc.unitName}
                            </p>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              alloc.status === 'ACTIVE'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-zinc-800 text-white/50'
                            }`}
                          >
                            {alloc.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Remarks */}
                {staff.remarks && (
                  <div className="space-y-1.5">
                    <h5 className="text-xs font-bold text-white/60 uppercase tracking-wider">Remarks</h5>
                    <div className="p-3 rounded-xl bg-zinc-950 border border-white/10 text-xs text-white/70 italic">
                      "{staff.remarks}"
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Drawer Footer */}
          <div className="p-4 border-t border-white/10 bg-zinc-950/80 flex items-center justify-end gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-white/10 text-xs font-semibold text-white/70 hover:text-white hover:bg-white/5 transition-colors"
            >
              Close
            </button>
            <button
              onClick={() => {
                onClose();
                onEdit();
              }}
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-all shadow-md shadow-purple-600/30"
            >
              Edit Inspector
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
