import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  writeBatch,
  serverTimestamp,
  deleteField,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import {
  auth,
  db,
  storage,
  OperationType,
  handleFirestoreError,
  isOfflineOrUnavailableError,
  withTimeout,
} from './firebase';
import { clampStr, parsePositivePrice } from './validation';
import { SITE_CONFIG } from '@/src/config/siteConfig';
import type {
  StoreProfile,
  StoreSettings,
  PharmacyType,
  Licence,
  LicenceDoc,
  Pharmacist,
  InventoryItem,
  AuditLog,
} from '@/src/types/pharma';
import {
  DEFAULT_OPENING_HOURS,
  DEFAULT_SECTIONS_VISIBLE,
  STORE_ADMIN_EMAIL,
} from '@/src/types/pharma';

function actorEmail(): string {
  return auth.currentUser?.email ?? '';
}

function actorUid(): string {
  return auth.currentUser?.uid ?? '';
}

export function isBootstrappedAdminEmail(email?: string | null): boolean {
  return Boolean(email && email.toLowerCase() === STORE_ADMIN_EMAIL.toLowerCase());
}

export async function checkIsStoreAdmin(uid: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'storeAdmins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

// ----------------------------------------------------------------------------
// Audit Logging (Append-only)
// ----------------------------------------------------------------------------
export async function logStoreAudit(
  action: string,
  entityType: string,
  summary: string,
  entityId?: string
): Promise<void> {
  if (!actorUid()) return;
  try {
    await addDoc(collection(db, 'auditLogs'), {
      action: clampStr(action, 80),
      entityType: clampStr(entityType, 60),
      ...(entityId ? { entityId: clampStr(entityId, 128) } : {}),
      summary: clampStr(summary, 400),
      actorUid: actorUid(),
      actorEmail: clampStr(actorEmail(), 254),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.error('Audit log write failed:', err);
  }
}

// ----------------------------------------------------------------------------
// Public Website Reads (No Auth Required)
// ----------------------------------------------------------------------------
const PUBLIC_READ_TIMEOUT_MS = 7000;

export async function getPublicStoreData(): Promise<{
  profile: StoreProfile | null;
  licences: Licence[];
  pharmacists: Pharmacist[];
  inventory: InventoryItem[];
  isUnpublished: boolean;
  isOffline?: boolean;
  connectionError?: string;
}> {
  try {
    const pSnap = await withTimeout(
      getDoc(doc(db, 'store', 'profile')),
      PUBLIC_READ_TIMEOUT_MS,
      'Loading pharmacy profile'
    );
    if (!pSnap.exists()) {
      return { profile: null, licences: [], pharmacists: [], inventory: [], isUnpublished: true };
    }
    const profile = pSnap.data() as StoreProfile;
    if (!profile.isPublished) {
      return { profile: null, licences: [], pharmacists: [], inventory: [], isUnpublished: true };
    }

    const [licSnap, phSnap, invSnap] = await withTimeout(
      Promise.all([
        getDocs(query(collection(db, 'licences'), where('isPublished', '==', true), limit(50))),
        getDocs(
          query(
            collection(db, 'pharmacists'),
            where('isPublished', '==', true),
            where('isActive', '==', true),
            where('isVerified', '==', true),
            limit(20)
          )
        ),
        getDocs(query(collection(db, 'inventory'), where('isPublished', '==', true), limit(500))),
      ]),
      PUBLIC_READ_TIMEOUT_MS,
      'Loading pharmacy directory'
    );

    return {
      profile,
      licences: licSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Licence, 'id'>) })),
      pharmacists: phSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Pharmacist, 'id'>) })),
      inventory: invSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<InventoryItem, 'id'>) }))
        .sort((a, b) => a.name.localeCompare(b.name)),
      isUnpublished: false,
    };
  } catch (error) {
    // Expected when /store/profile is still in draft or not yet created (rules deny unauth get)
    const msg = error instanceof Error ? error.message : String(error);
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code ?? '')
        : '';
    if (
      code === 'permission-denied' ||
      msg.includes('permission-denied') ||
      msg.includes('Missing or insufficient permissions')
    ) {
      return { profile: null, licences: [], pharmacists: [], inventory: [], isUnpublished: true };
    }
    if (isOfflineOrUnavailableError(error)) {
      const reason = msg.includes('FIRESTORE_TIMEOUT:')
        ? 'Connection to Firebase timed out'
        : msg.includes('database (default) does not exist')
        ? 'Configured Firestore database was not found'
        : 'Unable to reach Firebase Cloud Firestore right now';
      return {
        profile: null,
        licences: [],
        pharmacists: [],
        inventory: [],
        isUnpublished: true,
        isOffline: true,
        connectionError: reason,
      };
    }
    handleFirestoreError(error, OperationType.GET, 'store/profile');
  }
}

