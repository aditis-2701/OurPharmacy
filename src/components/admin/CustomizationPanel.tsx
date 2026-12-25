import React, { useState } from 'react';
import { Save } from 'lucide-react';
import type { SectionsVisible, StoreProfile, StoreSettings } from '@/src/types/pharma';
import { DEFAULT_SECTIONS_VISIBLE } from '@/src/types/pharma';
import { updateStoreProfile, updateStoreSettings } from '@/src/lib/firestoreApi';
import { getReadableErrorMessage } from '@/src/lib/firebase';
import { useToast } from '@/src/contexts/ToastContext';

const APPROVED_PALETTES = [
  { name: 'Forest & Fresh Green', primary: '#114B38', accent: '#8DBD42' },
  { name: 'Deep Pine & Soft Orange', primary: '#174A3E', accent: '#F8BC4A' },
  { name: 'Herb Garden & Coral', primary: '#20513D', accent: '#F38A70' },
  { name: 'Dark Sage & Leaf', primary: '#1D4234', accent: '#79B443' },
] as const;

interface Props {
  profile: StoreProfile;
  settings: StoreSettings;
  onRefresh: () => Promise<void>;
}

export function CustomizationPanel({ profile, settings, onRefresh }: Props) {
  const { notify } = useToast();
  const [welcomeMessage, setWelcomeMessage] = useState(profile.welcomeMessage ?? '');
  const [primary, setPrimary] = useState(profile.brandPrimaryColor || '#114B38');
  const [accent, setAccent] = useState(profile.brandAccentColor || '#8DBD42');
  const [sections, setSections] = useState<SectionsVisible>({
    ...DEFAULT_SECTIONS_VISIBLE,
    ...(profile.sectionsVisible ?? {}),
  });
  const [intervalDays, setIntervalDays] = useState(profile.inventoryUpdateIntervalDays || 7);
  const [expiryWarnDays, setExpiryWarnDays] = useState(settings.licenceExpiryWarnDays || 30);
  const [customDomain, setCustomDomain] = useState(settings.customDomain ?? '');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateStoreProfile({
        welcomeMessage,
        brandPrimaryColor: primary,
        brandAccentColor: accent,
        sectionsVisible: sections,
        inventoryUpdateIntervalDays: intervalDays,
      });
      await updateStoreSettings({
        customDomain,
        reminderIntervalDays: intervalDays,
        licenceExpiryWarnDays: expiryWarnDays,
      });
      await onRefresh();
      notify('Website customization saved to cloud.', 'success');
    } catch (err) {
      notify(getReadableErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#114B38]">Website Customization</h2>
        <p className="text-sm text-[#4A6058]">
          Adjust your welcome copy, approved color palette, visible sections, custom domain, and reminder intervals.
        </p>
      </div>

      <div className="bg-white border border-[#114B38]/12 rounded-2xl p-6 space-y-5">
        <label className="block">
          <span className="text-xs font-bold text-[#114B38]">Hero Welcome Message</span>
          <textarea
            rows={3}
            maxLength={600}
            value={welcomeMessage}
            onChange={(e) => setWelcomeMessage(e.target.value)}
            placeholder="Welcome patients and visitors to your pharmacy."
            className="mt-1.5 w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#114B38]/18"
          />
        </label>

        <div>
          <p className="text-xs font-bold text-[#114B38] mb-2.5">Approved Color Palette</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {APPROVED_PALETTES.map((p) => {
              const active = primary.toLowerCase() === p.primary.toLowerCase() && accent.toLowerCase() === p.accent.toLowerCase();
              return (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => { setPrimary(p.primary); setAccent(p.accent); }}
                  className={`text-left p-3.5 rounded-xl border cursor-pointer ${
                    active ? 'border-[#114B38] bg-[#FDF2E4]/70' : 'border-[#114B38]/12 hover:border-[#114B38]/30'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-6 h-6 rounded-md border border-black/10" style={{ backgroundColor: p.primary }} />
                    <span className="w-6 h-6 rounded-md border border-black/10" style={{ backgroundColor: p.accent }} />
                  </div>
                  <p className="text-xs font-bold text-[#114B38]">{p.name}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="text-xs font-bold text-[#114B38] mb-2.5">Visible Public Website Sections</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
            {(
              [
                ['about', 'About Our Pharmacy'],
                ['inventory', 'Medicine Availability'],
                ['licences', 'Drug Licence Info'],
                ['pharmacist', 'Registered Pharmacist'],
                ['hospital', 'Hospital Pharmacy Info'],
                ['contact', 'Contact & Hours'],
              ] as Array<[keyof SectionsVisible, string]>
            ).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 p-3 rounded-lg border border-[#114B38]/12 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sections[key]}
                  onChange={(e) => setSections((prev) => ({ ...prev, [key]: e.target.checked }))}
                  className="w-4 h-4 accent-[#114B38]"
                />
                <span className="text-xs font-semibold text-[#172B24]">{label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-[#114B38]/10">
          <label className="block sm:col-span-1">
            <span className="text-xs font-bold text-[#114B38]">Custom Domain (for QR)</span>
            <input
              type="text"
              value={customDomain}
              onChange={(e) => setCustomDomain(e.target.value)}
              placeholder="yourpharmacy.com"
              className="mt-1.5 w-full px-3.5 py-2 text-sm font-mono rounded-lg border border-[#114B38]/18"
            />
          </label>
          <label className="block">
            <span className="text-xs font-bold text-[#114B38]">Stock Review Interval (Days)</span>
            <input
              type="number"
              min={1}
              max={90}
              value={intervalDays}
              onChange={(e) => setIntervalDays(Number(e.target.value) || 7)}
              className="mt-1.5 w-full px-3.5 py-2 text-sm font-mono tabular-nums rounded-lg border border-[#114B38]/18"
            />
          </label>
          <label className="block">
            <span className="text-xs font-bold text-[#114B38]">Licence Expiry Warning (Days)</span>
            <input
              type="number"
              min={7}
              max={365}
              value={expiryWarnDays}
              onChange={(e) => setExpiryWarnDays(Number(e.target.value) || 30)}
              className="mt-1.5 w-full px-3.5 py-2 text-sm font-mono tabular-nums rounded-lg border border-[#114B38]/18"
            />
          </label>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#114B38] text-white text-sm font-bold hover:bg-[#0B3527] disabled:opacity-60 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving…' : 'Save Customization'}
        </button>
      </div>
    </form>
  );
}
