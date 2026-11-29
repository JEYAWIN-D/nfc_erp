import { useTheme } from "next-themes";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

export function AppearanceSettingsTab() {
  const { theme: activeTheme, setTheme } = useTheme();

  const THEMES = [
    { id: "dark", label: "Dark Theme", class: "bg-zinc-950 border-zinc-800 text-white" },
    { id: "light", label: "Light Theme", class: "bg-white border-zinc-200 text-zinc-900 shadow-sm" },
    { id: "system", label: "System Theme", class: "bg-zinc-900 border-zinc-700 text-zinc-200" },
  ];

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h2 className="text-xl font-bold text-foreground">Appearance & UI</h2>
        <p className="text-sm text-muted-foreground mt-1">Customize the visual presentation of the ERP application.</p>
      </div>

      <div>
        <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-4">Color Theme</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {THEMES.map((t) => {
            const isSelected = activeTheme === t.id;
            return (
              <div 
                key={t.id}
                onClick={() => setTheme(t.id)}
                className={cn(
                  "border rounded-xl p-4 cursor-pointer transition-all hover:scale-105 select-none relative",
                  t.class,
                  isSelected ? "ring-2 ring-primary shadow-md opacity-100" : "opacity-70 hover:opacity-100"
                )}
              >
                <div className="flex flex-col gap-2 h-16">
                  <div className="h-2 w-1/3 bg-current opacity-20 rounded" />
                  <div className="h-2 w-2/3 bg-current opacity-20 rounded" />
                  <div className="h-2 w-1/2 bg-current opacity-20 rounded" />
                </div>
                <div className="flex items-center justify-between mt-3">
                  <p className="text-xs font-bold">
                    {t.label}
                  </p>
                  {isSelected && <span className="text-xs font-bold text-primary">Active ✓</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="pt-6 border-t border-border space-y-6">
        <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-4">Layout Options</h3>
        
        <div className="p-4 bg-card rounded-xl border border-border flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-foreground">Compact Sidebar Mode</h3>
            <p className="text-xs text-muted-foreground mt-1">Collapse the main navigation to icons only, saving horizontal space.</p>
          </div>
          <Switch />
        </div>

        <div className="p-4 bg-card rounded-xl border border-border flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-foreground">High Contrast Text</h3>
            <p className="text-xs text-muted-foreground mt-1">Increase contrast ratios for all textual elements.</p>
          </div>
          <Switch />
        </div>
      </div>
    </div>
  );
}
