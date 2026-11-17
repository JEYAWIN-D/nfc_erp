import React, { useState } from 'react';
import {
  X,
  ArrowRightLeft,
  Clock,
  Layers,
  CheckCircle2,
  AlertTriangle,
  Cpu,
  Users,
  FileText,
  ShieldCheck,
  Send,
} from 'lucide-react';
import { toast } from 'sonner';
import apiClient from '@/services/axios';
import { useShifts } from '../hooks/useShifts';
import { useProductionOrders } from '@/features/production-order/hooks/useProductionOrderData';

interface ShiftHandoverDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function ShiftHandoverDialog({ isOpen, onClose, onSuccess }: ShiftHandoverDialogProps) {
  const { data: shifts = [] } = useShifts();
  const { orders = [] } = useProductionOrders();

  const [fromShiftId, setFromShiftId] = useState<number>(shifts[0] ? Number(shifts[0].id) : 1);
  const [toShiftId, setToShiftId] = useState<number>(shifts[1] ? Number(shifts[1].id) : 2);
  const [productionOrderId, setProductionOrderId] = useState<number | undefined>(
    orders[0] ? Number(orders[0].id) : undefined
  );

  const [completedUnits, setCompletedUnits] = useState<number>(450);
  const [completedBundles, setCompletedBundles] = useState<number>(38);
  const [pendingBundles, setPendingBundles] = useState<number>(12);
  const [qcVerifiedBundles, setQcVerifiedBundles] = useState<number>(35);
  const [defectiveBundles, setDefectiveBundles] = useState<number>(3);
  const [activeMachines, setActiveMachines] = useState<number>(24);
  const [totalStaffPresent, setTotalStaffPresent] = useState<number>(28);