// ----------------------------------------------------------------------------
// Admin Dashboard Reads (Authenticated Store Admin)
// ----------------------------------------------------------------------------
export async function getAdminStoreBundle(): Promise<{
  profile: StoreProfile;
  settings: StoreSettings;
  licences: Licence[];
  licenceDocs: LicenceDoc[];
  pharmacists: Pharmacist[];
  inventory: InventoryItem[];
  auditLogs: AuditLog[];
}> {
  try {
    const profileRef = doc(db, 'store', 'profile');
    const settingsRef = doc(db, 'storeSettings', 'general');

    const [pSnap, sSnap] = await withTimeout(
      Promise.all([getDoc(profileRef), getDoc(settingsRef)]),
      10000,
      'Loading store dashboard'
    );

    let profile: StoreProfile;
    if (!pSnap.exists()) {
      const initial: Record<string, unknown> = {
        name: SITE_CONFIG.defaultStoreName,
        tagline: '',
        welcomeMessage: '',
        aboutHeading: '',
        aboutStory: '',
        pharmacyType: SITE_CONFIG.defaultPharmacyType,
        hospitalDepartment: '',
        hospitalNotes: '',
        logoUrl: '',
        brandPrimaryColor: SITE_CONFIG.colors.primary,
        brandAccentColor: SITE_CONFIG.colors.fresh,
        address: '',
        city: '',
        state: 'Uttar Pradesh',
        pincode: '',
        phone: '',
        whatsapp: '',
        contactEmail: '',
        mapsUrl: '',
        licenceHolderName: '',
        openingHours: DEFAULT_OPENING_HOURS,
        sectionsVisible: DEFAULT_SECTIONS_VISIBLE,
        inventoryUpdateIntervalDays: 7,
        lastVerifiedAt: null,
        lastInventoryUpdatedAt: null,
        isPublished: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(profileRef, initial);
      profile = (await getDoc(profileRef)).data() as StoreProfile;
    } else {
      profile = pSnap.data() as StoreProfile;
    }

    let settings: StoreSettings;
    if (!sSnap.exists()) {
      await setDoc(settingsRef, {
        customDomain: SITE_CONFIG.defaultDomain,
        reminderIntervalDays: 7,
        licenceExpiryWarnDays: 30,
        updatedAt: serverTimestamp(),
      });
      settings = (await getDoc(settingsRef)).data() as StoreSettings;
    } else {
      settings = sSnap.data() as StoreSettings;
    }

    const [lSnap, ldSnap, phSnap, invSnap, aSnap] = await withTimeout(
      Promise.all([
        getDocs(query(collection(db, 'licences'), limit(50))),
        getDocs(query(collection(db, 'licenceDocs'), limit(50))),
        getDocs(query(collection(db, 'pharmacists'), limit(30))),
        getDocs(query(collection(db, 'inventory'), limit(500))),
        getDocs(query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(50))),
      ]),
      10000,
      'Loading store collections'
    );

    return {
      profile,
      settings,
      licences: lSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Licence, 'id'>) })),
      licenceDocs: ldSnap.docs.map((d) => d.data() as LicenceDoc),
      pharmacists: phSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Pharmacist, 'id'>) })),
      inventory: invSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<InventoryItem, 'id'>) }))
        .sort((a, b) => a.name.localeCompare(b.name)),
      auditLogs: aSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLog, 'id'>) })),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'store/profile');
  }
}

