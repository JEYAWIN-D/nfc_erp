import { useQuery } from '@tanstack/react-query';
import { shiftService } from '../services/shift.service';
import type { Shift } from '../types/shift.types';

const LEGACY_CODES = new Set(['SH-A', 'SH-B', 'SH-C', 'SH-NIGHT', 'SH-24H']);
const LEGACY_NAMES = new Set([
  'Morning Shift A',
  'Evening Shift B',
  'Night Shift C',
  'General 24H Production Shift',
  'Morning Shift',
  'Evening Shift',
  'Night Shift'
]);

export function isAllowedShift(s: any): boolean {
  if (!s) return false;
  const name = String(s.shiftName || s.name || '').toLowerCase();
  const code = String(s.shiftCode || s.code || '').toLowerCase();
  if (name.includes('24h') || code.includes('24h')) return false;
  if (name.includes('morning') || name.includes('evening') || name.includes('night')) return false;
  if (LEGACY_CODES.has(s.shiftCode)) return false;
  if (LEGACY_NAMES.has(s.shiftName)) return false;
  return name.includes('general') || name.includes('custom') || code.includes('gen') || code.includes('cust');
}

const DEFAULT_SHIFTS: any[] = [
  {
    id: 1,
    shiftCode: 'GEN-01',
    shiftName: 'General Shift',
    startTime: '09:00',
    endTime: '17:30',
    breakStart: '13:00',
    breakEnd: '13:30',
    workingHours: 8.0,
    status: 'ACTIVE' as any,
    isOvernight: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 2,
    shiftCode: 'CUST-01',
    shiftName: 'Custom Shift',
    startTime: '08:00',
    endTime: '16:30',
    breakStart: '12:30',
    breakEnd: '13:00',
    workingHours: 8.0,
    status: 'ACTIVE' as any,
    isOvernight: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
];

export function useShifts() {
  return useQuery({
    queryKey: ['shifts'],
    queryFn: async () => {
      try {
        const data = await shiftService.getShifts();
        const filtered = (data || []).filter(isAllowedShift);
        if (filtered.length > 0) return filtered;
        return DEFAULT_SHIFTS;
      } catch {
        return DEFAULT_SHIFTS;
      }
    },
  });
}
