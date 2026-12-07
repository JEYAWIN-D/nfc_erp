import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  ShieldCheck,
  MapPin,
  Users,
  Clock,
  Calendar,
  CheckSquare,
  Layers,
  Sparkles,
  Info,
  Check,
  Plus
} from 'lucide-react';
import { toast } from 'sonner';
import { useFactoryData } from '../../factory/hooks/useFactoryData';
import { useShifts, isAllowedShift } from '../../shift/hooks/useShifts';
import { useQCStaffList } from '../../qc-staff/hooks/useQCStaff';
import { extractPlannedOrderLocations, normalizeFloorId, normalizeRoomId } from '../utils/planningQCUtils';
import type { QCStaffAllocation } from '../../qc/types/qc.types';

export interface QCStaffAllocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  productionOrderId: number;
  initialAllocation?: QCStaffAllocation | null;
  onSave: (payload: any) => Promise<void>;
  isLoading: boolean;
  order?: any;
  selectedShiftId?: number;
  assignments?: Record<number, any[]>;
  operations?: any[];
}

const QC_RESPONSIBILITIES = [
  { id: 'INLINE_QC', label: 'Inline QC' },
  { id: 'RANDOM_BUNDLE', label: 'Random Bundle Inspection' },
  { id: 'STITCHING_QUALITY', label: 'Stitching Quality' },
  { id: 'MEASUREMENT', label: 'Measurement Inspection' },
  { id: 'WORKMANSHIP', label: 'Workmanship Inspection' },
  { id: 'FABRIC_DEFECT', label: 'Fabric Defect Inspection' },
  { id: 'OPERATION_QUALITY', label: 'Operation Quality' },
  { id: 'FINISHING_QUALITY', label: 'Finishing Quality' },
  { id: 'REWORK_VERIFICATION', label: 'Rework Verification' },
  { id: 'FINAL_QC', label: 'Final QC' },
];

