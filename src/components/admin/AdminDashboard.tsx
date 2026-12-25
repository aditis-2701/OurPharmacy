import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Store,
  FileText,
  UserCheck,
  Pill,
  Palette,
  QrCode,
  Bell,
  Eye,
  LogOut,
  Menu,
  X,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Database,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Timestamp } from 'firebase/firestore';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import type {
  AuditLog,
  InventoryItem,
  Licence,
  LicenceDoc,
  Pharmacist,
  StoreProfile,
  StoreSettings,
} from '@/src/types/pharma';
import {
  clearStoreForProduction,
  getAdminStoreBundle,
  quickUpdateAvailability,
  seedDemoStoreDataToCloud,
} from '@/src/lib/firestoreApi';
import { getReadableErrorMessage } from '@/src/lib/firebase';
import {
  computeStoreCompletion,
  daysUntilDateString,
  formatDate,
  formatDateTime,
  getInventoryFreshness,
} from '@/src/lib/utils';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { BrandMark } from '@/src/components/common/BrandMark';
import { PageLoader } from '@/src/components/common/Skeletons';
import { PharmacyWebsite } from '@/src/components/store/PharmacyWebsite';
import { ProfileManager } from './ProfileManager';
import { LicenceManager } from './LicenceManager';
import { PharmacistManager } from './PharmacistManager';
import { InventoryManager } from './InventoryManager';
import { CustomizationPanel } from './CustomizationPanel';
import { QrManager } from './QrManager';

type TabKey = 'overview' | 'profile' | 'licences' | 'pharmacists' | 'inventory' | 'customize' | 'qr' | 'alerts';

interface Props {
  onBackToWebsite: () => void;
}

