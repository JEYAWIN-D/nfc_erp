import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { floorService } from "../services/floor.service";
import { roomService } from "../services/room.service";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  floorNumber: z.number().int(),
  factoryName: z.string().optional(),
  roomsCount: z.number().int().min(0).default(0),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function AddFloorDialog({ isOpen, onClose, onSuccess }: Props) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema) as any,
    defaultValues: { name: "", floorNumber: 1, factoryName: "Main Factory", roomsCount: 1 },
  });

  // Calculate next floor number whenever dialog opens
  useEffect(() => {
    if (isOpen) {
      floorService.getAll()
        .then((floors) => {
          const maxNum = floors && floors.length > 0 
            ? Math.max(...floors.map((f: any) => Number(f.floorNumber) || 0)) 
            : 0;
          const nextNum = maxNum + 1;
          form.reset({
            name: `Floor ${nextNum}`,
            floorNumber: nextNum,
            factoryName: "Main Factory",
            roomsCount: 1,
          });
        })
        .catch(() => {
          form.reset({
            name: "New Floor",
            floorNumber: 1,
            factoryName: "Main Factory",
            roomsCount: 1,
          });
        });
    }
  }, [isOpen, form]);

  const onSubmit = async (data: FormValues) => {
    try {
      setIsSubmitting(true);
      const newFloor = await floorService.create({
        name: data.name,
        floorNumber: data.floorNumber,
        factoryName: data.factoryName || "Main Factory",
      });

      // Automatically create requested default rooms
      if (data.roomsCount > 0 && newFloor && newFloor.id) {
        for (let i = 1; i <= data.roomsCount; i++) {
          await roomService.create({
            name: `Room ${i}`,
            floorId: newFloor.id,
            roomType: "Production",
            rowsCount: 4,
            machinesPerRow: 35,
          });
        }
      }

      toast.success(`Floor "${data.name}" created successfully.`);
      onSuccess();
      onClose();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || "Failed to create floor.";
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-zinc-950 border-white/10 text-white sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add New Floor</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField control={form.control} name="name" render={({ field }) => (
              <FormItem>
                <FormLabel>Floor Name</FormLabel>
                <FormControl><Input {...field} className="bg-zinc-900 border-white/10 text-white" placeholder="e.g. Ground Floor, Cutting Dept" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="floorNumber" render={({ field }) => (
                <FormItem>
                  <FormLabel>Floor Number</FormLabel>
                  <FormControl><Input type="number" {...field} onChange={e => field.onChange(parseInt(e.target.value) || 0)} className="bg-zinc-900 border-white/10 text-white" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="roomsCount" render={({ field }) => (
                <FormItem>
                  <FormLabel>Auto-create Rooms</FormLabel>
                  <FormControl><Input type="number" min={0} max={10} {...field} onChange={e => field.onChange(parseInt(e.target.value) || 0)} className="bg-zinc-900 border-white/10 text-white" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>
            <p className="text-xs text-white/40">Default production rooms (4 rows × 35 seats) will be initialized automatically.</p>
            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting} className="border-white/10 text-white hover:bg-white/10">Cancel</Button>
              <Button type="submit" disabled={isSubmitting} className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold">
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create Floor"
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
