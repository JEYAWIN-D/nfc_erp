import React, { useState } from 'react';
import { X, ShieldCheck, User, Phone, Mail, Award, MapPin, Clock, CreditCard, Calendar, FileText } from 'lucide-react';
import { useQCStaffMutations } from '../hooks/useQCStaff';
import { useShifts } from '@/features/shift/hooks/useShifts';
import { useFactoryData } from '@/features/factory/hooks/useFactoryData';

interface AddQCStaffDialogProps {
  isOpen: boolean;
  onClose: () => void;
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

export function AddQCStaffDialog({ isOpen, onClose }: AddQCStaffDialogProps) {
  const { createStaff, isCreating } = useQCStaffMutations();
  const { data: shifts = [] } = useShifts();
  const { config } = useFactoryData();
  const floors = config?.buildings?.[0]?.floors || [];

  const [staffId, setStaffId] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [designation, setDesignation] = useState('Senior QC Inspector');
  const [customDesignation, setCustomDesignation] = useState('');
  const [factoryName, setFactoryName] = useState('Main Factory');
  const [unitName, setUnitName] = useState('Unit 1');
  const [hallName, setHallName] = useState('Hall A');
  const [floorId, setFloorId] = useState<number | undefined>(floors[0] ? Number(floors[0].id) : undefined);
  const [assignedShiftId, setAssignedShiftId] = useState<number | undefined>(shifts[0] ? Number(shifts[0].id) : undefined);
  const [nfcCardId, setNfcCardId] = useState('');
  const [employmentStatus, setEmploymentStatus] = useState('PERMANENT');
  const [joiningDate, setJoiningDate] = useState(new Date().toISOString().split('T')[0]);
  const [remarks, setRemarks] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalDesignation = designation === 'OTHER' ? customDesignation : designation;

    await createStaff({
      staffId: staffId.trim(),
      name: name.trim(),
      phone: phone.trim() || undefined,
      email: email.trim() || undefined,
      designation: finalDesignation || 'QC Inspector',
      factoryName,
      unitName,
      hallName: hallName.trim() || undefined,
      floorId: floorId ? Number(floorId) : undefined,
      assignedShiftId: assignedShiftId ? Number(assignedShiftId) : undefined,
      nfcCardId: nfcCardId.trim() || undefined,
      employmentStatus,
      joiningDate: joiningDate || undefined,
      status: 'ACTIVE',
      remarks: remarks.trim() || undefined,
    });

    onClose();
  };

  const generateRandomCard = () => {
    const rand = Math.floor(1000 + Math.random() * 9000);
    setNfcCardId(`NFC-QC-${rand}`);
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
              <h3 className="text-base font-extrabold text-white">Create Independent QC Staff Member</h3>
              <p className="text-xs text-white/50">Dedicated Quality Control inspector separate from stitching operators</p>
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
          {/* Identity & Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-purple-400" />
                Staff ID *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. QC-051"
                value={staffId}
                onChange={(e) => setStaffId(e.target.value)}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-purple-500 font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-purple-400" />
                Inspector Full Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Ramesh Chandran"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          {/* Contact Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-blue-400" />
                Contact Phone
              </label>
              <input
                type="tel"
                placeholder="+91 98401 23456"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-blue-400" />
                Email Address
              </label>
              <input
                type="email"
                placeholder="inspector@dasagarments.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Designation & Role */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-amber-400" />
              QC Designation *
            </label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {DESIGNATION_OPTIONS.slice(0, 6).map((opt) => (
                <button
                  type="button"
                  key={opt}
                  onClick={() => setDesignation(opt)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold text-left transition-all border ${
                    designation === opt
                      ? 'bg-purple-500/20 border-purple-500/50 text-purple-200'
                      : 'bg-zinc-950 border-white/10 text-white/60 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Factory, Unit & Hall Location */}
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
                <option value="">-- All / Float Floor --</option>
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
                placeholder="Hall A"
                value={hallName}
                onChange={(e) => setHallName(e.target.value)}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Shift & RFID / NFC Card ID */}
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
                <option value="">-- Any Shift / Rotational --</option>
                {shifts.map((s: any) => (
                  <option key={s.id} value={s.id}>
                    {s.shiftName} ({s.startTime} - {s.endTime})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-pink-400" />
                  RFID / NFC Card ID
                </label>
                <button
                  type="button"
                  onClick={generateRandomCard}
                  className="text-[11px] text-pink-400 hover:text-pink-300 transition-colors font-medium"
                >
                  Auto-Generate
                </button>
              </div>
              <input
                type="text"
                placeholder="NFC-QC-1051"
                value={nfcCardId}
                onChange={(e) => setNfcCardId(e.target.value)}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-pink-500 font-mono"
              />
            </div>
          </div>

          {/* Employment Status & Joining Date */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                Employment Status
              </label>
              <select
                value={employmentStatus}
                onChange={(e) => setEmploymentStatus(e.target.value)}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="PERMANENT">Permanent Staff</option>
                <option value="CONTRACT">Contract Inspector</option>
                <option value="PROBATION">Probationary Period</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                Joining Date
              </label>
              <input
                type="date"
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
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
              placeholder="e.g. Certified for AQL 2.5 random bundle inspection and inline audit."
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-purple-500"
            />
          </div>

          {/* Footer Buttons */}
          <div className="pt-4 border-t border-white/10 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isCreating}
              className="px-4 py-2.5 rounded-xl border border-white/10 text-sm font-semibold text-white/70 hover:text-white hover:bg-white/5 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCreating || !staffId.trim() || !name.trim()}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-sm font-bold shadow-lg shadow-purple-600/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isCreating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Creating Staff...
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  Save QC Staff Member
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