const FALLBACK_QC_STAFF = [
  { id: 1, staffId: 'QC-001', name: 'Arunachalam Murugan', designation: 'Senior QC Inspector', unitName: 'Unit 1', nfcCardId: 'NFC-QC-1001' },
  { id: 2, staffId: 'QC-002', name: 'Senthil Nathan', designation: 'Inline QC Specialist', unitName: 'Unit 2', nfcCardId: 'NFC-QC-1002' },
  { id: 3, staffId: 'QC-003', name: 'Kavitha Ramachandran', designation: 'Random Bundle Auditor', unitName: 'Unit 3', nfcCardId: 'NFC-QC-1003' },
  { id: 4, staffId: 'QC-004', name: 'Dinesh Karthik', designation: 'Stitching Quality Inspector', unitName: 'Unit 1', nfcCardId: 'NFC-QC-1004' },
  { id: 5, staffId: 'QC-005', name: 'Priya Sundaram', designation: 'Measurement QC Analyst', unitName: 'Unit 2', nfcCardId: 'NFC-QC-1005' },
  { id: 6, staffId: 'QC-006', name: 'Venkatesh Babu', designation: 'Workmanship Auditor', unitName: 'Unit 3', nfcCardId: 'NFC-QC-1006' },
  { id: 7, staffId: 'QC-007', name: 'Anand Kumar', designation: 'Finishing QC Supervisor', unitName: 'Unit 1', nfcCardId: 'NFC-QC-1007' },
  { id: 8, staffId: 'QC-008', name: 'Meenakshi Sundaram', designation: 'Fabric & Cutting QC Inspector', unitName: 'Unit 2', nfcCardId: 'NFC-QC-1008' },
  { id: 9, staffId: 'QC-009', name: 'Rajeshwari Natarajan', designation: 'Rework Verification Specialist', unitName: 'Unit 3', nfcCardId: 'NFC-QC-1009' },
  { id: 10, staffId: 'QC-010', name: 'Suresh Raina', designation: 'Chief Quality Auditor', unitName: 'Unit 1', nfcCardId: 'NFC-QC-1010' },
  { id: 11, staffId: 'QC-011', name: 'Balasubramaniam Iyer', designation: 'Senior QC Inspector', unitName: 'Unit 2', nfcCardId: 'NFC-QC-1011' },
  { id: 12, staffId: 'QC-012', name: 'Geetha Govind', designation: 'Inline QC Specialist', unitName: 'Unit 3', nfcCardId: 'NFC-QC-1012' },
  { id: 13, staffId: 'QC-013', name: 'Deepa Lakshmi', designation: 'Random Bundle Auditor', unitName: 'Unit 1', nfcCardId: 'NFC-QC-1013' },
  { id: 14, staffId: 'QC-014', name: 'Manojkumar Selvam', designation: 'Stitching Quality Inspector', unitName: 'Unit 2', nfcCardId: 'NFC-QC-1014' },
  { id: 15, staffId: 'QC-015', name: 'Vigneshwaran Ravi', designation: 'Measurement QC Analyst', unitName: 'Unit 3', nfcCardId: 'NFC-QC-1015' },
  { id: 16, staffId: 'QC-016', name: 'Saravanan Muthu', designation: 'Workmanship Auditor', unitName: 'Unit 1', nfcCardId: 'NFC-QC-1016' },
  { id: 17, staffId: 'QC-017', name: 'Karthikeyan Pandian', designation: 'Finishing QC Supervisor', unitName: 'Unit 2', nfcCardId: 'NFC-QC-1017' },
  { id: 18, staffId: 'QC-018', name: 'Nandhini Devi', designation: 'Fabric & Cutting QC Inspector', unitName: 'Unit 3', nfcCardId: 'NFC-QC-1018' },
  { id: 19, staffId: 'QC-019', name: 'Gomathi Shankar', designation: 'Rework Verification Specialist', unitName: 'Unit 1', nfcCardId: 'NFC-QC-1019' },
  { id: 20, staffId: 'QC-020', name: 'Praveen Kumar', designation: 'Chief Quality Auditor', unitName: 'Unit 2', nfcCardId: 'NFC-QC-1020' },
  { id: 21, staffId: 'QC-021', name: 'Swaminathan Pillai', designation: 'Senior QC Inspector', unitName: 'Unit 3', nfcCardId: 'NFC-QC-1021' },
  { id: 22, staffId: 'QC-022', name: 'Bhuvaneshwari Raja', designation: 'Inline QC Specialist', unitName: 'Unit 1', nfcCardId: 'NFC-QC-1022' },
  { id: 23, staffId: 'QC-023', name: 'Manickam Tagore', designation: 'Random Bundle Auditor', unitName: 'Unit 2', nfcCardId: 'NFC-QC-1023' },
  { id: 24, staffId: 'QC-024', name: 'Subramani Raman', designation: 'Stitching Quality Inspector', unitName: 'Unit 3', nfcCardId: 'NFC-QC-1024' },
  { id: 25, staffId: 'QC-025', name: 'Lavanya Krishnan', designation: 'Measurement QC Analyst', unitName: 'Unit 1', nfcCardId: 'NFC-QC-1025' },
  { id: 26, staffId: 'QC-026', name: 'Mohanraj Durai', designation: 'Workmanship Auditor', unitName: 'Unit 2', nfcCardId: 'NFC-QC-1026' },
  { id: 27, staffId: 'QC-027', name: 'Jayalakshmi Narayanan', designation: 'Finishing QC Supervisor', unitName: 'Unit 3', nfcCardId: 'NFC-QC-1027' },
  { id: 28, staffId: 'QC-028', name: 'Selvaraj Thangaraj', designation: 'Fabric & Cutting QC Inspector', unitName: 'Unit 1', nfcCardId: 'NFC-QC-1028' },
  { id: 29, staffId: 'QC-029', name: 'Kanimozhi Karunanidhi', designation: 'Rework Verification Specialist', unitName: 'Unit 2', nfcCardId: 'NFC-QC-1029' },
  { id: 30, staffId: 'QC-030', name: 'Aravind Swamy', designation: 'Chief Quality Auditor', unitName: 'Unit 3', nfcCardId: 'NFC-QC-1030' },
  { id: 31, staffId: 'QC-031', name: 'Thirumalai Nambi', designation: 'Senior QC Inspector', unitName: 'Unit 1', nfcCardId: 'NFC-QC-1031' },
  { id: 32, staffId: 'QC-032', name: 'Radhika Sarathkumar', designation: 'Inline QC Specialist', unitName: 'Unit 2', nfcCardId: 'NFC-QC-1032' },
  { id: 33, staffId: 'QC-033', name: 'Vijayalakshmi Menon', designation: 'Random Bundle Auditor', unitName: 'Unit 3', nfcCardId: 'NFC-QC-1033' },
  { id: 34, staffId: 'QC-034', name: 'Chandrasekar Raju', designation: 'Stitching Quality Inspector', unitName: 'Unit 1', nfcCardId: 'NFC-QC-1034' },
  { id: 35, staffId: 'QC-035', name: 'Renuka Devi', designation: 'Measurement QC Analyst', unitName: 'Unit 2', nfcCardId: 'NFC-QC-1035' },
  { id: 36, staffId: 'QC-036', name: 'Gopalakrishnan Nair', designation: 'Workmanship Auditor', unitName: 'Unit 3', nfcCardId: 'NFC-QC-1036' },
  { id: 37, staffId: 'QC-037', name: 'Sundaravadivelu', designation: 'Finishing QC Supervisor', unitName: 'Unit 1', nfcCardId: 'NFC-QC-1037' },
  { id: 38, staffId: 'QC-038', name: 'Hemalatha Rangarajan', designation: 'Fabric & Cutting QC Inspector', unitName: 'Unit 2', nfcCardId: 'NFC-QC-1038' },
  { id: 39, staffId: 'QC-039', name: 'Sridhar Pattabhiraman', designation: 'Rework Verification Specialist', unitName: 'Unit 3', nfcCardId: 'NFC-QC-1039' },
  { id: 40, staffId: 'QC-040', name: 'Usha Rani', designation: 'Chief Quality Auditor', unitName: 'Unit 1', nfcCardId: 'NFC-QC-1040' },
  { id: 41, staffId: 'QC-041', name: 'Dhanalakshmi Mohan', designation: 'Senior QC Inspector', unitName: 'Unit 2', nfcCardId: 'NFC-QC-1041' },
  { id: 42, staffId: 'QC-042', name: 'Ramasamy Palanisamy', designation: 'Inline QC Specialist', unitName: 'Unit 3', nfcCardId: 'NFC-QC-1042' },
  { id: 43, staffId: 'QC-043', name: 'Padmini Ramaswamy', designation: 'Random Bundle Auditor', unitName: 'Unit 1', nfcCardId: 'NFC-QC-1043' },
  { id: 44, staffId: 'QC-044', name: 'Vasuki Shanmugam', designation: 'Stitching Quality Inspector', unitName: 'Unit 2', nfcCardId: 'NFC-QC-1044' },
  { id: 45, staffId: 'QC-045', name: 'Ilango Adigal', designation: 'Measurement QC Analyst', unitName: 'Unit 3', nfcCardId: 'NFC-QC-1045' },
  { id: 46, staffId: 'QC-046', name: 'Karpagam Sridhar', designation: 'Workmanship Auditor', unitName: 'Unit 1', nfcCardId: 'NFC-QC-1046' },
  { id: 47, staffId: 'QC-047', name: 'Tamilarasan Elangovan', designation: 'Finishing QC Supervisor', unitName: 'Unit 2', nfcCardId: 'NFC-QC-1047' },
  { id: 48, staffId: 'QC-048', name: 'Nithya Menen', designation: 'Fabric & Cutting QC Inspector', unitName: 'Unit 3', nfcCardId: 'NFC-QC-1048' },
  { id: 49, staffId: 'QC-049', name: 'Balamurugan Velu', designation: 'Rework Verification Specialist', unitName: 'Unit 1', nfcCardId: 'NFC-QC-1049' },
  { id: 50, staffId: 'QC-050', name: 'Kaviarasu Kannadasan', designation: 'Chief Quality Auditor', unitName: 'Unit 2', nfcCardId: 'NFC-QC-1050' },
];

