import * as XLSX from 'xlsx';
import type { AvailabilityStatus, InventoryItem, PharmacyType } from '@/src/types/pharma';
import { MEDICINE_CATEGORIES } from '@/src/types/pharma';
import { clampStr, parsePositivePrice } from './validation';

export interface ParsedSheetData {
  headers: string[];
  rows: Record<string, string>[];
}

export interface ColumnMapping {
  name: string;
  brandName: string;
  genericName: string;
  category: string;
  availability: string;
  manufacturer: string;
  ptr: string;
  ptc: string;
  mrp: string;
}

export interface ValidatedImportRow {
  rowNumber: number;
  name: string;
  brandName: string;
  genericName: string;
  category: string;
  availability: AvailabilityStatus;
  manufacturer?: string;
  ptr?: number;
  ptc?: number;
  mrp?: number;
  isDuplicate: boolean;
  errors: string[];
}

export async function parseInventoryFile(file: File): Promise<ParsedSheetData> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!['csv', 'xlsx', 'xls'].includes(ext)) {
    throw new Error('Please upload a CSV (.csv) or Excel (.xlsx, .xls) file.');
  }
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error('The uploaded file contains no readable sheets.');
  }
  const sheet = workbook.Sheets[sheetName];
  const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
  if (raw.length === 0) {
    throw new Error('No data rows found in the uploaded file.');
  }
  if (raw.length > 1000) {
    throw new Error('Please limit bulk uploads to 1,000 medicines per batch.');
  }
  const headers = Array.from(
    new Set(raw.flatMap((row) => Object.keys(row).map((h) => h.trim()).filter(Boolean)))
  );
  const rows = raw.map((row) => {
    const clean: Record<string, string> = {};
    for (const [k, v] of Object.entries(row)) {
      clean[k.trim()] = String(v ?? '').trim();
    }
    return clean;
  });
  return { headers, rows };
}

export function autoMapColumns(headers: string[]): ColumnMapping {
  const find = (patterns: string[]) => {
    const lower = headers.map((h) => ({ raw: h, norm: h.toLowerCase().replace(/[^a-z0-9]/g, '') }));
    for (const p of patterns) {
      const hit = lower.find((h) => h.norm === p || h.norm.includes(p));
      if (hit) return hit.raw;
    }
    return '';
  };

  return {
    name: find(['medicinename', 'medicine', 'name', 'product', 'item']),
    brandName: find(['brandname', 'brand']),
    genericName: find(['genericname', 'generic', 'salt', 'composition', 'formula']),
    category: find(['category', 'group', 'class', 'type']),
    availability: find(['availability', 'status', 'stock']),
    manufacturer: find(['manufacturer', 'company', 'mkt', 'mfg']),
    ptr: find(['ptr', 'pricetoretailer']),
    ptc: find(['ptc', 'pricetoconsumer']),
    mrp: find(['mrp', 'maxretailprice', 'price']),
  };
}

function normalizeAvailability(raw: string): AvailabilityStatus | null {
  const val = raw.toLowerCase().trim();
  if (!val) return 'unverified';
  if (['available', 'in stock', 'instock', 'yes', 'y', '1', 'active'].includes(val)) return 'available';
  if (['unavailable', 'out of stock', 'outofstock', 'no', 'n', '0', 'nil'].includes(val)) return 'unavailable';
  if (['unverified', 'not recently verified', 'pending', 'check', 'unknown'].includes(val)) return 'unverified';
  return null;
}

export function validateImportRows(
  rows: Record<string, string>[],
  mapping: ColumnMapping,
  existingItems: InventoryItem[],
  pharmacyType: PharmacyType
): ValidatedImportRow[] {
  const existingKeys = new Set(
    existingItems.map((item) => `${item.name.toLowerCase().trim()}|${item.brandName.toLowerCase().trim()}`)
  );
  const seenInBatch = new Set<string>();

  return rows.map((row, idx) => {
    const errors: string[] = [];
    const name = clampStr(mapping.name ? row[mapping.name] : '', 160);
    const brandName = clampStr(mapping.brandName ? row[mapping.brandName] : name, 160);
    const genericName = clampStr(mapping.genericName ? row[mapping.genericName] : '', 220);
    const rawCat = clampStr(mapping.category ? row[mapping.category] : '', 80);
    const category = rawCat || MEDICINE_CATEGORIES[MEDICINE_CATEGORIES.length - 1];
    const rawAvail = mapping.availability ? row[mapping.availability] : '';
    const parsedAvail = normalizeAvailability(rawAvail);

    if (!name) errors.push('Medicine name is required');
    if (!parsedAvail) errors.push(`Invalid availability "${rawAvail}" (use available, unavailable, or unverified)`);

    const dedupeKey = `${name.toLowerCase().trim()}|${brandName.toLowerCase().trim()}`;
    const isDuplicate = Boolean(name) && (existingKeys.has(dedupeKey) || seenInBatch.has(dedupeKey));
    if (name) seenInBatch.add(dedupeKey);

    let manufacturer: string | undefined;
    let ptr: number | undefined;
    let ptc: number | undefined;
    let mrp: number | undefined;

    if (pharmacyType === 'hospital') {
      manufacturer = clampStr(mapping.manufacturer ? row[mapping.manufacturer] : '', 140) || undefined;
      if (mapping.ptr && row[mapping.ptr] !== '') {
        ptr = parsePositivePrice(row[mapping.ptr]);
        if (ptr === undefined) errors.push('Invalid PTR price');
      }
      if (mapping.ptc && row[mapping.ptc] !== '') {
        ptc = parsePositivePrice(row[mapping.ptc]);
        if (ptc === undefined) errors.push('Invalid PTC price');
      }
      if (mapping.mrp && row[mapping.mrp] !== '') {
        mrp = parsePositivePrice(row[mapping.mrp]);
        if (mrp === undefined) errors.push('Invalid MRP price');
      }
    }

    return {
      rowNumber: idx + 2,
      name,
      brandName,
      genericName,
      category,
      availability: parsedAvail ?? 'unverified',
      manufacturer,
      ptr,
      ptc,
      mrp,
      isDuplicate,
      errors,
    };
  });
}

export function downloadSampleTemplate(pharmacyType: PharmacyType): void {
  const headers =
    pharmacyType === 'hospital'
      ? ['Medicine Name', 'Brand Name', 'Generic Name / Salt', 'Category', 'Availability', 'Manufacturer', 'PTR', 'PTC', 'MRP']
      : ['Medicine Name', 'Brand Name', 'Generic Name / Salt', 'Category', 'Availability'];

  const sampleRow =
    pharmacyType === 'hospital'
      ? ['Example Tablet 500mg', 'SampleBrand', 'Generic Salt Composition', 'General', 'unverified', 'Manufacturer Name', '0', '0', '0']
      : ['Example Tablet 500mg', 'SampleBrand', 'Generic Salt Composition', 'General', 'unverified'];

  const ws = XLSX.utils.aoa_to_sheet([headers, sampleRow]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Inventory Template');
  XLSX.writeFile(wb, `ourpharma-${pharmacyType}-inventory-template.xlsx`);
}
