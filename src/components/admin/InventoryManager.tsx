import React, { useMemo, useRef, useState } from 'react';
import {
  Plus,
  Upload,
  Download,
  Search,
  Trash2,
  Edit3,
  CheckCircle2,
  AlertTriangle,
  X,
} from 'lucide-react';
import type { AuditLog, AvailabilityStatus, InventoryItem, StoreProfile } from '@/src/types/pharma';
import { MEDICINE_CATEGORIES } from '@/src/types/pharma';
import {
  autoMapColumns,
  downloadSampleTemplate,
  parseInventoryFile,
  validateImportRows,
  type ColumnMapping,
} from '@/src/lib/csv';
import {
  bulkImportInventory,
  confirmInventoryFreshness,
  deleteInventoryItem,
  saveInventoryItem,
} from '@/src/lib/firestoreApi';
import { formatCurrencyINR, formatDateTime, getInventoryFreshness } from '@/src/lib/utils';
import { getReadableErrorMessage } from '@/src/lib/firebase';
import { useToast } from '@/src/contexts/ToastContext';

interface Props {
  profile: StoreProfile;
  inventory: InventoryItem[];
  auditLogs: AuditLog[];
  onRefresh: () => Promise<void>;
}

export function InventoryManager({ profile, inventory, auditLogs, onRefresh }: Props) {
  const { notify } = useToast();
  const isHospital = profile.pharmacyType === 'hospital';
  const freshness = getInventoryFreshness(
    profile.lastInventoryUpdatedAt,
    profile.inventoryUpdateIntervalDays || 7
  );

  const [tab, setTab] = useState<'list' | 'import' | 'history'>('list');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [brandName, setBrandName] = useState('');
  const [genericName, setGenericName] = useState('');
  const [category, setCategory] = useState<string>(MEDICINE_CATEGORIES[0]);
  const [availability, setAvailability] = useState<AvailabilityStatus>('available');
  const [manufacturer, setManufacturer] = useState('');
  const [ptr, setPtr] = useState('');
  const [ptc, setPtc] = useState('');
  const [mrp, setMrp] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>({
    name: '',
    brandName: '',
    genericName: '',
    category: '',
    availability: '',
    manufacturer: '',
    ptr: '',
    ptc: '',
    mrp: '',
  });
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append');
  const [confirmReplaceOpen, setConfirmReplaceOpen] = useState(false);
  const [importing, setImporting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inventory.filter(
      (i) =>
        !q ||
        i.name.toLowerCase().includes(q) ||
        i.brandName.toLowerCase().includes(q) ||
        i.genericName.toLowerCase().includes(q)
    );
  }, [inventory, search]);

  const validatedRows = useMemo(() => {
    if (rawRows.length === 0) return [];
    return validateImportRows(rawRows, mapping, inventory, profile.pharmacyType);
  }, [rawRows, mapping, inventory, profile.pharmacyType]);

  const importReadyRows = validatedRows.filter(
    (r) => r.errors.length === 0 && (!skipDuplicates || !r.isDuplicate)
  );
  const errorRowCount = validatedRows.filter((r) => r.errors.length > 0).length;
  const duplicateRowCount = validatedRows.filter((r) => r.isDuplicate).length;
  const inventoryLogs = auditLogs.filter((l) => l.entityType === 'inventory');

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setBrandName('');
    setGenericName('');
    setCategory(MEDICINE_CATEGORIES[0]);
    setAvailability('available');
    setManufacturer('');
    setPtr('');
    setPtc('');
    setMrp('');
    setIsPublished(true);
    setShowForm(false);
  };

  const openEdit = (item: InventoryItem) => {
    setEditingId(item.id);
    setName(item.name);
    setBrandName(item.brandName);
    setGenericName(item.genericName);
    setCategory(item.category);
    setAvailability(item.availability);
    setManufacturer(item.manufacturer ?? '');
    setPtr(item.ptr !== undefined ? String(item.ptr) : '');
    setPtc(item.ptc !== undefined ? String(item.ptc) : '');
    setMrp(item.mrp !== undefined ? String(item.mrp) : '');
    setIsPublished(item.isPublished);
    setShowForm(true);
    setTab('list');
  };

  const handleSaveManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      notify('Medicine name is required.', 'error');
      return;
    }
    setSaving(true);
    try {
      await saveInventoryItem(
        {
          name,
          brandName: brandName || name,
          genericName,
          category,
          availability,
          manufacturer: isHospital ? manufacturer : undefined,
          ptr: isHospital && ptr !== '' ? Number(ptr) : undefined,
          ptc: isHospital && ptc !== '' ? Number(ptc) : undefined,
          mrp: isHospital && mrp !== '' ? Number(mrp) : undefined,
          isPublished,
        },
        profile.pharmacyType,
        editingId ?? undefined
      );
      await onRefresh();
      notify(editingId ? 'Medicine updated.' : 'Medicine added to cloud inventory.', 'success');
      resetForm();
    } catch (err) {
      notify(getReadableErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await parseInventoryFile(file);
      setHeaders(parsed.headers);
      setRawRows(parsed.rows);
      setMapping(autoMapColumns(parsed.headers));
      notify(`Loaded ${parsed.rows.length} rows for preview.`, 'info');
    } catch (err) {
      notify(getReadableErrorMessage(err), 'error');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const executeImport = async () => {
    if (importReadyRows.length === 0) {
      notify('No valid rows ready to import.', 'error');
      return;
    }
    setImporting(true);
    try {
      const res = await bulkImportInventory(
        profile.pharmacyType,
        importReadyRows.map((r) => ({
          name: r.name,
          brandName: r.brandName,
          genericName: r.genericName,
          category: r.category,
          availability: r.availability,
          manufacturer: r.manufacturer,
          ptr: r.ptr,
          ptc: r.ptc,
          mrp: r.mrp,
        })),
        importMode,
        inventory.map((i) => i.id)
      );
      await onRefresh();
      notify(`Successfully ${importMode === 'replace' ? 'replaced inventory with' : 'imported'} ${res.imported} medicines.`, 'success');
      setRawRows([]);
      setHeaders([]);
      setConfirmReplaceOpen(false);
      setTab('list');
    } catch (err) {
      notify(getReadableErrorMessage(err), 'error');
    } finally {
      setImporting(false);
    }
  };

  const handleConfirmStockReview = async () => {
    try {
      await confirmInventoryFreshness();
      await onRefresh();
      notify('Stock review timestamp updated.', 'success');
    } catch (err) {
      notify(getReadableErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#114B38]">Medicine Inventory</h2>
          <p className="text-xs text-[#4A6058] tabular-nums">
            {inventory.length} medicines listed · Last updated: {formatDateTime(profile.lastInventoryUpdatedAt)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleConfirmStockReview}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#8DBD42] bg-[#8DBD42]/15 text-xs font-bold text-[#114B38] hover:bg-[#8DBD42]/25 cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Confirm Stock Current
          </button>
          <button
            type="button"
            onClick={() => { resetForm(); setShowForm(true); setTab('list'); }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#114B38] text-white text-xs font-bold hover:bg-[#0B3527] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Medicine
          </button>
        </div>
      </div>

      {inventory.length > 0 && freshness.isStale && (
        <div className="rounded-xl border border-[#F8BC4A] bg-[#F8BC4A]/20 p-4 flex items-start gap-3 text-sm text-[#5E3C00]">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Stock review reminder</p>
            <p className="mt-0.5">
              Visitors currently see an outdated-data notice because it has passed your {profile.inventoryUpdateIntervalDays}-day interval.
              Update entries or click <strong>Confirm Stock Current</strong> after checking shelves.
            </p>
          </div>
        </div>
      )}

      <div className="inline-flex items-center gap-1 p-1 bg-white border border-[#114B38]/12 rounded-xl">
        {(
          [
            ['list', `Directory (${inventory.length})`],
            ['import', 'Bulk CSV / Excel'],
            ['history', 'Update History'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              tab === id ? 'bg-[#114B38] text-white' : 'text-[#4A6058] hover:text-[#114B38]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'list' && (
        <div className="space-y-4">
          {showForm && (
            <form onSubmit={handleSaveManual} className="bg-white border border-[#114B38]/20 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-[#114B38]">{editingId ? 'Edit Medicine' : 'Manual Entry'}</h3>
                <button type="button" onClick={resetForm} className="text-[#4A6058] cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <label className="block">
                  <span className="text-xs font-bold text-[#114B38]">Medicine Name *</span>
                  <input type="text" required maxLength={160} value={name} onChange={(e) => setName(e.target.value)} className="mt-1.5 w-full px-3 py-2 text-sm rounded-lg border border-[#114B38]/18" />
                </label>
                <label className="block">
                  <span className="text-xs font-bold text-[#114B38]">Brand Name</span>
                  <input type="text" maxLength={160} value={brandName} onChange={(e) => setBrandName(e.target.value)} className="mt-1.5 w-full px-3 py-2 text-sm rounded-lg border border-[#114B38]/18" />
                </label>
                <label className="block">
                  <span className="text-xs font-bold text-[#114B38]">Generic / Salt Name</span>
                  <input type="text" maxLength={220} value={genericName} onChange={(e) => setGenericName(e.target.value)} className="mt-1.5 w-full px-3 py-2 text-sm rounded-lg border border-[#114B38]/18" />
                </label>
                <label className="block">
                  <span className="text-xs font-bold text-[#114B38]">Category</span>
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1.5 w-full px-3 py-2 text-sm rounded-lg border border-[#114B38]/18 bg-white">
                    {MEDICINE_CATEGORIES.map((c) => (<option key={c} value={c}>{c}</option>))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-bold text-[#114B38]">Availability Status</span>
                  <select value={availability} onChange={(e) => setAvailability(e.target.value as AvailabilityStatus)} className="mt-1.5 w-full px-3 py-2 text-sm rounded-lg border border-[#114B38]/18 bg-white">
                    <option value="available">Available</option>
                    <option value="unavailable">Unavailable</option>
                    <option value="unverified">Not recently verified</option>
                  </select>
                </label>
                {isHospital && (
                  <label className="block">
                    <span className="text-xs font-bold text-[#114B38]">Manufacturer</span>
                    <input type="text" maxLength={140} value={manufacturer} onChange={(e) => setManufacturer(e.target.value)} className="mt-1.5 w-full px-3 py-2 text-sm rounded-lg border border-[#114B38]/18" />
                  </label>
                )}
              </div>

              {isHospital && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#114B38]/10">
                  <label className="block">
                    <span className="text-xs font-bold text-[#114B38]">PTR (₹)</span>
                    <input type="number" min="0" step="0.01" value={ptr} onChange={(e) => setPtr(e.target.value)} className="mt-1.5 w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-[#114B38]/18" />
                  </label>
                  <label className="block">
                    <span className="text-xs font-bold text-[#114B38]">PTC (₹)</span>
                    <input type="number" min="0" step="0.01" value={ptc} onChange={(e) => setPtc(e.target.value)} className="mt-1.5 w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-[#114B38]/18" />
                  </label>
                  <label className="block">
                    <span className="text-xs font-bold text-[#114B38]">MRP (₹)</span>
                    <input type="number" min="0" step="0.01" value={mrp} onChange={(e) => setMrp(e.target.value)} className="mt-1.5 w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-[#114B38]/18" />
                  </label>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} className="w-4 h-4 accent-[#114B38]" />
                  Visible on public website
                </label>
                <div className="flex gap-2">
                  <button type="button" onClick={resetForm} className="px-4 py-2 rounded-lg border border-[#114B38]/20 text-xs font-semibold cursor-pointer">Cancel</button>
                  <button type="submit" disabled={saving} className="px-5 py-2 rounded-lg bg-[#114B38] text-white text-xs font-bold hover:bg-[#0B3527] disabled:opacity-60 cursor-pointer">
                    {saving ? 'Saving…' : 'Save Medicine'}
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-[#4A6058] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search medicines…"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#114B38]/15 bg-white"
            />
          </div>

          <div className="bg-white border border-[#114B38]/12 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead className="bg-[#FDF2E4]/80 border-b border-[#114B38]/10 text-xs font-bold text-[#114B38]">
                  <tr>
                    <th className="py-3 px-4">Medicine</th>
                    <th className="py-3 px-4">Generic / Salt</th>
                    <th className="py-3 px-4">Category</th>
                    {isHospital && (
                      <>
                        <th className="py-3 px-4 text-right">PTR</th>
                        <th className="py-3 px-4 text-right">PTC</th>
                        <th className="py-3 px-4 text-right">MRP</th>
                      </>
                    )}
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#114B38]/8">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={isHospital ? 8 : 5} className="py-10 text-center text-sm text-[#4A6058]">
                        {inventory.length === 0 ? 'No medicines listed yet. Add manually or upload a CSV / Excel file.' : 'No medicines match your search.'}
                      </td>
                    </tr>
                  ) : (
                    filtered.map((item) => (
                      <tr key={item.id} className="hover:bg-[#FDF2E4]/35">
                        <td className="py-2.5 px-4">
                          <p className="font-bold text-[#114B38]">{item.name}</p>
                          <p className="text-xs text-[#4A6058]">{item.brandName}</p>
                        </td>
                        <td className="py-2.5 px-4 text-xs text-[#4A6058]">{item.genericName || '—'}</td>
                        <td className="py-2.5 px-4 text-xs text-[#4A6058]">{item.category}</td>
                        {isHospital && (
                          <>
                            <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums">{formatCurrencyINR(item.ptr)}</td>
                            <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums">{formatCurrencyINR(item.ptc)}</td>
                            <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums">{formatCurrencyINR(item.mrp)}</td>
                          </>
                        )}
                        <td className="py-2.5 px-4 text-xs font-semibold">
                          {item.availability === 'available' ? 'Available' : item.availability === 'unavailable' ? 'Unavailable' : 'Unverified'}
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          <button type="button" onClick={() => openEdit(item)} className="p-1.5 text-[#4A6058] hover:text-[#114B38] cursor-pointer" aria-label="Edit medicine">
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await deleteInventoryItem(item.id, item.name);
                                await onRefresh();
                                notify('Medicine deleted.', 'success');
                              } catch (err) {
                                notify(getReadableErrorMessage(err), 'error');
                              }
                            }}
                            className="p-1.5 text-[#8F2D1D] cursor-pointer"
                            aria-label="Delete medicine"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'import' && (
        <div className="bg-white border border-[#114B38]/12 rounded-2xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-xl font-bold text-[#114B38]">Bulk CSV / Excel Upload</h3>
              <p className="text-xs text-[#4A6058] mt-1">Preview, map columns, catch duplicates, and validate errors before publishing.</p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => downloadSampleTemplate(profile.pharmacyType)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#114B38]/20 text-xs font-semibold text-[#114B38] hover:bg-[#FDF2E4] cursor-pointer">
                <Download className="w-3.5 h-3.5" /> Download Template
              </button>
              <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" onChange={handleFilePick} className="hidden" />
              <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#114B38] text-white text-xs font-bold hover:bg-[#0B3527] cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Select CSV / Excel
              </button>
            </div>
          </div>

          {rawRows.length > 0 && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-4 border-t border-[#114B38]/10">
                {(
                  [
                    ['name', 'Medicine Name *'],
                    ['brandName', 'Brand Name'],
                    ['genericName', 'Generic / Salt'],
                    ['category', 'Category'],
                    ['availability', 'Availability'],
                    ...(isHospital
                      ? ([['manufacturer', 'Manufacturer'], ['ptr', 'PTR'], ['ptc', 'PTC'], ['mrp', 'MRP']] as const)
                      : []),
                  ] as Array<[keyof ColumnMapping, string]>
                ).map(([key, label]) => (
                  <label key={key} className="block">
                    <span className="text-[11px] font-bold text-[#114B38]">{label}</span>
                    <select value={mapping[key]} onChange={(e) => setMapping((prev) => ({ ...prev, [key]: e.target.value }))} className="mt-1 w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#114B38]/18 bg-white">
                      <option value="">— Ignore —</option>
                      {headers.map((h) => (<option key={h} value={h}>{h}</option>))}
                    </select>
                  </label>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 text-xs bg-[#FDF2E4]/70 rounded-xl p-4">
                <div className="flex flex-wrap gap-4 tabular-nums">
                  <span className="font-bold text-[#114B38]">Ready: {importReadyRows.length}</span>
                  <span className="font-semibold text-[#8A5A00]">Duplicates: {duplicateRowCount}</span>
                  <span className="font-semibold text-[#8F2D1D]">Errors: {errorRowCount}</span>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" checked={skipDuplicates} onChange={(e) => setSkipDuplicates(e.target.checked)} className="accent-[#114B38]" />
                    Skip duplicates
                  </label>
                  <select value={importMode} onChange={(e) => setImportMode(e.target.value as 'append' | 'replace')} className="px-2.5 py-1.5 rounded-lg border border-[#114B38]/18 bg-white font-semibold">
                    <option value="append">Add to existing inventory</option>
                    <option value="replace">Replace entire inventory</option>
                  </select>
                </div>
              </div>

              <div className="max-h-72 overflow-y-auto border border-[#114B38]/12 rounded-xl">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#FDF2E4] sticky top-0 border-b border-[#114B38]/10">
                    <tr>
                      <th className="py-2 px-3">Row</th>
                      <th className="py-2 px-3">Medicine</th>
                      <th className="py-2 px-3">Generic</th>
                      <th className="py-2 px-3">Status</th>
                      <th className="py-2 px-3">Validation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#114B38]/8">
                    {validatedRows.slice(0, 100).map((r) => (
                      <tr key={r.rowNumber}>
                        <td className="py-2 px-3 font-mono tabular-nums">{r.rowNumber}</td>
                        <td className="py-2 px-3 font-semibold text-[#114B38]">{r.name || '—'}</td>
                        <td className="py-2 px-3 text-[#4A6058]">{r.genericName || '—'}</td>
                        <td className="py-2 px-3">{r.availability}</td>
                        <td className="py-2 px-3">
                          {r.errors.length > 0 ? (
                            <span className="text-[#8F2D1D] font-semibold">{r.errors.join('; ')}</span>
                          ) : r.isDuplicate ? (
                            <span className="text-[#8A5A00] font-semibold">Duplicate</span>
                          ) : (
                            <span className="text-[#114B38] font-semibold">Ready</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => { setRawRows([]); setHeaders([]); }} className="px-4 py-2 rounded-lg border border-[#114B38]/20 text-xs font-semibold cursor-pointer">Clear Preview</button>
                <button
                  type="button"
                  disabled={importing || importReadyRows.length === 0}
                  onClick={() => { if (importMode === 'replace') setConfirmReplaceOpen(true); else void executeImport(); }}
                  className="px-5 py-2 rounded-lg bg-[#114B38] text-white text-xs font-bold hover:bg-[#0B3527] disabled:opacity-50 cursor-pointer"
                >
                  {importing ? 'Publishing…' : `Confirm & Publish (${importReadyRows.length})`}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'history' && (
        <div className="bg-white border border-[#114B38]/12 rounded-2xl p-6">
          <h3 className="font-display text-lg font-bold text-[#114B38] mb-4">Inventory Update History</h3>
          {inventoryLogs.length === 0 ? (
            <p className="text-sm text-[#4A6058]">No inventory audit events recorded yet.</p>
          ) : (
            <div className="divide-y divide-[#114B38]/8">
              {inventoryLogs.map((log) => (
                <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-sm">
                  <div>
                    <p className="font-semibold text-[#114B38]">{log.summary}</p>
                    <p className="text-xs text-[#4A6058]">{log.actorEmail || log.actorUid}</p>
                  </div>
                  <span className="text-xs font-mono text-[#4A6058] tabular-nums">{formatDateTime(log.createdAt)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {confirmReplaceOpen && (
        <div className="fixed inset-0 z-50 bg-[#0B3527]/50 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-2xl p-6 border border-[#114B38]/15 space-y-4">
            <h3 className="font-display text-xl font-bold text-[#8F2D1D]">Replace Entire Inventory?</h3>
            <p className="text-sm text-[#4A6058]">
              This removes all {inventory.length} existing medicines and publishes {importReadyRows.length} new rows from your file.
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmReplaceOpen(false)} className="px-4 py-2 rounded-lg border border-[#114B38]/20 text-xs font-semibold cursor-pointer">Cancel</button>
              <button type="button" disabled={importing} onClick={executeImport} className="px-4 py-2 rounded-lg bg-[#8F2D1D] text-white text-xs font-bold cursor-pointer">
                {importing ? 'Replacing…' : 'Confirm Replace'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