// ----------------------------------------------------------------------------
// Store Profile & Settings Updates
// ----------------------------------------------------------------------------
export async function updateStoreProfile(
  updates: Partial<Omit<StoreProfile, 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const path = 'store/profile';
  try {
    const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.name !== undefined) clean.name = clampStr(updates.name, 140);
    if (updates.tagline !== undefined) clean.tagline = clampStr(updates.tagline, 200);
    if (updates.welcomeMessage !== undefined) clean.welcomeMessage = clampStr(updates.welcomeMessage, 600);
    if (updates.aboutHeading !== undefined) clean.aboutHeading = clampStr(updates.aboutHeading, 160);
    if (updates.aboutStory !== undefined) clean.aboutStory = clampStr(updates.aboutStory, 2000);
    if (updates.pharmacyType !== undefined) clean.pharmacyType = updates.pharmacyType;
    if (updates.hospitalDepartment !== undefined) clean.hospitalDepartment = clampStr(updates.hospitalDepartment, 160);
    if (updates.hospitalNotes !== undefined) clean.hospitalNotes = clampStr(updates.hospitalNotes, 1000);
    if (updates.logoUrl !== undefined) clean.logoUrl = clampStr(updates.logoUrl, 1000);
    if (updates.brandPrimaryColor !== undefined) clean.brandPrimaryColor = updates.brandPrimaryColor;
    if (updates.brandAccentColor !== undefined) clean.brandAccentColor = updates.brandAccentColor;
    if (updates.address !== undefined) clean.address = clampStr(updates.address, 300);
    if (updates.city !== undefined) clean.city = clampStr(updates.city, 100);
    if (updates.state !== undefined) clean.state = clampStr(updates.state, 100);
    if (updates.pincode !== undefined) clean.pincode = clampStr(updates.pincode, 12);
    if (updates.phone !== undefined) clean.phone = clampStr(updates.phone, 30);
    if (updates.whatsapp !== undefined) clean.whatsapp = clampStr(updates.whatsapp, 30);
    if (updates.contactEmail !== undefined) clean.contactEmail = clampStr(updates.contactEmail, 254);
    if (updates.mapsUrl !== undefined) clean.mapsUrl = clampStr(updates.mapsUrl, 500);
    if (updates.licenceHolderName !== undefined) clean.licenceHolderName = clampStr(updates.licenceHolderName, 140);
    if (updates.openingHours !== undefined) clean.openingHours = updates.openingHours;
    if (updates.sectionsVisible !== undefined) clean.sectionsVisible = updates.sectionsVisible;
    if (updates.inventoryUpdateIntervalDays !== undefined) {
      clean.inventoryUpdateIntervalDays = Math.min(90, Math.max(1, Math.round(updates.inventoryUpdateIntervalDays)));
    }
    if (updates.services !== undefined) {
      clean.services = updates.services
        .slice(0, 8)
        .filter((s) => s.title.trim().length > 0)
        .map((s) => ({
          title: clampStr(s.title, 80),
          description: clampStr(s.description, 280),
        }));
    }
    if (updates.isDemo !== undefined) clean.isDemo = Boolean(updates.isDemo);
    if (updates.isPublished !== undefined) clean.isPublished = Boolean(updates.isPublished);
    if (updates.lastVerifiedAt !== undefined) clean.lastVerifiedAt = serverTimestamp();

    await updateDoc(doc(db, 'store', 'profile'), clean);
    await logStoreAudit(
      updates.isPublished !== undefined ? (updates.isPublished ? 'PUBLISH_SITE' : 'UNPUBLISH_SITE') : 'UPDATE_PROFILE',
      'store',
      updates.isPublished !== undefined
        ? `Website ${updates.isPublished ? 'published' : 'set to draft'}.`
        : 'Updated pharmacy profile and website settings.',
      'profile'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markStoreVerified(): Promise<void> {
  try {
    await updateDoc(doc(db, 'store', 'profile'), {
      lastVerifiedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logStoreAudit('VERIFY_INFO', 'store', 'Marked pharmacy information as verified.', 'profile');
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'store/profile');
  }
}

export async function updateStoreSettings(
  updates: Partial<Pick<StoreSettings, 'customDomain' | 'reminderIntervalDays' | 'licenceExpiryWarnDays'>>
): Promise<void> {
  try {
    const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.customDomain !== undefined) clean.customDomain = clampStr(updates.customDomain, 200);
    if (updates.reminderIntervalDays !== undefined) {
      clean.reminderIntervalDays = Math.min(90, Math.max(1, Math.round(updates.reminderIntervalDays)));
    }
    if (updates.licenceExpiryWarnDays !== undefined) {
      clean.licenceExpiryWarnDays = Math.min(365, Math.max(7, Math.round(updates.licenceExpiryWarnDays)));
    }
    await updateDoc(doc(db, 'storeSettings', 'general'), clean);
    await logStoreAudit('UPDATE_SETTINGS', 'settings', 'Updated store reminder and domain settings.', 'general');
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'storeSettings/general');
  }
}

// ----------------------------------------------------------------------------
// Firebase Storage Uploads
// ----------------------------------------------------------------------------
export async function uploadStorePublicAsset(
  kind: 'logo' | 'pharmacist',
  file: File
): Promise<{ downloadUrl: string; storagePath: string }> {
  const safeExt = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const storagePath = `store/public/${kind}-${Date.now()}.${safeExt}`;
  const storageRef = ref(storage, storagePath);
  const snapshot = await uploadBytes(storageRef, file, { contentType: file.type });
  const downloadUrl = await getDownloadURL(snapshot.ref);
  return { downloadUrl, storagePath };
}

export async function uploadLicenceDocument(licenceId: string, file: File): Promise<LicenceDoc> {
  const safeExt = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'pdf';
  const storagePath = `store/licences/${licenceId}-${Date.now()}.${safeExt}`;
  const storageRef = ref(storage, storagePath);
  const snapshot = await uploadBytes(storageRef, file, { contentType: file.type });
  const downloadUrl = await getDownloadURL(snapshot.ref);

  const docData = {
    licenceId,
    fileName: clampStr(file.name, 200),
    storagePath,
    downloadUrl,
    contentType: file.type,
    sizeBytes: file.size,
    uploadedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'licenceDocs', licenceId), docData);
    await updateDoc(doc(db, 'licences', licenceId), {
      hasDocument: true,
      updatedAt: serverTimestamp(),
    });
    await logStoreAudit('UPLOAD_LICENCE_DOC', 'licence', `Uploaded private scan "${clampStr(file.name, 100)}".`, licenceId);
    return { ...docData, uploadedAt: null };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `licenceDocs/${licenceId}`);
  }
}

