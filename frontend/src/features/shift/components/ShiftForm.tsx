import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useShiftStore } from "../store/shift.store";
import { shiftSchema } from "../types/shift.types";
import type { Shift } from "../types/shift.types";
import { useCreateShift } from "../hooks/useCreateShift";
import { useUpdateShift } from "../hooks/useUpdateShift";

export function ShiftForm() {
  const { isFormOpen, setFormOpen, selectedShift, setSelectedShift } = useShiftStore();

  const isEdit = !!selectedShift;
  const createMutation = useCreateShift();
  const updateMutation = useUpdateShift();

  const form = useForm<Shift>({
    resolver: zodResolver(shiftSchema) as any,
    defaultValues: selectedShift || {
      shiftCode: "",
      shiftName: "",
      startTime: "08:00",
      endTime: "16:00",
      breakStart: "10:30",
      breakEnd: "10:45",
      lunchStart: "13:00",
      lunchEnd: "13:45",
      gracePeriodMinutes: 15,
      workingHours: 8,
      actualWorkingHours: 7.25,
      overtimeEnabled: false,
      overtimeThresholdMinutes: 30,
      factoryName: "Main Factory",
      unitName: "Unit 1",
      shiftSupervisor: "Shift Supervisor",
      isOvernight: false,
      status: "ACTIVE",
    },
  });

  useEffect(() => {
    if (selectedShift) {
      form.reset(selectedShift);
    } else {
      form.reset({
        shiftCode: "",
        shiftName: "",
        startTime: "08:00",
        endTime: "16:00",
        breakStart: "10:30",
        breakEnd: "10:45",
        lunchStart: "13:00",
        lunchEnd: "13:45",
        gracePeriodMinutes: 15,
        workingHours: 8,
        actualWorkingHours: 7.25,
        overtimeEnabled: false,
        overtimeThresholdMinutes: 30,
        factoryName: "Main Factory",
        unitName: "Unit 1",
        shiftSupervisor: "Shift Supervisor",
        isOvernight: false,
        status: "ACTIVE",
      });
    }
  }, [selectedShift, form]);

  const onSubmit = (data: Shift) => {
    if (isEdit && selectedShift?.id) {
      updateMutation.mutate(
        { id: String(selectedShift.id), data },
        { onSuccess: handleClose }
      );
    } else {
      createMutation.mutate(data, { onSuccess: handleClose });
    }
  };

  const handleClose = () => {
    setFormOpen(false);
    setSelectedShift(null);
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={isFormOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[650px] bg-zinc-950 text-white border-zinc-800 max-h-[90vh] overflow-y-auto custom-scrollbar">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Shift Configuration" : "Create Master Production Shift"}</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="shiftCode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs text-white/70">Shift Code *</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. CUST-02, GEN-02" className="bg-zinc-900 border-zinc-800 text-xs" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="shiftName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs text-white/70">Shift Name *</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Custom Shift 2" className="bg-zinc-900 border-zinc-800 text-xs" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="startTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs text-white/70">Start Time (HH:mm) *</FormLabel>
                    <FormControl>
                      <Input type="time" className="bg-zinc-900 border-zinc-800 text-xs" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="endTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs text-white/70">End Time (HH:mm) *</FormLabel>
                    <FormControl>
                      <Input type="time" className="bg-zinc-900 border-zinc-800 text-xs" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Overnight checkbox */}
            <FormField
              control={form.control}
              name="isOvernight"
              render={({ field }) => (
                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-purple-500/10 border border-purple-500/20 text-xs text-purple-200">
                  <input
                    type="checkbox"
                    id="isOvernight"
                    checked={field.value || false}
                    onChange={(e) => field.onChange(e.target.checked)}
                    className="rounded border-zinc-700 text-purple-600 focus:ring-0"
                  />
                  <label htmlFor="isOvernight" className="cursor-pointer font-medium">
                    Overnight Shift (Ends on the following calendar day, e.g. 21:00 to 06:00)
                  </label>
                </div>
              )}
            />

            {/* Break & Lunch Times */}
            <div className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800 space-y-3">
              <div className="text-xs font-semibold text-white/70">Break & Meal Configuration</div>
              <div className="grid grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="breakStart"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[11px] text-white/50">Morning Break Start</FormLabel>
                      <FormControl>
                        <Input type="time" className="bg-zinc-950 border-zinc-800 text-xs h-8" value={field.value || ""} onChange={field.onChange} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="breakEnd"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[11px] text-white/50">Morning Break End</FormLabel>
                      <FormControl>
                        <Input type="time" className="bg-zinc-950 border-zinc-800 text-xs h-8" value={field.value || ""} onChange={field.onChange} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="lunchStart"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[11px] text-white/50">Lunch / Meal Start</FormLabel>
                      <FormControl>
                        <Input type="time" className="bg-zinc-950 border-zinc-800 text-xs h-8" value={field.value || ""} onChange={field.onChange} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="lunchEnd"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[11px] text-white/50">Lunch / Meal End</FormLabel>
                      <FormControl>
                        <Input type="time" className="bg-zinc-950 border-zinc-800 text-xs h-8" value={field.value || ""} onChange={field.onChange} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Grace Period & Supervisor */}
            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="gracePeriodMinutes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs text-white/70">Grace Period (Minutes)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        className="bg-zinc-900 border-zinc-800 text-xs"
                        value={field.value ?? 15}
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="shiftSupervisor"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs text-white/70">Shift Supervisor</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Kumar S" className="bg-zinc-900 border-zinc-800 text-xs" value={field.value || ""} onChange={field.onChange} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Overtime */}
            <div className="flex items-center gap-3 p-3 rounded-xl bg-zinc-900/60 border border-zinc-800 text-xs">
              <FormField
                control={form.control}
                name="overtimeEnabled"
                render={({ field }) => (
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="overtimeEnabled"
                      checked={field.value || false}
                      onChange={(e) => field.onChange(e.target.checked)}
                      className="rounded border-zinc-700 text-blue-600 focus:ring-0"
                    />
                    <label htmlFor="overtimeEnabled" className="cursor-pointer font-medium text-white/80">
                      Allow Overtime for this Shift
                    </label>
                  </div>
                )}
              />
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t border-zinc-800">
              <Button type="button" variant="outline" onClick={handleClose} className="border-zinc-700 hover:bg-zinc-800 text-xs" disabled={isPending}>
                Cancel
              </Button>
              <Button type="submit" className="bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold" disabled={isPending}>
                {isPending ? "Saving..." : isEdit ? "Update Shift" : "Create Shift"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
