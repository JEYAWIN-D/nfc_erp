export function SettingsHeader() {
  return (
    <div className="flex flex-col justify-center px-6 py-4 bg-card border-b border-border flex-shrink-0">
      <h1 className="text-2xl font-black text-foreground tracking-tight">System Settings</h1>
      <p className="text-sm text-muted-foreground mt-1">Manage application configuration and global parameters.</p>
    </div>
  );
}