export async function removeStorageFileSafe(storagePath?: string): Promise<void> {
  if (!storagePath) return;
  try {
    await deleteObject(ref(storage, storagePath));
  } catch {
    // ignore missing object
  }
}

// ----------------------------------------------------------------------------
// Licence Manager CRUD
// ----------------------------------------------------------------------------
export async function saveLicence(
  licence: Omit<Licence, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  try {
    const clean = {
      licenceNumber: clampStr(licence.licenceNumber, 80),
      licenceType: clampStr(licence.licenceType, 100),
      holderName: clampStr(licence.holderName, 140),
      premisesAddress: clampStr(licence.premisesAddress, 300),
      issuedDate: clampStr(licence.issuedDate, 20),
      validUntil: clampStr(licence.validUntil, 20),
      hasDocument: Boolean(licence.hasDocument),
      isPublished: Boolean(licence.isPublished),
      updatedAt: serverTimestamp(),
    };
    if (existingId) {
      await updateDoc(doc(db, 'licences', existingId), clean);
      await logStoreAudit('UPDATE_LICENCE', 'licence', `Updated licence ${clean.licenceNumber}.`, existingId);
      return existingId;
    }
    const created = await addDoc(collection(db, 'licences'), { ...clean, createdAt: serverTimestamp() });
    await logStoreAudit('ADD_LICENCE', 'licence', `Added licence ${clean.licenceNumber}.`, created.id);
    return created.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'licences');
  }
}

