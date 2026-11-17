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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { roomService } from "../services/room.service";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  roomType: z.string().optional(),
  rowsCount: z.number().int().min(1).default(4),
  machinesPerRow: z.number().int().min(1).default(35),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  isOpen: boolean;
  floorId: number;
  onClose: () => void;
  onSuccess: () => void;
}

export function AddRoomDialog({ isOpen, floorId, onClose, onSuccess }: Props) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema) as any,
    defaultValues: { name: "", roomType: "Stitching", rowsCount: 4, machinesPerRow: 35 },
  });

  useEffect(() => {
    if (isOpen && floorId) {
      roomService.getAll(floorId)
        .then((rooms) => {
          const nextRoomNum = (rooms?.length || 0) + 1;
          form.reset({
            name: `Room ${nextRoomNum}`,
            roomType: "Stitching",
            rowsCount: 4,
            machinesPerRow: 35,
          });
        })
        .catch(() => {
          form.reset({
            name: "Room 1",
            roomType: "Stitching",
            rowsCount: 4,
            machinesPerRow: 35,
          });
        });
    }
  }, [isOpen, floorId, form]);

  const onSubmit = async (data: FormValues) => {
    try {
      setIsSubmitting(true);
      await roomService.create({ ...data, floorId });
      toast.success(`Room "${data.name}" created successfully.`);
      onSuccess();
      onClose();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || "Failed to create room.";
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-zinc-950 border-white/10 text-white sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add New Room</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField control={form.control} name="name" render={({ field }) => (
              <FormItem>
                <FormLabel>Room Name</FormLabel>
                <FormControl><Input {...field} className="bg-zinc-900 border-white/10 text-white" placeholder="e.g. Stitching Hall, Line A" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="roomType" render={({ field }) => (
              <FormItem>
                <FormLabel>Room Type</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger className="bg-zinc-900 border-white/10 text-white">
                      <SelectValue placeholder="Select Type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent className="bg-zinc-900 border-white/10 text-white">
                    <SelectItem value="Stitching">Stitching</SelectItem>
                    <SelectItem value="Finishing">Finishing</SelectItem>
                    <SelectItem value="Embroidery">Embroidery</SelectItem>
                    <SelectItem value="QC">QC</SelectItem>
                    <SelectItem value="Packing">Packing</SelectItem>
                    <SelectItem value="Cutting">Cutting</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )} />
            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="rowsCount" render={({ field }) => (
                <FormItem>
                  <FormLabel>Rows Count</FormLabel>
                  <FormControl><Input type="number" min={1} max={20} {...field} onChange={e => field.onChange(parseInt(e.target.value) || 1)} className="bg-zinc-900 border-white/10 text-white" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="machinesPerRow" render={({ field }) => (
                <FormItem>
                  <FormLabel>Machines per Row</FormLabel>
                  <FormControl><Input type="number" min={1} max={100} {...field} onChange={e => field.onChange(parseInt(e.target.value) || 1)} className="bg-zinc-900 border-white/10 text-white" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>
            <p className="text-xs text-white/40">Defines grid dimensions for this room on the shop floor layout.</p>
            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting} className="border-white/10 text-white hover:bg-white/10">Cancel</Button>
              <Button type="submit" disabled={isSubmitting} className="bg-blue-600 hover:bg-blue-500 text-white font-semibold">
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create Room"
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
