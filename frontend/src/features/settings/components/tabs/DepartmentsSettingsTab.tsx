export function DepartmentsSettingsTab() {
  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h2 className="text-xl font-bold text-foreground">Department Configuration</h2>
        <p className="text-sm text-muted-foreground mt-1">Manage factory departments and their hierarchical relationships.</p>
      </div>
      <div className="p-8 border border-dashed border-border rounded-xl text-center bg-card">
        <p className="text-muted-foreground">Department configuration module is active and synced with master data.</p>
      </div>
    </div>
  );
}
