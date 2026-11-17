import React, { useState } from 'react';
import {
  Dice5,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Layers,
  Sparkles,
  Settings,
  Plus,
  Play,
  Check,
  ArrowRight
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useQCInspectionRules } from '../hooks/useQCData';
import { useBundles } from '../../bundle/hooks/useBundles';
import { qcService } from '../services/qc.service';

interface QCRandomInspectionTabProps {
  onSelectBundleForInspection?: (bundleNumber: string) => void;
}

export function QCRandomInspectionTab({ onSelectBundleForInspection }: QCRandomInspectionTabProps) {
  const { data: rules = [], refetch: refetchRules } = useQCInspectionRules();
  const { data: bundles = [] } = useBundles();

  // Rule configuration states
  const [isConfiguring, setIsConfiguring] = useState(false);
  const [ruleName, setRuleName] = useState('');
  const [ruleType, setRuleType] = useState<'INTERVAL' | 'PERCENTAGE' | 'CRITICAL_OPERATION'>('INTERVAL');
  const [bundleInterval, setBundleInterval] = useState<number>(5);
  const [samplePercentage, setSamplePercentage] = useState<number>(10);
  const [criticalOps, setCriticalOps] = useState<string>('Collar Stitching, Sleeve Attachment');

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleName.trim()) {
      toast.error('Please enter a rule name');
      return;
    }
    try {
      await qcService.saveInspectionRule({
        name: ruleName.trim(),
        ruleType,
        bundleInterval: ruleType === 'INTERVAL' ? bundleInterval : undefined,
        samplePercentage: ruleType === 'PERCENTAGE' ? samplePercentage : undefined,
        criticalOperations: ruleType === 'CRITICAL_OPERATION' ? criticalOps.split(',').map((s) => s.trim()) : undefined,
        isActive: true
      });
      toast.success('Random inspection rule saved successfully!');
      setIsConfiguring(false);
      setRuleName('');
      refetchRules();
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || 'Failed to save rule');
    }
  };

  // Live in-progress bundles eligible for random sampling
  const eligibleBundles = (bundles as any[]).filter(
    (b: any) => b.status === 'IN_PROGRESS' || b.status === 'CREATED'
  );

  // Mark bundles as recommended based on index or rule
  const isRecommended = (idx: number, b: any) => {
    // E.g. every 3rd or 5th bundle
    return (idx + 1) % 3 === 0;
  };

  return (
    <div className="space-y-6">
      {/* ── Top Header ── */}
      <div className="bg-zinc-900 border border-white/10 rounded-2xl p-5 shadow-lg">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
              <Dice5 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-extrabold text-white">Random Production Inspection Rules & Queue</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-mono text-xs font-bold border border-indigo-500/30">
                  {rules.filter((r: any) => r.isActive).length} Active Rules
                </span>
              </div>
              <p className="text-xs text-white/50 mt-0.5">
                Configure automated sampling frequency (Every N Bundles, % of Production, or Critical Operations).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsConfiguring(!isConfiguring)}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-indigo-950/40 cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
            {isConfiguring ? 'Close Configurator' : 'Configure New Rule'}
          </button>
        </div>

        {/* Rule Form Collapsible */}
        {isConfiguring && (
          <form onSubmit={handleSaveRule} className="mt-5 pt-5 border-t border-white/10 space-y-4 animate-in fade-in duration-150">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-bold text-white/70 block mb-1">Rule Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Standard 1-in-5 Bundle Sampling"
                  value={ruleName}
                  onChange={(e) => setRuleName(e.target.value)}
                  className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-white/70 block mb-1">Sampling Strategy</label>
                <select
                  value={ruleType}
                  onChange={(e) => setRuleType(e.target.value as any)}
                  className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-medium focus:outline-none focus:border-indigo-500"
                >
                  <option value="INTERVAL">Every Nth Bundle (Interval)</option>
                  <option value="PERCENTAGE">Percentage of Total Volume (%)</option>
                  <option value="CRITICAL_OPERATION">Critical Operations Focused</option>
                </select>
              </div>

              {ruleType === 'INTERVAL' ? (
                <div>
                  <label className="text-xs font-bold text-white/70 block mb-1">Every Nth Bundle</label>
                  <input
                    type="number"
                    min={1}
                    value={bundleInterval}
                    onChange={(e) => setBundleInterval(Number(e.target.value))}
                    className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              ) : ruleType === 'PERCENTAGE' ? (
                <div>
                  <label className="text-xs font-bold text-white/70 block mb-1">Sample Percentage (%)</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={samplePercentage}
                    onChange={(e) => setSamplePercentage(Number(e.target.value))}
                    className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              ) : (
                <div>
                  <label className="text-xs font-bold text-white/70 block mb-1">Critical Operation Names</label>
                  <input
                    type="text"
                    value={criticalOps}
                    onChange={(e) => setCriticalOps(e.target.value)}
                    placeholder="Comma separated names..."
                    className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsConfiguring(false)}
                className="px-4 py-2 rounded-xl text-xs text-white/60 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-950/40"
              >
                Save Rule
              </button>
            </div>
          </form>
        )}
      </div>

      {/* ── Active Rules Summary Cards ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {rules.map((rule: any) => (
          <div key={rule.id} className="bg-zinc-900 border border-white/10 rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono text-[10px] font-bold">
                {rule.ruleType}
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-400" title="Active Rule" />
            </div>
            <h4 className="text-sm font-bold text-white">{rule.ruleName || rule.name}</h4>
            <p className="text-xs text-white/50">
              {rule.ruleType === 'INTERVAL' && `Inspect every ${rule.bundleInterval || rule.thresholdValue || 5}th bundle produced on the line.`}
              {rule.ruleType === 'PERCENTAGE' && `Randomly inspect ${rule.samplePercentage || rule.thresholdValue || 10}% of all production batches.`}
              {rule.ruleType === 'CRITICAL_OPERATION' && `Audit critical steps: ${rule.criticalOperations?.join(', ') || 'All Critical Operations'}.`}
            </p>
          </div>
        ))}
      </div>

      {/* ── Live Eligible Bundles Queue ── */}
      <div className="bg-zinc-900 border border-white/10 rounded-2xl p-5 space-y-4 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-400" />
            <h3 className="text-sm font-bold text-white">
              Live Production Bundles Eligible for Random Inspection
            </h3>
          </div>
          <span className="text-xs text-white/50 font-mono">
            {eligibleBundles.length} Bundles Active on Floor
          </span>
        </div>

        {eligibleBundles.length === 0 ? (
          <div className="text-center py-8 border border-white/5 border-dashed rounded-xl bg-zinc-950/40">
            <p className="text-xs text-white/40 italic">
              No active production bundles detected currently on the line.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {eligibleBundles.slice(0, 9).map((b: any, index: number) => {
              const recommended = isRecommended(index, b);
              return (
                <div
                  key={b.id}
                  className={cn(
                    'p-4 rounded-xl border transition-all flex flex-col justify-between space-y-3',
                    recommended
                      ? 'bg-indigo-950/40 border-indigo-500/40 shadow-md shadow-indigo-950/30 ring-1 ring-indigo-500/20'
                      : 'bg-zinc-950 border-white/5'
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-white">{b.bundleNumber}</span>
                      {recommended ? (
                        <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-mono text-[9px] font-bold border border-indigo-500/40 flex items-center gap-1">
                          <Sparkles className="w-2.5 h-2.5 text-indigo-400" /> RECOMMENDED
                        </span>
                      ) : (
                        <span className="text-[10px] text-white/40 font-mono">{b.status}</span>
                      )}
                    </div>
                    <div className="text-[11px] text-white/50 mt-1">
                      Batch: <strong className="text-white">{b.quantity} pcs</strong> • Completed: {b.completedQuantity || 0} pcs
                    </div>
                  </div>

                  <div className="pt-2 border-t border-white/5 flex items-center justify-between">
                    <span className="text-[10px] text-white/40">
                      Line Sample #{index + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        toast.info(`Bundle ${b.bundleNumber} selected for random inspection. Tap QC card to begin.`);
                        if (onSelectBundleForInspection) {
                          onSelectBundleForInspection(b.bundleNumber);
                        }
                      }}
                      className="px-2.5 py-1 rounded-lg bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 text-xs font-bold border border-indigo-500/40 transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <Play className="w-3 h-3" /> Inspect
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