export async function deleteLicence(licenceId: string, storagePath?: string): Promise<void> {
  try {
    if (storagePath) await removeStorageFileSafe(storagePath);
    const batch = writeBatch(db);
    batch.delete(doc(db, 'licences', licenceId));
    batch.delete(doc(db, 'licenceDocs', licenceId));
    await batch.commit();
    await logStoreAudit('DELETE_LICENCE', 'licence', 'Removed drug licence record.', licenceId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `licences/${licenceId}`);
  }
}

// ----------------------------------------------------------------------------
// Pharmacist Manager CRUD
// ----------------------------------------------------------------------------
export async function savePharmacist(
  pharmacist: Omit<Pharmacist, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  try {
    const isVerified = Boolean(pharmacist.isVerified);
    const isPublished = isVerified ? Boolean(pharmacist.isPublished) : false;

    const clean = {
      fullName: clampStr(pharmacist.fullName, 140),
      qualification: clampStr(pharmacist.qualification, 120),
      registrationNumber: clampStr(pharmacist.registrationNumber, 80),
      registrationCouncil: clampStr(pharmacist.registrationCouncil, 160),
      photoUrl: clampStr(pharmacist.photoUrl, 1000),
      photoStoragePath: clampStr(pharmacist.photoStoragePath, 500),
      isActive: Boolean(pharmacist.isActive),
      isVerified,
      isPublished,
      updatedAt: serverTimestamp(),
    };
    if (existingId) {
      await updateDoc(doc(db, 'pharmacists', existingId), clean);
      await logStoreAudit('UPDATE_PHARMACIST', 'pharmacist', `Updated pharmacist ${clean.fullName}.`, existingId);
      return existingId;
    }
    const created = await addDoc(collection(db, 'pharmacists'), { ...clean, createdAt: serverTimestamp() });
    await logStoreAudit('ADD_PHARMACIST', 'pharmacist', `Added pharmacist ${clean.fullName}.`, created.id);
    return created.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'pharmacists');
  }
}

export async function deletePharmacist(pharmacistId: string, photoStoragePath?: string): Promise<void> {
  try {
    if (photoStoragePath) await removeStorageFileSafe(photoStoragePath);
    await deleteDoc(doc(db, 'pharmacists', pharmacistId));
    await logStoreAudit('DELETE_PHARMACIST', 'pharmacist', 'Removed pharmacist record.', pharmacistId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `pharmacists/${pharmacistId}`);
  }
}

