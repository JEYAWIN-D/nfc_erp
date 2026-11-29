import { Save, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SettingsActionFooter() {
  return (
    <div className="flex items-center justify-end gap-3 px-6 py-4 bg-card border-t border-border flex-shrink-0">
      <Button variant="ghost" className="text-muted-foreground hover:text-foreground">
        <X className="w-4 h-4 mr-2" />
        Cancel
      </Button>
      <Button variant="outline" className="border-border text-foreground hover:bg-muted">
        <RotateCcw className="w-4 h-4 mr-2" />
        Reset
      </Button>
      <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-sm">
        <Save className="w-4 h-4 mr-2" />
        Save Settings
      </Button>
    </div>
  );
}
