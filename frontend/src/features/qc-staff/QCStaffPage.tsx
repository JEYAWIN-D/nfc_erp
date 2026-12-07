import React, { useState, useMemo } from 'react';
import {
  ShieldCheck,
  Plus,
  Search,
  Filter,
  Users,
  CheckCircle2,
  Layers,
  Sparkles,
  MapPin,
  Clock,
  CreditCard,
  Edit2,
  Trash2,
  Eye,
  ExternalLink,
  RefreshCw,
  Building2,
  Award,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useQCStaffList, useQCStaffStats, useQCStaffMutations } from './hooks/useQCStaff';
import { useShifts } from '@/features/shift/hooks/useShifts';
import { AddQCStaffDialog } from './components/AddQCStaffDialog';
import { EditQCStaffDialog } from './components/EditQCStaffDialog';
import { QCStaffDetailsDrawer } from './components/QCStaffDetailsDrawer';
import type { QCStaff } from './types/qc-staff.types';

export default function QCStaffPage() {
  const [search, setSearch] = useState('');
  const [selectedUnit, setSelectedUnit] = useState<string>('ALL');
  const [selectedShiftId, setSelectedShiftId] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editStaff, setEditStaff] = useState<QCStaff | null>(null);
  const [detailStaffId, setDetailStaffId] = useState<number | null>(null);

  const { data: shifts = [] } = useShifts();
  const { data: stats } = useQCStaffStats();
  const { deleteStaff, updatePresence, isDeleting, isUpdatingPresence } = useQCStaffMutations();

  const queryParams = useMemo(() => {
    const params: any = {};
    if (search.trim()) params.search = search.trim();
    if (selectedUnit !== 'ALL') params.unitName = selectedUnit;
    if (selectedShiftId !== 'ALL') params.assignedShiftId = Number(selectedShiftId);
    if (selectedStatus !== 'ALL') params.status = selectedStatus;
    return params;
  }, [search, selectedUnit, selectedShiftId, selectedStatus]);

  const { data: staffList = [], isLoading, refetch } = useQCStaffList(queryParams);

  const handleDelete = async (staff: QCStaff) => {
    if (window.confirm(`Are you sure you want to deactivate or remove QC Inspector "${staff.name}" (${staff.staffId})?`)) {
      await deleteStaff(staff.id);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white p-6 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-600/30">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-black tracking-tight text-white">QC Staff Management</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-purple-500/20 text-purple-300 border border-purple-500/30">
                Independent Roster
              </span>
            </div>
            <p className="text-xs text-white/50 mt-0.5">
              Dedicated Quality Control inspectors (50+ staff), RFID credentials & plant allocations separate from sewing operators
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/planning/center"
            className="px-3.5 py-2 rounded-xl bg-zinc-900 border border-white/10 text-xs font-bold text-white/70 hover:text-white hover:bg-white/5 transition-colors flex items-center gap-2"
          >
            <Layers className="w-3.5 h-3.5 text-purple-400" />
            Planning Allocations
          </Link>
          <button
            onClick={() => setIsAddOpen(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg shadow-purple-600/25 transition-all flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add QC Staff Member
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-zinc-900/80 border border-white/10 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-white/50 uppercase tracking-wider">Total QC Staff</p>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-white mt-2">{stats?.totalStaff ?? staffList.length}</p>
          <p className="text-[11px] text-white/40 mt-1">Dedicated quality inspectors</p>
          <div className="absolute right-0 bottom-0 translate-x-2 translate-y-2 opacity-5 pointer-events-none">
            <ShieldCheck className="w-24 h-24" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-900/80 border border-white/10 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-white/50 uppercase tracking-wider">Active Status</p>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-emerald-400 mt-2">
            {stats?.activeStaff ?? staffList.filter((s) => s.status === 'ACTIVE').length}
          </p>
          <p className="text-[11px] text-emerald-400/60 mt-1">Ready for production duties</p>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-900/80 border border-white/10 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-white/50 uppercase tracking-wider">Allocated to Plans</p>
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-blue-400 mt-2">
            {stats?.allocatedCount ?? staffList.filter((s) => s.allocations && s.allocations.length > 0).length}
          </p>
          <p className="text-[11px] text-blue-400/60 mt-1">Currently on floor positions</p>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-900/80 border border-white/10 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-white/50 uppercase tracking-wider">Available Staff</p>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-amber-400 mt-2">
            {stats?.availableCount ?? staffList.filter((s) => s.status === 'ACTIVE' && (!s.allocations || s.allocations.length === 0)).length}
          </p>
          <p className="text-[11px] text-amber-400/60 mt-1">Available for new assignments</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-zinc-900/60 border border-white/10 flex flex-col md:flex-row items-center gap-3 justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
          <input
            type="text"
            placeholder="Search by ID, name, RFID card, or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-zinc-950 border border-white/10 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder:text-white/30 focus:outline-none focus:border-purple-500 transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          {/* Unit Filter */}
          <select
            value={selectedUnit}
            onChange={(e) => setSelectedUnit(e.target.value)}
            className="bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white/80 focus:outline-none focus:border-purple-500"
          >
            <option value="ALL">All Factory Units</option>
            <option value="Unit 1">Unit 1 (Tirupur)</option>
            <option value="Unit 2">Unit 2 (Avinashi)</option>
            <option value="Unit 3">Unit 3 (Palladam)</option>
          </select>

          {/* Shift Filter */}
          <select
            value={selectedShiftId}
            onChange={(e) => setSelectedShiftId(e.target.value)}
            className="bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white/80 focus:outline-none focus:border-purple-500"
          >
            <option value="ALL">All Shifts</option>
            {shifts.map((s: any) => (
              <option key={s.id} value={s.id}>
                {s.shiftName}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white/80 focus:outline-none focus:border-purple-500"
          >
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active Only</option>
            <option value="INACTIVE">Inactive Only</option>
          </select>

          <button
            onClick={() => refetch()}
            className="p-2 rounded-xl bg-zinc-950 border border-white/10 text-white/40 hover:text-white hover:bg-white/5 transition-colors"
            title="Refresh List"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Staff Table */}
      <div className="rounded-2xl border border-white/10 bg-zinc-900/60 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 bg-zinc-950/70 text-white/50 font-bold uppercase tracking-wider">
                <th className="py-3.5 px-4">Staff ID</th>
                <th className="py-3.5 px-4">QC Inspector</th>
                <th className="py-3.5 px-4">Designation</th>
                <th className="py-3.5 px-4">Factory / Unit</th>
                <th className="py-3.5 px-4">Assigned Shift</th>
                <th className="py-3.5 px-4">RFID / NFC Card</th>
                <th className="py-3.5 px-4">Presence</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Allocated</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-white/40">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-6 h-6 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
                      <span>Loading QC staff roster...</span>
                    </div>
                  </td>
                </tr>
              ) : staffList.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-white/40">
                    No QC staff members found matching the selected filters.
                  </td>
                </tr>
              ) : (
                staffList.map((staff) => {
                  const isAllocated = staff.allocations && staff.allocations.some((a) => a.status === 'ACTIVE');
                  return (
                    <tr
                      key={staff.id}
                      className="hover:bg-white/[0.02] transition-colors group cursor-pointer"
                      onClick={() => setDetailStaffId(staff.id)}
                    >
                      {/* Staff ID */}
                      <td className="py-3.5 px-4 font-mono font-bold text-purple-300">
                        <span className="px-2 py-1 rounded-lg bg-purple-500/10 border border-purple-500/20">
                          {staff.staffId}
                        </span>
                      </td>

                      {/* Name & Contact */}
                      <td className="py-3.5 px-4">
                        <div>
                          <p className="font-bold text-white group-hover:text-purple-300 transition-colors">
                            {staff.name}
                          </p>
                          <p className="text-[11px] text-white/40 font-mono">{staff.phone || staff.email || 'No contact'}</p>
                        </div>
                      </td>

                      {/* Designation */}
                      <td className="py-3.5 px-4">
                        <span className="font-medium text-white/80">{staff.designation}</span>
                      </td>

                      {/* Unit & Floor */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5 text-white/70">
                          <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
                          <span>{staff.unitName}</span>
                          {staff.floor && <span className="text-white/40">• Floor {staff.floor.floorNumber}</span>}
                        </div>
                      </td>

                      {/* Shift */}
                      <td className="py-3.5 px-4">
                        {staff.assignedShift ? (
                          <div className="flex items-center gap-1.5 text-white/70">
                            <Clock className="w-3 h-3 text-cyan-400 shrink-0" />
                            <span>{staff.assignedShift.shiftName}</span>
                          </div>
                        ) : (
                          <span className="text-white/30">Rotational</span>
                        )}
                      </td>

                      {/* NFC Card ID */}
                      <td className="py-3.5 px-4 font-mono">
                        {staff.nfcCardId ? (
                          <div className="flex items-center gap-1.5 text-pink-300">
                            <CreditCard className="w-3 h-3" />
                            <span>{staff.nfcCardId}</span>
                          </div>
                        ) : (
                          <span className="text-white/20 italic">No Card</span>
                        )}
                      </td>

                      {/* Presence */}
                      <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                        {(() => {
                          const att = String((staff as any).attendanceStatus || 'PRESENT').toUpperCase();
                          const badgeClass =
                            att === 'PRESENT'
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                              : att === 'ON_LEAVE'
                              ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                              : 'bg-rose-500/15 text-rose-300 border-rose-500/30';
                          return (
                            <select
                              value={att === 'ON_LEAVE' || att === 'ABSENT' ? att : 'PRESENT'}
                              disabled={isUpdatingPresence || staff.status !== 'ACTIVE'}
                              onChange={(e) =>
                                updatePresence({
                                  id: staff.id,
                                  attendanceStatus: e.target.value as 'PRESENT' | 'ON_LEAVE' | 'ABSENT',
                                })
                              }
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold border outline-none cursor-pointer ${badgeClass}`}
                            >
                              <option value="PRESENT" className="bg-zinc-900 text-emerald-300">PRESENT</option>
                              <option value="ON_LEAVE" className="bg-zinc-900 text-amber-300">ON LEAVE</option>
                              <option value="ABSENT" className="bg-zinc-900 text-rose-300">ABSENT</option>
                            </select>
                          );
                        })()}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            staff.status === 'ACTIVE'
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : 'bg-red-500/15 text-red-300 border border-red-500/30'
                          }`}
                        >
                          {staff.status}
                        </span>
                      </td>

                      {/* Allocated */}
                      <td className="py-3.5 px-4">
                        {isAllocated ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                            Allocated
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-zinc-800 text-white/40">
                            Available
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setDetailStaffId(staff.id)}
                            className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors"
                            title="View Inspector Profile"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setEditStaff(staff)}
                            className="p-1.5 rounded-lg text-white/40 hover:text-purple-300 hover:bg-white/10 transition-colors"
                            title="Edit QC Staff"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(staff)}
                            disabled={isDeleting}
                            className="p-1.5 rounded-lg text-white/40 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                            title="Deactivate / Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer info */}
        <div className="px-4 py-3 border-t border-white/10 bg-zinc-950/60 flex items-center justify-between text-xs text-white/40">
          <span>
            Showing <strong className="text-white">{staffList.length}</strong> QC Inspectors
          </span>
          <span>Independent QC Module • Garments ERP</span>
        </div>
      </div>

      {/* Dialogs & Drawers */}
      <AddQCStaffDialog isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} />
      <EditQCStaffDialog isOpen={!!editStaff} onClose={() => setEditStaff(null)} staff={editStaff} />
      <QCStaffDetailsDrawer
        staffId={detailStaffId}
        isOpen={!!detailStaffId}
        onClose={() => setDetailStaffId(null)}
        onEdit={() => {
          const s = (staffList || []).find((item) => item.id === detailStaffId);
          if (s) setEditStaff(s);
        }}
      />
    </div>
  );
}
