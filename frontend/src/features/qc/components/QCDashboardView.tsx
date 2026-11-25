import React from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Layers,
  Users,
  Activity,
  TrendingUp,
  Cpu,
  MapPin,
  ArrowRight,
  Sparkles
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatTimeToIST } from '@/shared/utils/date.utils';
import { useQCDashboard, useQCSessions } from '../hooks/useQCData';

interface QCDashboardViewProps {
  onNavigateToConsole?: () => void;
}

export function QCDashboardView({ onNavigateToConsole }: QCDashboardViewProps) {
  const { data: dashboard, isLoading } = useQCDashboard();
  const { data: activeSessions = [] } = useQCSessions({ status: 'ACTIVE' });

  const kpis = dashboard?.kpis || {
    activeProjects: 0,
    totalQCInspectors: 0,
    currentlyActiveInspectors: 0,
    availableQCInspectors: 0,
    totalInspections: 0,
    totalBundlesInspected: 0,
    totalPiecesChecked: 0,
    totalVerifiedPieces: 0,
    totalDefectivePieces: 0,
    totalReworkPieces: 0,
    totalRejectedPieces: 0,
    openDefects: 0,
    resolvedDefects: 0,
    qcPassPercentage: 100,
    qcFailurePercentage: 0,
    passPercentage: 100,
    failurePercentage: 0,
    avgInspectionDurationSeconds: 0
  };

  return (
    <div className="space-y-6">
      {/* ── Active Inspection Alert Banner (if sessions are live right now) ── */}
      {activeSessions.length > 0 && (
        <div className="bg-gradient-to-r from-purple-950/60 to-indigo-950/40 border border-purple-500/30 rounded-2xl p-4 shadow-lg flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 rounded-full bg-emerald-400 animate-ping" />
            <div>
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                {activeSessions.length} Live QC Inspection Session{activeSessions.length > 1 ? 's' : ''} in Progress
              </h4>
              <p className="text-xs text-white/60">
                Inspectors actively checking bundles on shop floor positions right now.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onNavigateToConsole}
            className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-all shadow-md shadow-purple-950/40 flex items-center gap-1.5 cursor-pointer"
          >
            Open Live Station <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ── Primary KPI Cards Grid ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Pass Rate */}
        <div className="bg-zinc-900 border border-emerald-500/20 p-4 rounded-2xl shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-emerald-400 uppercase font-bold tracking-wider">
              Pass Rate
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black font-mono text-emerald-300 mt-1">
            {kpis.passPercentage ?? 100}%
          </div>
          <div className="text-[10px] text-white/40 mt-1">
            {kpis.totalVerifiedPieces} pcs verified
          </div>
        </div>

        {/* Total Inspections */}
        <div className="bg-zinc-900 border border-white/10 p-4 rounded-2xl shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-white/50 uppercase font-bold tracking-wider">
              Total Audits
            </span>
            <Activity className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-black font-mono text-white mt-1">
            {kpis.totalInspections}
          </div>
          <div className="text-[10px] text-white/40 mt-1">
            {kpis.totalPiecesChecked} sampled pcs
          </div>
        </div>

        {/* Active Inspectors */}
        <div className="bg-zinc-900 border border-white/10 p-4 rounded-2xl shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-white/50 uppercase font-bold tracking-wider">
              QC Team
            </span>
            <Users className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-black font-mono text-indigo-300 mt-1">
            {kpis.totalQCInspectors}
          </div>
          <div className="text-[10px] text-white/40 mt-1">
            {kpis.currentlyActiveInspectors} currently auditing
          </div>
        </div>

        {/* Defective Pieces */}
        <div className="bg-zinc-900 border border-rose-500/20 p-4 rounded-2xl shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-rose-400 uppercase font-bold tracking-wider">
              Defects Found
            </span>
            <XCircle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-black font-mono text-rose-300 mt-1">
            {kpis.totalDefectivePieces}
          </div>
          <div className="text-[10px] text-white/40 mt-1">
            Rate: {kpis.failurePercentage ?? 0}%
          </div>
        </div>

        {/* Open Defects */}
        <div className="bg-zinc-900 border border-amber-500/20 p-4 rounded-2xl shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-amber-400 uppercase font-bold tracking-wider">
              Open Defects
            </span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black font-mono text-amber-300 mt-1">
            {kpis.openDefects}
          </div>
          <div className="text-[10px] text-white/40 mt-1">
            {kpis.resolvedDefects} resolved
          </div>
        </div>

        {/* Avg Duration */}
        <div className="bg-zinc-900 border border-white/10 p-4 rounded-2xl shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-white/50 uppercase font-bold tracking-wider">
              Avg Duration
            </span>
            <Clock className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-black font-mono text-cyan-300 mt-1">
            {(kpis.avgInspectionDurationSeconds ?? 0) ? `${Math.round((kpis.avgInspectionDurationSeconds ?? 0) / 60)}m` : '<1m'}
          </div>
          <div className="text-[10px] text-white/40 mt-1">per bundle audit</div>
        </div>
      </div>

      {/* ── Mid Section: Defect Pareto Chart & Active Floor Locations ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Defect Pareto Breakdown */}
        <div className="lg:col-span-7 bg-zinc-900 border border-white/10 rounded-2xl p-5 space-y-4 shadow-lg">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-purple-400" />
              Recent Defect Incident Feed
            </h3>
            <span className="text-xs text-white/50 font-mono">
              {dashboard?.recentDefects?.length || 0} Incident Records
            </span>
          </div>

          {!dashboard?.recentDefects || dashboard.recentDefects.length === 0 ? (
            <div className="py-12 text-center text-xs text-white/40 italic">
              No defect data logged yet.
            </div>
          ) : (
            <div className="space-y-3">
              {dashboard.recentDefects.slice(0, 6).map((d: any, i: number) => {
                return (
                  <div key={d.id || i} className="p-3 bg-zinc-950 border border-white/5 rounded-xl flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">{d.categoryName || d.defectName || 'Garment Defect'}</span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-950 text-rose-300 font-mono">{d.severity}</span>
                      </div>
                      <div className="text-[11px] text-white/50 mt-0.5">
                        Bundle: <strong className="text-white font-mono">{d.bundle?.bundleNumber || 'BND'}</strong> • Location: {d.garmentLocation || d.locationOnGarment || 'General'}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-bold font-mono text-rose-300">{d.defectQty} pcs</span>
                      <div className="text-[10px] text-white/40 font-mono">{d.status}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Live Active Inspection Positions */}
        <div className="lg:col-span-5 bg-zinc-900 border border-white/10 rounded-2xl p-5 space-y-4 shadow-lg">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-indigo-400" />
              Live Audits on Shop Floor
            </h3>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono">
              LIVE
            </span>
          </div>

          {activeSessions.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Clock className="w-8 h-8 text-white/20 mx-auto" />
              <p className="text-xs text-white/40">No inspector cards currently tapped in.</p>
              <p className="text-[11px] text-white/30">
                Tap an inspector card at the QC Station to start a live inspection.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {activeSessions.map((s) => (
                <div
                  key={s.id}
                  className="p-3.5 rounded-xl bg-zinc-950 border border-purple-500/30 flex items-center justify-between shadow-inner"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-white">
                        {s.sessionNumber}
                      </span>
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 font-mono">
                        {s.position || 'A1'}
                      </span>
                    </div>
                    <div className="text-xs text-white/70 mt-0.5">
                      {s.qcStaff ? `${s.qcStaff.firstName} ${s.qcStaff.lastName}` : 'Inspector'} • Bundle: <span className="font-mono text-purple-300">{s.bundle?.bundleNumber}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-emerald-400 font-mono font-bold block animate-pulse">
                      ● AUDITING
                    </span>
                    <span className="text-[10px] text-white/40 font-mono">
                      {formatTimeToIST(s.firstTapTime)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
