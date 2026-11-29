import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useWorkerStore } from '../store/worker.store';
import { useCreateWorker } from '../hooks/useCreateWorker';
import { workerFormSchema, type WorkerFormData } from '../types/worker.types';
import { useDepartments } from '@/features/department/hooks/useDepartments';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Save, UserPlus, Loader2, ShieldCheck, UserCheck, Wrench, Scissors, Sparkles } from 'lucide-react';

// Base UI Select passes `string | null` — coerce null → "" for react-hook-form
function sv(setter: (v: string) => void) {
  return (v: string | null) => setter(v ?? "");
}

const PRESET_ROLES = [
  { value: 'Operator', label: 'Operator (Sewing / Machine)', icon: UserCheck, defaultDept: 'Sewing', defaultSkill: 'Single Needle Stitching' },
  { value: 'QC Inspector', label: 'QC Inspector (Quality Control)', icon: ShieldCheck, defaultDept: 'Quality Control', defaultSkill: 'Defect & Measurement Inspection' },
  { value: 'QC Supervisor', label: 'QC Supervisor / Auditor', icon: ShieldCheck, defaultDept: 'Quality Control', defaultSkill: 'Quality Audit & Compliance' },
  { value: 'Supervisor', label: 'Supervisor (Floor / Line)', icon: Sparkles, defaultDept: 'Sewing', defaultSkill: 'Floor & Line Supervision' },
  { value: 'Line Leader', label: 'Line Leader', icon: UserCheck, defaultDept: 'Sewing', defaultSkill: 'Line Balancing & Target Tracking' },
  { value: 'Technician', label: 'Technician (Mechanic / Maintenance)', icon: Wrench, defaultDept: 'Maintenance', defaultSkill: 'Machine Maintenance & Repair' },
  { value: 'Cutter', label: 'Cutter (Fabric Cutting)', icon: Scissors, defaultDept: 'Cutting', defaultSkill: 'Fabric Spreading & Cutting' },
  { value: 'Finisher', label: 'Finisher / Ironer', icon: Sparkles, defaultDept: 'Finishing', defaultSkill: 'Garment Pressing & Finishing' },
  { value: 'Packer', label: 'Packer (Packaging)', icon: UserCheck, defaultDept: 'Packing', defaultSkill: 'Folding & Carton Packaging' },
  { value: 'Helper', label: 'Helper (Shop Floor)', icon: UserCheck, defaultDept: 'Sewing', defaultSkill: 'Bundle Transport & Material Handling' },
  { value: 'Custom', label: 'Other / Custom Designation...', icon: UserCheck, defaultDept: 'Sewing', defaultSkill: 'General Operation' },
];

const FALLBACK_DEPTS = [
  'Quality Control',
  'Sewing',
  'Stitching',
  'Cutting',
  'Finishing',
  'Packing',
  'Maintenance',
  'Planning',
];

