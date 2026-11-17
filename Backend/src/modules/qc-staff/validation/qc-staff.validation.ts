import { z } from 'zod';

export const createQCStaffSchema = z.object({
  staffId: z.string().min(1, 'Staff ID is required (e.g. QC-001)'),
  name: z.string().min(1, 'Full name is required'),
  phone: z.string().optional().nullable(),
  email: z.string().email('Invalid email address').optional().nullable().or(z.literal('')),
  designation: z.string().default('QC Inspector'),
  factoryName: z.string().default('Main Factory'),
  unitName: z.string().default('Unit 1'),
  hallName: z.string().optional().nullable(),
  floorId: z.number().optional().nullable(),
  assignedShiftId: z.number().optional().nullable(),
  nfcCardId: z.string().optional().nullable().or(z.literal('')),
  employmentStatus: z.string().default('PERMANENT'),
  joiningDate: z.string().or(z.date()).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).default('ACTIVE'),
  remarks: z.string().optional().nullable(),
});

export const updateQCStaffSchema = z.object({
  name: z.string().min(1).optional(),
  phone: z.string().optional().nullable(),
  email: z.string().email('Invalid email address').optional().nullable().or(z.literal('')),
  designation: z.string().optional(),
  factoryName: z.string().optional(),
  unitName: z.string().optional(),
  hallName: z.string().optional().nullable(),
  floorId: z.number().optional().nullable(),
  assignedShiftId: z.number().optional().nullable(),
  nfcCardId: z.string().optional().nullable().or(z.literal('')),
  employmentStatus: z.string().optional(),
  joiningDate: z.string().or(z.date()).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  remarks: z.string().optional().nullable(),
});
