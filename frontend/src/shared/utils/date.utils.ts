import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import duration from "dayjs/plugin/duration";

dayjs.extend(relativeTime);
dayjs.extend(duration);

export const formatDate = (date: string | Date, format = "DD MMM YYYY"): string => {
  return dayjs(date).format(format);
};

export const formatTime = (date: string | Date, format = "hh:mm A"): string => {
  return dayjs(date).format(format);
};

export const formatDateTime = (date: string | Date): string => {
  return dayjs(date).format("DD MMM YYYY, hh:mm A");
};

export const formatRelativeTime = (date: string | Date): string => {
  return dayjs(date).fromNow();
};

export const getCurrentTime = (): string => {
  return new Date().toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });
};

export const getCurrentDate = (): string => {
  return new Date().toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

/**
 * Normalizes any timestamp input from IoT edge devices or database queries
 * into a valid Date object.
 *
 * Automatically recognizes:
 * 1. ISO strings with Z or UTC offsets (+00:00, +00)
 * 2. Timestamps without explicit timezone (assumes UTC from Postgres/Prisma DateTime storage)
 * 3. Already offset timestamps (+05:30)
 */
export function parseToISTDate(dateInput: string | Date | number | null | undefined): Date | null {
  if (!dateInput) return null;
  if (dateInput instanceof Date) {
    return isNaN(dateInput.getTime()) ? null : dateInput;
  }
  if (typeof dateInput === 'number') {
    const d = new Date(dateInput);
    return isNaN(d.getTime()) ? null : d;
  }

  let str = String(dateInput).trim();
  if (!str) return null;

  // Normalize SQL timestamp "YYYY-MM-DD HH:mm:ss.sss" to ISO
  if (/^\d{4}-\d{2}-\d{2}\s\d{2}:\d{2}/.test(str)) {
    str = str.replace(' ', 'T');
    // If no timezone offset exists, it was stored by Prisma as UTC
    if (!str.endsWith('Z') && !/[+-]\d{2}(:\d{2})?$/.test(str)) {
      str += 'Z';
    }
  }

  const d = new Date(str);
  return isNaN(d.getTime()) ? null : d;
}

/**
 * Formats time strictly in Indian Standard Time (IST, UTC+05:30)
 * Output example: "03:55 PM"
 */
export function formatTimeToIST(
  dateInput: string | Date | number | null | undefined,
  optionsOrShowSeconds: boolean | { includeSeconds?: boolean } = false
): string {
  const showSeconds = typeof optionsOrShowSeconds === 'boolean'
    ? optionsOrShowSeconds
    : !!optionsOrShowSeconds?.includeSeconds;
  const d = parseToISTDate(dateInput);
  if (!d) return '—';
  return d.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    ...(showSeconds ? { second: '2-digit' } : {}),
    hour12: true,
  });
}

/**
 * Formats date strictly in Indian Standard Time (IST, UTC+05:30)
 * Output example: "23 Nov 2026"
 */
export function formatDateToIST(dateInput: string | Date | number | null | undefined): string {
  const d = parseToISTDate(dateInput);
  if (!d) return '—';
  return d.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Formats combined date and time in Indian Standard Time (IST, UTC+05:30)
 * Output example: "23 Nov 2026, 03:55 PM"
 */
export function formatDateTimeToIST(dateInput: string | Date | number | null | undefined, showSeconds = false): string {
  const d = parseToISTDate(dateInput);
  if (!d) return '—';
  return `${formatDateToIST(d)}, ${formatTimeToIST(d, showSeconds)}`;
}