  const [outgoingSupervisor, setOutgoingSupervisor] = useState<string>('R. Sundar (Shift A Incharge)');
  const [incomingSupervisor, setIncomingSupervisor] = useState<string>('K. Murugan (Shift B Incharge)');
  const [handoverNotes, setHandoverNotes] = useState<string>(
    'Collar stitching batch B-012 completed. Operation 3 running smoothly. Sleeve attachment line handed over with 12 bundles staged.'
  );
  const [machineStatusNotes, setMachineStatusNotes] = useState<string>(
    'Machine MCH-004 needle replaced at 14:15. All 24 line machines operational.'
  );

  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await apiClient.post('/shifts/handover', {
        shiftId: fromShiftId,
        fromShiftId,
        toShiftId,
        productionOrderId: productionOrderId ? Number(productionOrderId) : undefined,
        completedUnits: Number(completedUnits),
        completedBundles: Number(completedBundles),
        pendingBundles: Number(pendingBundles),
        qcVerifiedBundles: Number(qcVerifiedBundles),
        defectiveBundles: Number(defectiveBundles),
        activeMachines: Number(activeMachines),
        totalStaffPresent: Number(totalStaffPresent),
        outgoingSupervisor,
        incomingSupervisor,
        handoverNotes,
        machineStatusNotes,
        status: 'COMPLETED',
      });
      toast.success('Production Shift Handover Logged Successfully!');
      onSuccess?.();
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Failed to submit shift handover');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-zinc-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-zinc-950/80">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">Log Production Shift Handover</h3>
              <p className="text-xs text-white/50">Capture end-of-shift metrics, bundles, QC verifications & continuity notes</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar">
          {/* Shift Selection: From -> To */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-zinc-950 border border-white/10">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                Outgoing Shift (Ending)
              </label>
              <select
                value={fromShiftId}
                onChange={(e) => setFromShiftId(Number(e.target.value))}
                className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white font-medium focus:outline-none focus:border-cyan-500"
              >
                {shifts.map((s: any) => (
                  <option key={s.id} value={s.id}>
                    {s.shiftName} ({s.startTime} - {s.endTime})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-emerald-400" />
                Incoming Shift (Starting)
              </label>
              <select
                value={toShiftId}
                onChange={(e) => setToShiftId(Number(e.target.value))}
                className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white font-medium focus:outline-none focus:border-emerald-500"
              >
                {shifts.map((s: any) => (
                  <option key={s.id} value={s.id}>
                    {s.shiftName} ({s.startTime} - {s.endTime})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Active Production Order */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-purple-400" />
              Related Production Plan / Order
            </label>
            <select
              value={productionOrderId || ''}
              onChange={(e) => setProductionOrderId(e.target.value ? Number(e.target.value) : undefined)}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white font-medium focus:outline-none focus:border-purple-500"
            >
              <option value="">-- General Factory Shift Handover --</option>
              {orders.map((o: any) => (
                <option key={o.id} value={o.id}>
                  {o.orderNumber} — {o.customerName || o.buyerName} ({o.styleNumber}) • Qty: {o.targetQuantity || o.plannedQuantity}
                </option>
              ))}
            </select>
          </div>

          {/* Metrics Grid: Units & Bundles */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-white/70 uppercase tracking-wider">
              Shift Production & QC Output Metrics
            </label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-zinc-950 border border-white/10 space-y-1">
                <span className="text-[10px] text-white/50 font-bold uppercase block">Completed Units</span>
                <input
                  type="number"
                  min="0"
                  value={completedUnits}
                  onChange={(e) => setCompletedUnits(Number(e.target.value))}
                  className="w-full bg-transparent text-lg font-black text-white focus:outline-none"
                />
              </div>

              <div className="p-3 rounded-xl bg-zinc-950 border border-white/10 space-y-1">
                <span className="text-[10px] text-white/50 font-bold uppercase block">Completed Bundles</span>
                <input
                  type="number"
                  min="0"
                  value={completedBundles}
                  onChange={(e) => setCompletedBundles(Number(e.target.value))}
                  className="w-full bg-transparent text-lg font-black text-emerald-400 focus:outline-none"
                />
              </div>

              <div className="p-3 rounded-xl bg-zinc-950 border border-white/10 space-y-1">
                <span className="text-[10px] text-white/50 font-bold uppercase block">Pending Bundles</span>
                <input
                  type="number"
                  min="0"
                  value={pendingBundles}
                  onChange={(e) => setPendingBundles(Number(e.target.value))}
                  className="w-full bg-transparent text-lg font-black text-amber-400 focus:outline-none"
                />
              </div>

              <div className="p-3 rounded-xl bg-zinc-950 border border-white/10 space-y-1">
                <span className="text-[10px] text-white/50 font-bold uppercase block">QC Verified / Defects</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    value={qcVerifiedBundles}
                    onChange={(e) => setQcVerifiedBundles(Number(e.target.value))}
                    className="w-1/2 bg-transparent text-base font-black text-purple-300 focus:outline-none"
                    title="QC Verified Bundles"
                  />
                  <span className="text-white/30">/</span>
                  <input
                    type="number"
                    min="0"
                    value={defectiveBundles}
                    onChange={(e) => setDefectiveBundles(Number(e.target.value))}
                    className="w-1/2 bg-transparent text-base font-black text-red-400 focus:outline-none"
                    title="Defective Bundles"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Supervisors In Charge */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-cyan-400" />
                Outgoing Supervisor Name *
              </label>
              <input
                type="text"
                required
                value={outgoingSupervisor}
                onChange={(e) => setOutgoingSupervisor(e.target.value)}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-emerald-400" />
                Incoming Supervisor Name
              </label>
              <input
                type="text"
                value={incomingSupervisor}
                onChange={(e) => setIncomingSupervisor(e.target.value)}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Notes: Continuity & Machine Status */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-purple-400" />
                Shift Continuity & Production Handover Remarks
              </label>
              <textarea
                rows={2}
                value={handoverNotes}
                onChange={(e) => setHandoverNotes(e.target.value)}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-amber-400" />
                Machine Operational & Maintenance Notes
              </label>
              <textarea
                rows={2}
                value={machineStatusNotes}
                onChange={(e) => setMachineStatusNotes(e.target.value)}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="pt-4 border-t border-white/10 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl border border-white/10 text-xs font-semibold text-white/70 hover:text-white hover:bg-white/5 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-bold shadow-lg shadow-cyan-900/30 transition-all flex items-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Saving Handover...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Confirm & Log Handover
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
