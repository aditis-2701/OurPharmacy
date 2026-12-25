import { Timestamp } from 'firebase/firestore';
import type { OpeningHoursMap, StoreProfile, WeekdayKey } from '@/src/types/pharma';

export function timestampToDate(ts: Timestamp | Date | string | null | undefined): Date | null {
  if (!ts) return null;
  if (ts instanceof Timestamp) return ts.toDate();
  if (ts instanceof Date) return ts;
  const parsed = new Date(ts);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatDateTime(ts: Timestamp | Date | string | null | undefined): string {
  const d = timestampToDate(ts);
  if (!d) return 'Not updated yet';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDate(ts: Timestamp | Date | string | null | undefined): string {
  const d = timestampToDate(ts);
  if (!d) return 'Not yet verified';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function daysUntilDateString(dateStr: string | undefined): number | null {
  if (!dateStr) return null;
  const target = new Date(dateStr + 'T23:59:59');
  if (Number.isNaN(target.getTime())) return null;
  return Math.ceil((target.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
}

export function getInventoryFreshness(
  lastUpdated: Timestamp | null | undefined,
  intervalDays: number
): { isStale: boolean; daysOld: number | null; nextDueDate: Date | null } {
  const d = timestampToDate(lastUpdated);
  if (!d) {
    return { isStale: true, daysOld: null, nextDueDate: null };
  }
  const daysOld = Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24));
  const nextDueDate = new Date(d.getTime() + intervalDays * 24 * 60 * 60 * 1000);
  return { isStale: daysOld > intervalDays, daysOld, nextDueDate };
}

const WEEKDAY_MAP: WeekdayKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
export const WEEKDAY_LABELS: Record<WeekdayKey, string> = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
};
export const WEEKDAY_ORDER: WeekdayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export function getPharmacyOpenStatus(hours?: Partial<OpeningHoursMap>): {
  isOpen: boolean;
  label: string;
  detail: string;
} {
  if (!hours) {
    return { isOpen: false, label: 'Hours not set', detail: 'Contact the store directly' };
  }
  const now = new Date();
  const key = WEEKDAY_MAP[now.getDay()];
  const today = hours[key];
  if (!today || today.closed || !today.open || !today.close) {
    return { isOpen: false, label: 'Closed today', detail: WEEKDAY_LABELS[key] };
  }
  const [oh, om] = today.open.split(':').map(Number);
  const [ch, cm] = today.close.split(':').map(Number);
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const openMins = oh * 60 + om;
  const closeMins = ch * 60 + cm;
  if (Number.isNaN(openMins) || Number.isNaN(closeMins)) {
    return { isOpen: false, label: 'Hours unavailable', detail: '' };
  }
  if (nowMins >= openMins && nowMins <= closeMins) {
    return { isOpen: true, label: 'Open now', detail: `Closes ${formatTime12(today.close)}` };
  }
  if (nowMins < openMins) {
    return { isOpen: false, label: 'Closed', detail: `Opens at ${formatTime12(today.open)}` };
  }
  return { isOpen: false, label: 'Closed for today', detail: `Reopens ${formatTime12(today.open)}` };
}

export function formatTime12(hhmm: string): string {
  if (!hhmm || !hhmm.includes(':')) return hhmm;
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function computeStoreCompletion(
  profile: StoreProfile,
  licenceCount: number,
  pharmacistCount: number,
  inventoryCount: number
): { percent: number; missing: string[] } {
  const checks: [boolean, string][] = [
    [Boolean(profile.name?.trim()), 'Pharmacy name'],
    [Boolean(profile.address?.trim() && profile.city?.trim()), 'Premises address'],
    [Boolean(profile.phone?.trim()), 'Contact phone number'],
    [Boolean(profile.aboutStory?.trim()), 'About our pharmacy story'],
    [Boolean(profile.openingHours && Object.keys(profile.openingHours).length > 0), 'Opening hours'],
    [Boolean(profile.licenceHolderName?.trim()), 'Licence holder name'],
    [licenceCount > 0, 'Drug licence entry'],
    [pharmacistCount > 0, 'Registered pharmacist record'],
    [inventoryCount > 0, 'Medicine directory entry'],
    [Boolean(profile.isPublished), 'Website published'],
  ];
  const done = checks.filter(([ok]) => ok).length;
  const missing = checks.filter(([ok]) => !ok).map(([, label]) => label);
  return { percent: Math.round((done / checks.length) * 100), missing };
}

export function getStorePublicUrl(customDomain?: string): string {
  if (customDomain && customDomain.trim()) {
    const clean = customDomain.trim().replace(/^https?:\/\//, '').replace(/\/$/, '');
    return `https://${clean}`;
  }
  return typeof window !== 'undefined' ? window.location.origin : '';
}

export function sanitizeHref(url?: string): string {
  if (!url) return '#';
  const trimmed = url.trim();
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return '#';
}

export function formatCurrencyINR(amount?: number): string {
  if (amount === undefined || amount === null || Number.isNaN(amount)) return '—';
  return `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