export function AdminDashboard({ onBackToWebsite }: Props) {
  const { firebaseUser, logout } = useAuth();
  const { notify } = useToast();
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [previewing, setPreviewing] = useState(false);

  const [profile, setProfile] = useState<StoreProfile | null>(null);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [licences, setLicences] = useState<Licence[]>([]);
  const [licenceDocs, setLicenceDocs] = useState<LicenceDoc[]>([]);
  const [pharmacists, setPharmacists] = useState<Pharmacist[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [seeding, setSeeding] = useState<'retail' | 'hospital' | 'clear' | null>(null);
  const [confirmAction, setConfirmAction] = useState<'retail' | 'hospital' | 'clear' | null>(null);
  const [quickQuery, setQuickQuery] = useState('');
  const [quickBusyId, setQuickBusyId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setError(null);
      const bundle = await getAdminStoreBundle();
      setProfile(bundle.profile);
      setSettings(bundle.settings);
      setLicences(bundle.licences);
      setLicenceDocs(bundle.licenceDocs);
      setPharmacists(bundle.pharmacists);
      setInventory(bundle.inventory);
      setAuditLogs(bundle.auditLogs);
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const executeConfirmAction = async () => {
    const action = confirmAction;
    if (!action) return;
    setConfirmAction(null);
    try {
      setSeeding(action);
      if (action === 'clear') {
        await clearStoreForProduction({
          existingLicenceIds: licences.map((l) => l.id),
          existingPharmacistIds: pharmacists.map((p) => p.id),
          existingInventoryIds: inventory.map((i) => i.id),
        });
        await refresh();
        notify('All demo data cleared. Ready for verified store details.', 'success');
      } else {
        await seedDemoStoreDataToCloud({
          mode: action,
          existingLicenceIds: licences.map((l) => l.id),
          existingPharmacistIds: pharmacists.map((p) => p.id),
          existingInventoryIds: inventory.map((i) => i.id),
        });
        await refresh();
        notify(
          `Demo ${action === 'hospital' ? 'hospital' : 'retail'} data saved to Cloud Firestore.`,
          'success'
        );
      }
    } catch (err) {
      notify(getReadableErrorMessage(err), 'error');
    } finally {
      setSeeding(null);
    }
  };

  const handleQuickStatus = async (item: InventoryItem, next: InventoryItem['availability']) => {
    if (item.availability === next) return;
    const prevStatus = item.availability;
    const prevUpdatedAt = profile?.lastInventoryUpdatedAt ?? null;
    setQuickBusyId(item.id);

    // Optimistic UI update so toggles feel instantaneous
    setInventory((prev) =>
      prev.map((row) => (row.id === item.id ? { ...row, availability: next } : row))
    );
    setProfile((prev) => (prev ? { ...prev, lastInventoryUpdatedAt: Timestamp.now() } : prev));

    try {
      await quickUpdateAvailability(item.id, item.name, next);
      notify(`${item.name} marked ${next === 'unverified' ? 'pending' : next}.`, 'success');
    } catch (err) {
      // Revert optimistic state on error
      setInventory((prev) =>
        prev.map((row) => (row.id === item.id ? { ...row, availability: prevStatus } : row))
      );
      setProfile((prev) => (prev ? { ...prev, lastInventoryUpdatedAt: prevUpdatedAt } : prev));
      notify(getReadableErrorMessage(err), 'error');
    } finally {
      setQuickBusyId(null);
    }
  };

  const quickFiltered = useMemo(() => {
    const q = quickQuery.trim().toLowerCase();
    const list = q
      ? inventory.filter(
          (i) =>
            i.name.toLowerCase().includes(q) ||
            i.genericName.toLowerCase().includes(q) ||
            i.category.toLowerCase().includes(q)
        )
      : inventory;
    return list.slice(0, 6);
  }, [inventory, quickQuery]);

  const completion = useMemo(
    () => (profile ? computeStoreCompletion(profile, licences.length, pharmacists.length, inventory.length) : { percent: 0, missing: [] }),
    [profile, licences.length, pharmacists.length, inventory.length]
  );

  const freshness = useMemo(
    () => getInventoryFreshness(profile?.lastInventoryUpdatedAt, profile?.inventoryUpdateIntervalDays || 7),
    [profile]
  );

  const reminders = useMemo(() => {
    const items: Array<{ id: string; severity: 'warn' | 'info' | 'urgent'; title: string; detail: string; actionTab: TabKey }> = [];
    if (!profile) return items;

    if (inventory.length > 0 && freshness.isStale) {
      items.push({
        id: 'stock-stale',
        severity: 'warn',
        title: 'Weekly stock update due',
        detail:
          freshness.daysOld === null
            ? 'No verified stock review timestamp recorded yet.'
            : `Last updated ${freshness.daysOld} days ago (target: every ${profile.inventoryUpdateIntervalDays} days).`,
        actionTab: 'inventory',
      });
    }

    const warnDays = settings?.licenceExpiryWarnDays ?? 30;
    for (const lic of licences) {
      const left = daysUntilDateString(lic.validUntil);
      if (left !== null && left < 0) {
        items.push({
          id: `lic-exp-${lic.id}`,
          severity: 'urgent',
          title: `Licence ${lic.licenceNumber} expired`,
          detail: `Validity ended on ${lic.validUntil}. Upload renewed licence details.`,
          actionTab: 'licences',
        });
      } else if (left !== null && left <= warnDays) {
        items.push({
          id: `lic-warn-${lic.id}`,
          severity: 'warn',
          title: `Licence ${lic.licenceNumber} expiring in ${left} days`,
          detail: `Valid until ${lic.validUntil}. Prepare renewal documentation.`,
          actionTab: 'licences',
        });
      }
    }

    const unverifiedPharmacists = pharmacists.filter((p) => !p.isVerified);
    if (unverifiedPharmacists.length > 0) {
      items.push({
        id: 'ph-unverified',
        severity: 'info',
        title: `${unverifiedPharmacists.length} pharmacist record(s) awaiting verification`,
        detail: 'Unverified records remain hidden from the public website until verified.',
        actionTab: 'pharmacists',
      });
    }

    if (completion.missing.length > 0) {
      items.push({
        id: 'profile-incomplete',
        severity: 'info',
        title: `Profile ${completion.percent}% complete`,
        detail: `Next: ${completion.missing.slice(0, 3).join(', ')}${completion.missing.length > 3 ? '…' : ''}.`,
        actionTab: completion.missing.includes('Drug licence entry')
          ? 'licences'
          : completion.missing.includes('Registered pharmacist record')
          ? 'pharmacists'
          : 'profile',
      });
    }

    return items;
  }, [profile, freshness, licences, pharmacists, settings, completion, inventory.length]);

  const inventoryChartData = useMemo(() => {
    const counts = { available: 0, unavailable: 0, unverified: 0 };
    for (const item of inventory) counts[item.availability] += 1;
    return [
      { name: 'Available', count: counts.available, fill: '#172D40' },
      { name: 'Unavailable', count: counts.unavailable, fill: '#F38A70' },
      { name: 'Unverified', count: counts.unverified, fill: '#F8BC4A' },
    ];
  }, [inventory]);

  if (loading) return <PageLoader label="Loading store dashboard from cloud…" />;

  if (error || !profile || !settings) {
    return (
      <div className="min-h-screen bg-[#F6F5F0] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#172D40]/12 rounded-2xl p-8 text-center">
          <AlertTriangle className="w-10 h-10 text-[#8F2D1D] mx-auto mb-3" />
          <h1 className="font-display text-2xl font-bold text-[#172D40] mb-2">Dashboard Unavailable</h1>
          <p className="text-sm text-[#71808A] mb-6">{error || 'Store data could not be loaded.'}</p>
          <div className="flex justify-center gap-3">
            <button type="button" onClick={onBackToWebsite} className="px-4 py-2 rounded-lg bg-[#172D40] text-white text-sm font-semibold cursor-pointer">
              Back to Website
            </button>
            <button type="button" onClick={() => void refresh()} className="px-4 py-2 rounded-lg border border-[#172D40]/20 text-sm font-semibold cursor-pointer">
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Live Draft Preview Mode
  if (previewing) {
    return (
      <PharmacyWebsite
        onAdminLogin={() => setPreviewing(false)}
        onExitPreview={() => setPreviewing(false)}
        previewBundle={{
          profile,
          licences: licences.filter((l) => l.isPublished),
          pharmacists: pharmacists.filter((p) => p.isPublished && p.isActive && p.isVerified),
          inventory: inventory.filter((i) => i.isPublished),
        }}
      />
    );
  }

  const navItems: Array<{ key: TabKey; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'profile', label: 'Store Details', icon: Store },
    { key: 'licences', label: 'Drug Licences', icon: FileText },
    { key: 'pharmacists', label: 'Pharmacist', icon: UserCheck },
    { key: 'inventory', label: 'Medicines', icon: Pill },
    { key: 'customize', label: 'Customization', icon: Palette },
    { key: 'qr', label: 'QR Code', icon: QrCode },
    { key: 'alerts', label: 'Reminders', icon: Bell, badge: reminders.length || undefined },
  ];

  const verifiedPharmacists = pharmacists.filter((p) => p.isVerified && p.isActive).length;
  const publishedLicences = licences.filter((l) => l.isPublished).length;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#172D40] text-white">
      <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandMark className="w-7 h-7 shrink-0" color="#FFFFFF" accent="#287C78" />
          <div className="min-w-0">
            <p className="font-display text-base font-bold leading-tight truncate">{profile.name}</p>
            <p className="text-[11px] text-white/65 truncate">Owner Dashboard</p>
          </div>
        </div>
        <button type="button" onClick={() => setDrawerOpen(false)} className="lg:hidden text-white/80 cursor-pointer">
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => { setActiveTab(item.key); setDrawerOpen(false); }}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                active ? 'bg-white/14 text-white' : 'text-white/75 hover:text-white hover:bg-white/8'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </span>
              {item.badge ? (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#F8BC4A] text-[#243746] tabular-nums">
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      <div className="px-4 py-4 border-t border-white/10 space-y-2 text-xs">
        <p className="px-3 font-semibold text-[#F8BC4A]">
          {profile.isDemo ? 'DEMO MODE · SAMPLE DATA' : 'LIVE STORE CONFIG'}
        </p>
        <p className="px-3 text-white/60 truncate">{firebaseUser?.email}</p>
        <button
          type="button"
          onClick={async () => { await logout(); onBackToWebsite(); }}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-white/75 hover:text-white hover:bg-white/8 font-semibold cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F5F0] flex">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 max-w-[85vw] h-full">{sidebarContent}</div>
          <div className="flex-1 bg-black/40" onClick={() => setDrawerOpen(false)} />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-[#F6F5F0]/95 backdrop-blur-sm border-b border-[#172D40]/10 px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#172D40]/15 text-[#172D40] cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <p className="text-xs font-semibold text-[#71808A] truncate">
              {profile.pharmacyType === 'hospital' ? 'Hospital Pharmacy' : 'Retail Pharmacy'}
              <span aria-hidden="true"> / </span>
              <span className="text-[#172D40]">{navItems.find((n) => n.key === activeTab)?.label}</span>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void refresh()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#172D40]/18 bg-white text-xs font-semibold text-[#172D40] hover:bg-[#F6F5F0] cursor-pointer"
              title="Refresh from Cloud Firestore"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sync</span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewing(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#172D40] text-white text-xs font-bold hover:bg-[#0F1E2A] whitespace-nowrap cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              Preview Website
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-3xl font-bold text-[#172D40]">Dashboard Overview</h1>
                  <p className="text-sm text-[#71808A]">
                    Manage {profile.name} — all updates save directly to Firebase Firestore &amp; Storage.
                  </p>
                </div>
              </div>

              <div className="bg-white border border-[#172D40]/12 rounded-2xl p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Database className="w-5 h-5 text-[#172D40] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-display text-base font-bold text-[#172D40]">
                      Demonstration Controls
                    </p>
                    <p className="text-xs text-[#71808A] mt-0.5 max-w-xl">
                      Reset Firebase to the sample OurPharma Lucknow demo dataset (28 medicines, 7 categories, demo-only licences &amp; pharmacist) or clear all demo records before delivering to a paying pharmacy.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={seeding !== null}
                    onClick={() => setConfirmAction('retail')}
                    className="px-4 py-2 rounded-lg bg-[#172D40] text-white text-xs font-bold hover:bg-[#0F1E2A] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {seeding === 'retail' ? 'Resetting…' : 'Reset Retail Demo'}
                  </button>
                  <button
                    type="button"
                    disabled={seeding !== null}
                    onClick={() => setConfirmAction('hospital')}
                    className="px-4 py-2 rounded-lg border border-[#172D40]/20 text-[#172D40] text-xs font-bold hover:bg-[#F6F5F0] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {seeding === 'hospital' ? 'Resetting…' : 'Load Hospital Demo'}
                  </button>
                  <button
                    type="button"
                    disabled={seeding !== null}
                    onClick={() => setConfirmAction('clear')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#F38A70]/60 text-[#8F2D1D] text-xs font-bold hover:bg-[#F38A70]/12 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {seeding === 'clear' ? 'Clearing…' : 'Clear Demo'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-[#172D40]/12 rounded-xl p-5">
                  <p className="text-xs font-semibold text-[#71808A]">Profile Completion</p>
                  <p className="font-display text-2xl font-bold text-[#172D40] mt-1 tabular-nums">{completion.percent}%</p>
                  <div className="h-1.5 bg-[#F6F5F0] rounded-full mt-3 overflow-hidden">
                    <div className="h-full bg-[#287C78] rounded-full transition-all" style={{ width: `${completion.percent}%` }} />
                  </div>
                </div>
                <div className="bg-white border border-[#172D40]/12 rounded-xl p-5">
                  <p className="text-xs font-semibold text-[#71808A]">Website Status</p>
                  <p className="font-display text-2xl font-bold text-[#172D40] mt-1">
                    {profile.isPublished ? 'Published' : 'Draft'}
                  </p>
                  <p className="text-xs text-[#71808A] mt-2">
                    {profile.isPublished ? 'Visible to visitors' : 'Hidden until published'}
                  </p>
                </div>
                <div className="bg-white border border-[#172D40]/12 rounded-xl p-5">
                  <p className="text-xs font-semibold text-[#71808A]">Licences &amp; Pharmacist</p>
                  <p className="font-display text-2xl font-bold text-[#172D40] mt-1 tabular-nums">
                    {publishedLicences} / {verifiedPharmacists}
                  </p>
                  <p className="text-xs text-[#71808A] mt-2">Published licences / Verified</p>
                </div>
                <div className="bg-white border border-[#172D40]/12 rounded-xl p-5">
                  <p className="text-xs font-semibold text-[#71808A]">Listed Medicines</p>
                  <p className="font-display text-2xl font-bold text-[#172D40] mt-1 tabular-nums">{inventory.length}</p>
                  <p className="text-xs text-[#71808A] mt-2 tabular-nums">
                    {inventory.length === 0
                      ? 'Add medicines to begin'
                      : freshness.isStale
                      ? 'Stock review overdue'
                      : freshness.nextDueDate
                      ? `Next review: ${formatDate(freshness.nextDueDate)}`
                      : 'Review pending'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white border border-[#172D40]/12 rounded-2xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-display text-lg font-bold text-[#172D40]">Reminders &amp; Action Items</h2>
                    <span className="text-xs text-[#71808A] tabular-nums">{reminders.length} open</span>
                  </div>
                  {reminders.length === 0 ? (
                    <div className="py-8 text-center text-sm text-[#71808A]">
                      <CheckCircle2 className="w-7 h-7 text-[#287C78] mx-auto mb-2" />
                      Everything is up to date!
                    </div>
                  ) : (
                    <div className="divide-y divide-[#172D40]/8">
                      {reminders.map((r) => (
                        <div key={r.id} className="py-3.5 flex items-start justify-between gap-3">
                          <div>
                            <p className={`text-sm font-bold ${r.severity === 'urgent' ? 'text-[#8F2D1D]' : r.severity === 'warn' ? 'text-[#8A5A00]' : 'text-[#172D40]'}`}>
                              {r.title}
                            </p>
                            <p className="text-xs text-[#71808A] mt-0.5">{r.detail}</p>
                          </div>
                          <button type="button" onClick={() => setActiveTab(r.actionTab)} className="text-xs font-bold text-[#172D40] underline whitespace-nowrap shrink-0 cursor-pointer">
                            Open
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-5 bg-white border border-[#172D40]/12 rounded-2xl p-6">
                  <h2 className="font-display text-lg font-bold text-[#172D40] mb-1">Inventory Breakdown</h2>
                  <p className="text-xs text-[#71808A] mb-4">Last update: {formatDateTime(profile.lastInventoryUpdatedAt)}</p>
                  {inventory.length === 0 ? (
                    <div className="h-44 flex flex-col items-center justify-center text-center text-xs text-[#71808A]">
                      <Pill className="w-6 h-6 text-[#172D40]/30 mb-2" />
                      No medicines added yet.
                    </div>
                  ) : (
                    <div className="h-48 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={inventoryChartData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                          <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#71808A' }} axisLine={false} tickLine={false} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#71808A' }} axisLine={false} tickLine={false} />
                          <Tooltip cursor={{ fill: 'rgba(17,75,56,0.06)' }} />
                          <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                            {inventoryChartData.map((entry, idx) => (
                              <Cell key={idx} fill={entry.fill} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-white border border-[#172D40]/12 rounded-2xl p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#172D40]">Quick Inventory Update</h2>
                    <p className="text-xs text-[#71808A]">
                      Toggle availability right here — changes update the public directory immediately via Firebase.
                    </p>
                  </div>
                  <div className="relative sm:w-64">
                    <Search className="w-3.5 h-3.5 text-[#71808A] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={quickQuery}
                      onChange={(e) => setQuickQuery(e.target.value)}
                      placeholder="Find medicine…"
                      className="w-full pl-8 pr-3 py-2 text-xs rounded-lg border border-[#172D40]/18 bg-[#F6F5F0]/35 focus:outline-none focus:border-[#172D40]"
                    />
                  </div>
                </div>
                {quickFiltered.length === 0 ? (
                  <p className="text-xs text-[#71808A] py-4">No medicines match. Use the Medicines tab or load demo data.</p>
                ) : (
                  <div className="divide-y divide-[#172D40]/8">
                    {quickFiltered.map((item) => (
                      <div key={item.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#172D40] truncate">{item.name}</p>
                          <p className="text-xs text-[#71808A] truncate">{item.category} · {item.genericName}</p>
                        </div>
                        <div className="inline-flex items-center gap-1 p-1 bg-[#F6F5F0] rounded-lg shrink-0">
                          {(['available', 'unavailable', 'unverified'] as const).map((status) => (
                            <button
                              key={status}
                              type="button"
                              disabled={quickBusyId === item.id}
                              onClick={() => void handleQuickStatus(item, status)}
                              className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer capitalize ${
                                item.availability === status
                                  ? status === 'available'
                                    ? 'bg-[#172D40] text-white'
                                    : status === 'unavailable'
                                    ? 'bg-[#F38A70] text-white'
                                    : 'bg-[#F8BC4A] text-[#243746]'
                                  : 'text-[#71808A] hover:text-[#172D40]'
                              }`}
                            >
                              {status === 'unverified' ? 'Pending' : status}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Edit Store Details', tab: 'profile' as TabKey, icon: Store },
                  { label: 'Manage Licences', tab: 'licences' as TabKey, icon: FileText },
                  { label: 'Update Medicines', tab: 'inventory' as TabKey, icon: Pill },
                  { label: 'Download QR Code', tab: 'qr' as TabKey, icon: QrCode },
                ].map((q) => {
                  const Icon = q.icon;
                  return (
                    <button
                      key={q.label}
                      type="button"
                      onClick={() => setActiveTab(q.tab)}
                      className="flex items-center gap-2.5 p-4 bg-white border border-[#172D40]/12 hover:border-[#172D40]/35 rounded-xl text-sm font-bold text-[#172D40] cursor-pointer"
                    >
                      <Icon className="w-4 h-4 text-[#287C78]" />
                      {q.label}
                    </button>
                  );
                })}
              </div>

              <div className="bg-white border border-[#172D40]/12 rounded-2xl p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Clock className="w-4 h-4 text-[#172D40]" />
                  <h2 className="font-display text-lg font-bold text-[#172D40]">Recent Activity</h2>
                </div>
                {auditLogs.length === 0 ? (
                  <p className="text-sm text-[#71808A]">No changes logged yet.</p>
                ) : (
                  <div className="divide-y divide-[#172D40]/8">
                    {auditLogs.slice(0, 8).map((log) => (
                      <div key={log.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                        <span className="font-semibold text-[#243746]">{log.summary}</span>
                        <span className="font-mono text-[#71808A] tabular-nums">{formatDateTime(log.createdAt)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'profile' && <ProfileManager profile={profile} onRefresh={refresh} />}
          {activeTab === 'licences' && (
            <LicenceManager
              defaultHolderName={profile.licenceHolderName ?? ''}
              defaultAddress={[profile.address, profile.city, profile.state, profile.pincode].filter(Boolean).join(', ')}
              licences={licences}
              licenceDocs={licenceDocs}
              onRefresh={refresh}
            />
          )}
          {activeTab === 'pharmacists' && <PharmacistManager pharmacists={pharmacists} onRefresh={refresh} />}
          {activeTab === 'inventory' && (
            <InventoryManager profile={profile} inventory={inventory} auditLogs={auditLogs} onRefresh={refresh} />
          )}
          {activeTab === 'customize' && (
            <CustomizationPanel profile={profile} settings={settings} onRefresh={refresh} />
          )}
          {activeTab === 'qr' && (
            <QrManager profile={profile} settings={settings} onPreviewWebsite={() => setPreviewing(true)} />
          )}
          {activeTab === 'alerts' && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-bold text-[#172D40]">Reminders</h2>
              {reminders.length === 0 ? (
                <div className="bg-white border border-[#172D40]/12 rounded-2xl p-10 text-center text-sm text-[#71808A]">
                  No pending reminders.
                </div>
              ) : (
                <div className="space-y-3">
                  {reminders.map((r) => (
                    <div key={r.id} className="bg-white border border-[#172D40]/12 rounded-xl p-5 flex items-center justify-between gap-4">
                      <div>
                        <p className="font-bold text-[#172D40] text-sm">{r.title}</p>
                        <p className="text-xs text-[#71808A] mt-1">{r.detail}</p>
                      </div>
                      <button type="button" onClick={() => setActiveTab(r.actionTab)} className="px-4 py-2 rounded-lg bg-[#172D40] text-white text-xs font-bold shrink-0 cursor-pointer">
                        Review
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Confirmation Dialog for Reset / Clear Demo Data */}
      <AnimatePresence>
        {confirmAction && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setConfirmAction(null)}
              className="absolute inset-0 bg-[#0F1E2A]/45"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.2 }}
              className="relative max-w-md w-full bg-white border border-[#172D40]/12 rounded-2xl p-6 sm:p-7"
              role="alertdialog"
              aria-modal="true"
            >
              <h3 className="font-display text-2xl font-bold text-[#172D40]">
                {confirmAction === 'clear'
                  ? 'Clear all demo data?'
                  : `Load ${confirmAction === 'hospital' ? 'Hospital' : 'Retail'} demo dataset?`}
              </h3>
              <p className="text-sm text-[#71808A] mt-2 leading-relaxed">
                {confirmAction === 'clear'
                  ? 'This deletes all current licences, pharmacists, and medicine entries in Firebase and sets the website back to unpublished draft mode so you can enter verified client details.'
                  : 'This replaces the current profile, licences, pharmacists, and medicine list in Firebase with clearly marked sample demonstration data.'}
              </p>
              <div className="flex justify-end gap-2.5 mt-6">
                <button
                  type="button"
                  onClick={() => setConfirmAction(null)}
                  className="px-4 py-2 rounded-lg border border-[#172D40]/20 text-xs font-bold text-[#172D40] hover:bg-[#F6F5F0] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void executeConfirmAction()}
                  className={`px-4 py-2 rounded-lg text-xs font-bold text-white cursor-pointer ${
                    confirmAction === 'clear' ? 'bg-[#8F2D1D] hover:opacity-90' : 'bg-[#172D40] hover:bg-[#0F1E2A]'
                  }`}
                >
                  {confirmAction === 'clear' ? 'Yes, clear demo data' : 'Yes, load demo data'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
