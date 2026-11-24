import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import type { ProductionOrder } from '../../types/production-order.types';
import { Clock, Activity, User, Radio, Tag, Cpu, ShieldCheck, RotateCcw, ArrowRight } from 'lucide-react';
import { useOrderTraceability } from '../../hooks/useOrderTraceability';
import { cn } from '@/lib/utils';

export function OrderTimeline({ order }: { order: ProductionOrder }) {
  const navigate = useNavigate();
  const { data, isLoading } = useOrderTraceability(Number(order.id));
  const timeline = data?.timeline && data.timeline.length > 0 ? data.timeline : [];

  if (isLoading) {
    return (
      <div className="p-8 flex flex-col items-center justify-center space-y-3">
        <div className="w-6 h-6 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
        <p className="text-xs text-zinc-400">Loading live manufacturing timeline...</p>
      </div>
    );
  }

  if (timeline.length === 0) {
    return (
      <div className="p-8 text-center space-y-4">
        <Activity className="w-8 h-8 text-zinc-600 mx-auto" />
        <p className="text-sm text-zinc-400">No events recorded yet for this order.</p>
        <button
          onClick={() => navigate(`/production-orders/${order.id}/traceability`)}
          className="text-xs text-blue-400 hover:text-blue-300 font-semibold underline cursor-pointer"
        >
          Open Traceability Console
        </button>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Quick Launch Banner */}
      <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl flex items-center justify-between">
        <div>
          <span className="text-xs font-bold text-blue-300 block">Shift & Order Intelligence</span>
          <span className="text-[11px] text-zinc-400">{timeline.length} operational events recorded</span>
        </div>
        <button
          onClick={() => navigate(`/production-orders/${order.id}/traceability`)}
          className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-500 transition-colors cursor-pointer"
        >
          <span>Full Traceability</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="relative pl-6 border-l border-white/10 space-y-6">
        {timeline.map((event, idx) => {
          let dotColor = 'border-blue-500';
          let badgeColor = 'bg-blue-500/20 text-blue-400 border-blue-500/30';
          let DotIcon = Activity;

          if (event.category === 'ATTENDANCE') {
            dotColor = 'border-amber-500';
            badgeColor = 'bg-amber-500/20 text-amber-400 border-amber-500/30';
            DotIcon = User;
          } else if (event.category === 'BUNDLE') {
            dotColor = 'border-purple-500';
            badgeColor = 'bg-purple-500/20 text-purple-400 border-purple-500/30';
            DotIcon = Tag;
          } else if (event.category === 'QC') {
            dotColor = 'border-emerald-500';
            badgeColor = 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
            DotIcon = ShieldCheck;
          } else if (event.category === 'REWORK') {
            dotColor = 'border-rose-500';
            badgeColor = 'bg-rose-500/20 text-rose-400 border-rose-500/30';
            DotIcon = RotateCcw;
          }

          return (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: Math.min(0.5, idx * 0.05) }}
              className="relative"
            >
              {/* Timeline dot */}
              <div
                className={cn(
                  'absolute -left-[31px] top-1 w-4 h-4 rounded-full bg-zinc-900 border-2 shadow-sm flex items-center justify-center',
                  dotColor
                )}
              />

              <div className="bg-zinc-900/60 border border-white/5 rounded-xl p-3.5 hover:border-white/10 transition-colors">
                <div className="flex items-center justify-between gap-2 pb-1.5 mb-1.5 border-b border-white/5">
                  <div className="flex items-center gap-1.5">
                    <span className={cn('text-[10px] px-1.5 py-0.2 rounded border font-semibold uppercase', badgeColor)}>
                      {event.category}
                    </span>
                    <span className="text-xs font-bold text-white">{event.title}</span>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-500">
                    {new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                <p className="text-xs text-zinc-300 mb-2">{event.description}</p>

                <div className="flex items-center gap-2 flex-wrap text-[10px] text-zinc-400">
                  {event.staffName && (
                    <span className="px-1.5 py-0.5 rounded bg-zinc-950 border border-white/5 flex items-center gap-1 text-zinc-300">
                      <User className="w-2.5 h-2.5 text-amber-400" />
                      {event.staffName}
                    </span>
                  )}
                  {event.nfcCardId && (
                    <span className="px-1.5 py-0.5 rounded bg-zinc-950 border border-white/5 flex items-center gap-1 font-mono text-cyan-300">
                      <Radio className="w-2.5 h-2.5 text-cyan-400" />
                      {event.nfcCardId}
                    </span>
                  )}
                  {event.bundleNumber && (
                    <span className="px-1.5 py-0.5 rounded bg-zinc-950 border border-white/5 flex items-center gap-1 font-mono text-purple-300">
                      <Tag className="w-2.5 h-2.5 text-purple-400" />
                      {event.bundleNumber}
                    </span>
                  )}
                  <span className="text-[10px] text-zinc-500 ml-auto">
                    {new Date(event.timestamp).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