// ----------------------------------------------------------------------------
// Inventory Manager CRUD + Bulk Import
// ----------------------------------------------------------------------------
export async function saveInventoryItem(
  item: Omit<InventoryItem, 'id' | 'createdAt' | 'updatedAt'>,
  pharmacyType: PharmacyType,
  existingId?: string
): Promise<string> {
  try {
    const base: Record<string, unknown> = {
      name: clampStr(item.name, 160),
      brandName: clampStr(item.brandName, 160),
      genericName: clampStr(item.genericName, 220),
      category: clampStr(item.category || 'General', 80),
      availability: item.availability,
      isPublished: Boolean(item.isPublished),
      updatedAt: serverTimestamp(),
    };
    if (item.manufacturer !== undefined) base.manufacturer = clampStr(item.manufacturer, 140);
    const mrp = parsePositivePrice(item.mrp);
    if (mrp !== undefined) base.mrp = mrp;
    else if (existingId) base.mrp = deleteField();

    if (pharmacyType === 'hospital') {
      const ptr = parsePositivePrice(item.ptr);
      const ptc = parsePositivePrice(item.ptc);
      if (ptr !== undefined) base.ptr = ptr;
      else if (existingId) base.ptr = deleteField();
      if (ptc !== undefined) base.ptc = ptc;
      else if (existingId) base.ptc = deleteField();
    }

    let docId: string;
    if (existingId) {
      await updateDoc(doc(db, 'inventory', existingId), base);
      docId = existingId;
    } else {
      const created = await addDoc(collection(db, 'inventory'), { ...base, createdAt: serverTimestamp() });
      docId = created.id;
    }

    await updateDoc(doc(db, 'store', 'profile'), {
      lastInventoryUpdatedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logStoreAudit(
      existingId ? 'UPDATE_INVENTORY' : 'ADD_INVENTORY',
      'inventory',
      `${existingId ? 'Updated' : 'Added'} medicine "${base.name}" (${item.availability}).`,
      docId
    );
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'inventory');
  }
}

export async function deleteInventoryItem(itemId: string, itemName: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'inventory', itemId));
    await updateDoc(doc(db, 'store', 'profile'), {
      lastInventoryUpdatedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logStoreAudit('DELETE_INVENTORY', 'inventory', `Deleted medicine "${clampStr(itemName, 80)}".`, itemId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `inventory/${itemId}`);
  }
}

