import React, { useState, useMemo } from 'react';
import { X, Printer, ShieldCheck, Download, Layers, Calendar, Clock, FileText, CheckCircle2 } from 'lucide-react';
import { useQCAllocations } from '@/features/qc/hooks/useQCData';
import { useShifts } from '@/features/shift/hooks/useShifts';

interface ProductionPlanPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: any;
  assignments?: Record<number, any[]>;
  operations?: any[];
  selectedShiftId?: number;
}

export function ProductionPlanPrintModal({
  isOpen,
  onClose,
  order,
  assignments = {},
  operations = [],
  selectedShiftId,
}: ProductionPlanPrintModalProps) {
  const [paperFormat, setPaperFormat] = useState<'A4_LANDSCAPE' | 'A4_PORTRAIT' | 'A3_LANDSCAPE'>('A4_LANDSCAPE');
  const { data: shifts = [] } = useShifts();
  const currentShift = (shifts || []).find((s: any) => Number(s.id) === selectedShiftId) || (shifts || [])[0];

  const orderId = order ? Number(order.id) : 0;
  const { data: allocations = [] } = useQCAllocations({ productionOrderId: orderId });
  const [shiftFilter, setShiftFilter] = useState<'current' | 'all'>('current');
  const activeAllocations = useMemo(() => {
    const all = allocations.filter((a) => a.status === 'ACTIVE');
    if (shiftFilter === 'all' || !selectedShiftId) return all;
    return all.filter((a) => Number(a.shiftId) === Number(selectedShiftId));
  }, [allocations, shiftFilter, selectedShiftId]);

  if (!isOpen || !order) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-production-plan, #printable-production-plan * {
            visibility: visible;
          }
          #printable-production-plan {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            background: white !important;
            color: black !important;
            padding: 20px;
          }
          .no-print {
            display: none !important;
          }
          @page {
            size: ${paperFormat === 'A3_LANDSCAPE' ? 'A3 landscape' : paperFormat === 'A4_PORTRAIT' ? 'A4 portrait' : 'A4 landscape'};
            margin: 12mm;
          }
        }
      `}</style>

      <div className="relative w-full max-w-5xl bg-zinc-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Modal Controls Header */}
        <div className="no-print px-6 py-4 border-b border-white/10 flex items-center justify-between bg-zinc-950/80">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-400">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">Production Plan & QC Allocation Print Document</h3>
              <p className="text-xs text-white/50">Official floor travel sheet with 14-column QC inspection roster</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Shift Filter for QC Print */}
            <div className="flex items-center bg-zinc-900 border border-white/10 rounded-xl p-1 text-xs">
              <button
                type="button"
                onClick={() => setShiftFilter('current')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                  shiftFilter === 'current' ? 'bg-purple-600 text-white' : 'text-white/50 hover:text-white'
                }`}
              >
                {currentShift?.shiftName || 'Current Shift'}
              </button>
              <button
                type="button"
                onClick={() => setShiftFilter('all')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                  shiftFilter === 'all' ? 'bg-purple-600 text-white' : 'text-white/50 hover:text-white'
                }`}
              >
                All Shifts
              </button>
            </div>

            {/* Paper Size selector */}
            <div className="flex items-center bg-zinc-900 border border-white/10 rounded-xl p-1 text-xs">
              <button
                type="button"
                onClick={() => setPaperFormat('A4_LANDSCAPE')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                  paperFormat === 'A4_LANDSCAPE' ? 'bg-purple-600 text-white' : 'text-white/50 hover:text-white'
                }`}
              >
                A4 Landscape
              </button>
              <button
                type="button"
                onClick={() => setPaperFormat('A4_PORTRAIT')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                  paperFormat === 'A4_PORTRAIT' ? 'bg-purple-600 text-white' : 'text-white/50 hover:text-white'
                }`}
              >
                A4 Portrait
              </button>
              <button
                type="button"
                onClick={() => setPaperFormat('A3_LANDSCAPE')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                  paperFormat === 'A3_LANDSCAPE' ? 'bg-purple-600 text-white' : 'text-white/50 hover:text-white'
                }`}
              >
                A3 Large Format
              </button>
            </div>

            <button
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-lg shadow-emerald-950/40 transition-all flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print / Save PDF
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Canvas */}
        <div className="flex-1 overflow-y-auto p-6 bg-zinc-950 custom-scrollbar">
          <div
            id="printable-production-plan"
            className="bg-white text-zinc-900 p-8 rounded-xl shadow-md border border-zinc-200 font-sans space-y-6"
          >
            {/* Header: Factory Identity & Document Title */}
            <div className="border-b-2 border-zinc-800 pb-4 flex items-start justify-between">
              <div className="flex items-center gap-4">
                <img src="/dasa-mark.png" alt="DASA" className="w-14 h-14 object-contain" />
                <div>
                  <h1 className="text-2xl font-black tracking-tight text-zinc-900 uppercase">
                    &quot;TEXNEX&quot; SMART GARMENTS
                  </h1>
                  <p className="text-xs font-bold text-amber-700 tracking-wider uppercase">
                    Powered by DASA Tech Software Solutions
                  </p>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    Production Planning &amp; Quality Control Management System • Main Facility
                  </p>
                </div>
              </div>
              <div className="text-right">
                <span className="px-3 py-1 rounded bg-zinc-900 text-white text-xs font-black uppercase tracking-widest inline-block">
                  PRODUCTION PLAN TRAVEL SHEET
                </span>
                <p className="text-xs font-mono font-bold text-zinc-700 mt-1.5">
                  PRINTED: {new Date().toLocaleString()}
                </p>
                <p className="text-xs text-zinc-500">
                  SHIFT: <strong>{currentShift?.shiftName || 'Morning Shift'}</strong> ({currentShift?.startTime || '07:00'} - {currentShift?.endTime || '15:00'})
                </p>
              </div>
            </div>

            {/* Production Order Metadata Header */}
            <div className="grid grid-cols-4 gap-4 p-4 rounded-lg bg-zinc-50 border border-zinc-200 text-xs">
              <div>
                <span className="text-zinc-500 font-bold block uppercase text-[10px]">Production Order #</span>
                <span className="text-sm font-black font-mono text-zinc-900">{order.orderNumber}</span>
              </div>
              <div>
                <span className="text-zinc-500 font-bold block uppercase text-[10px]">Buyer / Customer</span>
                <span className="text-sm font-bold text-zinc-900">{order.customerName || order.buyerName || '—'}</span>
              </div>
              <div>
                <span className="text-zinc-500 font-bold block uppercase text-[10px]">Style & Item</span>
                <span className="text-sm font-bold text-zinc-900">{order.styleNumber} ({order.styleName || 'Apparel'})</span>
              </div>
              <div>
                <span className="text-zinc-500 font-bold block uppercase text-[10px]">Target Quantity</span>
                <span className="text-sm font-black text-emerald-700">{order.targetQuantity || order.plannedQuantity} Pcs</span>
              </div>
            </div>

            {/* SECTION 1: DEDICATED QC STAFF ALLOCATION (14 COLUMNS REQUIREMENT) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b-2 border-purple-600 pb-1.5">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-purple-700" />
                  <h2 className="text-sm font-black tracking-wider text-zinc-900 uppercase">
                    Dedicated Quality Control (QC) Staff Allocation Roster
                  </h2>
                </div>
                <span className="text-xs font-bold text-purple-800 bg-purple-100 px-2 py-0.5 rounded">
                  {activeAllocations.length} Assigned Inspector{activeAllocations.length !== 1 ? 's' : ''}
                </span>
              </div>

              {activeAllocations.length === 0 ? (
                <div className="p-4 rounded border border-dashed border-zinc-300 text-center text-xs text-zinc-500 italic">
                  No dedicated QC Staff currently assigned to this production order. Use "+ Assign QC Inspector" in Planning Center to allocate.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-[11px] border border-zinc-300">
                    <thead>
                      <tr className="bg-zinc-100 text-zinc-800 font-bold border-b border-zinc-300">
                        <th className="p-2 border border-zinc-300">#</th>
                        <th className="p-2 border border-zinc-300">1. QC Staff Name</th>
                        <th className="p-2 border border-zinc-300">2. Staff ID</th>
                        <th className="p-2 border border-zinc-300">3. RFID / NFC ID</th>
                        <th className="p-2 border border-zinc-300">4. Machine / Pos</th>
                        <th className="p-2 border border-zinc-300">5. Factory</th>
                        <th className="p-2 border border-zinc-300">6. Unit</th>
                        <th className="p-2 border border-zinc-300">7. Hall</th>
                        <th className="p-2 border border-zinc-300">8. Floor</th>
                        <th className="p-2 border border-zinc-300">9. Row / Location</th>
                        <th className="p-2 border border-zinc-300">10. Shift</th>
                        <th className="p-2 border border-zinc-300">11. Start</th>
                        <th className="p-2 border border-zinc-300">12. End</th>
                        <th className="p-2 border border-zinc-300">13. Production Plan</th>
                        <th className="p-2 border border-zinc-300">14. Alloc Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200">
                      {activeAllocations.map((alloc, idx) => {
                        const staff = alloc.qcStaff as any;
                        const staffName = staff?.name || `${staff?.firstName || ''} ${staff?.lastName || ''}`.trim() || 'Inspector';
                        const staffId = staff?.staffId || staff?.employeeCode || `QC-${String(alloc.qcStaffId).padStart(3, '0')}`;
                        const nfcId = staff?.nfcCardId || '—';
                        const positions = Array.isArray(alloc.positions) ? alloc.positions.join(', ') : 'A1';
                        const shift = (alloc.shift || currentShift) as any;
                        const startTime = shift?.startTime || '07:00';
                        const endTime = shift?.endTime || '15:00';
                        const allocDate = alloc.startDate ? new Date(alloc.startDate).toLocaleDateString() : new Date().toLocaleDateString();

                        return (
                          <tr key={alloc.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-zinc-50'}>
                            <td className="p-2 border border-zinc-300 font-bold text-center">{idx + 1}</td>
                            <td className="p-2 border border-zinc-300 font-bold text-zinc-900">{staffName}</td>
                            <td className="p-2 border border-zinc-300 font-mono font-bold text-purple-900">{staffId}</td>
                            <td className="p-2 border border-zinc-300 font-mono text-pink-700">{nfcId}</td>
                            <td className="p-2 border border-zinc-300 font-bold text-zinc-800">{positions}</td>
                            <td className="p-2 border border-zinc-300">Main Factory</td>
                            <td className="p-2 border border-zinc-300">{alloc.unitName || staff?.unitName || 'Unit 1'}</td>
                            <td className="p-2 border border-zinc-300">{staff?.hallName || 'Hall A'}</td>
                            <td className="p-2 border border-zinc-300">{alloc.floor?.name || `Floor ${alloc.floorId || 1}`}</td>
                            <td className="p-2 border border-zinc-300 font-mono">{alloc.machineArea || 'Row A'} - {positions}</td>
                            <td className="p-2 border border-zinc-300 font-semibold">{shift?.shiftName || 'Morning Shift'}</td>
                            <td className="p-2 border border-zinc-300 font-mono">{startTime}</td>
                            <td className="p-2 border border-zinc-300 font-mono">{endTime}</td>
                            <td className="p-2 border border-zinc-300 font-mono">{order.orderNumber}</td>
                            <td className="p-2 border border-zinc-300 font-mono">{allocDate}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* SECTION 2: PRODUCTION OPERATIONS & LINE SEWING ROUTING */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between border-b-2 border-zinc-700 pb-1.5">
                <div className="flex items-center gap-2">
                  <Layers className="w-5 h-5 text-zinc-700" />
                  <h2 className="text-sm font-black tracking-wider text-zinc-900 uppercase">
                    Production Sewing Line Operations & Operator Assignments
                  </h2>
                </div>
                <span className="text-xs text-zinc-500 font-bold">Planned Operations: {operations.length}</span>
              </div>

              <table className="w-full text-left border-collapse text-[11px] border border-zinc-300">
                <thead>
                  <tr className="bg-zinc-100 text-zinc-800 font-bold border-b border-zinc-300">
                    <th className="p-2 border border-zinc-300">Seq</th>
                    <th className="p-2 border border-zinc-300">Operation Name</th>
                    <th className="p-2 border border-zinc-300">Code</th>
                    <th className="p-2 border border-zinc-300">Machine Type</th>
                    <th className="p-2 border border-zinc-300">SMV (Min)</th>
                    <th className="p-2 border border-zinc-300">Target Pcs/Hr</th>
                    <th className="p-2 border border-zinc-300">Assigned Operators / Machines</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {operations.slice(0, 8).map((op, idx) => {
                    const opAssignments = assignments[Number(op.id)] || [];
                    return (
                      <tr key={op.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-zinc-50'}>
                        <td className="p-2 border border-zinc-300 font-bold text-center">{idx + 1}</td>
                        <td className="p-2 border border-zinc-300 font-bold text-zinc-900">{op.operationName}</td>
                        <td className="p-2 border border-zinc-300 font-mono text-zinc-600">{op.operationCode}</td>
                        <td className="p-2 border border-zinc-300">{op.machineType?.name || 'Lockstitch'}</td>
                        <td className="p-2 border border-zinc-300 font-mono">{op.smv || '0.50'}</td>
                        <td className="p-2 border border-zinc-300 font-bold text-emerald-800">
                          {op.smv ? Math.round(60 / Number(op.smv)) : 120}
                        </td>
                        <td className="p-2 border border-zinc-300">
                          {opAssignments.length > 0 ? (
                            <span className="font-semibold text-zinc-800">
                              {opAssignments.length} Operator(s) Assigned
                            </span>
                          ) : (
                            <span className="text-zinc-400 italic">Unassigned (Pending Auto-Plan)</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* SECTION 3: SIGN-OFF & APPROVAL SIGNATURES */}
            <div className="pt-6 border-t-2 border-zinc-300 grid grid-cols-4 gap-6 text-center text-xs">
              <div className="border-t border-zinc-400 pt-2">
                <p className="font-bold text-zinc-800">Planning Officer</p>
                <p className="text-[10px] text-zinc-500">Signature & Date</p>
              </div>
              <div className="border-t border-zinc-400 pt-2">
                <p className="font-bold text-zinc-800">Floor Supervisor</p>
                <p className="text-[10px] text-zinc-500">Signature & Date</p>
              </div>
              <div className="border-t border-zinc-400 pt-2">
                <p className="font-bold text-zinc-800">Quality Manager (QC Head)</p>
                <p className="text-[10px] text-zinc-500">Signature & Date</p>
              </div>
              <div className="border-t border-zinc-400 pt-2">
                <p className="font-bold text-zinc-800">Factory General Manager</p>
                <p className="text-[10px] text-zinc-500">Authorized Approval</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
