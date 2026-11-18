import { 
  Sheet, 
  SheetContent, 
  SheetHeader, 
  SheetTitle, 
  SheetDescription 
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useShiftStore } from "../store/shift.store";
import { 
  Clock, 
  Users, 
  Computer, 
  TrendingUp, 
  CalendarClock,
  Loader2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useShift } from "../hooks/useShift";

export function ShiftDetailsDrawer() {
  const { isDrawerOpen, setDrawerOpen, selectedShift, setSelectedShift } = useShiftStore();
  const { data: shift, isLoading } = useShift(selectedShift?.id ? String(selectedShift.id) : null);

  const handleClose = () => {
    setDrawerOpen(false);
    setSelectedShift(null);
  };

  if (!isDrawerOpen) return null;

  if (isLoading || !shift) {
    return (
      <Sheet open={isDrawerOpen} onOpenChange={handleClose}>
        <SheetContent className="w-[400px] sm:w-[540px] sm:max-w-none bg-zinc-950 border-zinc-800 text-white p-0 flex flex-col h-full overflow-hidden justify-center items-center">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
          <p className="text-zinc-500 mt-4 text-xs">Loading shift details...</p>
        </SheetContent>
      </Sheet>
    );
  }

  const s: any = shift;
  const statusUpper = String(s.status || "ACTIVE").toUpperCase();
  const prodTarget = s.productionTarget || 600;
  const prodCompleted = s.productionCompleted || 0;
  const efficiency = Math.round((prodCompleted / prodTarget) * 100);

  return (
    <Sheet open={isDrawerOpen} onOpenChange={handleClose}>
      <SheetContent className="w-[400px] sm:w-[540px] sm:max-w-none bg-zinc-950 border-zinc-800 text-white p-0 flex flex-col h-full overflow-hidden">
        <div className="p-6 border-b border-white/10">
          <SheetHeader>
            <div className="flex items-center justify-between">
              <SheetTitle className="text-2xl font-bold text-white">
                {s.shiftName}
              </SheetTitle>
              <Badge variant="outline" className={cn(
                "border",
                statusUpper === "ACTIVE" ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30" :
                statusUpper === "COMPLETED" ? "bg-blue-500/10 text-blue-400 border-blue-500/30" :
                "bg-amber-500/10 text-amber-400 border-amber-500/30"
              )}>
                {statusUpper}
              </Badge>
            </div>
            <SheetDescription className="text-zinc-400">
              {s.shiftCode} • {s.startTime} - {s.endTime} {s.isOvernight && "(Overnight Shift)"}
            </SheetDescription>
          </SheetHeader>
        </div>

        <div className="flex-1 overflow-hidden flex flex-col">
          <Tabs defaultValue="overview" className="w-full h-full flex flex-col">
            <TabsList className="w-full justify-start rounded-none border-b border-white/10 bg-transparent px-6 py-0 h-12 flex-wrap">
              <TabsTrigger value="overview" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-emerald-500 rounded-none h-full text-xs sm:text-sm">
                <Clock className="w-4 h-4 mr-2" /> Overview
              </TabsTrigger>
              <TabsTrigger value="workers" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-emerald-500 rounded-none h-full text-xs sm:text-sm">
                <Users className="w-4 h-4 mr-2" /> Workers
              </TabsTrigger>
              <TabsTrigger value="production" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-emerald-500 rounded-none h-full text-xs sm:text-sm">
                <TrendingUp className="w-4 h-4 mr-2" /> Production
              </TabsTrigger>
              <TabsTrigger value="timeline" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-emerald-500 rounded-none h-full text-xs sm:text-sm">
                <CalendarClock className="w-4 h-4 mr-2" /> Timeline
              </TabsTrigger>
            </TabsList>
            
            <div className="flex-1 overflow-y-auto p-6">
              <TabsContent value="overview" className="mt-0 space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-zinc-900 p-4 rounded-lg border border-white/5">
                    <span className="text-xs text-zinc-500 block mb-1">Supervisor</span>
                    <span className="text-lg font-medium">{s.shiftSupervisor || s.supervisor || "Not Assigned"}</span>
                  </div>
                  <div className="bg-zinc-900 p-4 rounded-lg border border-white/5">
                    <span className="text-xs text-zinc-500 block mb-1">Grace Period / Breaks</span>
                    <span className="text-lg font-medium">{s.gracePeriodMinutes || 15} mins</span>
                  </div>
                  <div className="bg-zinc-900 p-4 rounded-lg border border-white/5">
                    <span className="text-xs text-zinc-500 block mb-1">Assigned Workers</span>
                    <span className="text-lg font-medium">{s.assignedWorkers ?? s._count?.assignments ?? 0}</span>
                  </div>
                  <div className="bg-zinc-900 p-4 rounded-lg border border-white/5">
                    <span className="text-xs text-zinc-500 block mb-1">Assigned Machines</span>
                    <span className="text-lg font-medium">{s.assignedMachines ?? s._count?.assignments ?? 0}</span>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="workers" className="mt-0 space-y-4">
                <div className="grid grid-cols-3 gap-4 mb-4">
                  <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-lg text-center">
                    <span className="text-3xl font-bold text-emerald-500">{s.assignments?.length || s.attendanceCount || s._count?.assignments || 0}</span>
                    <span className="text-xs text-emerald-500/80 block mt-1">Scheduled Workers</span>
                  </div>
                  <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-lg text-center">
                    <span className="text-3xl font-bold text-blue-500">{s.assignments?.filter((a: any) => a.machine).length || 0}</span>
                    <span className="text-xs text-blue-500/80 block mt-1">Assigned Seats</span>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="production" className="mt-0 space-y-4">
                 <div className="grid grid-cols-2 gap-4">
                  <div className="bg-zinc-900 p-4 rounded-lg border border-white/5 text-center">
                    <span className="text-xs text-zinc-500 block mb-1">Target</span>
                    <span className="text-2xl font-bold text-white">{prodTarget}</span>
                  </div>
                  <div className="bg-zinc-900 p-4 rounded-lg border border-white/5 text-center">
                    <span className="text-xs text-zinc-500 block mb-1">Completed</span>
                    <span className="text-2xl font-bold text-emerald-400">{prodCompleted}</span>
                  </div>
                </div>
                
                <div className="bg-zinc-900 p-4 rounded-lg border border-white/5 mt-4">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-zinc-400">Efficiency</span>
                    <span className="font-bold text-white">{efficiency}%</span>
                  </div>
                  <div className="h-2 w-full bg-zinc-800 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-emerald-500 transition-all"
                      style={{ width: `${Math.min(100, efficiency)}%` }}
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="timeline" className="mt-0">
                <div className="relative pl-6 border-l-2 border-zinc-800 space-y-8 py-4">
                  <div className="relative">
                    <div className="absolute -left-[31px] bg-emerald-500 h-4 w-4 rounded-full border-4 border-zinc-950" />
                    <div>
                      <span className="text-sm font-bold text-emerald-400">{s.startTime}</span>
                      <h4 className="font-medium text-white">Shift Start</h4>
                      <p className="text-xs text-zinc-500">Worker entry and machine boot up.</p>
                    </div>
                  </div>

                  <div className="relative">
                    <div className="absolute -left-[31px] bg-amber-500 h-4 w-4 rounded-full border-4 border-zinc-950" />
                    <div>
                      <span className="text-sm font-bold text-amber-400">Mid-shift</span>
                      <h4 className="font-medium text-white">Scheduled Break & Lunch</h4>
                      <p className="text-xs text-zinc-500">Break ({s.breakStart || "10:30"} - {s.breakEnd || "10:45"}) and Lunch ({s.lunchStart || "13:00"} - {s.lunchEnd || "13:45"})</p>
                    </div>
                  </div>

                  <div className="relative">
                    <div className="absolute -left-[31px] bg-blue-500 h-4 w-4 rounded-full border-4 border-zinc-950" />
                    <div>
                      <span className="text-sm font-bold text-blue-400">{s.endTime}</span>
                      <h4 className="font-medium text-white">Shift End & Handover</h4>
                      <p className="text-xs text-zinc-500">Production halt, handover submission, and next shift continuation.</p>
                    </div>
                  </div>
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </SheetContent>
    </Sheet>
  );
}
