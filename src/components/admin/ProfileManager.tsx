import React, { useState, useRef } from 'react';
import { Upload, Save, CheckCircle2, Globe, Plus, Trash2 } from 'lucide-react';
import type { OpeningHoursMap, PharmacyService, PharmacyType, StoreProfile, WeekdayKey } from '@/src/types/pharma';
import { DEFAULT_OPENING_HOURS } from '@/src/types/pharma';
import { WEEKDAY_LABELS, WEEKDAY_ORDER, formatDate } from '@/src/lib/utils';
import { validateImageFile } from '@/src/lib/validation';
import {
  updateStoreProfile,
  uploadStorePublicAsset,
  markStoreVerified,
} from '@/src/lib/firestoreApi';
import { getReadableErrorMessage } from '@/src/lib/firebase';
import { useToast } from '@/src/contexts/ToastContext';
import { BrandMark } from '@/src/components/common/BrandMark';

interface Props {
  profile: StoreProfile;
  onRefresh: () => Promise<void>;
}

export function ProfileManager({ profile, onRefresh }: Props) {
  const { notify } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(profile.name ?? '');
  const [tagline, setTagline] = useState(profile.tagline ?? '');
  const [aboutHeading, setAboutHeading] = useState(profile.aboutHeading ?? '');
  const [aboutStory, setAboutStory] = useState(profile.aboutStory ?? '');
  const [pharmacyType, setPharmacyType] = useState<PharmacyType>(profile.pharmacyType ?? 'retail');
  const [hospitalDepartment, setHospitalDepartment] = useState(profile.hospitalDepartment ?? '');
  const [hospitalNotes, setHospitalNotes] = useState(profile.hospitalNotes ?? '');
  const [address, setAddress] = useState(profile.address ?? '');
  const [city, setCity] = useState(profile.city ?? '');
  const [stateVal, setStateVal] = useState(profile.state ?? 'Uttar Pradesh');
  const [pincode, setPincode] = useState(profile.pincode ?? '');
  const [phone, setPhone] = useState(profile.phone ?? '');
  const [whatsapp, setWhatsapp] = useState(profile.whatsapp ?? '');
  const [contactEmail, setContactEmail] = useState(profile.contactEmail ?? '');
  const [mapsUrl, setMapsUrl] = useState(profile.mapsUrl ?? '');
  const [licenceHolderName, setLicenceHolderName] = useState(profile.licenceHolderName ?? '');
  const [logoUrl, setLogoUrl] = useState(profile.logoUrl ?? '');
  const [hours, setHours] = useState<OpeningHoursMap>(() => ({
    ...DEFAULT_OPENING_HOURS,
    ...(profile.openingHours ?? {}),
  }));
  const [services, setServices] = useState<PharmacyService[]>(() => profile.services ?? []);

  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateImageFile(file, 5);
    if (err) {
      notify(err, 'error');
      return;
    }
    setUploadingLogo(true);
    try {
      const { downloadUrl } = await uploadStorePublicAsset('logo', file);
      setLogoUrl(downloadUrl);
      await updateStoreProfile({ logoUrl: downloadUrl });
      await onRefresh();
      notify('Pharmacy logo uploaded to Firebase Storage.', 'success');
    } catch (uploadErr) {
      notify(getReadableErrorMessage(uploadErr), 'error');
    } finally {
      setUploadingLogo(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      notify('Pharmacy name must be at least 2 characters.', 'error');
      return;
    }
    setSaving(true);
    try {
      await updateStoreProfile({
        name,
        tagline,
        aboutHeading,
        aboutStory,
        pharmacyType,
        hospitalDepartment,
        hospitalNotes,
        address,
        city,
        state: stateVal,
        pincode,
        phone,
        whatsapp,
        contactEmail,
        mapsUrl,
        licenceHolderName,
        logoUrl,
        openingHours: hours,
        services,
      });
      await onRefresh();
      notify('Store details saved to Cloud Firestore.', 'success');
    } catch (err) {
      notify(getReadableErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleVerify = async () => {
    setVerifying(true);
    try {
      await markStoreVerified();
      await onRefresh();
      notify('Information verification date updated.', 'success');
    } catch (err) {
      notify(getReadableErrorMessage(err), 'error');
    } finally {
      setVerifying(false);
    }
  };

  const handlePublishToggle = async () => {
    setSaving(true);
    try {
      await updateStoreProfile({ isPublished: !profile.isPublished });
      await onRefresh();
      notify(
        !profile.isPublished
          ? 'Website published! Visitors can now see your live pharmacy page.'
          : 'Website moved back to draft mode.',
        'success'
      );
    } catch (err) {
      notify(getReadableErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const updateDay = (day: WeekdayKey, patch: Partial<{ open: string; close: string; closed: boolean }>) => {
    setHours((prev) => ({
      ...prev,
      [day]: { ...prev[day], ...patch },
    }));
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="bg-white border border-[#172D40]/12 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl border border-[#172D40]/12 bg-[#F6F5F0] flex items-center justify-center overflow-hidden shrink-0">
            {logoUrl ? (
              <img src={logoUrl} alt="Pharmacy logo" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
            ) : (
              <BrandMark className="w-9 h-9" color={profile.brandPrimaryColor} accent={profile.brandAccentColor} />
            )}
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-[#172D40]">{profile.name}</h2>
            <p className="text-xs text-[#71808A]">
              {profile.pharmacyType === 'hospital' ? 'Hospital / Institutional Pharmacy' : 'Retail Pharmacy'}
              <span aria-hidden="true"> · </span>
              Last verified: {formatDate(profile.lastVerifiedAt)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleLogoUpload}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploadingLogo}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#172D40]/20 text-xs font-semibold text-[#172D40] hover:bg-[#F6F5F0] disabled:opacity-50 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            {uploadingLogo ? 'Uploading…' : 'Upload Logo'}
          </button>
          <button
            type="button"
            disabled={verifying}
            onClick={handleVerify}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#287C78] bg-[#287C78]/15 text-xs font-bold text-[#172D40] hover:bg-[#287C78]/25 cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {verifying ? 'Saving…' : 'Mark Verified'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handlePublishToggle}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
              profile.isPublished
                ? 'bg-[#F8BC4A]/25 text-[#5E3C00] hover:bg-[#F8BC4A]/35'
                : 'bg-[#172D40] text-white hover:bg-[#0F1E2A]'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            {profile.isPublished ? 'Unpublish Website' : 'Publish Website'}
          </button>
        </div>
      </div>

      {/* Store Identity & Contact */}
      <div className="bg-white border border-[#172D40]/12 rounded-2xl p-6 space-y-5">
        <h3 className="font-display text-lg font-bold text-[#172D40]">Store Details &amp; Contact</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-xs font-bold text-[#172D40]">Registered Pharmacy Name *</span>
            <input
              type="text"
              required
              maxLength={140}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#172D40]/18 focus:outline-none focus:border-[#172D40]"
            />
          </label>
          <label className="block">
            <span className="text-xs font-bold text-[#172D40]">Pharmacy Type</span>
            <select
              value={pharmacyType}
              onChange={(e) => setPharmacyType(e.target.value as PharmacyType)}
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#172D40]/18 bg-white focus:outline-none focus:border-[#172D40]"
            >
              <option value="retail">Retail Medical Store</option>
              <option value="hospital">Hospital / Institutional Pharmacy</option>
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-bold text-[#172D40]">Licence Holder Name</span>
            <input
              type="text"
              maxLength={140}
              value={licenceHolderName}
              onChange={(e) => setLicenceHolderName(e.target.value)}
              placeholder="Proprietor / Firm name"
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#172D40]/18 focus:outline-none focus:border-[#172D40]"
            />
          </label>
          <label className="block">
            <span className="text-xs font-bold text-[#172D40]">Short Tagline</span>
            <input
              type="text"
              maxLength={200}
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#172D40]/18 focus:outline-none focus:border-[#172D40]"
            />
          </label>
          <label className="block md:col-span-2">
            <span className="text-xs font-bold text-[#172D40]">Licensed Premises Address</span>
            <input
              type="text"
              maxLength={300}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Shop No., Street, Landmark"
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#172D40]/18 focus:outline-none focus:border-[#172D40]"
            />
          </label>
          <label className="block">
            <span className="text-xs font-bold text-[#172D40]">City</span>
            <input
              type="text"
              maxLength={100}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#172D40]/18"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-bold text-[#172D40]">State</span>
              <input
                type="text"
                maxLength={100}
                value={stateVal}
                onChange={(e) => setStateVal(e.target.value)}
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#172D40]/18"
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-[#172D40]">PIN Code</span>
              <input
                type="text"
                maxLength={12}
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-[#172D40]/18"
              />
            </label>
          </div>
          <label className="block">
            <span className="text-xs font-bold text-[#172D40]">Phone Number</span>
            <input
              type="tel"
              maxLength={30}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98XXXXXXXX"
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-[#172D40]/18"
            />
          </label>
          <label className="block">
            <span className="text-xs font-bold text-[#172D40]">WhatsApp Number (optional)</span>
            <input
              type="tel"
              maxLength={30}
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="9198XXXXXXXX"
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-[#172D40]/18"
            />
          </label>
          <label className="block">
            <span className="text-xs font-bold text-[#172D40]">Public Contact Email (optional)</span>
            <input
              type="email"
              maxLength={254}
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#172D40]/18"
            />
          </label>
          <label className="block">
            <span className="text-xs font-bold text-[#172D40]">Google Maps Location URL (optional)</span>
            <input
              type="url"
              maxLength={500}
              value={mapsUrl}
              onChange={(e) => setMapsUrl(e.target.value)}
              placeholder="https://maps.google.com/..."
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#172D40]/18"
            />
          </label>
        </div>
      </div>

      {/* About Our Pharmacy */}
      <div className="bg-white border border-[#172D40]/12 rounded-2xl p-6 space-y-4">
        <h3 className="font-display text-lg font-bold text-[#172D40]">About Our Pharmacy</h3>
        <label className="block">
          <span className="text-xs font-bold text-[#172D40]">Section Heading</span>
          <input
            type="text"
            maxLength={160}
            value={aboutHeading}
            onChange={(e) => setAboutHeading(e.target.value)}
            placeholder="e.g. Serving our neighborhood with honest guidance"
            className="mt-1.5 w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#172D40]/18"
          />
        </label>
        <label className="block">
          <span className="text-xs font-bold text-[#172D40]">About Story</span>
          <textarea
            rows={4}
            maxLength={2000}
            value={aboutStory}
            onChange={(e) => setAboutStory(e.target.value)}
            placeholder="Share your pharmacy's commitment, history, and what visitors should know."
            className="mt-1.5 w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#172D40]/18"
          />
        </label>
      </div>

      {/* Hospital Pharmacy Section (shown only when hospital mode is selected) */}
      {pharmacyType === 'hospital' && (
        <div className="bg-white border border-[#172D40]/12 rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-[#172D40]">Hospital Pharmacy Information</h3>
          <p className="text-xs text-[#71808A]">
            Enabling Hospital Mode also unlocks Manufacturer, PTR, PTC, and MRP pricing fields inside your Medicine Inventory.
          </p>
          <label className="block">
            <span className="text-xs font-bold text-[#172D40]">Department / Institutional Heading</span>
            <input
              type="text"
              maxLength={160}
              value={hospitalDepartment}
              onChange={(e) => setHospitalDepartment(e.target.value)}
              placeholder="e.g. Inpatient & Outpatient Pharmacy Wing"
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#172D40]/18"
            />
          </label>
          <label className="block">
            <span className="text-xs font-bold text-[#172D40]">Hospital / Pricing Notes</span>
            <textarea
              rows={3}
              maxLength={1000}
              value={hospitalNotes}
              onChange={(e) => setHospitalNotes(e.target.value)}
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#172D40]/18"
            />
          </label>
        </div>
      )}

      {/* Pharmacy Services (drives homepage "Why Choose Us" section) */}
      <div className="bg-white border border-[#172D40]/12 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold text-[#172D40]">Pharmacy Services</h3>
            <p className="text-xs text-[#71808A]">
              Shown in the &ldquo;Why Choose {profile.name}?&rdquo; section on the homepage.
            </p>
          </div>
          <button
            type="button"
            disabled={services.length >= 8}
            onClick={() => setServices((prev) => [...prev, { title: '', description: '' }])}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#172D40]/20 text-xs font-bold text-[#172D40] hover:bg-[#F6F5F0] disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Service
          </button>
        </div>

        {services.length === 0 ? (
          <p className="text-xs text-[#71808A] py-3">
            No custom services added yet. Click &ldquo;Add Service&rdquo; to display what your pharmacy offers.
          </p>
        ) : (
          <div className="space-y-3">
            {services.map((svc, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start p-3.5 rounded-xl bg-[#F6F5F0]/45 border border-[#172D40]/10"
              >
                <input
                  type="text"
                  maxLength={80}
                  value={svc.title}
                  onChange={(e) =>
                    setServices((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, title: e.target.value } : row))
                    )
                  }
                  placeholder="Service title"
                  className="md:col-span-4 px-3 py-2 text-sm rounded-lg border border-[#172D40]/18 bg-white focus:outline-none focus:border-[#172D40]"
                />
                <input
                  type="text"
                  maxLength={280}
                  value={svc.description}
                  onChange={(e) =>
                    setServices((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, description: e.target.value } : row))
                    )
                  }
                  placeholder="Short plain description of this service"
                  className="md:col-span-7 px-3 py-2 text-sm rounded-lg border border-[#172D40]/18 bg-white focus:outline-none focus:border-[#172D40]"
                />
                <button
                  type="button"
                  onClick={() => setServices((prev) => prev.filter((_, i) => i !== idx))}
                  className="md:col-span-1 p-2 rounded-lg text-[#8F2D1D] hover:bg-[#F38A70]/15 cursor-pointer justify-self-end"
                  aria-label="Remove service"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Opening Hours */}
      <div className="bg-white border border-[#172D40]/12 rounded-2xl p-6 space-y-4">
        <h3 className="font-display text-lg font-bold text-[#172D40]">Opening Hours</h3>
        <div className="divide-y divide-[#172D40]/8">
          {WEEKDAY_ORDER.map((day) => {
            const d = hours[day];
            return (
              <div key={day} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 w-40">
                  <input
                    type="checkbox"
                    checked={!d.closed}
                    onChange={(e) => updateDay(day, { closed: !e.target.checked })}
                    className="w-4 h-4 accent-[#172D40]"
                    id={`day-${day}`}
                  />
                  <label htmlFor={`day-${day}`} className="text-sm font-semibold text-[#243746]">
                    {WEEKDAY_LABELS[day]}
                  </label>
                </div>
                {d.closed ? (
                  <span className="text-xs font-semibold text-[#8F2D1D]">Closed</span>
                ) : (
                  <div className="flex items-center gap-2 text-xs">
                    <input
                      type="time"
                      value={d.open}
                      onChange={(e) => updateDay(day, { open: e.target.value })}
                      className="px-2.5 py-1.5 rounded-lg border border-[#172D40]/18 font-mono tabular-nums"
                    />
                    <span className="text-[#71808A]">to</span>
                    <input
                      type="time"
                      value={d.close}
                      onChange={(e) => updateDay(day, { close: e.target.value })}
                      className="px-2.5 py-1.5 rounded-lg border border-[#172D40]/18 font-mono tabular-nums"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#172D40] text-white text-sm font-bold hover:bg-[#0F1E2A] disabled:opacity-60 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving to Cloud…' : 'Save Store Changes'}
        </button>
      </div>
    </form>
  );
}
