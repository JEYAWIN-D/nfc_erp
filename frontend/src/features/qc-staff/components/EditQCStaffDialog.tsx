import React, { useState, useEffect } from 'react';
import { X, ShieldCheck, User, Phone, Mail, Award, MapPin, Clock, CreditCard, Calendar, FileText, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useQCStaffMutations } from '../hooks/useQCStaff';
import { useShifts } from '@/features/shift/hooks/useShifts';
import { useFactoryData } from '@/features/factory/hooks/useFactoryData';
import type { QCStaff } from '../types/qc-staff.types';

interface EditQCStaffDialogProps {
  isOpen: boolean;
  onClose: () => void;
  staff: QCStaff | null;
}

const DESIGNATION_OPTIONS = [
  'Senior QC Inspector',
  'Inline QC Specialist',
  'Random Bundle Auditor',
  'Stitching Quality Inspector',
  'Measurement QC Analyst',
  'Workmanship Auditor',
  'Finishing QC Supervisor',
  'Fabric & Cutting QC Inspector',
  'Rework Verification Specialist',
  'Chief Quality Auditor',
];

export function EditQCStaffDialog({ isOpen, onClose, staff }: EditQCStaffDialogProps) {
  const { updateStaff, isUpdating } = useQCStaffMutations();
  const { data: shifts = [] } = useShifts();
  const { config } = useFactoryData();
  const floors = config?.buildings?.[0]?.floors || [];

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [designation, setDesignation] = useState('Senior QC Inspector');
  const [unitName, setUnitName] = useState('Unit 1');
  const [hallName, setHallName] = useState('');
  const [floorId, setFloorId] = useState<number | undefined>(undefined);
  const [assignedShiftId, setAssignedShiftId] = useState<number | undefined>(undefined);
  const [nfcCardId, setNfcCardId] = useState('');
  const [employmentStatus, setEmploymentStatus] = useState('PERMANENT');
  const [status, setStatus] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE');
  const [remarks, setRemarks] = useState('');

  useEffect(() => {
    if (staff) {
      setName(staff.name || '');
      setPhone(staff.phone || '');
      setEmail(staff.email || '');
      setDesignation(staff.designation || 'Senior QC Inspector');
      setUnitName(staff.unitName || 'Unit 1');
      setHallName(staff.hallName || '');
      setFloorId(staff.floorId || undefined);
      setAssignedShiftId(staff.assignedShiftId || undefined);
      setNfcCardId(staff.nfcCardId || '');
      setEmploymentStatus(staff.employmentStatus || 'PERMANENT');
      setStatus(staff.status);
      setRemarks(staff.remarks || '');
    }
  }, [staff, isOpen]);

  if (!isOpen || !staff) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    await updateStaff({
      id: staff.id,
      payload: {
        name: name.trim(),
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        designation: designation || 'QC Inspector',
        unitName,
        hallName: hallName.trim() || undefined,
        floorId: floorId ? Number(floorId) : null,
        assignedShiftId: assignedShiftId ? Number(assignedShiftId) : null,
        nfcCardId: nfcCardId.trim() || undefined,
        employmentStatus,
        status,
        remarks: remarks.trim() || undefined,
      },
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-zinc-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-zinc-950/80">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-white">Edit QC Staff Details</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  {staff.staffId}
                </span>
              </div>
              <p className="text-xs text-white/50">Update inspector profile, RFID credentials, and assigned location</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar">
          {/* Status Switch */}
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-zinc-950 border border-white/10">
            <div>
              <p className="text-xs font-bold text-white uppercase tracking-wider">Account Status</p>
              <p className="text-[11px] text-white/50">Active inspectors can be assigned to production plans</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStatus('ACTIVE')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  status === 'ACTIVE'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'text-white/40 hover:text-white'
                }`}
              >
                Active
              </button>
              <button
                type="button"
                onClick={() => setStatus('INACTIVE')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  status === 'INACTIVE'
                    ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                    : 'text-white/40 hover:text-white'
                }`}
              >
                Inactive
              </button>
            </div>
          </div>

          {/* Name & Phone */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-purple-400" />
                Inspector Full Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-blue-400" />
                Contact Phone
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Email & Designation */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-blue-400" />
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-amber-400" />
                Designation
              </label>
              <select
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500"
              >
                {DESIGNATION_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Unit, Floor & Hall */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                Unit Name
              </label>
              <select
                value={unitName}
                onChange={(e) => setUnitName(e.target.value)}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="Unit 1">Unit 1 (Tirupur Main)</option>
                <option value="Unit 2">Unit 2 (Avinashi)</option>
                <option value="Unit 3">Unit 3 (Palladam)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                Floor
              </label>
              <select
                value={floorId || ''}
                onChange={(e) => setFloorId(e.target.value ? Number(e.target.value) : undefined)}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="">-- Float Floor --</option>
                {floors.map((f: any) => (
                  <option key={f.id} value={f.id}>
                    Floor {f.floorNumber} ({f.name})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                Hall / Line Area
              </label>
              <input
                type="text"
                value={hallName}
                onChange={(e) => setHallName(e.target.value)}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Shift & NFC Card ID */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                Assigned Shift
              </label>
              <select
                value={assignedShiftId || ''}
                onChange={(e) => setAssignedShiftId(e.target.value ? Number(e.target.value) : undefined)}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="">-- Rotational --</option>
                {shifts.map((s: any) => (
                  <option key={s.id} value={s.id}>
                    {s.shiftName} ({s.startTime} - {s.endTime})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-pink-400" />
                RFID / NFC Card ID
              </label>
              <input
                type="text"
                value={nfcCardId}
                onChange={(e) => setNfcCardId(e.target.value)}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-pink-500 font-mono"
              />
            </div>
          </div>

          {/* Remarks */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-white/40" />
              Inspector Notes & Remarks
            </label>
            <textarea
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-purple-500"
            />
          </div>

          {/* Footer Buttons */}
          <div className="pt-4 border-t border-white/10 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isUpdating}
              className="px-4 py-2.5 rounded-xl border border-white/10 text-sm font-semibold text-white/70 hover:text-white hover:bg-white/5 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isUpdating || !name.trim()}
              className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-bold shadow-lg shadow-purple-600/25 transition-all disabled:opacity-50 flex items-center gap-2"
            >
              {isUpdating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Saving Changes...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
