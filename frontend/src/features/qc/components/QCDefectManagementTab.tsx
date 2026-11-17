import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Filter,
  User,
  Wrench,
  Search,
  ArrowRight,
  ShieldCheck,
  ChevronRight,
  XCircle,
  Eye,
  RefreshCw,
  FileCheck2
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useQCDefects, useQCDefectCategories, useQCMutations } from '../hooks/useQCData';
import { useWorkers } from '../../worker/hooks/useWorkers';
import type { QCDefectRecord } from '../types/qc.types';

export function QCDefectManagementTab() {
  const { data: defects = [], isLoading } = useQCDefects();
  const { data: categories = [] } = useQCDefectCategories();
  const { data: workers = [] } = useWorkers();
  const { updateDefect } = useQCMutations();

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');

  // Selected defect for action / status update modal
  const [selectedDefect, setSelectedDefect] = useState<QCDefectRecord | null>(null);
  const [newStatus, setNewStatus] = useState<string>('UNDER_CORRECTION');
  const [assignedWorkerId, setAssignedWorkerId] = useState<number | undefined>(undefined);
  const [correctiveAction, setCorrectiveAction] = useState<string>('');
  const [reworkVerifiedQty, setReworkVerifiedQty] = useState<number>(0);
  const [remarks, setRemarks] = useState<string>('');

  const openActionModal = (defect: QCDefectRecord) => {
    setSelectedDefect(defect);
    setNewStatus(defect.status);
    setAssignedWorkerId(defect.assignedToWorkerId || undefined);
    setCorrectiveAction(defect.correctiveAction || '');
    setReworkVerifiedQty(defect.reworkVerifiedQty || 0);
    setRemarks(defect.remarks || '');
  };

  const handleSaveDefectUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDefect) return;

    try {
      await updateDefect.mutateAsync({
        id: selectedDefect.id,
        data: {
          status: newStatus,
          assignedToWorkerId: assignedWorkerId,
          correctiveAction: correctiveAction.trim() || undefined,
          reworkVerifiedQty: Number(reworkVerifiedQty),
          remarks: remarks.trim() || undefined
        }
      });
      toast.success(`Defect updated to ${newStatus}`);
      setSelectedDefect(null);
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || 'Failed to update defect');
    }
  };

  // Filtered defects
  const filteredDefects = defects.filter((d: any) => {
    const defectTitle = d.defectName || d.categoryName || '';
    const loc = d.locationOnGarment || d.garmentLocation || '';
    const matchesSearch =
      defectTitle.toLowerCase().includes(search.toLowerCase()) ||
      (d.session?.sessionNumber && d.session.sessionNumber.toLowerCase().includes(search.toLowerCase())) ||
      (d.session?.bundle?.bundleNumber && d.session.bundle.bundleNumber.toLowerCase().includes(search.toLowerCase())) ||
      loc.toLowerCase().includes(search.toLowerCase());

    const matchesStatus = statusFilter === 'ALL' || d.status === statusFilter;
    const matchesSeverity = severityFilter === 'ALL' || d.severity === severityFilter;

    return matchesSearch && matchesStatus && matchesSeverity;
  });

  const getStatusBadge = (status: string) => {
    const badges: Record<string, { bg: string; text: string; border: string }> = {
      OPEN: { bg: 'bg-rose-500/15', text: 'text-rose-400', border: 'border-rose-500/30' },
      ASSIGNED: { bg: 'bg-blue-500/15', text: 'text-blue-400', border: 'border-blue-500/30' },
      UNDER_CORRECTION: { bg: 'bg-amber-500/15', text: 'text-amber-400', border: 'border-amber-500/30' },
      READY_FOR_REINSPECTION: { bg: 'bg-purple-500/15', text: 'text-purple-400', border: 'border-purple-500/30' },
      REINSPECTED: { bg: 'bg-indigo-500/15', text: 'text-indigo-400', border: 'border-indigo-500/30' },
      RESOLVED: { bg: 'bg-emerald-500/15', text: 'text-emerald-400', border: 'border-emerald-500/30' },
      CLOSED: { bg: 'bg-zinc-800', text: 'text-zinc-400', border: 'border-zinc-700' }
    };
    const b = badges[status] || badges.OPEN;
    return (
      <span className={cn('px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono border uppercase tracking-wider', b.bg, b.text, b.border)}>
        {status.replace(/_/g, ' ')}
      </span>
    );
  };

  const getSeverityBadge = (severity: string) => {
    const config: Record<string, string> = {
      CRITICAL: 'bg-rose-950 text-rose-300 border-rose-500/40',
      MAJOR: 'bg-amber-950 text-amber-300 border-amber-500/40',
      MINOR: 'bg-zinc-800 text-zinc-300 border-zinc-700'
    };
    const c = config[severity] || config.MINOR;
    return (
      <span className={cn('px-2 py-0.5 rounded text-[10px] font-bold font-mono border uppercase', c)}>
        {severity}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* ── Top Header & Stats ── */}
      <div className="bg-zinc-900 border border-white/10 rounded-2xl p-5 shadow-lg">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-extrabold text-white">Garment Defect Management & Corrective Actions</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono text-xs font-bold border border-amber-500/30">
                  {defects.length} Total Defects
                </span>
              </div>
              <p className="text-xs text-white/50 mt-0.5">
                Track full defect lifecycle (Open → Assigned → Under Correction → Reinspection → Resolved → Closed) with rework logging.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <div className="bg-zinc-950 px-3 py-1.5 rounded-xl border border-rose-500/30 text-rose-300 font-mono font-bold">
              Open: {defects.filter((d) => d.status === 'OPEN' || d.status === 'ASSIGNED').length}
            </div>
            <div className="bg-zinc-950 px-3 py-1.5 rounded-xl border border-amber-500/30 text-amber-300 font-mono font-bold">
              In Rework: {defects.filter((d) => d.status === 'UNDER_CORRECTION' || d.status === 'READY_FOR_REINSPECTION').length}
            </div>
            <div className="bg-zinc-950 px-3 py-1.5 rounded-xl border border-emerald-500/30 text-emerald-300 font-mono font-bold">
              Resolved: {defects.filter((d) => d.status === 'RESOLVED' || d.status === 'CLOSED').length}
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="mt-4 pt-4 border-t border-white/5 flex flex-col md:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-white/40 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search defect, bundle number, or session ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-white/30 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-medium focus:outline-none focus:border-amber-500"
            >
              <option value="ALL">All Statuses</option>
              <option value="OPEN">Open</option>
              <option value="ASSIGNED">Assigned</option>
              <option value="UNDER_CORRECTION">Under Correction</option>
              <option value="READY_FOR_REINSPECTION">Ready For Reinspection</option>
              <option value="REINSPECTED">Reinspected</option>
              <option value="RESOLVED">Resolved</option>
              <option value="CLOSED">Closed</option>
            </select>

            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-medium focus:outline-none focus:border-amber-500"
            >
              <option value="ALL">All Severities</option>
              <option value="CRITICAL">Critical</option>
              <option value="MAJOR">Major</option>
              <option value="MINOR">Minor</option>
            </select>
          </div>
        </div>
      </div>

      {/* ── Defect Records Table ── */}
      <div className="bg-zinc-900 border border-white/10 rounded-2xl overflow-hidden shadow-lg">
        {filteredDefects.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-emerald-400/40 mx-auto" />
            <p className="text-sm font-semibold text-white">No Defects Found</p>
            <p className="text-xs text-white/40 max-w-sm mx-auto">
              No defect records match the selected filters or no defects have been discovered during inspections yet.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-white/80">
              <thead className="bg-zinc-950/80 border-b border-white/10 text-[10px] uppercase font-bold text-white/50 tracking-wider">
                <tr>
                  <th className="py-3 px-4">Defect & Severity</th>
                  <th className="py-3 px-4">Production & Bundle</th>
                  <th className="py-3 px-4">Location on Garment</th>
                  <th className="py-3 px-4 text-center">Defect Pcs</th>
                  <th className="py-3 px-4 text-center">Rework Verified</th>
                  <th className="py-3 px-4">Assigned Worker</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredDefects.map((d) => (
                  <tr key={d.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        {getSeverityBadge(d.severity)}
                        <div>
                          <strong className="text-white block">{d.defectName}</strong>
                          <span className="text-[10px] text-white/40 font-mono">
                            {d.category?.name || 'Category'}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-mono">
                      <div className="text-white font-bold">{d.session?.bundle?.bundleNumber || 'BND-N/A'}</div>
                      <div className="text-[10px] text-white/40">
                        {d.session?.productionOrder?.orderNumber || 'PO-N/A'} • {d.session?.position || 'Station'}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="text-white font-medium">{d.locationOnGarment || 'Not specified'}</span>
                      {d.remarks && (
                        <p className="text-[10px] text-white/40 italic line-clamp-1 mt-0.5">{d.remarks}</p>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-center font-bold font-mono text-rose-300">
                      {d.defectQty}
                    </td>

                    <td className="py-3.5 px-4 text-center font-bold font-mono text-emerald-300">
                      {d.reworkVerifiedQty || 0}
                    </td>

                    <td className="py-3.5 px-4">
                      {d.assignedToWorker ? (
                        <span className="text-white font-medium">
                          {d.assignedToWorker.firstName} {d.assignedToWorker.lastName}
                        </span>
                      ) : (
                        <span className="text-white/30 italic">Unassigned</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4">{getStatusBadge(d.status)}</td>

                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openActionModal(d)}
                        className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold border border-white/10 transition-colors inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Wrench className="w-3.5 h-3.5 text-amber-400" />
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Defect Management & Corrective Action Modal ── */}
      {selectedDefect && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-white/10 rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400">
                  <Wrench className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">
                    Defect Action & Rework Verification
                  </h3>
                  <p className="text-xs text-white/50">
                    {selectedDefect.defectName} ({selectedDefect.severity}) — Bundle:{' '}
                    <span className="font-mono text-white">
                      {selectedDefect.session?.bundle?.bundleNumber}
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDefect(null)}
                className="text-white/40 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveDefectUpdate} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {/* Status Selector */}
                <div>
                  <label className="text-xs font-bold text-white/70 block mb-1">
                    Lifecycle Status
                  </label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-medium focus:outline-none focus:border-amber-500"
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="ASSIGNED">ASSIGNED</option>
                    <option value="UNDER_CORRECTION">UNDER CORRECTION</option>
                    <option value="READY_FOR_REINSPECTION">READY FOR REINSPECTION</option>
                    <option value="REINSPECTED">REINSPECTED</option>
                    <option value="RESOLVED">RESOLVED</option>
                    <option value="CLOSED">CLOSED</option>
                  </select>
                </div>

                {/* Assigned Worker */}
                <div>
                  <label className="text-xs font-bold text-white/70 block mb-1">
                    Assign Worker for Rework
                  </label>
                  <select
                    value={assignedWorkerId || ''}
                    onChange={(e) => setAssignedWorkerId(e.target.value ? Number(e.target.value) : undefined)}
                    className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-medium focus:outline-none focus:border-amber-500"
                  >
                    <option value="">-- Unassigned --</option>
                    {workers.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.firstName} {w.lastName} ({w.employeeCode})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Rework Verified Count */}
              <div>
                <label className="text-xs font-bold text-white/70 block mb-1">
                  Rework Pieces Verified / Corrected
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min={0}
                    max={selectedDefect.defectQty}
                    value={reworkVerifiedQty}
                    onChange={(e) => setReworkVerifiedQty(Number(e.target.value))}
                    className="w-32 bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white focus:outline-none focus:border-emerald-500"
                  />
                  <span className="text-xs text-white/50">
                    out of <strong className="text-rose-300 font-mono">{selectedDefect.defectQty}</strong> defective pieces
                  </span>
                </div>
              </div>

              {/* Corrective Action Description */}
              <div>
                <label className="text-xs font-bold text-white/70 block mb-1">
                  Corrective Action Taken
                </label>
                <textarea
                  rows={2}
                  value={correctiveAction}
                  onChange={(e) => setCorrectiveAction(e.target.value)}
                  placeholder="e.g. Unpicked collar seam, re-stitched with proper needle tension, ironed out..."
                  className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500 resize-none"
                />
              </div>

              {/* Additional Remarks */}
              <div>
                <label className="text-xs font-bold text-white/70 block mb-1">
                  QC Follow-Up Remarks
                </label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="e.g. Verified 100% defect-free upon re-inspection"
                  className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/5">
                <button
                  type="button"
                  onClick={() => setSelectedDefect(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-white/60 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateDefect.isPending}
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow-lg shadow-amber-950/40 cursor-pointer"
                >
                  Save Defect Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