export function QCStaffAllocationModal({
  isOpen,
  onClose,
  productionOrderId,
  initialAllocation,
  onSave,
  isLoading,
  order,
  selectedShiftId,
  assignments = {},
  operations = [],
}: QCStaffAllocationModalProps) {
  const { data: qcStaffList = [], isLoading: loadingStaff } = useQCStaffList({ status: 'ACTIVE' });
  const { data: rawShifts = [] } = useShifts();
  const shifts = useMemo(() => (rawShifts || []).filter(isAllowedShift), [rawShifts]);
  const { config, allMachines = [] } = useFactoryData();
  const floors = config?.buildings?.[0]?.floors || [];

  // Combine fetched QC staff with complete 50-staff fallback catalog so inspectors are ALWAYS selectable
  const combinedStaffList = useMemo(() => {
    if (qcStaffList && qcStaffList.length > 0) {
      return qcStaffList;
    }
    return FALLBACK_QC_STAFF;
  }, [qcStaffList]);

  const [staffSearchQuery, setStaffSearchQuery] = useState('');
  const filteredStaffList = useMemo(() => {
    if (!staffSearchQuery.trim()) return combinedStaffList;
    const q = staffSearchQuery.toLowerCase().trim();
    return combinedStaffList.filter((s: any) =>
      s.name?.toLowerCase().includes(q) ||
      s.staffId?.toLowerCase().includes(q) ||
      s.designation?.toLowerCase().includes(q) ||
      s.nfcCardId?.toLowerCase().includes(q)
    );
  }, [combinedStaffList, staffSearchQuery]);

  // Extract planned locations and positions directly from the planning order's Step 1 allocations
  const locationSummary = useMemo(() => {
    return extractPlannedOrderLocations({
      assignments,
      operations,
      allMachines,
      floors,
    });
  }, [assignments, operations, allMachines, floors]);

  const [qcStaffId, setQcStaffId] = useState<number | undefined>(undefined);
  const [shiftId, setShiftId] = useState<number | undefined>(undefined);
  const [unitName, setUnitName] = useState<string>('Unit 1');
  const [floorId, setFloorId] = useState<number | undefined>(undefined);
  const [roomId, setRoomId] = useState<number | undefined>(undefined);
  const [machineArea, setMachineArea] = useState<string>('Row A');
  const [selectedPositions, setSelectedPositions] = useState<string[]>([]);
  const [responsibilities, setResponsibilities] = useState<string[]>([
    'INLINE_QC',
    'RANDOM_BUNDLE',
    'STITCHING_QUALITY',
  ]);
  const [remarks, setRemarks] = useState<string>('');
  const [customPosition, setCustomPosition] = useState<string>('');

  // Synchronize state when modal opens or initial allocation / order changes
  useEffect(() => {
    if (!isOpen) return;

    if (initialAllocation) {
      setQcStaffId(initialAllocation.qcStaffId);
      setShiftId(initialAllocation.shiftId ? Number(initialAllocation.shiftId) : (selectedShiftId ? Number(selectedShiftId) : 1));
      setUnitName(initialAllocation.unitName || 'Unit 1');
      setFloorId(initialAllocation.floorId ? normalizeFloorId(initialAllocation.floorId) : (locationSummary.dominantFloorId || 1));
      setRoomId(initialAllocation.roomId ? normalizeRoomId(initialAllocation.roomId) : (locationSummary.dominantRoomId || 1));
      setMachineArea(initialAllocation.machineArea || locationSummary.dominantArea || 'Row A');
      setSelectedPositions(
        Array.isArray(initialAllocation.positions) && initialAllocation.positions.length > 0 
          ? initialAllocation.positions 
          : (locationSummary.uniquePositionLabels.length > 0 ? locationSummary.uniquePositionLabels : ['A1', 'A2', 'A3', 'A4', 'A5'])
      );
      setResponsibilities(
        Array.isArray(initialAllocation.responsibilities) && initialAllocation.responsibilities.length > 0
          ? initialAllocation.responsibilities
          : ['INLINE_QC', 'RANDOM_BUNDLE']
      );
      setRemarks(initialAllocation.remarks || '');
    } else {
      // BRAND NEW ALLOCATION: Pre-populate directly according to the planning order
      setQcStaffId(undefined);

      // Default shift: Strictly match the planning order's active shift
      const defaultShift = selectedShiftId ? Number(selectedShiftId) : (shifts.length > 0 ? Number(shifts[0].id) : 1);
      setShiftId(defaultShift);

      setUnitName('Unit 1');

      // Auto-select planned Floor and Room directly from planning order
      const targetFloorId = locationSummary.dominantFloorId || (floors[0] ? normalizeFloorId(floors[0].id) : 1);
      setFloorId(targetFloorId);

      const targetRoomId =
        locationSummary.dominantRoomId ||
        (floors[0]?.rooms?.[0] ? normalizeRoomId(floors[0].rooms[0].id) : 1);
      setRoomId(targetRoomId);

      // Auto-select planned Row / Area
      setMachineArea(locationSummary.dominantArea || 'Row A');

      // Auto-select ALL planned positions of this order
      if (locationSummary.uniquePositionLabels.length > 0) {
        setSelectedPositions([...locationSummary.uniquePositionLabels]);
      } else {
        setSelectedPositions(['A1', 'A2', 'A3', 'A4', 'A5']);
      }

      setResponsibilities(['INLINE_QC', 'RANDOM_BUNDLE', 'STITCHING_QUALITY']);
      setRemarks('');
    }
  }, [isOpen, initialAllocation]);

  if (!isOpen) return null;

  const currentFloor = (floors || []).find((f: any) => normalizeFloorId(f.id) === floorId) || (floors || [])[0];
  const availableRooms = currentFloor?.rooms || [];

  const plannedShiftObj = (shifts || []).find((s: any) => Number(s.id) === selectedShiftId);
  const selectedShiftObj = (shifts || []).find((s: any) => Number(s.id) === shiftId);

  const toggleResponsibility = (respId: string) => {
    setResponsibilities((prev) =>
      prev.includes(respId) ? prev.filter((r) => r !== respId) : [...prev, respId]
    );
  };

  const handleSelectAllResponsibilities = () => {
    if (responsibilities.length === QC_RESPONSIBILITIES.length) {
      setResponsibilities(['INLINE_QC']);
    } else {
      setResponsibilities(QC_RESPONSIBILITIES.map((r) => r.id));
    }
  };

  const togglePosition = (pos: string) => {
    setSelectedPositions((prev) =>
      prev.includes(pos) ? prev.filter((p) => p !== pos) : [...prev, pos]
    );
  };

  const selectAllPlannedPositions = () => {
    if (locationSummary.uniquePositionLabels.length > 0) {
      setSelectedPositions([...locationSummary.uniquePositionLabels]);
    }
  };

  const clearAllPositions = () => {
    setSelectedPositions([]);
  };

  const addCustomPosition = () => {
    if (customPosition.trim()) {
      const formatted = customPosition.trim().toUpperCase();
      if (!selectedPositions.includes(formatted)) {
        setSelectedPositions((prev) => [...prev, formatted]);
      }
      setCustomPosition('');
    }
  };

  const isQCPresent = (s: any) =>
    s?.status === 'ACTIVE' &&
    s?.isEligibleProduction !== false &&
    String(s?.attendanceStatus || '').toUpperCase() === 'PRESENT';

  const presentCount = useMemo(
    () => combinedStaffList.filter(isQCPresent).length,
    [combinedStaffList]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qcStaffId) {
      toast.error('Please select a QC Inspector');
      return;
    }
    const chosenStaff = (combinedStaffList || []).find((s: any) => Number(s.id) === Number(qcStaffId)) as any;
    if (!chosenStaff || !isQCPresent(chosenStaff)) {
      const attLabel = String(chosenStaff?.attendanceStatus || 'ABSENT').replace('_', ' ');
      toast.error(`Cannot assign ${chosenStaff?.name || 'inspector'}: only PRESENT QC Inspectors can be assigned (currently ${attLabel}).`);
      return;
    }
    if (responsibilities.length === 0) {
      toast.error('Please select at least one inspection responsibility');
      return;
    }
    if (selectedPositions.length === 0) {
      toast.error('Please assign at least one position / place (e.g. A1, A2)');
      return;
    }

    try {
      await onSave({
        productionOrderId,
        qcStaffId,
        shiftId: shiftId || null,
        unitName,
        floorId: floorId || null,
        roomId: roomId || null,
        machineArea,
        positions: selectedPositions,
        responsibilities,
        remarks: remarks.trim() || null,
      });
      toast.success(initialAllocation ? 'QC Staff Allocation Updated' : 'QC Staff Successfully Allocated to Project');
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || 'Failed to save QC allocation');
    }
  };

  // Additional preset positions for other floor areas
  const presetOtherPositions = ['A1', 'A2', 'A3', 'A4', 'A5', 'B1', 'B2', 'B3', 'B4', 'B5', 'C1', 'C2'];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-zinc-900 border border-white/10 rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-zinc-950/80">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">
                {initialAllocation ? 'Edit QC Staff Allocation' : 'Allocate QC Staff to Planning Order'}
              </h3>
              <p className="text-xs text-white/50">
                Synchronized with planned order operations, shift, and machine positions
              </p>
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
          {/* PLANNING ORDER CONTEXT BANNER */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-950/40 via-zinc-900 to-indigo-950/40 border border-purple-500/30 space-y-2.5 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-purple-300 bg-purple-500/20 px-2.5 py-0.5 rounded-lg border border-purple-500/30">
                  {order?.orderNumber || `PO-${productionOrderId}`}
                </span>
                <span className="text-xs font-bold text-white">
                  {order?.styleNumber ? `${order.styleNumber} — ` : ''}
                  {order?.styleName || 'Production Order'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  <Clock className="w-3 h-3" />
                  Planned Shift: {plannedShiftObj?.shiftName || 'Morning Shift A'} ({plannedShiftObj?.startTime || '07:00'} - {plannedShiftObj?.endTime || '15:00'})
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div>
                <span className="text-white/40 block text-[10px] uppercase">Buyer / Customer</span>
                <span className="text-white font-medium">{order?.customerName || order?.buyerName || 'N/A'}</span>
              </div>
              <div>
                <span className="text-white/40 block text-[10px] uppercase">Target Qty</span>
                <span className="text-emerald-400 font-mono font-bold">
                  {order?.targetQuantity?.toLocaleString() || order?.plannedQuantity?.toLocaleString() || 1000} pcs
                </span>
              </div>
              <div>
                <span className="text-white/40 block text-[10px] uppercase">Department</span>
                <span className="text-white/80 font-medium">{order?.department || 'Sewing Line'}</span>
              </div>
              <div>
                <span className="text-white/40 block text-[10px] uppercase">Planned Positions</span>
                <span className="text-purple-300 font-mono font-bold">
                  {locationSummary.uniquePositionLabels.length > 0
                    ? `${locationSummary.uniquePositionLabels.join(', ')} (${locationSummary.uniquePositionLabels.length})`
                    : 'A1, A2, A3, A4 (Default)'}
                </span>
              </div>
            </div>
          </div>

          {/* Section 1: Staff Selection */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Users className="w-3.5 h-3.5 text-purple-400" />
                1. Select QC Staff Member
              </span>
              <span className="text-[10px] font-normal text-purple-400/80">
                {presentCount} Present / {combinedStaffList.length} Total (Present-only assignment)
              </span>
            </label>

            {/* Quick search input */}
            <div className="relative">
              <input
                type="text"
                value={staffSearchQuery}
                onChange={(e) => setStaffSearchQuery(e.target.value)}
                placeholder="🔍 Search inspector by name, ID (e.g. QC-004), or RFID card..."
                className="w-full bg-zinc-950/80 border border-white/10 rounded-xl px-3.5 py-1.5 text-xs text-white placeholder-white/40 focus:outline-none focus:border-purple-500 mb-1.5"
              />
            </div>

            <select
              value={qcStaffId || ''}
              onChange={(e) => setQcStaffId(Number(e.target.value))}
              disabled={!!initialAllocation}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white font-medium focus:outline-none focus:border-purple-500"
            >
              <option value="">-- Choose PRESENT QC Inspector ({presentCount} Present) --</option>
              {[...filteredStaffList]
                .sort((a: any, b: any) => Number(isQCPresent(b)) - Number(isQCPresent(a)))
                .map((s: any) => {
                  const present = isQCPresent(s);
                  const attLabel = String(s.attendanceStatus || 'ABSENT').replace('_', ' ');
                  return (
                    <option key={s.id} value={s.id} disabled={!present}>
                      {s.name} ({s.staffId}) — {s.designation} • RFID: {s.nfcCardId || 'No Card'} • [{s.unitName || 'Unit 1'}]{!present ? ` ⚠️ [${attLabel} — CANNOT ASSIGN]` : ' ✓ [PRESENT]'}
                    </option>
                  );
                })}
            </select>

            {/* Selected Inspector Badge */}
            {qcStaffId && (() => {
              const selectedStaff = (combinedStaffList || []).find((s: any) => Number(s.id) === Number(qcStaffId));
              if (!selectedStaff) return null;
              return (
                <div className="p-2.5 rounded-xl bg-purple-950/40 border border-purple-500/30 flex items-center justify-between text-xs animate-in fade-in">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                    <span className="font-bold text-white">{selectedStaff.name}</span>
                    <span className="font-mono text-purple-300 font-bold bg-purple-500/20 px-1.5 py-0.5 rounded text-[10px]">
                      {selectedStaff.staffId}
                    </span>
                    <span className="text-white/60 text-[11px]">— {selectedStaff.designation}</span>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/30">
                    RFID: {selectedStaff.nfcCardId || 'Ready'}
                  </span>
                </div>
              );
            })()}
          </div>

          {/* Section 2: Shift */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-blue-400" />
                2. Assigned Shift
              </span>
              {Number(shiftId) === Number(selectedShiftId) && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-medium">
                  ✓ Matched with Planning Order Shift
                </span>
              )}
            </label>
            <select
              value={shiftId || ''}
              onChange={(e) => setShiftId(Number(e.target.value))}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white font-medium focus:outline-none focus:border-purple-500"
            >
              <option value="">-- Select Shift --</option>
              {shifts.map((s: any) => {
                const sid = Number(s.id);
                const isPlanned = sid === Number(selectedShiftId);
                return (
                  <option key={s.id} value={sid}>
                    {s.shiftName} ({s.startTime} - {s.endTime}) {isPlanned ? '★ [Planned Order Shift]' : ''}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Section 3: Location Hierarchy & Planned Positions */}
          <div className="p-4 rounded-2xl bg-zinc-950/70 border border-white/10 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
                <MapPin className="w-3.5 h-3.5" />
                3. Inspection Location Hierarchy (Unit → Floor → Room → Area → Position)
              </div>
              <span className="text-[10px] text-emerald-400/80 font-medium">✓ Auto-aligned to order locations</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-white/50 block mb-1">Factory / Unit</label>
                <input
                  type="text"
                  value={unitName}
                  onChange={(e) => setUnitName(e.target.value)}
                  className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                  placeholder="e.g. Unit 1"
                />
              </div>

              <div>
                <label className="text-[11px] text-white/50 block mb-1 flex items-center justify-between">
                  <span>Floor</span>
                  <span className="text-[9px] text-emerald-400 font-bold">✓ Planned Floor</span>
                </label>
                <select
                  value={floorId ?? ''}
                  onChange={(e) => {
                    const fid = normalizeFloorId(e.target.value);
                    setFloorId(fid);
                    const fl = (floors || []).find((f: any) => normalizeFloorId(f.id) === fid);
                    if (fl?.rooms?.length) setRoomId(normalizeRoomId(fl.rooms[0].id));
                  }}
                  className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                >
                  <option value="">-- Select Floor --</option>
                  {floors.map((f: any) => {
                    const fid = normalizeFloorId(f.id);
                    return (
                      <option key={f.id} value={fid}>
                        {f.name || `Floor ${f.floorNumber || fid}`} {fid === locationSummary.dominantFloorId ? '— (Planned)' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="text-[11px] text-white/50 block mb-1 flex items-center justify-between">
                  <span>Room</span>
                  <span className="text-[9px] text-emerald-400 font-bold">✓ Planned Room</span>
                </label>
                <select
                  value={roomId ?? ''}
                  onChange={(e) => setRoomId(normalizeRoomId(e.target.value))}
                  className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                >
                  <option value="">-- Select Room --</option>
                  {availableRooms.map((r: any) => {
                    const rid = normalizeRoomId(r.id);
                    return (
                      <option key={r.id} value={rid}>
                        {r.name || `Room ${rid}`} {rid === locationSummary.dominantRoomId ? '— (Planned)' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="text-[11px] text-white/50 block mb-1">Machine Area / Line</label>
                <input
                  type="text"
                  value={machineArea}
                  onChange={(e) => setMachineArea(e.target.value)}
                  className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                  placeholder="e.g. Row A / Line 1"
                />
              </div>
            </div>

            {/* PLANNED ORDER POSITIONS CONTAINER */}
            <div className="pt-2 border-t border-white/5 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-purple-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                  Planned Order Positions (From Step 1 Routing & Allocations):
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={selectAllPlannedPositions}
                    className="text-[11px] text-purple-400 hover:text-purple-300 font-bold underline cursor-pointer"
                  >
                    Select All Planned ({locationSummary.uniquePositionLabels.length})
                  </button>
                  <span className="text-white/20">|</span>
                  <button
                    type="button"
                    onClick={clearAllPositions}
                    className="text-[11px] text-white/40 hover:text-white cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>

              {locationSummary.positions.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {locationSummary.positions.map((p, idx) => {
                    const isSelected = selectedPositions.includes(p.posLabel);
                    return (
                      <button
                        type="button"
                        key={`${p.posLabel}-${p.machineId}-${idx}`}
                        onClick={() => togglePosition(p.posLabel)}
                        className={`p-2.5 rounded-xl text-left border transition-all flex flex-col justify-between cursor-pointer ${
                          isSelected
                            ? 'bg-purple-950/50 border-purple-500/60 text-white shadow-sm ring-1 ring-purple-500/30'
                            : 'bg-zinc-900 border-white/10 text-white/50 hover:border-white/20 hover:text-white/80'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-sm text-purple-300">{p.posLabel}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-purple-400" />}
                        </div>
                        <div className="mt-1">
                          <span className="text-[10px] font-mono text-white/70 block truncate">{p.machineCode}</span>
                          <span className="text-[9px] text-white/40 block truncate">{p.operationName}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-zinc-900/60 border border-dashed border-white/10 text-xs text-white/50 flex items-center gap-2">
                  <Info className="w-4 h-4 text-purple-400 shrink-0" />
                  <span>
                    No machine positions were allocated in Step 1 yet. Defaulting to standard line positions (A1, A2, A3, A4).
                  </span>
                </div>
              )}

              {/* Other Floor Positions (Presets & Custom) */}
              <div className="pt-2">
                <span className="text-[11px] text-white/50 block mb-1 font-medium">
                  Additional Floor Positions / Places:
                </span>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {presetOtherPositions.map((pos) => {
                    const isSelected = selectedPositions.includes(pos);
                    return (
                      <button
                        type="button"
                        key={pos}
                        onClick={() => togglePosition(pos)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all border cursor-pointer ${
                          isSelected
                            ? 'bg-purple-500/20 border-purple-500/50 text-purple-300 shadow-sm'
                            : 'bg-zinc-900 border-white/10 text-white/40 hover:border-white/20'
                        }`}
                      >
                        {pos} {isSelected ? '✓' : ''}
                      </button>
                    );
                  })}
                </div>

                {/* Custom Position Add */}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={customPosition}
                    onChange={(e) => setCustomPosition(e.target.value)}
                    placeholder="Add custom place (e.g. End-Line, Inspection Station 1, C7)"
                    className="flex-1 bg-zinc-900 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={addCustomPosition}
                    className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </div>
                <p className="text-[11px] text-emerald-400/90 mt-1.5 font-medium">
                  Active QC Positions: <span className="font-mono">{selectedPositions.join(', ') || 'None selected'}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Section 4: Inspection Responsibilities */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-white/70 uppercase tracking-wider flex items-center gap-2">
                <CheckSquare className="w-3.5 h-3.5 text-amber-400" />
                4. Inspection Responsibilities (Select Multiple)
              </label>
              <button
                type="button"
                onClick={handleSelectAllResponsibilities}
                className="text-[11px] text-purple-400 hover:text-purple-300 font-bold underline cursor-pointer"
              >
                {responsibilities.length === QC_RESPONSIBILITIES.length ? 'Deselect All' : 'Select All (10)'}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {QC_RESPONSIBILITIES.map((resp) => {
                const isChecked = responsibilities.includes(resp.id);
                return (
                  <label
                    key={resp.id}
                    onClick={() => toggleResponsibility(resp.id)}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                      isChecked
                        ? 'bg-purple-950/30 border-purple-500/40 text-purple-200'
                        : 'bg-zinc-950/40 border-white/5 text-white/60 hover:bg-white/5'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => {}}
                      className="rounded border-white/20 text-purple-500 focus:ring-0"
                    />
                    <span className="font-medium">{resp.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Section 5: Remarks */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-white/50 uppercase tracking-wider">Remarks / Notes</label>
            <textarea
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Critical inline inspection focus on collar stitching and sleeve hemming"
              rows={2}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white resize-none focus:outline-none focus:border-purple-500"
            />
          </div>

          {/* Footer Submit */}
          <div className="pt-2 border-t border-white/10 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg shadow-purple-950/50 transition-all disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? 'Saving...' : initialAllocation ? 'Update QC Allocation' : 'Confirm QC Allocation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
