import { CloudRain, Download, DatabaseBackup, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";

export function BackupSettingsTab() {
  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h2 className="text-xl font-bold text-foreground">Database Backups</h2>
        <p className="text-sm text-muted-foreground mt-1">Manage manual snapshots and automated backup schedules.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 bg-card rounded-xl border border-border flex flex-col items-center text-center hover:border-border/80 transition-colors shadow-xs">
          <div className="w-12 h-12 bg-blue-500/10 text-blue-500 rounded-full flex items-center justify-center mb-4">
            <DatabaseBackup className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-foreground mb-2">Manual Snapshot</h3>
          <p className="text-xs text-muted-foreground mb-6 flex-1">Create an immediate backup of the entire ERP database schema and records.</p>
          <Button className="w-full bg-muted hover:bg-muted/80 text-foreground border border-border">Create Backup</Button>
        </div>

        <div className="p-6 bg-card rounded-xl border border-border flex flex-col items-center text-center hover:border-border/80 transition-colors shadow-xs">
          <div className="w-12 h-12 bg-amber-500/10 text-amber-500 rounded-full flex items-center justify-center mb-4">
            <UploadCloud className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-foreground mb-2">Restore Backup</h3>
          <p className="text-xs text-muted-foreground mb-6 flex-1">Upload a previous SQL or JSON dump to restore the database to an earlier state.</p>
          <Button className="w-full bg-muted hover:bg-muted/80 text-foreground border border-border">Restore Database</Button>
        </div>

        <div className="p-6 bg-card rounded-xl border border-border flex flex-col items-center text-center hover:border-border/80 transition-colors shadow-xs">
          <div className="w-12 h-12 bg-emerald-500/10 text-emerald-500 rounded-full flex items-center justify-center mb-4">
            <CloudRain className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-foreground mb-2">Automated Schedule</h3>
          <p className="text-xs text-muted-foreground mb-6 flex-1">Currently backing up to AWS S3 every 24 hours at 03:00 AM.</p>
          <Button className="w-full bg-muted hover:bg-muted/80 text-foreground border border-border">Configure Schedule</Button>
        </div>
      </div>

      <div className="pt-6 border-t border-border">
        <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-4">Recent Snapshots</h3>
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center justify-between p-4 bg-card rounded-lg border border-border">
              <div>
                <p className="text-sm font-bold text-foreground">erp_dump_2026_07_{10-i}.sql</p>
                <p className="text-xs text-muted-foreground mt-0.5">Automated Backup • 4.2 GB</p>
              </div>
              <button className="p-2 hover:bg-muted rounded-md transition-colors text-blue-500">
                <Download className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