export function AddWorkerDialog() {
  const store = useWorkerStore();
  const createWorkerMutation = useCreateWorker();
  const { departments: dynamicDepts = [] } = useDepartments();

  const [selectedRoleType, setSelectedRoleType] = React.useState<string>('Operator');
  const [customRoleInput, setCustomRoleInput] = React.useState<string>('');

  const form = useForm<WorkerFormData>({
    resolver: zodResolver(workerFormSchema) as any,
    defaultValues: {
      employeeCode: '',
      firstName: '',
      lastName: '',
      designation: 'Operator',
      department: 'Sewing',
      grade: 'C',
      primarySkill: 'Single Needle Stitching',
      shift: 'Morning',
      status: 'active',
      joiningDate: new Date(),
      phone: '',
      email: '',
      nfcCardId: '',
    }
  });

  // Build department options from API or fallback
  const departmentOptions = React.useMemo(() => {
    const list: string[] = [];
    dynamicDepts.forEach((d) => {
      if (d.name && !list.includes(d.name)) list.push(d.name);
    });
    FALLBACK_DEPTS.forEach((d) => {
      if (!list.includes(d)) list.push(d);
    });
    return list;
  }, [dynamicDepts]);

  const handleRoleChange = (roleValue: string) => {
    setSelectedRoleType(roleValue);
    if (roleValue === 'Custom') {
      form.setValue('designation', customRoleInput || 'Staff');
    } else {
      form.setValue('designation', roleValue);
      const found = PRESET_ROLES.find(r => r.value === roleValue);
      if (found) {
        // Find matching dept in options
        const matchingDept = departmentOptions.find(d => 
          d.toLowerCase().includes(found.defaultDept.toLowerCase()) || 
          found.defaultDept.toLowerCase().includes(d.toLowerCase())
        );
        if (matchingDept) {
          form.setValue('department', matchingDept);
        }
        if (!form.getValues('primarySkill') || form.getValues('primarySkill') === 'Single Needle Stitching') {
          form.setValue('primarySkill', found.defaultSkill);
        }
      }
    }
  };

  const handleCustomRoleChange = (val: string) => {
    setCustomRoleInput(val);
    form.setValue('designation', val);
  };

  function onSubmit(data: WorkerFormData) {
    const finalDesignation = selectedRoleType === 'Custom' 
      ? (customRoleInput.trim() || 'Staff')
      : (data.designation || selectedRoleType || 'Operator');

    createWorkerMutation.mutate({
      ...data,
      designation: finalDesignation,
    }, {
      onSuccess: () => {
        store.setAddDialogOpen(false);
        form.reset();
        setSelectedRoleType('Operator');
        setCustomRoleInput('');
      }
    });
  }

  return (
    <Dialog open={store.isAddDialogOpen} onOpenChange={store.setAddDialogOpen}>
      <DialogContent className="sm:max-w-[650px] bg-card border-border text-foreground max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-bold">
            <UserPlus className="w-5 h-5 text-blue-500" />
            Add Operator / Staff
          </DialogTitle>
          <DialogDescription className="text-muted-foreground text-sm">
            Register shop floor operators, supervisors, QC inspectors, technicians, or any factory personnel.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5 mt-3">
            
            {/* Role / Worker Type Selection */}
            <div className="bg-white/[0.03] border border-white/10 p-4 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <FormLabel className="text-white font-semibold text-sm flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  Worker Role / Designation
                </FormLabel>
                <span className="text-xs text-white/40">Select preset or enter custom role</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Select value={selectedRoleType} onValueChange={sv(handleRoleChange)}>
                  <SelectTrigger className="bg-zinc-900 border-white/10 text-white">
                    <SelectValue placeholder="Select Worker Role" />
                  </SelectTrigger>
                  <SelectContent className="max-h-[300px]">
                    {PRESET_ROLES.map((r) => (
                      <SelectItem key={r.value} value={r.value}>
                        {r.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {selectedRoleType === 'Custom' ? (
                  <Input 
                    placeholder="Enter custom designation (e.g. Line Manager)" 
                    value={customRoleInput}
                    onChange={(e) => handleCustomRoleChange(e.target.value)}
                    className="bg-zinc-900 border-white/10 text-white placeholder:text-white/30"
                    autoFocus
                  />
                ) : (
                  <div className="flex items-center px-3 py-2 bg-zinc-900/60 border border-white/5 rounded-md text-xs text-white/60 font-mono">
                    Active Role: <span className="text-emerald-400 font-semibold ml-1.5">{selectedRoleType}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Name Fields */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-white/70">First Name</FormLabel>
                    <FormControl>
                      <Input placeholder="John" className="bg-zinc-900 border-white/10 text-white" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="lastName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-white/70">Last Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Doe" className="bg-zinc-900 border-white/10 text-white" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Employee Code & NFC Card ID */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="employeeCode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-white/70">Employee Code</FormLabel>
                    <FormControl>
                      <Input placeholder="EMP-101 (or QC-101 / SUP-01)" className="bg-zinc-900 border-white/10 text-white" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="nfcCardId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-white/70">NFC Card ID (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. NFC-101 (auto-defaults if blank)" className="bg-zinc-900 border-white/10 text-white" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Department & Grade */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="department"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-white/70">Department</FormLabel>
                    <Select onValueChange={sv(field.onChange)} value={field.value || "Sewing"}>
                      <FormControl>
                        <SelectTrigger className="bg-zinc-900 border-white/10 text-white">
                          <SelectValue placeholder="Select dept" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {departmentOptions.map((dept) => (
                          <SelectItem key={dept} value={dept}>
                            {dept}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="grade"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-white/70">Grade</FormLabel>
                    <Select onValueChange={sv(field.onChange)} value={field.value || "C"}>
                      <FormControl>
                        <SelectTrigger className="bg-zinc-900 border-white/10 text-white">
                          <SelectValue placeholder="Select grade" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="A">Grade A (Expert / Senior)</SelectItem>
                        <SelectItem value="B">Grade B (Skilled / Experienced)</SelectItem>
                        <SelectItem value="C">Grade C (Intermediate)</SelectItem>
                        <SelectItem value="D">Grade D (Trainee / Helper)</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Primary Skill & Assigned Shift */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="primarySkill"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-white/70">Primary Skill / Specialization</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Inspection, Supervision, Single Needle" className="bg-zinc-900 border-white/10 text-white" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="shift"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground/80">Assigned Shift</FormLabel>
                    <Select onValueChange={sv(field.onChange)} value={field.value || "General Shift"}>
                      <FormControl>
                        <SelectTrigger className="bg-muted/40 border-input text-foreground">
                          <SelectValue placeholder="Select shift" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="General Shift">General Shift (09:00 - 17:30)</SelectItem>
                        <SelectItem value="Custom Shift">Custom Shift (08:00 - 16:30)</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Personal Details: Gender & Blood Group */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="gender"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground/80">Gender</FormLabel>
                    <Select onValueChange={sv(field.onChange)} value={field.value || "Female"}>
                      <FormControl>
                        <SelectTrigger className="bg-muted/40 border-input text-foreground">
                          <SelectValue placeholder="Select gender" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Female">Female</SelectItem>
                        <SelectItem value="Male">Male</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="bloodGroup"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground/80">Blood Group</FormLabel>
                    <Select onValueChange={sv(field.onChange)} value={field.value || "O+"}>
                      <FormControl>
                        <SelectTrigger className="bg-muted/40 border-input text-foreground">
                          <SelectValue placeholder="Select blood group" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="A+">A+</SelectItem>
                        <SelectItem value="A-">A-</SelectItem>
                        <SelectItem value="B+">B+</SelectItem>
                        <SelectItem value="B-">B-</SelectItem>
                        <SelectItem value="O+">O+</SelectItem>
                        <SelectItem value="O-">O-</SelectItem>
                        <SelectItem value="AB+">AB+</SelectItem>
                        <SelectItem value="AB-">AB-</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Contact Info (Phone & Email) */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground/80">Phone Number (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="+91 9840000000" className="bg-muted/40 border-input text-foreground" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground/80">Email Address (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="worker@factory.com" className="bg-muted/40 border-input text-foreground" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Emergency Contact Information */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="emergencyContactName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground/80">Emergency Contact Person</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Ramesh (Spouse / Parent)" className="bg-muted/40 border-input text-foreground" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="emergencyContactPhone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground/80">Emergency Contact Phone</FormLabel>
                    <FormControl>
                      <Input placeholder="+91 9841112233" className="bg-muted/40 border-input text-foreground" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <button
                type="button"
                onClick={() => store.setAddDialogOpen(false)}
                className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createWorkerMutation.isPending}
                className="flex items-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg text-sm font-bold shadow-md transition-all disabled:opacity-50 cursor-pointer"
              >
                {createWorkerMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Register Operator
              </button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
