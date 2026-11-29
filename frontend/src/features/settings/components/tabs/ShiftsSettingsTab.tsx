import { Clock, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function ShiftsSettingsTab() {
  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h2 className="text-xl font-bold text-foreground">Shift Management</h2>
        <p className="text-sm text-muted-foreground mt-1">Configured factory production shifts (General & Custom shifts).</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* General Shift Card */}
        <div className="p-5 rounded-2xl bg-card border border-border shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-foreground text-sm">General Shift</h3>
                <span className="font-mono text-xs text-muted-foreground">GEN-01</span>
              </div>
            </div>
            <Badge className="bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 text-xs font-semibold">Active</Badge>
          </div>
          <div className="space-y-1 text-xs text-muted-foreground pt-2 border-t border-border">
            <div className="flex justify-between">
              <span>Working Hours:</span>
              <strong className="text-foreground font-mono">09:00 — 17:30</strong>
            </div>
            <div className="flex justify-between">
              <span>Break Time:</span>
              <span className="text-foreground font-mono">13:00 — 13:30 (30 mins)</span>
            </div>
            <div className="flex justify-between">
              <span>Duration:</span>
              <span className="text-foreground">8.0 hours net</span>
            </div>
          </div>
        </div>

        {/* Custom Shift Card */}
        <div className="p-5 rounded-2xl bg-card border border-border shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-500 border border-blue-500/20">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-foreground text-sm">Custom Shift</h3>
                <span className="font-mono text-xs text-muted-foreground">CUST-01</span>
              </div>
            </div>
            <Badge className="bg-blue-500/15 text-blue-500 border border-blue-500/30 text-xs font-semibold">Active</Badge>
          </div>
          <div className="space-y-1 text-xs text-muted-foreground pt-2 border-t border-border">
            <div className="flex justify-between">
              <span>Working Hours:</span>
              <strong className="text-foreground font-mono">08:00 — 16:30</strong>
            </div>
            <div className="flex justify-between">
              <span>Break Time:</span>
              <span className="text-foreground font-mono">12:30 — 13:00 (30 mins)</span>
            </div>
            <div className="flex justify-between">
              <span>Duration:</span>
              <span className="text-foreground">8.0 hours net</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
