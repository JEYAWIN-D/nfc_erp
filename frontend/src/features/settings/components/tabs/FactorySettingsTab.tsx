import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { factorySettingsSchema, type FactorySettingsFormValues } from "../../types/settings.types";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function FactorySettingsTab() {
  const form = useForm<FactorySettingsFormValues>({
    resolver: zodResolver(factorySettingsSchema),
    defaultValues: {
      factoryName: "Main Production Facility",
      defaultShift: "general",
    },
  });

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h2 className="text-xl font-bold text-foreground">Factory Structure</h2>
        <p className="text-sm text-muted-foreground mt-1">Configure physical layouts, hierarchies, and production defaults.</p>
      </div>

      <Form {...form}>
        <form className="space-y-6">
          <FormField control={form.control} name="factoryName" render={({ field }) => (
            <FormItem>
              <FormLabel className="text-foreground/80">Main Factory Designation</FormLabel>
              <FormControl>
                <Input className="bg-muted/40 border-input text-foreground max-w-md" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )} />

          <div className="pt-4 mt-6 border-t border-border">
            <FormField control={form.control} name="defaultShift" render={({ field }) => (
              <FormItem className="max-w-xs">
                <FormLabel className="text-foreground/80">Default Factory Shift</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value || "general"}>
                  <FormControl>
                    <SelectTrigger className="bg-muted/40 border-input text-foreground">
                      <SelectValue placeholder="Select Shift" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="general">General Shift (09:00 - 17:30)</SelectItem>
                    <SelectItem value="custom">Custom Shift (08:00 - 16:30)</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )} />
          </div>
        </form>
      </Form>
    </div>
  );
}
