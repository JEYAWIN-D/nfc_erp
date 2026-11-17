import React, { useState } from 'react';
import {
  Scan,
  LayoutDashboard,
  AlertTriangle,
  FileText,
  Dice5,
  ShieldCheck,
  Building2,
  Users,
  Sparkles
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { QCInspectionScreen } from './components/QCInspectionScreen';
import { QCDashboardView } from './components/QCDashboardView';
import { QCDefectManagementTab } from './components/QCDefectManagementTab';
import { QCReportsView } from './components/QCReportsView';
import { QCRandomInspectionTab } from './components/QCRandomInspectionTab';

export type QCTab = 'STATION' | 'DASHBOARD' | 'DEFECTS' | 'REPORTS' | 'RULES';

export default function QCPage() {
  const [activeTab, setActiveTab] = useState<QCTab>('STATION');

  return (
    <div className="h-full flex flex-col bg-zinc-950 overflow-hidden relative">
      {/* ── Global QC Top Bar ── */}
      <div className="px-6 py-4 border-b border-white/10 bg-zinc-900/60 backdrop-blur-md flex-shrink-0 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-purple-500/20 to-indigo-500/20 border border-purple-500/40 text-purple-300 shadow-inner">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold text-white tracking-tight">
                Quality Control Management System
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-mono text-[11px] font-bold border border-purple-500/30">
                PROD INTEGRATED
              </span>
            </div>
            <p className="text-xs text-white/50 mt-0.5">
              Random Production Inspection • RFID / IoT First & Second Tap Engine • Location-based QC • Defect Tracking & Reports
            </p>
          </div>
        </div>

        {/* Tab Switcher Pills */}
        <div className="flex items-center gap-1.5 bg-zinc-950 p-1.5 rounded-2xl border border-white/10 overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setActiveTab('STATION')}
            className={cn(
              'px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer',
              activeTab === 'STATION'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-950/50'
                : 'text-white/60 hover:text-white hover:bg-white/5'
            )}
          >
            <Scan className="w-3.5 h-3.5" />
            Live QC Station (RFID)
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('DASHBOARD')}
            className={cn(
              'px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer',
              activeTab === 'DASHBOARD'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-950/50'
                : 'text-white/60 hover:text-white hover:bg-white/5'
            )}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            Dashboard & KPIs
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('DEFECTS')}
            className={cn(
              'px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer',
              activeTab === 'DEFECTS'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-950/50'
                : 'text-white/60 hover:text-white hover:bg-white/5'
            )}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Defect Management
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('REPORTS')}
            className={cn(
              'px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer',
              activeTab === 'REPORTS'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-950/50'
                : 'text-white/60 hover:text-white hover:bg-white/5'
            )}
          >
            <FileText className="w-3.5 h-3.5" />
            QC Reports & Matrix
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('RULES')}
            className={cn(
              'px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer',
              activeTab === 'RULES'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-950/50'
                : 'text-white/60 hover:text-white hover:bg-white/5'
            )}
          >
            <Dice5 className="w-3.5 h-3.5" />
            Random Rules & Sampling
          </button>
        </div>
      </div>

      {/* ── Active Tab Content Area ── */}
      <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
        {activeTab === 'STATION' && <QCInspectionScreen />}
        {activeTab === 'DASHBOARD' && (
          <QCDashboardView onNavigateToConsole={() => setActiveTab('STATION')} />
        )}
        {activeTab === 'DEFECTS' && <QCDefectManagementTab />}
        {activeTab === 'REPORTS' && <QCReportsView />}
        {activeTab === 'RULES' && (
          <QCRandomInspectionTab onSelectBundleForInspection={() => setActiveTab('STATION')} />
        )}
      </div>
    </div>
  );
}
