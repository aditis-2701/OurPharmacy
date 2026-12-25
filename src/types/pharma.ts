import { Timestamp } from 'firebase/firestore';

export type PharmacyType = 'retail' | 'hospital';
export type AvailabilityStatus = 'available' | 'unavailable' | 'unverified';

export interface DayHours {
  open: string;
  close: string;
  closed: boolean;
}

export type WeekdayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
export type OpeningHoursMap = Record<WeekdayKey, DayHours>;

export interface SectionsVisible {
  about: boolean;
  inventory: boolean;
  licences: boolean;
  pharmacist: boolean;
  hospital: boolean;
  contact: boolean;
}

export interface PharmacyService {
  title: string;
  description: string;
}

export interface StoreProfile {
  name: string;
  tagline?: string;
  welcomeMessage?: string;
  aboutHeading?: string;
  aboutStory?: string;
  pharmacyType: PharmacyType;
  hospitalDepartment?: string;
  hospitalNotes?: string;
  logoUrl?: string;
  brandPrimaryColor?: string;
  brandAccentColor?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  phone?: string;
  whatsapp?: string;
  contactEmail?: string;
  mapsUrl?: string;
  licenceHolderName?: string;
  openingHours?: Partial<OpeningHoursMap>;
  sectionsVisible?: SectionsVisible;
  inventoryUpdateIntervalDays: number;
  services?: PharmacyService[];
  isDemo?: boolean;
  lastVerifiedAt?: Timestamp | null;
  lastInventoryUpdatedAt?: Timestamp | null;
  isPublished: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface StoreSettings {
  customDomain?: string;
  reminderIntervalDays: number;
  licenceExpiryWarnDays: number;
  updatedAt?: Timestamp | null;
}

export interface Licence {
  id: string;
  licenceNumber: string;
  licenceType: string;
  holderName: string;
  premisesAddress?: string;
  issuedDate?: string;
  validUntil?: string;
  hasDocument: boolean;
  isPublished: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface LicenceDoc {
  licenceId: string;
  fileName: string;
  storagePath: string;
  downloadUrl: string;
  contentType?: string;
  sizeBytes?: number;
  uploadedAt?: Timestamp | null;
}

export interface Pharmacist {
  id: string;
  fullName: string;
  qualification?: string;
  registrationNumber: string;
  registrationCouncil?: string;
  photoUrl?: string;
  photoStoragePath?: string;
  isActive: boolean;
  isVerified: boolean;
  isPublished: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface InventoryItem {
  id: string;
  name: string;
  brandName: string;
  genericName: string;
  category: string;
  availability: AvailabilityStatus;
  manufacturer?: string;
  ptr?: number;
  ptc?: number;
  mrp?: number;
  isPublished: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface AuditLog {
  id: string;
  action: string;
  entityType: string;
  entityId?: string;
  summary: string;
  actorUid: string;
  actorEmail?: string;
  createdAt?: Timestamp | null;
}

export type AppView = 'website' | 'login' | 'admin' | 'preview';

export const STORE_ADMIN_EMAIL =
  (import.meta.env.VITE_ADMIN_EMAIL as string | undefined)?.trim() || 'adiiti.sngh@gmail.com';

export const MEDICINE_CATEGORIES = [
  'Pain relief',
  'Cold and cough',
  'Vitamins and supplements',
  'Digestive health',
  'First aid',
  'Personal care',
  'Healthcare essentials',
  'Antibiotics',
  'Cardiac & BP',
  'Diabetes care',
  'General',
] as const;

export const LICENCE_TYPES = [
  'Form 20 (Retail Allopathic)',
  'Form 21 (Schedule C & C1)',
  'Form 20B (Wholesale)',
  'Form 21B (Wholesale C & C1)',
  'Form 20F (Restricted / Hospital)',
  'Form 20G (Institutional)',
  'AYUSH Retail Licence',
] as const;

export const DEFAULT_OPENING_HOURS: OpeningHoursMap = {
  mon: { open: '09:00', close: '21:00', closed: false },
  tue: { open: '09:00', close: '21:00', closed: false },
  wed: { open: '09:00', close: '21:00', closed: false },
  thu: { open: '09:00', close: '21:00', closed: false },
  fri: { open: '09:00', close: '21:00', closed: false },
  sat: { open: '09:00', close: '21:00', closed: false },
  sun: { open: '10:00', close: '14:00', closed: false },
};

export const DEFAULT_SECTIONS_VISIBLE: SectionsVisible = {
  about: true,
  inventory: true,
  licences: true,
  pharmacist: true,
  hospital: true,
  contact: true,
};
