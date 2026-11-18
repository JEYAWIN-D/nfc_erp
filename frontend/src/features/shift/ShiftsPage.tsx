import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus, ArrowRightLeft } from "lucide-react";
import { useShiftStore } from "./store/shift.store";
import { ShiftKPIs } from "./components/ShiftKPIs";
import { ShiftTable } from "./components/ShiftTable";
import { ShiftForm } from "./components/ShiftForm";
import { ShiftDetailsDrawer } from "./components/ShiftDetailsDrawer";
import { ShiftHandoverDialog } from "./components/ShiftHandoverDialog";

export default function ShiftsPage() {
  const { setFormOpen, setSelectedShift } = useShiftStore();
  const [isHandoverOpen, setIsHandoverOpen] = useState(false);

  const handleAddClick = () => {
    setSelectedShift(null);
    setFormOpen(true);
  };

  return (
    <div className="flex flex-col h-full bg-zinc-950 text-white overflow-y-auto p-6">
      <div className="flex items-center justify-between mb-6 flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Centralized Shifts & Production Handover</h1>
          <p className="text-sm text-white/50 mt-1">Manage production shifts, factory schedule synchronizations, and shift continuity handovers.</p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            onClick={() => setIsHandoverOpen(true)}
            variant="outline"
            className="border-white/10 text-white/80 hover:text-white hover:bg-white/5"
          >
            <ArrowRightLeft className="w-4 h-4 mr-2 text-cyan-400" />
            Shift Handover Log
          </Button>
          <Button onClick={handleAddClick} className="bg-emerald-600 hover:bg-emerald-500 shadow-lg shadow-emerald-600/20">
            <Plus className="w-4 h-4 mr-2" />
            Add Shift
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <ShiftKPIs />
        <ShiftTable />
      </div>

      <ShiftForm />
      <ShiftDetailsDrawer />
      <ShiftHandoverDialog isOpen={isHandoverOpen} onClose={() => setIsHandoverOpen(false)} />
    </div>
  );
}
