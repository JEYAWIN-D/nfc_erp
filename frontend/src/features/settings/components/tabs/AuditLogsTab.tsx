import type { AuditLogEntry } from "../../types/settings.types";

const MOCK_LOGS: AuditLogEntry[] = [
  { id: "al_1", timestamp: "2026-07-04T09:12:33Z", user: "Admin (James Smith)", action: "Settings Updated", details: "Changed Session Timeout from 30 to 60 mins." },
  { id: "al_2", timestamp: "2026-07-04T08:45:11Z", user: "System", action: "Automated Backup", details: "Completed AWS S3 snapshot erp_dump_2026_07_04.sql" },
  { id: "al_3", timestamp: "2026-07-03T14:22:05Z", user: "HR (Linda Johnson)", action: "User Created", details: "Provisioned new account for EMP-2085 (Machine Operator)." },
  { id: "al_4", timestamp: "2026-07-03T11:05:42Z", user: "Admin (James Smith)", action: "Role Modified", details: "Assigned 'Supervisor' role to EMP-1044." },
  { id: "al_5", timestamp: "2026-07-02T16:55:00Z", user: "Integration Engine", action: "Hardware Sync", details: "IoT Gateway re-authenticated successfully." },
  { id: "al_6", timestamp: "2026-07-01T09:00:12Z", user: "Admin (James Smith)", action: "Settings Updated", details: "Enabled Strict Password Policy." },
];

export function AuditLogsTab() {
  return (
    <div className="max-w-5xl space-y-8 h-full flex flex-col pb-10">
      <div className="flex-shrink-0">
        <h2 className="text-xl font-bold text-foreground">System Audit Logs</h2>
        <p className="text-sm text-muted-foreground mt-1">Immutable ledger of administrative actions and system configuration changes.</p>
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden flex-1 flex flex-col shadow-xs">
        <table className="w-full text-left">
          <thead className="bg-muted/50 border-b border-border sticky top-0">
            <tr>
              <th className="px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Timestamp</th>
              <th className="px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Actor</th>
              <th className="px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Event Action</th>
              <th className="px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {MOCK_LOGS.map((log) => (
              <tr key={log.id} className="hover:bg-muted/30 transition-colors">
                <td className="px-4 py-4 text-xs font-mono text-muted-foreground whitespace-nowrap">
                  {new Date(log.timestamp).toLocaleString(undefined, {
                    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit'
                  })}
                </td>
                <td className="px-4 py-4 text-sm font-medium text-blue-500 whitespace-nowrap">{log.user}</td>
                <td className="px-4 py-4 text-sm font-bold text-foreground whitespace-nowrap">{log.action}</td>
                <td className="px-4 py-4 text-sm text-foreground/80">{log.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
