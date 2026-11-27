import { AppointmentStatus, BusinessHour } from '../types';

export const ROME_TIMEZONE = 'Europe/Rome';

export const WEEKDAY_NAMES_IT: Record<number, string> = {
  1: 'Lunedì',
  2: 'Martedì',
  3: 'Mercoledì',
  4: 'Giovedì',
  5: 'Venerdì',
  6: 'Sabato',
  0: 'Domenica',
};

export const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

export function formatCurrencyIT(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return 'Su richiesta';
  }
  const formatted = new Intl.NumberFormat('it-IT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value));
  return `€ ${formatted}`;
}

export function formatDateIT(input: string | Date): string {
  const d = typeof input === 'string' ? new Date(input.includes('T') ? input : `${input}T12:00:00`) : input;
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('it-IT', {
    timeZone: ROME_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d);
}

export function formatDateLongIT(input: string | Date): string {
  const d = typeof input === 'string' ? new Date(input.includes('T') ? input : `${input}T12:00:00`) : input;
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('it-IT', {
    timeZone: ROME_TIMEZONE,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

export function formatTimeIT(input: string | Date): string {
  const d = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('it-IT', {
    timeZone: ROME_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
}

export function formatShortTime(timeStr: string): string {
  return timeStr.slice(0, 5);
}

export function getRomeTodayISO(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: ROME_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  const d = parts.find((p) => p.type === 'day')?.value;
  return `${y}-${m}-${d}`;
}

export function addDaysISO(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export function getDateWeekday(isoDate: string): number {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function validateItalianPhone(raw: string): { valid: boolean; normalized: string } {
  const cleaned = raw.replace(/[\s().-]/g, '');
  const normalized = cleaned.replace(/[^0-9+]/g, '');
  const digitsOnly = normalized.replace(/[^0-9]/g, '');
  // Italian landline (0...) or mobile (3...) with optional +39 / 0039 prefix
  const withoutPrefix = digitsOnly.startsWith('0039')
    ? digitsOnly.slice(4)
    : digitsOnly.startsWith('39') && digitsOnly.length > 10
      ? digitsOnly.slice(2)
      : digitsOnly;
  const valid =
    withoutPrefix.length >= 8 &&
    withoutPrefix.length <= 11 &&
    (withoutPrefix.startsWith('0') || withoutPrefix.startsWith('3'));
  return { valid, normalized };
}

export function buildTelHref(phone: string): string {
  const cleaned = phone.replace(/[^0-9+]/g, '');
  return `tel:${cleaned}`;
}

export function buildWhatsAppHref(number: string, text?: string): string {
  const digits = number.replace(/[^0-9]/g, '');
  const intl = digits.startsWith('39') ? digits : `39${digits}`;
  const base = `https://wa.me/${intl}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export function formatDurationIT(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

export function groupBusinessHoursByWeekday(hours: BusinessHour[]) {
  return WEEKDAY_ORDER.map((weekday) => {
    const ranges = hours
      .filter((h) => h.weekday === weekday)
      .sort((a, b) => a.position - b.position || a.open_time.localeCompare(b.open_time));
    return {
      weekday,
      label: WEEKDAY_NAMES_IT[weekday],
      ranges,
      formatted:
        ranges.length === 0
          ? 'Chiuso'
          : ranges.map((r) => `${formatShortTime(r.open_time)}–${formatShortTime(r.close_time)}`).join(' · '),
    };
  });
}

export const APPOINTMENT_STATUS_LABELS: Record<AppointmentStatus, { label: string; className: string }> = {
  pending: { label: 'In attesa', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  confirmed: { label: 'Confermato', className: 'bg-teal-50 text-teal-800 border-teal-200' },
  completed: { label: 'Completato', className: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  cancelled: { label: 'Annullato', className: 'bg-slate-100 text-slate-600 border-slate-200' },
  no_show: { label: 'Non presentato', className: 'bg-rose-50 text-rose-800 border-rose-200' },
};

export function downloadICSFile(params: {
  title: string;
  description: string;
  location: string;
  startIso: string;
  endIso: string;
  filename?: string;
}) {
  const toIcsDate = (iso: string) =>
    new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');

  const content = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Animal World Catania//Prenotazioni//IT',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${Date.now()}@animalworldcatania.it`,
    `DTSTAMP:${toIcsDate(new Date().toISOString())}`,
    `DTSTART:${toIcsDate(params.startIso)}`,
    `DTEND:${toIcsDate(params.endIso)}`,
    `SUMMARY:${params.title}`,
    `DESCRIPTION:${params.description.replace(/\n/g, '\\n')}`,
    `LOCATION:${params.location}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = params.filename || 'appuntamento-animal-world.ics';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportToCSV(filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
  const escape = (val: string | number | null | undefined) => {
    const s = val === null || val === undefined ? '' : String(val);
    if (s.includes(';') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [headers.map(escape).join(';'), ...rows.map((r) => r.map(escape).join(';'))].join('\r\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function compressImageFile(file: File, maxDimension = 1400, quality = 0.82): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Impossibile elaborare l’immagine.'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Errore durante la compressione dell’immagine.'));
        },
        'image/jpeg',
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Formato immagine non supportato.'));
    };
    img.src = objectUrl;
  });
}

export function isSafeHttpUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isSafeImageSrc(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('data:image/jpeg;base64,') || url.startsWith('data:image/png;base64,') || url.startsWith('data:image/webp;base64,')) {
    return true;
  }
  return isSafeHttpUrl(url);
}