export async function bulkImportInventory(
  pharmacyType: PharmacyType,
  items: Array<{
    name: string;
    brandName: string;
    genericName: string;
    category: string;
    availability: InventoryItem['availability'];
    manufacturer?: string;
    ptr?: number;
    ptc?: number;
    mrp?: number;
  }>,
  mode: 'append' | 'replace',
  existingIds: string[]
): Promise<{ imported: number }> {
  try {
    const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

    if (mode === 'replace') {
      for (const id of existingIds) {
        ops.push((b) => b.delete(doc(db, 'inventory', id)));
      }
    }

    for (const item of items) {
      const refDoc = doc(collection(db, 'inventory'));
      const payload: Record<string, unknown> = {
        name: clampStr(item.name, 160),
        brandName: clampStr(item.brandName, 160),
        genericName: clampStr(item.genericName, 220),
        category: clampStr(item.category || 'General', 80),
        availability: item.availability,
        isPublished: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (item.manufacturer) payload.manufacturer = clampStr(item.manufacturer, 140);
      if (item.mrp !== undefined) payload.mrp = item.mrp;
      if (pharmacyType === 'hospital') {
        if (item.ptr !== undefined) payload.ptr = item.ptr;
        if (item.ptc !== undefined) payload.ptc = item.ptc;
      }
      ops.push((b) => b.set(refDoc, payload));
    }

    for (let i = 0; i < ops.length; i += 400) {
      const batch = writeBatch(db);
      for (const fn of ops.slice(i, i + 400)) {
        fn(batch);
      }
      await batch.commit();
    }

    await updateDoc(doc(db, 'store', 'profile'), {
      lastInventoryUpdatedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logStoreAudit(
      'BULK_IMPORT_INVENTORY',
      'inventory',
      `Bulk ${mode === 'replace' ? 'replaced' : 'imported'} ${items.length} medicines.`
    );
    return { imported: items.length };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'inventory');
  }
}

export async function confirmInventoryFreshness(): Promise<void> {
  try {
    await updateDoc(doc(db, 'store', 'profile'), {
      lastInventoryUpdatedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logStoreAudit('CONFIRM_STOCK_REVIEW', 'inventory', 'Confirmed current medicine availability after review.');
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'store/profile');
  }
}

// ----------------------------------------------------------------------------
// Demo Data Seeding (Idempotent, deterministic IDs, Cloud Firestore only)
// ----------------------------------------------------------------------------
async function commitInChunks(ops: Array<(batch: ReturnType<typeof writeBatch>) => void>): Promise<void> {
  for (let i = 0; i < ops.length; i += 400) {
    const batch = writeBatch(db);
    for (const fn of ops.slice(i, i + 400)) {
      fn(batch);
    }
    await batch.commit();
  }
}

function demoId(prefix: string, index: number): string {
  return `demo-${prefix}-${String(index + 1).padStart(2, '0')}`;
}

export async function seedDemoStoreDataToCloud(options?: {
  mode?: PharmacyType;
  existingLicenceIds?: string[];
  existingPharmacistIds?: string[];
  existingInventoryIds?: string[];
  replaceExisting?: boolean;
}): Promise<void> {
  const {
    DEMO_PROFILE_SEED,
    DEMO_LICENCES_SEED,
    DEMO_PHARMACISTS_SEED,
    DEMO_INVENTORY_SEED,
  } = await import('@/src/data/demoStoreData');

  try {
    const replaceExisting = options?.replaceExisting !== false;
    const mode: PharmacyType = options?.mode ?? DEMO_PROFILE_SEED.pharmacyType;
    const profileRef = doc(db, 'store', 'profile');

    // Read current cloud docs so updates preserve createdAt (required by firestore.rules)
    const [existingProfile, licSnap, phSnap, invSnap] = await Promise.all([
      getDoc(profileRef),
      getDocs(collection(db, 'licences')),
      getDocs(collection(db, 'pharmacists')),
      getDocs(collection(db, 'inventory')),
    ]);

    const existingLicSet = new Set(licSnap.docs.map((d) => d.id));
    const existingPhSet = new Set(phSnap.docs.map((d) => d.id));
    const existingInvSet = new Set(invSnap.docs.map((d) => d.id));

    const targetLicIds = new Set(DEMO_LICENCES_SEED.map((_, i) => demoId('lic', i)));
    const targetPhIds = new Set(DEMO_PHARMACISTS_SEED.map((_, i) => demoId('ph', i)));
    const targetInvIds = new Set(DEMO_INVENTORY_SEED.map((_, i) => demoId('inv', i)));

    if (existingProfile.exists()) {
      await updateDoc(profileRef, {
        ...DEMO_PROFILE_SEED,
        pharmacyType: mode,
        lastVerifiedAt: serverTimestamp(),
        lastInventoryUpdatedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(profileRef, {
        ...DEMO_PROFILE_SEED,
        pharmacyType: mode,
        lastVerifiedAt: serverTimestamp(),
        lastInventoryUpdatedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

    // Optionally remove non-demo records only when admin explicitly resets demo
    if (replaceExisting) {
      for (const id of existingLicSet) {
        if (!targetLicIds.has(id)) ops.push((b) => b.delete(doc(db, 'licences', id)));
      }
      for (const id of existingPhSet) {
        if (!targetPhIds.has(id)) ops.push((b) => b.delete(doc(db, 'pharmacists', id)));
      }
      for (const id of existingInvSet) {
        if (!targetInvIds.has(id)) ops.push((b) => b.delete(doc(db, 'inventory', id)));
      }
    }

    // Upsert licences with deterministic IDs
    DEMO_LICENCES_SEED.forEach((lic, i) => {
      const id = demoId('lic', i);
      const refDoc = doc(db, 'licences', id);
      if (existingLicSet.has(id)) {
        ops.push((b) => b.update(refDoc, { ...lic, updatedAt: serverTimestamp() }));
      } else {
        ops.push((b) => b.set(refDoc, { ...lic, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
      }
    });

    // Upsert pharmacists with deterministic IDs
    DEMO_PHARMACISTS_SEED.forEach((ph, i) => {
      const id = demoId('ph', i);
      const refDoc = doc(db, 'pharmacists', id);
      const payload = { ...ph, photoUrl: '', photoStoragePath: '' };
      if (existingPhSet.has(id)) {
        ops.push((b) => b.update(refDoc, { ...payload, updatedAt: serverTimestamp() }));
      } else {
        ops.push((b) => b.set(refDoc, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
      }
    });

    // Upsert medicine inventory with deterministic IDs (strip PTR/PTC in retail mode)
    DEMO_INVENTORY_SEED.forEach((item, i) => {
      const id = demoId('inv', i);
      const refDoc = doc(db, 'inventory', id);
      const base: Record<string, unknown> = {
        name: item.name,
        brandName: item.brandName,
        genericName: item.genericName,
        category: item.category,
        availability: item.availability,
        isPublished: true,
        updatedAt: serverTimestamp(),
      };
      if (item.manufacturer !== undefined) base.manufacturer = item.manufacturer;
      if (item.mrp !== undefined) base.mrp = item.mrp;
      if (mode === 'hospital') {
        if (item.ptr !== undefined) base.ptr = item.ptr;
        if (item.ptc !== undefined) base.ptc = item.ptc;
      } else if (existingInvSet.has(id)) {
        base.ptr = deleteField();
        base.ptc = deleteField();
      }

      if (existingInvSet.has(id)) {
        ops.push((b) => b.update(refDoc, base));
      } else {
        ops.push((b) => b.set(refDoc, { ...base, createdAt: serverTimestamp() }));
      }
    });

    await commitInChunks(ops);
    await logStoreAudit(
      'SEED_DEMO_DATA',
      'store',
      `Synced demo pharmacy showcase (${mode} mode, ${DEMO_INVENTORY_SEED.length} medicines, ${DEMO_LICENCES_SEED.length} licences, ${DEMO_PHARMACISTS_SEED.length} pharmacists).`,
      'profile'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'store/profile');
  }
}

export async function quickUpdateAvailability(
  itemId: string,
  itemName: string,
  availability: InventoryItem['availability']
): Promise<void> {
  try {
    await updateDoc(doc(db, 'inventory', itemId), {
      availability,
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'store', 'profile'), {
      lastInventoryUpdatedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logStoreAudit(
      'QUICK_STOCK_UPDATE',
      'inventory',
      `Set "${clampStr(itemName, 80)}" to ${availability}.`,
      itemId
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `inventory/${itemId}`);
  }
}

export async function clearStoreForProduction(options: {
  existingLicenceIds: string[];
  existingPharmacistIds: string[];
  existingInventoryIds: string[];
}): Promise<void> {
  try {
    const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
    for (const id of options.existingLicenceIds) {
      ops.push((b) => b.delete(doc(db, 'licences', id)));
      ops.push((b) => b.delete(doc(db, 'licenceDocs', id)));
    }
    for (const id of options.existingPharmacistIds) {
      ops.push((b) => b.delete(doc(db, 'pharmacists', id)));
    }
    for (const id of options.existingInventoryIds) {
      ops.push((b) => b.delete(doc(db, 'inventory', id)));
    }
    await commitInChunks(ops);

    await updateDoc(doc(db, 'store', 'profile'), {
      name: SITE_CONFIG.defaultStoreName,
      tagline: '',
      welcomeMessage: '',
      aboutHeading: '',
      aboutStory: '',
      hospitalDepartment: '',
      hospitalNotes: '',
      address: '',
      city: '',
      state: 'Uttar Pradesh',
      pincode: '',
      phone: '',
      whatsapp: '',
      contactEmail: '',
      mapsUrl: '',
      licenceHolderName: '',
      services: [],
      isDemo: false,
      isPublished: false,
      lastVerifiedAt: null,
      lastInventoryUpdatedAt: null,
      updatedAt: serverTimestamp(),
    });

    await logStoreAudit(
      'CLEAR_DEMO_DATA',
      'store',
      'Cleared all sample demo records to prepare for production store setup.',
      'profile'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'store/profile');
  }
}


