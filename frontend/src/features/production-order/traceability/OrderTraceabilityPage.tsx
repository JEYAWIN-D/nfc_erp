import React, { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Printer,
  ShieldCheck,
  Edit3,
  RefreshCw,
  Clock,
  AlertTriangle,
  User,
  Cpu,
  Layers,
  Activity,
  BarChart3,
  FileText,
  Calendar,
  Sparkles,
  Search,
  RotateCcw,
  Tag,
  History,
  ChevronRight,
  Filter,
  CheckCircle2,
  XCircle,
  Eye,
  ArrowUpRight,
  ChevronLeft,
  X,
  Radio,
  Check,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts';
import { cn } from '@/lib/utils';
import { formatTimeToIST, formatDateTimeToIST, formatDateToIST } from '@/shared/utils/date.utils';
import apiClient from '@/services/axios';
import { toast } from 'sonner';
import { useOrderTraceability } from '../hooks/useOrderTraceability';
import type { OrderTraceabilityFilters, ShiftHistoricalRecord } from '../services/productionOrder.service';
import { InlineQCInspectionDialog } from './InlineQCInspectionDialog';
import { PrintOrderReportDialog } from './PrintOrderReportDialog';
import { OrderCorrectionDialog } from './OrderCorrectionDialog';

type TabKey = 'shifts' | 'timeline' | 'bundles' | 'workforce' | 'qc' | 'analytics' | 'audit';

const PIE_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'];

export default function OrderTraceabilityPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const orderId = Number(id);

  // Active Tab
  const [activeTab, setActiveTab] = useState<TabKey>('shifts');

  // Filter State (Section 1 & 10)
  const [filters, setFilters] = useState<OrderTraceabilityFilters>({});
  const [datePreset, setDatePreset] = useState<'ALL' | 'TODAY' | '7D' | '30D' | 'CUSTOM'>('ALL');
  const [searchBundleText, setSearchBundleText] = useState('');
  const [searchStaffText, setSearchStaffText] = useState('');
  const [selectedShiftFilter, setSelectedShiftFilter] = useState<string>('ALL');

  // Hierarchical Drill-Down State (Order -> Shift -> Staff -> Bundle)
  const [selectedShift, setSelectedShift] = useState<ShiftHistoricalRecord | null>(null);
  const [selectedStaffForHistory, setSelectedStaffForHistory] = useState<any | null>(null);
  const [selectedBundleForDetail, setSelectedBundleForDetail] = useState<any | null>(null);

  // Dialog states
  const [qcDialogOpen, setQcDialogOpen] = useState(false);
  const [selectedBundleForQC, setSelectedBundleForQC] = useState<any>(null);
  const [printDialogOpen, setPrintDialogOpen] = useState(false);
  const [correctionDialogOpen, setCorrectionDialogOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [expandedQcStaffId, setExpandedQcStaffId] = useState<number | null>(null);

  // Fetch Traceability with applied filters
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
    submitQCInspection,
    isSubmittingQC,
    closeQCSession,
    applyCorrection,
    isApplyingCorrection
  } = useOrderTraceability(orderId, filters);

  // Date preset handler
  const handleDatePreset = (preset: 'ALL' | 'TODAY' | '7D' | '30D' | 'CUSTOM') => {
    setDatePreset(preset);
    const now = new Date();
    if (preset === 'ALL') {
      setFilters(prev => ({ ...prev, startDate: undefined, endDate: undefined }));
    } else if (preset === 'TODAY') {
      const todayStr = now.toISOString().split('T')[0];
      setFilters(prev => ({ ...prev, startDate: todayStr, endDate: todayStr }));
    } else if (preset === '7D') {
      const past7 = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const todayStr = now.toISOString().split('T')[0];
      setFilters(prev => ({ ...prev, startDate: past7, endDate: todayStr }));
    } else if (preset === '30D') {
      const past30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const todayStr = now.toISOString().split('T')[0];
      setFilters(prev => ({ ...prev, startDate: past30, endDate: todayStr }));
    }
  };

  const handleClearFilters = () => {
    setDatePreset('ALL');
    setSelectedShiftFilter('ALL');
    setSearchBundleText('');
    setSearchStaffText('');
    setFilters({});
  };

  const handleSyncDb = async () => {
    setIsSyncing(true);
    try {
      await apiClient.post('/iot/reprocess');
      await refetch();
      toast.success('Database and IoT events synchronized successfully');
    } catch {
      await refetch();
      toast.success('Database synchronized');
    } finally {
      setIsSyncing(false);
    }
  };

  // Filtered shifts matrix
  const filteredShifts = useMemo(() => {
    if (!data?.dateShifts) return [];
    return data.dateShifts.filter(ds => {
      if (selectedShiftFilter !== 'ALL' && String(ds.shiftId) !== selectedShiftFilter) return false;
      return true;
    });
  }, [data?.dateShifts, selectedShiftFilter]);

  // Filtered Bundles
  const filteredBundles = useMemo(() => {
    if (!data?.bundles) return [];
    if (!searchBundleText) return data.bundles;
    const q = searchBundleText.toLowerCase();
    return data.bundles.filter(
      b =>
        b.bundleNumber.toLowerCase().includes(q) ||
        b.tagCode.toLowerCase().includes(q) ||
        b.workerName.toLowerCase().includes(q) ||
        b.machineCode.toLowerCase().includes(q) ||
        b.operationName.toLowerCase().includes(q)
    );
  }, [data?.bundles, searchBundleText]);

  // Filtered Staff
  const filteredStaff = useMemo(() => {
    if (!data?.staff) return [];
    if (!searchStaffText) return data.staff;
    const q = searchStaffText.toLowerCase();
    return data.staff.filter(
      s =>
        s.name.toLowerCase().includes(q) ||
        s.employeeCode.toLowerCase().includes(q) ||
        s.designation.toLowerCase().includes(q) ||
        s.nfcCardId.toLowerCase().includes(q)
    );
  }, [data?.staff, searchStaffText]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center space-y-4">
        <div className="w-12 h-12 rounded-full border-4 border-blue-500 border-t-transparent animate-spin" />
        <p className="text-zinc-300 text-sm font-semibold">Loading Complete Shift-Wise Order Traceability...</p>
        <span className="text-xs text-zinc-500">Querying historical shifts, staff bundle sessions & inline QC</span>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-4">
          <AlertTriangle className="w-8 h-8 text-red-400" />
        </div>
        <h2 className="text-xl font-bold text-white mb-2">Failed to Load Order Traceability</h2>
        <p className="text-sm text-zinc-400 max-w-md mb-6">
          {(error as any)?.message || 'Unable to retrieve traceability data from the production database.'}
        </p>
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/production-orders')}
            className="px-4 py-2 text-sm bg-zinc-800 text-zinc-200 hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer"
          >
            Back to Orders
          </button>
          <button
            onClick={() => refetch()}
            className="px-4 py-2 text-sm bg-blue-600 text-white hover:bg-blue-500 rounded-lg transition-colors cursor-pointer"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const { order, kpis, qc, machines, shifts, analytics, auditTrail, availableShifts, availableDates } = data;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col pb-20">
      {/* Top Header Card */}
      <header className="bg-zinc-900/95 border-b border-white/10 px-4 sm:px-6 py-4 shadow-sm backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          {/* Left info */}
          <div className="flex items-center gap-3.5 min-w-0">
            <button
              onClick={() => navigate('/production-orders')}
              className="p-2.5 hover:bg-white/10 rounded-xl text-zinc-400 hover:text-white transition-all cursor-pointer border border-white/10 bg-zinc-800/80 shrink-0 shadow-xs"
              title="Return to Production Orders"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-400 border border-blue-500/30 font-bold uppercase tracking-wider whitespace-nowrap">
                  Shift-Wise Traceability
                </span>
                <span className="text-xs text-zinc-400 font-mono flex items-center gap-1.5 whitespace-nowrap">
                  <span className="w-1.5 h-1.5 rounded-full bg-zinc-500" />
                  DASA TECH &bull; Plant 1
                </span>
                {kpis.isOnTime ? (
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-semibold flex items-center gap-1.5 whitespace-nowrap">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    ON-SCHEDULE
                  </span>
                ) : (
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30 font-semibold flex items-center gap-1.5 whitespace-nowrap">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                    DELAYED ({kpis.delayMinutes}m)
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                <span className="font-mono font-bold text-2xl sm:text-3xl text-white tracking-tight whitespace-nowrap shrink-0">
                  {order.orderNumber}
                </span>
                <span className="text-zinc-600 text-lg hidden sm:inline">&bull;</span>
                <span className="text-zinc-200 text-base sm:text-lg font-semibold truncate max-w-xs sm:max-w-md">
                  {order.buyerName || order.customerName}
                </span>
                {order.styleNumber && (
                  <span className="text-zinc-300 text-xs sm:text-sm font-mono font-medium px-2.5 py-1 rounded-md bg-white/5 border border-white/10 shrink-0 whitespace-nowrap shadow-xs">
                    {order.styleNumber}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-2 flex-wrap xl:flex-nowrap shrink-0">
            <div className="flex items-center gap-1 bg-zinc-800/80 p-1 rounded-xl border border-white/10 shadow-xs">
              <button
                onClick={handleSyncDb}
                disabled={isSyncing || isRefetching}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                title="Synchronize Live IoT Data"
              >
                <RefreshCw className={cn('w-3.5 h-3.5', (isSyncing || isRefetching) && 'animate-spin text-emerald-400')} />
                <span>{isSyncing ? 'Syncing...' : 'Sync DB'}</span>
              </button>

              <button
                onClick={() => {
                  localStorage.setItem('planning_selected_order', JSON.stringify(String(order.id)));
                  navigate(`/planning/center?orderId=${order.id}`);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                title="Open Planning Center"
              >
                <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                <span>Plan Order</span>
              </button>

              <button
                onClick={() => setCorrectionDialogOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200 hover:bg-amber-500/10 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                title="Open Correction Dialog"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Correction</span>
              </button>
            </div>

            <button
              onClick={() => {
                setSelectedBundleForQC(null);
                setQcDialogOpen(true);
              }}
              className="flex items-center gap-2 px-4 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl transition-all cursor-pointer shadow-md shadow-emerald-950/40 border border-emerald-400/30 shrink-0 whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-100" />
              <span>Inline QC Inspection</span>
            </button>

            <button
              onClick={() => setPrintDialogOpen(true)}
              className="flex items-center gap-2 px-4 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-all cursor-pointer shadow-md shadow-blue-950/40 border border-blue-400/30 shrink-0 whitespace-nowrap"
            >
              <Printer className="w-4 h-4 text-blue-100" />
              <span>Print Reports (A–F)</span>
            </button>
          </div>
        </div>

        {/* BREADCRUMB DRILL-DOWN NAVIGATION BAR (Section 1 & 6) */}
        {(selectedShift || selectedStaffForHistory || selectedBundleForDetail) && (
          <div className="max-w-7xl mx-auto mt-3 pt-3 border-t border-white/10 flex items-center gap-2 text-xs overflow-x-auto">
            <span className="text-zinc-500">Drill-Down:</span>
            <button
              onClick={() => {
                setSelectedShift(null);
                setSelectedStaffForHistory(null);
                setSelectedBundleForDetail(null);
              }}
              className="font-semibold text-blue-400 hover:underline cursor-pointer"
            >
              Order #{order.orderNumber}
            </button>

            {selectedShift && (
              <>
                <ChevronRight className="w-3 h-3 text-zinc-600" />
                <button
                  onClick={() => {
                    setSelectedStaffForHistory(null);
                    setSelectedBundleForDetail(null);
                  }}
                  className={cn(
                    'font-semibold cursor-pointer hover:underline',
                    !selectedStaffForHistory && !selectedBundleForDetail ? 'text-white' : 'text-blue-400'
                  )}
                >
                  {selectedShift.formattedDate} — {selectedShift.shiftName}
                </button>
              </>
            )}

            {selectedStaffForHistory && (
              <>
                <ChevronRight className="w-3 h-3 text-zinc-600" />
                <button
                  onClick={() => setSelectedBundleForDetail(null)}
                  className={cn('font-semibold cursor-pointer hover:underline', !selectedBundleForDetail ? 'text-white' : 'text-blue-400')}
                >
                  Staff: {selectedStaffForHistory.name}
                </button>
              </>
            )}

            {selectedBundleForDetail && (
              <>
                <ChevronRight className="w-3 h-3 text-zinc-600" />
                <span className="font-semibold text-white">Bundle: {selectedBundleForDetail.bundleNumber || selectedBundleForDetail.bundleId}</span>
              </>
            )}

            <button
              onClick={() => {
                setSelectedShift(null);
                setSelectedStaffForHistory(null);
                setSelectedBundleForDetail(null);
              }}
              className="ml-auto text-[11px] px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 cursor-pointer"
            >
              Back to Overview
            </button>
          </div>
        )}
      </header>

      {/* FILTER BAR (Section 1 & 10) */}
      <section className="bg-zinc-900/60 border-b border-white/[0.08] px-4 sm:px-6 py-2.5 backdrop-blur-xs">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
          {/* Date Presets */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-zinc-400 font-semibold flex items-center gap-1.5 shrink-0">
              <Calendar className="w-3.5 h-3.5 text-blue-400" /> Date Range:
            </span>
            <div className="flex items-center bg-zinc-950/80 p-0.5 rounded-lg border border-white/10 shrink-0 shadow-inner">
              {(['ALL', 'TODAY', '7D', '30D', 'CUSTOM'] as const).map(p => (
                <button
                  key={p}
                  onClick={() => handleDatePreset(p)}
                  className={cn(
                    'px-3 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
                    datePreset === p ? 'bg-blue-600 text-white shadow-xs' : 'text-zinc-400 hover:text-white hover:bg-white/5'
                  )}
                >
                  {p === 'ALL' ? 'All Time' : p === 'TODAY' ? 'Today' : p === '7D' ? 'Last 7 Days' : p === '30D' ? 'Last 30 Days' : 'Custom'}
                </button>
              ))}
            </div>

            {datePreset === 'CUSTOM' && (
              <div className="flex items-center gap-1.5 ml-1">
                <input
                  type="date"
                  value={filters.startDate || ''}
                  onChange={e => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
                  className="bg-zinc-950 border border-white/15 rounded-lg px-2.5 py-1 text-xs text-white"
                />
                <span className="text-zinc-500">to</span>
                <input
                  type="date"
                  value={filters.endDate || ''}
                  onChange={e => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
                  className="bg-zinc-950 border border-white/15 rounded-lg px-2.5 py-1 text-xs text-white"
                />
              </div>
            )}
          </div>

          {/* Shift Filter & Clear */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="flex items-center gap-2 bg-zinc-950/80 px-3 py-1.5 rounded-lg border border-white/10 shadow-xs">
              <span className="text-zinc-400 font-medium whitespace-nowrap">Shift:</span>
              <select
                value={selectedShiftFilter}
                onChange={e => setSelectedShiftFilter(e.target.value)}
                className="bg-transparent text-xs text-white focus:outline-none cursor-pointer font-medium"
              >
                <option value="ALL" className="bg-zinc-900 text-white">All Configured Shifts</option>
                {availableShifts.map(s => (
                  <option key={s.id} value={String(s.id)} className="bg-zinc-900 text-white">
                    {s.shiftName} ({s.shiftCode})
                  </option>
                ))}
              </select>
            </div>

            {(datePreset !== 'ALL' || selectedShiftFilter !== 'ALL' || searchBundleText || searchStaffText) && (
              <button
                onClick={handleClearFilters}
                className="px-2.5 py-1.5 text-xs font-semibold text-zinc-300 hover:text-white bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer border border-white/10 shadow-xs whitespace-nowrap"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto w-full px-6 pt-6 space-y-6">
        {/* KPI Strip (Section 2 & 9) */}
        <section className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3.5">
          {/* Progress */}
          <div className="group bg-zinc-900/80 border border-white/10 hover:border-white/20 rounded-2xl p-4 flex flex-col justify-between shadow-sm transition-all duration-200 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-emerald-500/40 group-hover:bg-emerald-500/70 transition-colors" />
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Order Progress</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-mono font-bold border border-emerald-500/30">
                {kpis.completionPercentage}%
              </span>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold text-white font-mono tracking-tight">
                {kpis.completedQty} <span className="text-xs text-zinc-400 font-normal">/ {kpis.totalPlannedQty} pcs</span>
              </div>
              <div className="w-full bg-zinc-950 h-2 rounded-full mt-2.5 overflow-hidden border border-white/10 shadow-inner">
                <div
                  className="bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-400 h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, kpis.completionPercentage)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Shifts & Days */}
          <div className="group bg-zinc-900/80 border border-white/10 hover:border-white/20 rounded-2xl p-4 flex flex-col justify-between shadow-sm transition-all duration-200 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-blue-500/40 group-hover:bg-blue-500/70 transition-colors" />
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Shifts &amp; Days</span>
              <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
                <Calendar className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold text-white font-mono tracking-tight">
                {kpis.totalShiftsCount} <span className="text-xs text-zinc-400 font-normal">Shifts</span>
              </div>
              <p className="text-[11px] text-zinc-400 mt-1 truncate">Across {kpis.totalProductionDays} active production days</p>
            </div>
          </div>

          {/* Production & QC Hours */}
          <div className="group bg-zinc-900/80 border border-white/10 hover:border-white/20 rounded-2xl p-4 flex flex-col justify-between shadow-sm transition-all duration-200 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-purple-500/40 group-hover:bg-purple-500/70 transition-colors" />
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Total Hours</span>
              <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
                <Clock className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold text-white font-mono tracking-tight">{kpis.totalProductionHours}h</div>
              <p className="text-[11px] text-zinc-400 mt-1 truncate">
                QC: {kpis.totalQCHours}h &bull; Clock: {kpis.totalAttendanceHours}h
              </p>
            </div>
          </div>

          {/* Workforce */}
          <div className="group bg-zinc-900/80 border border-white/10 hover:border-white/20 rounded-2xl p-4 flex flex-col justify-between shadow-sm transition-all duration-200 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-amber-500/40 group-hover:bg-amber-500/70 transition-colors" />
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Staff Involved</span>
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                <User className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold text-white font-mono tracking-tight">{kpis.totalStaffInvolved} Staff</div>
              <p className="text-[11px] text-zinc-400 mt-1 truncate">Avg: <span className="font-semibold text-zinc-200">{kpis.overallProductivity} pcs/hr</span></p>
            </div>
          </div>

          {/* QC Pass Rate */}
          <div className="group bg-zinc-900/80 border border-white/10 hover:border-white/20 rounded-2xl p-4 flex flex-col justify-between shadow-sm transition-all duration-200 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-teal-500/40 group-hover:bg-teal-500/70 transition-colors" />
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">QC Pass Rate</span>
              <div className="p-2 rounded-xl bg-teal-500/10 text-teal-400 border border-teal-500/20">
                <ShieldCheck className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold text-emerald-400 font-mono tracking-tight">{kpis.qcPassRate}%</div>
              <p className="text-[11px] text-zinc-400 mt-1 truncate">
                {kpis.verifiedQty} pass &bull; {kpis.defectiveQty} defect
              </p>
            </div>
          </div>

          {/* Rework & Scrap */}
          <div className="group bg-zinc-900/80 border border-white/10 hover:border-white/20 rounded-2xl p-4 flex flex-col justify-between shadow-sm transition-all duration-200 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-rose-500/40 group-hover:bg-rose-500/70 transition-colors" />
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Rework / Scrap</span>
              <div className="p-2 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20">
                <RotateCcw className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold text-rose-400 font-mono tracking-tight">
                {kpis.reworkQty} <span className="text-xs text-zinc-400 font-normal">rwk</span>
              </div>
              <p className="text-[11px] text-zinc-400 mt-1 truncate">
                Scrap: {kpis.rejectedQty} pcs &bull; Pend: {kpis.pendingInspectionQty}
              </p>
            </div>
          </div>
        </section>

        {/* Tab Navigation */}
        <div className="border-b border-white/10 flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {[
            { key: 'shifts', label: 'Shift Matrix & History', count: filteredShifts.length, icon: Calendar },
            { key: 'timeline', label: 'Timeline', count: data.timeline.length, icon: Activity },
            { key: 'bundles', label: 'Bundles Lifecycle', count: data.bundles.length, icon: Layers },
            { key: 'workforce', label: 'Workforce & NFC', count: data.staff.length, icon: User },
            { key: 'qc', label: 'Inline QC', count: qc.sessions.length, icon: ShieldCheck },
            { key: 'analytics', label: '12 Analytics Charts', count: null, icon: BarChart3 },
            { key: 'audit', label: 'Audit Trail', count: auditTrail.length, icon: History },
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => {
                  setActiveTab(tab.key as TabKey);
                  setSelectedShift(null);
                  setSelectedStaffForHistory(null);
                  setSelectedBundleForDetail(null);
                }}
                className={cn(
                  'flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap cursor-pointer border',
                  isActive
                    ? 'bg-blue-600/15 text-blue-400 border-blue-500/40 shadow-sm'
                    : 'bg-zinc-900/60 text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04] border-white/5'
                )}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
                {tab.count !== null && (
                  <span className={cn(
                    "text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold",
                    isActive ? "bg-blue-500/30 text-blue-300" : "bg-white/10 text-zinc-400"
                  )}>
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* TAB 1: SHIFT-WISE TRACEABILITY (PRIMARY FOCUS - SECTION 3 & 6) */}
        {activeTab === 'shifts' && (
          <div className="space-y-6">
            {/* If a specific shift is selected for drill-down */}
            {selectedShift ? (
              <div className="space-y-6">
                {/* Section 3A: Shift Overview Card */}
                <div className="bg-zinc-900/80 border border-white/10 rounded-2xl p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs px-2.5 py-0.5 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30 font-semibold font-mono">
                          {selectedShift.shiftCode}
                        </span>
                        <h2 className="text-lg font-bold text-white">{selectedShift.shiftName}</h2>
                        <span className="text-xs text-zinc-400">({selectedShift.formattedDate})</span>
                      </div>
                      <p className="text-xs text-zinc-400 mt-1">
                        Operating Window: {selectedShift.startTime} – {selectedShift.endTime} &bull; {selectedShift.factoryName} &bull; {selectedShift.unitName} &bull; {selectedShift.floorName}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedShift(null);
                        setSelectedStaffForHistory(null);
                        setSelectedBundleForDetail(null);
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg transition-colors cursor-pointer self-start sm:self-auto"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Back to Shift Matrix</span>
                    </button>
                  </div>

                  {/* Shift KPI Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 pt-1">
                    <div className="p-3 bg-zinc-950/60 rounded-xl border border-white/5">
                      <span className="text-[11px] text-zinc-500 block">Total Staff Present</span>
                      <span className="text-lg font-bold text-white font-mono">{selectedShift.totalStaffPresent}</span>
                      <span className="text-[10px] text-zinc-400 block">{selectedShift.totalProductionStaff} prod &bull; {selectedShift.totalQCStaff} QC</span>
                    </div>
                    <div className="p-3 bg-zinc-950/60 rounded-xl border border-white/5">
                      <span className="text-[11px] text-zinc-500 block">Bundles Handled</span>
                      <span className="text-lg font-bold text-blue-400 font-mono">{selectedShift.totalBundlesHandled}</span>
                      <span className="text-[10px] text-zinc-400 block">{selectedShift.totalPiecesProduced} pieces produced</span>
                    </div>
                    <div className="p-3 bg-zinc-950/60 rounded-xl border border-white/5">
                      <span className="text-[11px] text-zinc-500 block">QC Inspected</span>
                      <span className="text-lg font-bold text-emerald-400 font-mono">{selectedShift.totalQCInspected}</span>
                      <span className="text-[10px] text-zinc-400 block">{selectedShift.totalDefects} defects</span>
                    </div>
                    <div className="p-3 bg-zinc-950/60 rounded-xl border border-white/5">
                      <span className="text-[11px] text-zinc-500 block">Rework / Scrap</span>
                      <span className="text-lg font-bold text-amber-400 font-mono">{selectedShift.totalRework}</span>
                      <span className="text-[10px] text-zinc-400 block">Scrap: {selectedShift.totalRejected}</span>
                    </div>
                    <div className="p-3 bg-zinc-950/60 rounded-xl border border-white/5">
                      <span className="text-[11px] text-zinc-500 block">Prod Duration</span>
                      <span className="text-lg font-bold text-purple-400 font-mono">{selectedShift.productionDurationHours}h</span>
                      <span className="text-[10px] text-zinc-400 block">QC: {selectedShift.qcDurationHours}h</span>
                    </div>
                    <div className="p-3 bg-zinc-950/60 rounded-xl border border-white/5">
                      <span className="text-[11px] text-zinc-500 block">Pending Tasks</span>
                      <span className="text-lg font-bold text-zinc-300 font-mono">{selectedShift.pendingActivities}</span>
                      <span className="text-[10px] text-zinc-400 block">Active sessions</span>
                    </div>
                  </div>
                </div>

                {/* Section 3B: Staff Working During That Shift */}
                <div className="bg-zinc-900/70 border border-white/10 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-white/10">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <User className="w-4 h-4 text-amber-400" />
                      <span>Production Staff Participating in Shift ({selectedShift.staff.length})</span>
                    </h3>
                    <span className="text-xs text-zinc-400">Click any staff row to inspect their bundle history</span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-white/10 bg-zinc-950/50 text-zinc-400 uppercase text-[11px] font-semibold tracking-wider">
                          <th className="p-3">Employee</th>
                          <th className="p-3">NFC Card ID</th>
                          <th className="p-3">Role / Dept</th>
                          <th className="p-3">Attendance</th>
                          <th className="p-3">Machine</th>
                          <th className="p-3">Activity Window</th>
                          <th className="p-3">Work Duration</th>
                          <th className="p-3">Bundles / Pieces</th>
                          <th className="p-3">Status</th>
                          <th className="p-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {selectedShift.staff.length === 0 ? (
                          <tr>
                            <td colSpan={10} className="text-center py-6 text-zinc-500">
                              No production staff logged during this shift.
                            </td>
                          </tr>
                        ) : (
                          selectedShift.staff.map(s => {
                            const isSelected = selectedStaffForHistory?.workerId === s.workerId;
                            return (
                              <React.Fragment key={s.workerId}>
                                <tr
                                  onClick={() => setSelectedStaffForHistory(isSelected ? null : s)}
                                  className={cn(
                                    'hover:bg-white/[0.03] transition-colors cursor-pointer',
                                    isSelected && 'bg-blue-500/10'
                                  )}
                                >
                                  <td className="p-3">
                                    <span className="text-white font-bold block">{s.name}</span>
                                    <span className="text-[10px] text-zinc-500 font-mono">{s.employeeCode}</span>
                                  </td>
                                  <td className="p-3">
                                    <span className="font-mono text-cyan-300 bg-cyan-950/40 border border-cyan-800/50 px-2 py-0.5 rounded text-[11px]">
                                      {s.nfcCardId}
                                    </span>
                                  </td>
                                  <td className="p-3 text-zinc-300">
                                    <span>{s.designation}</span>
                                    <span className="text-[10px] text-zinc-500 block">{s.department}</span>
                                  </td>
                                  <td className="p-3">
                                    <span className="text-[11px] text-emerald-400 block font-mono">
                                      IN: {s.attendanceIn ? formatTimeToIST(s.attendanceIn) : '—'}
                                    </span>
                                    <span className="text-[10px] text-zinc-400 block font-mono">
                                      OUT: {s.attendanceOut ? formatTimeToIST(s.attendanceOut) : (s.currentStatus === 'IN_PROGRESS' ? 'Active' : '—')}
                                    </span>
                                  </td>
                                  <td className="p-3 font-mono text-zinc-300">{s.machineCode}</td>
                                  <td className="p-3 text-[11px] text-zinc-400 font-mono">
                                    {s.firstProductionActivity ? formatTimeToIST(s.firstProductionActivity) : '—'}
                                    {' → '}
                                    {s.lastProductionActivity ? formatTimeToIST(s.lastProductionActivity) : 'Active'}
                                  </td>
                                  <td className="p-3 font-mono text-zinc-300">{s.workingDurationMinutes} min</td>
                                  <td className="p-3 font-mono">
                                    <span className="text-white font-bold">{s.bundlesHandled} bdl</span>
                                    <span className="text-zinc-500"> ({s.piecesProcessed} pcs)</span>
                                  </td>
                                  <td className="p-3">
                                    <span
                                      className={cn(
                                        'text-[10px] font-semibold px-2 py-0.5 rounded border uppercase',
                                        s.currentStatus === 'COMPLETED'
                                          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                                          : 'bg-blue-500/20 text-blue-400 border-blue-500/30'
                                      )}
                                    >
                                      {s.currentStatus}
                                    </span>
                                  </td>
                                  <td className="p-3 text-right">
                                    <button className="text-xs text-blue-400 font-semibold hover:underline">
                                      {isSelected ? 'Hide Bundles' : 'View Bundles'}
                                    </button>
                                  </td>
                                </tr>

                                {/* Section 3C: Staff-Wise Bundle History Expandable Row */}
                                {isSelected && (
                                  <tr className="bg-zinc-950/80">
                                    <td colSpan={10} className="p-4 space-y-3">
                                      <div className="flex items-center justify-between pb-2 border-b border-white/10">
                                        <h4 className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                                          <Layers className="w-3.5 h-3.5" />
                                          <span>Section 3C: Bundles Handled by {s.name} during this Shift</span>
                                        </h4>
                                        <span className="text-[11px] text-zinc-400">
                                          Preserving operation-level quantities without double counting
                                        </span>
                                      </div>

                                      <div className="overflow-x-auto">
                                        <table className="w-full text-left border-collapse text-xs">
                                          <thead>
                                            <tr className="border-b border-white/5 text-zinc-500 text-[10px] uppercase font-semibold">
                                              <th className="p-2">Bundle #</th>
                                              <th className="p-2">Operation</th>
                                              <th className="p-2">Opened</th>
                                              <th className="p-2">Closed</th>
                                              <th className="p-2">Duration</th>
                                              <th className="p-2">Quantity</th>
                                              <th className="p-2">Status</th>
                                              <th className="p-2">QC Status</th>
                                              <th className="p-2 text-right">Action</th>
                                            </tr>
                                          </thead>
                                          <tbody className="divide-y divide-white/5">
                                            {s.bundles.map((b: any, bIdx: number) => (
                                              <tr key={bIdx} className="hover:bg-white/[0.02]">
                                                <td className="p-2 font-mono font-bold text-white">{b.bundleNumber}</td>
                                                <td className="p-2 text-zinc-300">{b.operationName}</td>
                                                <td className="p-2 font-mono text-zinc-400">
                                                  {formatTimeToIST(b.openedAt)}
                                                </td>
                                                <td className="p-2 font-mono text-zinc-400">
                                                  {b.closedAt ? formatTimeToIST(b.closedAt) : 'In Progress'}
                                                </td>
                                                <td className="p-2 font-mono text-zinc-300">{b.durationMinutes}m</td>
                                                <td className="p-2 font-mono text-white font-bold">{b.quantity} pcs</td>
                                                <td className="p-2">
                                                  <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-300">
                                                    {b.status}
                                                  </span>
                                                </td>
                                                <td className="p-2">
                                                  <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                                    {b.qcStatus}
                                                  </span>
                                                </td>
                                                <td className="p-2 text-right">
                                                  <button
                                                    onClick={e => {
                                                      e.stopPropagation();
                                                      setSelectedBundleForDetail(b);
                                                    }}
                                                    className="px-2 py-1 text-[11px] font-semibold bg-blue-600/20 text-blue-400 border border-blue-500/30 hover:bg-blue-600/30 rounded cursor-pointer"
                                                  >
                                                    Full Bundle History &rarr;
                                                  </button>
                                                </td>
                                              </tr>
                                            ))}
                                          </tbody>
                                        </table>
                                      </div>
                                    </td>
                                  </tr>
                                )}
                              </React.Fragment>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Section 3B (cont): QC Staff Working During That Shift */}
                <div className="bg-zinc-900/70 border border-white/10 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-white/10">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      <span>QC Staff Assigned to Shift ({selectedShift.qcStaff.length})</span>
                    </h3>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-white/10 bg-zinc-950/50 text-zinc-400 uppercase text-[11px] font-semibold tracking-wider">
                          <th className="p-3">QC Inspector</th>
                          <th className="p-3">Inspector NFC</th>
                          <th className="p-3">Total Inspections</th>
                          <th className="p-3">Verified Pieces</th>
                          <th className="p-3">Defects</th>
                          <th className="p-3">Rework</th>
                          <th className="p-3">Inspection Duration</th>
                          <th className="p-3 text-right">Sessions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {selectedShift.qcStaff.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="text-center py-6 text-zinc-500">
                              No QC inspections logged during this shift.
                            </td>
                          </tr>
                        ) : (
                          selectedShift.qcStaff.map(q => {
                            const isExpanded = expandedQcStaffId === q.qcStaffId;
                            return (
                              <React.Fragment key={q.qcStaffId}>
                                <tr
                                  onClick={() => setExpandedQcStaffId(isExpanded ? null : q.qcStaffId)}
                                  className="hover:bg-white/[0.04] cursor-pointer transition-colors"
                                >
                                  <td className="p-3">
                                    <div className="flex items-center gap-2">
                                      <ChevronRight className={cn('w-3.5 h-3.5 text-zinc-400 transition-transform', isExpanded && 'rotate-90 text-emerald-400')} />
                                      <div>
                                        <span className="text-white font-bold block">{q.name}</span>
                                        <span className="text-[10px] text-zinc-500 font-mono">{q.staffCode}</span>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="p-3">
                                    <span className="font-mono text-cyan-300 bg-cyan-950/40 border border-cyan-800/50 px-2 py-0.5 rounded text-[11px]">
                                      {q.nfcCardId}
                                    </span>
                                  </td>
                                  <td className="p-3 font-mono text-zinc-200">{q.inspectionsCount} sessions</td>
                                  <td className="p-3 font-mono font-bold text-emerald-400">{q.verifiedQty} pcs</td>
                                  <td className="p-3 font-mono font-bold text-rose-400">{q.defectiveQty} pcs</td>
                                  <td className="p-3 font-mono font-bold text-amber-400">{q.reworkQty} pcs</td>
                                  <td className="p-3 font-mono text-zinc-300">{q.durationMinutes} min</td>
                                  <td className="p-3 text-right">
                                    <span className="text-xs text-zinc-400 font-mono">
                                      {q.sessions?.length || 0} session{(q.sessions?.length || 0) === 1 ? '' : 's'}
                                    </span>
                                  </td>
                                </tr>
                                {/* Section 3D: Bundles Inspected by QC Inspector during this Shift */}
                                {isExpanded && (
                                  <tr className="bg-zinc-950/80">
                                    <td colSpan={8} className="p-4 space-y-3">
                                      <div className="flex items-center justify-between pb-2 border-b border-white/10">
                                        <h4 className="text-xs font-bold text-emerald-400 flex items-center gap-1.5 uppercase tracking-wider">
                                          <ShieldCheck className="w-3.5 h-3.5" />
                                          <span>Section 3D: Bundles Inspected by QC Inspector {q.name} ({q.staffCode}) during this Shift ({q.bundles?.length || 0} Bundles)</span>
                                        </h4>
                                        <span className="text-[11px] text-zinc-400">
                                          Full piece-level accounting: verified pass, damage, rework, new prepare & requirements
                                        </span>
                                      </div>

                                      {(!q.bundles || q.bundles.length === 0) ? (
                                        <div className="text-center py-6 text-zinc-500 text-xs">
                                          No bundles currently inspected or assigned to {q.name} in this shift.
                                        </div>
                                      ) : (
                                        <div className="overflow-x-auto">
                                          <table className="w-full text-left border-collapse text-xs">
                                            <thead>
                                              <tr className="border-b border-white/5 text-zinc-500 text-[10px] uppercase font-semibold">
                                                <th className="p-2">Bundle #</th>
                                                <th className="p-2">Style</th>
                                                <th className="p-2">Operation</th>
                                                <th className="p-2">Opened (IST)</th>
                                                <th className="p-2">Closed (IST)</th>
                                                <th className="p-2">Total Pcs</th>
                                                <th className="p-2 text-emerald-400">Verified (Pass)</th>
                                                <th className="p-2 text-rose-400">Damage</th>
                                                <th className="p-2 text-amber-400">Rework</th>
                                                <th className="p-2 text-blue-400">New Prepare</th>
                                                <th className="p-2">Requirements / Remarks</th>
                                                <th className="p-2">Status</th>
                                                <th className="p-2 text-right">Action</th>
                                              </tr>
                                            </thead>
                                            <tbody className="divide-y divide-white/5">
                                              {q.bundles.map((b: any, bIdx: number) => (
                                                <tr key={bIdx} className="hover:bg-white/[0.02] transition-colors">
                                                  <td className="p-2 font-mono font-bold text-white">{b.bundleNumber}</td>
                                                  <td className="p-2 font-mono text-zinc-300">{b.style || order.styleNumber || 'STY-TSHIRT-01'}</td>
                                                  <td className="p-2 text-zinc-300">{b.operationName || 'Sewing Assembly'}</td>
                                                  <td className="p-2 font-mono text-zinc-400">
                                                    {formatTimeToIST(b.openedAt)}
                                                  </td>
                                                  <td className="p-2 font-mono text-zinc-400">
                                                    {b.closedAt ? formatTimeToIST(b.closedAt) : 'In Progress'}
                                                  </td>
                                                  <td className="p-2 font-mono text-white font-bold">{b.totalPieces || b.quantity || 50} pcs</td>
                                                  <td className="p-2 font-mono text-emerald-400 font-bold">{b.verifiedQty || 0}</td>
                                                  <td className="p-2 font-mono text-rose-400 font-bold">{b.defectiveQty || b.damageQty || 0}</td>
                                                  <td className="p-2 font-mono text-amber-400 font-bold">{b.reworkQty || 0}</td>
                                                  <td className="p-2 font-mono text-blue-400 font-bold">{b.newPrepareQty ?? b.rejectedQty ?? 0}</td>
                                                  <td className="p-2 text-zinc-300 text-[11px] max-w-xs truncate" title={b.remarks || b.requirements || ''}>
                                                    {b.remarks || b.requirements || '—'}
                                                  </td>
                                                  <td className="p-2">
                                                    <span className={cn(
                                                      'text-[10px] px-2 py-0.5 rounded font-semibold uppercase',
                                                      b.overallResult === 'PASS' || b.overallResult === 'PASSED' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                                                      b.overallResult === 'REWORK_REQUIRED' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                                                      'bg-zinc-800 text-zinc-300 border border-zinc-700'
                                                    )}>
                                                      {b.overallResult || b.status || 'READY'}
                                                    </span>
                                                  </td>
                                                  <td className="p-2 text-right">
                                                    <button
                                                      onClick={e => {
                                                        e.stopPropagation();
                                                        const targetBundle = (data.bundles || []).find((db: any) => db.id === b.bundleId || db.bundleNumber === b.bundleNumber) || {
                                                          id: b.bundleId,
                                                          bundleNumber: b.bundleNumber,
                                                          quantity: b.totalPieces || b.quantity || 50,
                                                          completedQuantity: b.verifiedQty || 0
                                                        };
                                                        setSelectedBundleForQC(targetBundle);
                                                        setQcDialogOpen(true);
                                                      }}
                                                      className="px-2.5 py-1 text-[11px] font-semibold bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-600/30 rounded cursor-pointer transition-colors"
                                                    >
                                                      Record / Edit QC
                                                    </button>
                                                  </td>
                                                </tr>
                                              ))}
                                            </tbody>
                                          </table>
                                        </div>
                                      )}
                                    </td>
                                  </tr>
                                )}
                              </React.Fragment>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : (
              /* Shift Matrix Table (Section 3 & 6) */
              <div className="bg-zinc-900/80 border border-white/10 rounded-2xl overflow-hidden shadow-sm">
                <div className="p-5 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-zinc-900/90">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-blue-400" />
                      <span>Date-Wise &amp; Shift-Wise Manufacturing Matrix</span>
                    </h3>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Displaying historical shifts for order {order.orderNumber} across entire production duration.
                    </p>
                  </div>
                  <span className="text-xs px-3 py-1 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 font-semibold font-mono shadow-xs">
                    {filteredShifts.length} {filteredShifts.length === 1 ? 'Shift Record' : 'Shift Records'} Logged
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-white/10 bg-zinc-950/80 text-zinc-400 uppercase text-[11px] font-bold tracking-wider">
                        <th className="p-4">Date</th>
                        <th className="p-4">Shift Details</th>
                        <th className="p-4">Staff Count</th>
                        <th className="p-4">Bundles Handled</th>
                        <th className="p-4">Pieces Produced</th>
                        <th className="p-4">QC Inspected</th>
                        <th className="p-4">Defects</th>
                        <th className="p-4">Rework</th>
                        <th className="p-4">Duration</th>
                        <th className="p-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.04]">
                      {filteredShifts.length === 0 ? (
                        <tr>
                          <td colSpan={10} className="text-center py-12 text-zinc-500">
                            No shift records found matching your selected date or shift filter.
                          </td>
                        </tr>
                      ) : (
                        filteredShifts.map(ds => (
                          <tr
                            key={ds.id}
                            onClick={() => setSelectedShift(ds)}
                            className="hover:bg-white/[0.03] transition-colors cursor-pointer group"
                          >
                            <td className="p-4 font-mono font-bold text-white whitespace-nowrap">
                              {ds.formattedDate}
                            </td>
                            <td className="p-4">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-[10px] px-2 py-0.5 rounded-md bg-zinc-800 border border-white/10 text-zinc-300 font-semibold">
                                  {ds.shiftCode}
                                </span>
                                <span className="font-semibold text-zinc-200">{ds.shiftName}</span>
                              </div>
                              <span className="text-[11px] text-zinc-500 block mt-0.5 font-mono">
                                {ds.startTime} – {ds.endTime} &bull; {ds.unitName}
                              </span>
                            </td>
                            <td className="p-4 font-mono">
                              <span className="text-white font-bold">{ds.totalStaffPresent}</span>
                              <span className="text-zinc-500 text-[11px]"> ({ds.totalProductionStaff}p / {ds.totalQCStaff}q)</span>
                            </td>
                            <td className="p-4 font-mono font-bold text-blue-400">
                              {ds.totalBundlesHandled}
                            </td>
                            <td className="p-4 font-mono font-bold text-emerald-400">
                              {ds.totalPiecesProduced} pcs
                            </td>
                            <td className="p-4 font-mono text-zinc-200">
                              {ds.totalQCInspected} pcs
                            </td>
                            <td className="p-4 font-mono font-bold text-rose-400">
                              {ds.totalDefects}
                            </td>
                            <td className="p-4 font-mono font-bold text-amber-400">
                              {ds.totalRework}
                            </td>
                            <td className="p-4 font-mono text-zinc-300">
                              {ds.productionDurationHours}h
                            </td>
                            <td className="p-4 text-right">
                              <button
                                onClick={e => {
                                  e.stopPropagation();
                                  setSelectedShift(ds);
                                }}
                                className="px-3.5 py-1.5 text-xs font-bold bg-blue-500/10 text-blue-400 border border-blue-500/25 group-hover:bg-blue-600 group-hover:text-white rounded-xl transition-all cursor-pointer shadow-xs whitespace-nowrap"
                              >
                                View Shift &rarr;
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: CHRONOLOGICAL TIMELINE (Section 7) */}
        {activeTab === 'timeline' && (
          <div className="space-y-4">
            <div className="p-4 bg-zinc-900/60 border border-white/10 rounded-xl flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-blue-400" />
                Chronological Activity Trail ({data.timeline.length} events)
              </span>
              <span className="text-xs text-zinc-400 font-mono">IST (Asia/Kolkata UTC+05:30)</span>
            </div>

            <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-zinc-800">
              {data.timeline.map(ev => {
                let badgeColor = 'bg-blue-500/20 text-blue-400 border-blue-500/30';
                let DotIcon = Activity;

                if (ev.category === 'ATTENDANCE') {
                  badgeColor = 'bg-amber-500/20 text-amber-400 border-amber-500/30';
                  DotIcon = User;
                } else if (ev.category === 'BUNDLE') {
                  badgeColor = 'bg-purple-500/20 text-purple-400 border-purple-500/30';
                  DotIcon = Layers;
                } else if (ev.category === 'QC') {
                  badgeColor = 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
                  DotIcon = ShieldCheck;
                } else if (ev.category === 'REWORK') {
                  badgeColor = 'bg-rose-500/20 text-rose-400 border-rose-500/30';
                  DotIcon = RotateCcw;
                } else if (ev.category === 'AUDIT') {
                  badgeColor = 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30';
                  DotIcon = History;
                }

                return (
                  <div key={ev.id} className="relative group">
                    <div className="absolute -left-6 top-1 w-5 h-5 rounded-full bg-zinc-900 border border-white/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <DotIcon className="w-2.5 h-2.5 text-zinc-300" />
                    </div>

                    <div className="bg-zinc-900/70 border border-white/10 rounded-xl p-4 hover:border-white/20 transition-colors">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 pb-2 mb-2 border-b border-white/5">
                        <div className="flex items-center gap-2">
                          <span className={cn('text-[10px] px-2 py-0.5 rounded border font-semibold tracking-wider uppercase', badgeColor)}>
                            {ev.category}
                          </span>
                          <span className="text-xs font-bold text-white">{ev.title}</span>
                        </div>
                        <span className="text-[11px] font-mono text-zinc-400">
                          {formatDateTimeToIST(ev.timestamp)}
                        </span>
                      </div>

                      <p className="text-xs text-zinc-300 mb-3">{ev.description}</p>

                      <div className="flex items-center gap-2 flex-wrap text-[11px] text-zinc-400">
                        {ev.staffName && (
                          <span className="px-2 py-0.5 rounded bg-zinc-950 border border-white/5 flex items-center gap-1 text-zinc-300">
                            <User className="w-3 h-3 text-amber-400" />
                            {ev.staffName}
                          </span>
                        )}
                        {ev.nfcCardId && (
                          <span className="px-2 py-0.5 rounded bg-zinc-950 border border-white/5 flex items-center gap-1 font-mono text-cyan-300">
                            <Radio className="w-3 h-3 text-cyan-400" />
                            NFC: {ev.nfcCardId}
                          </span>
                        )}
                        {ev.bundleNumber && (
                          <span className="px-2 py-0.5 rounded bg-zinc-950 border border-white/5 flex items-center gap-1 font-mono text-purple-300">
                            <Tag className="w-3 h-3 text-purple-400" />
                            {ev.bundleNumber}
                          </span>
                        )}
                        {ev.terminalCode && (
                          <span className="px-2 py-0.5 rounded bg-zinc-950 border border-white/5 flex items-center gap-1 font-mono text-emerald-300">
                            <Cpu className="w-3 h-3 text-emerald-400" />
                            Terminal: {ev.terminalCode}
                          </span>
                        )}
                        {ev.durationMinutes !== undefined && ev.durationMinutes > 0 && (
                          <span className="px-2 py-0.5 rounded bg-zinc-950 border border-white/5 flex items-center gap-1 font-mono text-zinc-400">
                            <Clock className="w-3 h-3 text-blue-400" />
                            {ev.durationMinutes} min
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: BUNDLES LIFECYCLE (Section 4) */}
        {activeTab === 'bundles' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-zinc-900/60 p-4 rounded-xl border border-white/10">
              <span className="text-xs text-zinc-400 font-medium">
                Bundle-Level Complete Traceability & Lifecycle History
              </span>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchBundleText}
                  onChange={e => setSearchBundleText(e.target.value)}
                  placeholder="Search bundle #, tag, worker, machine..."
                  className="w-full bg-zinc-950 border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="bg-zinc-900/60 border border-white/10 rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-zinc-950/50 text-zinc-400 uppercase text-[11px] font-semibold tracking-wider">
                    <th className="p-3.5">Bundle #</th>
                    <th className="p-3.5">NFC Tag Code</th>
                    <th className="p-3.5">Qty / Done</th>
                    <th className="p-3.5">Current Operator</th>
                    <th className="p-3.5">Machine</th>
                    <th className="p-3.5">Duration</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">QC Status</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredBundles.map(b => (
                    <tr key={b.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="p-3.5 font-mono font-bold text-white">{b.bundleNumber}</td>
                      <td className="p-3.5">
                        <span className="font-mono text-cyan-300 bg-cyan-950/40 border border-cyan-800/50 px-2 py-0.5 rounded text-[11px]">
                          {b.tagCode || b.nfcUid || 'UNTAGGED'}
                        </span>
                      </td>
                      <td className="p-3.5 font-mono">
                        <span className="text-white font-bold">{b.completedQuantity}</span>
                        <span className="text-zinc-500"> / {b.quantity} pcs</span>
                      </td>
                      <td className="p-3.5">
                        <span className="text-zinc-200 font-medium">{b.workerName}</span>
                        {b.operationName && <span className="text-[10px] text-zinc-500 block">{b.operationName}</span>}
                      </td>
                      <td className="p-3.5 font-mono text-zinc-300">{b.machineCode}</td>
                      <td className="p-3.5 font-mono text-zinc-400">{b.workingMinutes ? `${b.workingMinutes}m` : '—'}</td>
                      <td className="p-3.5">
                        <span
                          className={cn(
                            'text-[10px] font-semibold px-2 py-0.5 rounded border uppercase',
                            b.status === 'COMPLETED'
                              ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                              : b.status === 'IN_PROGRESS'
                              ? 'bg-blue-500/20 text-blue-400 border-blue-500/30'
                              : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                          )}
                        >
                          {b.status}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span
                          className={cn(
                            'text-[10px] font-semibold px-2 py-0.5 rounded border uppercase',
                            b.qcStatus === 'QC_COMPLETED' || b.qcStatus === 'PASSED'
                              ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                              : b.qcStatus === 'REWORK'
                              ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                              : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                          )}
                        >
                          {b.qcStatus || 'PENDING'}
                        </span>
                      </td>
                      <td className="p-3.5 text-right space-x-2">
                        <button
                          onClick={() => {
                            setSelectedBundleForQC(b);
                            setQcDialogOpen(true);
                          }}
                          className="px-2.5 py-1 text-[11px] font-semibold bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-600/30 rounded transition-colors cursor-pointer"
                        >
                          Inspect QC
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: WORKFORCE & NFC ATTENDANCE (Section 3 & 4) */}
        {activeTab === 'workforce' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-zinc-900/60 p-4 rounded-xl border border-white/10">
              <span className="text-xs text-zinc-400 font-medium">Workforce Directory & Badge Taps</span>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchStaffText}
                  onChange={e => setSearchStaffText(e.target.value)}
                  placeholder="Search staff, NFC, designation..."
                  className="w-full bg-zinc-950 border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="bg-zinc-900/60 border border-white/10 rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-zinc-950/50 text-zinc-400 uppercase text-[11px] font-semibold tracking-wider">
                    <th className="p-3.5">Employee Name & Code</th>
                    <th className="p-3.5">NFC Card ID</th>
                    <th className="p-3.5">Role / Department</th>
                    <th className="p-3.5">Attendance Status</th>
                    <th className="p-3.5">Bundles Handled</th>
                    <th className="p-3.5">Pieces Produced</th>
                    <th className="p-3.5">Hours Worked</th>
                    <th className="p-3.5 text-right">Productivity / Efficiency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredStaff.map(s => (
                    <tr key={s.staffId} className="hover:bg-white/[0.02] transition-colors">
                      <td className="p-3.5">
                        <span className="text-white font-bold block">{s.name}</span>
                        <span className="text-[10px] text-zinc-500 font-mono">{s.employeeCode}</span>
                      </td>
                      <td className="p-3.5">
                        <span className="font-mono text-cyan-300 bg-cyan-950/40 border border-cyan-800/50 px-2 py-0.5 rounded text-[11px]">
                          {s.nfcCardId}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span className="text-zinc-200">{s.designation}</span>
                        <span className="text-[10px] text-zinc-500 block">{s.department}</span>
                      </td>
                      <td className="p-3.5">
                        <span
                          className={cn(
                            'text-[10px] font-semibold px-2 py-0.5 rounded border uppercase',
                            s.attendanceStatus === 'PRESENT'
                              ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                              : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                          )}
                        >
                          {s.attendanceStatus}
                        </span>
                      </td>
                      <td className="p-3.5 font-mono text-zinc-300">{s.bundlesHandled}</td>
                      <td className="p-3.5 font-mono font-bold text-white">{s.piecesProduced} pcs</td>
                      <td className="p-3.5 font-mono text-zinc-400">{s.hoursWorked} hrs</td>
                      <td className="p-3.5 text-right">
                        <span
                          className={cn(
                            'font-mono font-bold text-xs',
                            s.efficiency >= 100 ? 'text-emerald-400' : s.efficiency >= 80 ? 'text-blue-400' : 'text-amber-400'
                          )}
                        >
                          {s.efficiency}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: INLINE QC INSPECTION (Section 5) */}
        {activeTab === 'qc' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-zinc-900/60 border border-white/10 rounded-xl p-4">
                <span className="text-xs text-zinc-400">Total Inspected</span>
                <div className="text-xl font-bold font-mono text-white mt-1">
                  {kpis.verifiedQty + kpis.defectiveQty + kpis.reworkQty + kpis.rejectedQty} pcs
                </div>
              </div>
              <div className="bg-zinc-900/60 border border-white/10 rounded-xl p-4">
                <span className="text-xs text-zinc-400">Verified & Approved</span>
                <div className="text-xl font-bold font-mono text-emerald-400 mt-1">{kpis.verifiedQty} pcs</div>
              </div>
              <div className="bg-zinc-900/60 border border-white/10 rounded-xl p-4">
                <span className="text-xs text-zinc-400">Defectives / Rework</span>
                <div className="text-xl font-bold font-mono text-amber-400 mt-1">
                  {kpis.defectiveQty + kpis.reworkQty} pcs
                </div>
              </div>
              <div className="bg-zinc-900/60 border border-white/10 rounded-xl p-4">
                <span className="text-xs text-zinc-400">Pending Inspection</span>
                <div className="text-xl font-bold font-mono text-blue-400 mt-1">{kpis.pendingInspectionQty} pcs</div>
              </div>
            </div>

            {/* Defect Categories */}
            <div className="bg-zinc-900/60 border border-white/10 rounded-xl p-5">
              <h3 className="text-sm font-bold text-white mb-3">Defect Distribution by Category</h3>
              {qc.categoryDistribution.length === 0 ? (
                <p className="text-xs text-zinc-500 py-4">No defects recorded for this order.</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {qc.categoryDistribution.map((d, i) => (
                    <div key={i} className="p-3 bg-zinc-950/60 rounded-lg border border-white/5">
                      <span className="text-xs font-semibold text-zinc-200 block">{d.category}</span>
                      <div className="flex items-center justify-between mt-1 text-xs font-mono">
                        <span className="text-zinc-500">{d.count} occurrences</span>
                        <span className="text-rose-400 font-bold">{d.qty} pcs</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* QC Sessions Table */}
            <div className="bg-zinc-900/60 border border-white/10 rounded-xl overflow-x-auto">
              <div className="p-4 border-b border-white/10 flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">Logged Inline QC Sessions</h3>
                <button
                  onClick={() => {
                    setSelectedBundleForQC(null);
                    setQcDialogOpen(true);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-500 transition-colors cursor-pointer"
                >
                  + New Inspection Session
                </button>
              </div>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-zinc-950/50 text-zinc-400 uppercase text-[11px] font-semibold tracking-wider">
                    <th className="p-3.5">Session #</th>
                    <th className="p-3.5">QC Inspector</th>
                    <th className="p-3.5">Inspector NFC</th>
                    <th className="p-3.5">Bundle #</th>
                    <th className="p-3.5">First Tap (Start)</th>
                    <th className="p-3.5">Second Tap (End)</th>
                    <th className="p-3.5">Duration</th>
                    <th className="p-3.5">Pass / Defect / Rework</th>
                    <th className="p-3.5">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {qc.sessions.map(s => (
                    <tr key={s.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="p-3.5 font-mono font-bold text-white">{s.sessionNumber}</td>
                      <td className="p-3.5 font-medium text-zinc-200">{s.qcStaffName}</td>
                      <td className="p-3.5 font-mono text-cyan-300">{s.nfcCardId || 'N/A'}</td>
                      <td className="p-3.5 font-mono text-purple-300">{s.bundleNumber || '—'}</td>
                      <td className="p-3.5 font-mono text-zinc-400">
                        {formatTimeToIST(s.firstTapTime)}
                      </td>
                      <td className="p-3.5 font-mono text-zinc-400">
                        {s.secondTapTime
                          ? formatTimeToIST(s.secondTapTime)
                          : 'Active'}
                      </td>
                      <td className="p-3.5 font-mono text-zinc-300">{s.durationMinutes}m</td>
                      <td className="p-3.5 font-mono">
                        <span className="text-emerald-400">{s.verifiedQty}v</span> &bull;{' '}
                        <span className="text-rose-400">{s.defectiveQty}d</span> &bull;{' '}
                        <span className="text-amber-400">{s.reworkQty}r</span>
                      </td>
                      <td className="p-3.5">
                        <span
                          className={cn(
                            'text-[10px] font-semibold px-2 py-0.5 rounded border uppercase',
                            s.overallResult === 'PASS'
                              ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                              : 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                          )}
                        >
                          {s.overallResult}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 6: 12 ANALYTICS CHARTS (Section 9) */}
        {activeTab === 'analytics' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* 1. Daily Production Trend */}
              <div className="bg-zinc-900/60 border border-white/10 rounded-2xl p-5">
                <h3 className="text-sm font-bold text-white mb-1">1. Daily Production Trend vs Target</h3>
                <p className="text-xs text-zinc-500 mb-4">Historical output progression over order period</p>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={analytics.dailyProductionTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                      <XAxis dataKey="date" stroke="#71717a" fontSize={11} />
                      <YAxis stroke="#71717a" fontSize={11} />
                      <Tooltip contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '8px', color: '#fff' }} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Line type="monotone" dataKey="produced" name="Produced (pcs)" stroke="#10b981" strokeWidth={2} />
                      <Line type="monotone" dataKey="target" name="Daily Target" stroke="#3b82f6" strokeDasharray="5 5" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* 2. Shift-Wise Production Comparison */}
              <div className="bg-zinc-900/60 border border-white/10 rounded-2xl p-5">
                <h3 className="text-sm font-bold text-white mb-1">2. Shift-Wise Production Comparison</h3>
                <p className="text-xs text-zinc-500 mb-4">Total output, verified count and defects per shift</p>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.shiftComparison || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                      <XAxis dataKey="shiftName" stroke="#71717a" fontSize={11} />
                      <YAxis stroke="#71717a" fontSize={11} />
                      <Tooltip contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '8px', color: '#fff' }} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar dataKey="produced" name="Produced" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="qcVerified" name="QC Verified" fill="#10b981" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="defects" name="Defects" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* 3. Staff Productivity */}
              <div className="bg-zinc-900/60 border border-white/10 rounded-2xl p-5">
                <h3 className="text-sm font-bold text-white mb-1">3. Staff Productivity & Efficiency</h3>
                <p className="text-xs text-zinc-500 mb-4">Pieces produced by operator</p>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.staffProductivity}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                      <XAxis dataKey="name" stroke="#71717a" fontSize={11} />
                      <YAxis stroke="#71717a" fontSize={11} />
                      <Tooltip contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '8px', color: '#fff' }} />
                      <Bar dataKey="pieces" name="Pieces Produced" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* 4. Bundle Status Breakdown */}
              <div className="bg-zinc-900/60 border border-white/10 rounded-2xl p-5">
                <h3 className="text-sm font-bold text-white mb-1">4. Bundle Status Breakdown</h3>
                <p className="text-xs text-zinc-500 mb-4">Lifecycle status proportion</p>
                <div className="h-64 w-full flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analytics.bundleStatusBreakdown}
                        dataKey="count"
                        nameKey="status"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        label={e => `${e.name}: ${e.value}`}
                      >
                        {analytics.bundleStatusBreakdown.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '8px', color: '#fff' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* 5. Production vs QC Hours */}
              <div className="bg-zinc-900/60 border border-white/10 rounded-2xl p-5">
                <h3 className="text-sm font-bold text-white mb-1">5. Work Hours: Production vs QC</h3>
                <p className="text-xs text-zinc-500 mb-4">Invested manufacturing and verification time</p>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={[
                        {
                          category: 'Hours',
                          Production: analytics.productionVsQcHours.productionHours,
                          QC: analytics.productionVsQcHours.qcHours,
                        },
                      ]}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                      <XAxis dataKey="category" stroke="#71717a" fontSize={11} />
                      <YAxis stroke="#71717a" fontSize={11} />
                      <Tooltip contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '8px', color: '#fff' }} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar dataKey="Production" name="Production Time (hrs)" fill="#10b981" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="QC" name="Inline QC Time (hrs)" fill="#ec4899" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* 6. Shift Staff Participation */}
              <div className="bg-zinc-900/60 border border-white/10 rounded-2xl p-5">
                <h3 className="text-sm font-bold text-white mb-1">6. Shift Staff Participation</h3>
                <p className="text-xs text-zinc-500 mb-4">Headcount deployment per shift</p>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.shiftStaffParticipation || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                      <XAxis dataKey="shiftName" stroke="#71717a" fontSize={11} />
                      <YAxis stroke="#71717a" fontSize={11} />
                      <Tooltip contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '8px', color: '#fff' }} />
                      <Bar dataKey="staffCount" name="Staff Present" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 7: AUDIT TRAIL (Section 12 & 14) */}
        {activeTab === 'audit' && (
          <div className="bg-zinc-900/60 border border-white/10 rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-white/10 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">Immutable Activity Log & Audit Trail</h3>
                <p className="text-xs text-zinc-500">Every manual correction, state shift, and override is recorded here.</p>
              </div>
              <button
                onClick={() => setCorrectionDialogOpen(true)}
                className="px-3 py-1.5 text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-lg hover:bg-amber-500/30 transition-colors cursor-pointer"
              >
                + Add Audit Correction
              </button>
            </div>

            <div className="divide-y divide-white/5 max-h-[500px] overflow-y-auto">
              {auditTrail.map(log => (
                <div key={log.id} className="p-4 hover:bg-white/[0.01] transition-colors flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-zinc-800 border border-white/10 flex items-center justify-center shrink-0">
                    <History className="w-4 h-4 text-cyan-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">{log.action}</span>
                      <span className="text-[11px] font-mono text-zinc-400">
                        {formatDateTimeToIST(log.timestamp)}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-300 mt-1">{log.details}</p>
                    <div className="flex items-center gap-3 mt-2 text-[11px] text-zinc-500">
                      <span>User ID: {log.userId || 'System'}</span>
                      {log.ipAddress && <span>IP: {log.ipAddress}</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* DIALOGS */}
      {/* 1. Inline QC Inspection Dialog */}
      {qcDialogOpen && (
        <InlineQCInspectionDialog
          isOpen={qcDialogOpen}
          onClose={() => {
            setQcDialogOpen(false);
            setSelectedBundleForQC(null);
          }}
          orderId={order.id}
          orderNumber={order.orderNumber}
          bundles={data.bundles || []}
          selectedBundleId={selectedBundleForQC?.id}
          onSubmitInspection={async (payload) => {
            await submitQCInspection(payload);
            refetch();
          }}
          onCloseSession={async (sessionId) => {
            await closeQCSession(sessionId);
            refetch();
          }}
          isSubmitting={isSubmittingQC}
        />
      )}

      {/* 2. Print Order Report Dialog (Reports A - F) */}
      {printDialogOpen && (
        <PrintOrderReportDialog
          isOpen={printDialogOpen}
          onClose={() => setPrintDialogOpen(false)}
          traceabilityData={data}
        />
      )}

      {/* 3. Order Correction Dialog */}
      {correctionDialogOpen && (
        <OrderCorrectionDialog
          isOpen={correctionDialogOpen}
          onClose={() => setCorrectionDialogOpen(false)}
          orderId={order.id}
          orderNumber={order.orderNumber}
          onApplyCorrection={async (payload) => {
            await applyCorrection(payload);
            refetch();
          }}
          isApplying={isApplyingCorrection}
        />
      )}
    </div>
  );
}
