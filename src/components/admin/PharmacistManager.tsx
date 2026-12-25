import React, { useState, useRef } from 'react';
import { UserCheck, Plus, Upload, Trash2, Edit3, X, AlertCircle } from 'lucide-react';
import type { Pharmacist } from '@/src/types/pharma';
import { savePharmacist, deletePharmacist, uploadStorePublicAsset } from '@/src/lib/firestoreApi';
import { validateImageFile } from '@/src/lib/validation';
import { getReadableErrorMessage } from '@/src/lib/firebase';
import { useToast } from '@/src/contexts/ToastContext';

interface Props {
  pharmacists: Pharmacist[];
  onRefresh: () => Promise<void>;
}

export function PharmacistManager({ pharmacists, onRefresh }: Props) {
  const { notify } = useToast();
  const photoInputRef = useRef<HTMLInputElement>(null);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [qualification, setQualification] = useState('B.Pharm');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [registrationCouncil, setRegistrationCouncil] = useState('Uttar Pradesh Pharmacy Council');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoStoragePath, setPhotoStoragePath] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [isVerified, setIsVerified] = useState(false);
  const [isPublished, setIsPublished] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setFullName('');
    setQualification('B.Pharm');
    setRegistrationNumber('');
    setRegistrationCouncil('Uttar Pradesh Pharmacy Council');
    setPhotoUrl('');
    setPhotoStoragePath('');
    setIsActive(true);
    setIsVerified(false);
    setIsPublished(false);
    setShowForm(false);
  };

  const openEdit = (ph: Pharmacist) => {
    setEditingId(ph.id);
    setFullName(ph.fullName);
    setQualification(ph.qualification ?? '');
    setRegistrationNumber(ph.registrationNumber);
    setRegistrationCouncil(ph.registrationCouncil ?? '');
    setPhotoUrl(ph.photoUrl ?? '');
    setPhotoStoragePath(ph.photoStoragePath ?? '');
    setIsActive(ph.isActive);
    setIsVerified(ph.isVerified);
    setIsPublished(ph.isPublished);
    setShowForm(true);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateImageFile(file, 5);
    if (err) {
      notify(err, 'error');
      return;
    }
    setUploading(true);
    try {
      const res = await uploadStorePublicAsset('pharmacist', file);
      setPhotoUrl(res.downloadUrl);
      setPhotoStoragePath(res.storagePath);
      notify('Pharmacist photo uploaded.', 'success');
    } catch (uploadErr) {
      notify(getReadableErrorMessage(uploadErr), 'error');
    } finally {
      setUploading(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !registrationNumber.trim()) {
      notify('Pharmacist name and registration number are required.', 'error');
      return;
    }
    if (isPublished && !isVerified) {
      notify('Unverified pharmacist records cannot be published. Verify registration first.', 'error');
      return;
    }
    setSaving(true);
    try {
      await savePharmacist(
        {
          fullName,
          qualification,
          registrationNumber,
          registrationCouncil,
          photoUrl,
          photoStoragePath,
          isActive,
          isVerified,
          isPublished: isVerified ? isPublished : false,
        },
        editingId ?? undefined
      );
      await onRefresh();
      notify(editingId ? 'Pharmacist updated.' : 'Pharmacist saved to cloud.', 'success');
      resetForm();
    } catch (err) {
      notify(getReadableErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (ph: Pharmacist) => {
    try {
      await deletePharmacist(ph.id, ph.photoStoragePath);
      await onRefresh();
      notify('Pharmacist record removed.', 'success');
    } catch (err) {
      notify(getReadableErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#172D40]">Registered Pharmacists</h2>
          <p className="text-sm text-[#71808A]">Unverified records stay private until confirmed by the store owner.</p>
        </div>
        <button
          type="button"
          onClick={() => { resetForm(); setShowForm(true); }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#172D40] text-white text-xs font-bold hover:bg-[#0F1E2A] cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Pharmacist
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="bg-white border border-[#172D40]/20 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-[#172D40]">{editingId ? 'Edit Pharmacist' : 'New Pharmacist'}</h3>
            <button type="button" onClick={resetForm} className="text-[#71808A] cursor-pointer"><X className="w-4 h-4" /></button>
          </div>
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-xl border border-[#172D40]/12 bg-[#F6F5F0] overflow-hidden flex items-center justify-center shrink-0">
              {photoUrl ? (
                <img src={photoUrl} alt="Pharmacist preview" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              ) : (
                <UserCheck className="w-7 h-7 text-[#172D40]/40" />
              )}
            </div>
            <div>
              <input ref={photoInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoUpload} className="hidden" />
              <button
                type="button"
                disabled={uploading}
                onClick={() => photoInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#172D40]/20 text-xs font-semibold text-[#172D40] hover:bg-[#F6F5F0] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                {uploading ? 'Uploading…' : photoUrl ? 'Replace Photograph' : 'Upload Photograph'}
              </button>
              <p className="text-xs text-[#71808A] mt-1">JPG, PNG, or WebP up to 5 MB</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-bold text-[#172D40]">Full Name *</span>
              <input type="text" required maxLength={140} value={fullName} onChange={(e) => setFullName(e.target.value)} className="mt-1.5 w-full px-3.5 py-2 text-sm rounded-lg border border-[#172D40]/18" />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-[#172D40]">Qualification</span>
              <input type="text" maxLength={120} value={qualification} onChange={(e) => setQualification(e.target.value)} placeholder="D.Pharm / B.Pharm / M.Pharm" className="mt-1.5 w-full px-3.5 py-2 text-sm rounded-lg border border-[#172D40]/18" />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-[#172D40]">Registration Number *</span>
              <input type="text" required maxLength={80} value={registrationNumber} onChange={(e) => setRegistrationNumber(e.target.value)} className="mt-1.5 w-full px-3.5 py-2 text-sm font-mono rounded-lg border border-[#172D40]/18" />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-[#172D40]">State Pharmacy Council</span>
              <input type="text" maxLength={160} value={registrationCouncil} onChange={(e) => setRegistrationCouncil(e.target.value)} className="mt-1.5 w-full px-3.5 py-2 text-sm rounded-lg border border-[#172D40]/18" />
            </label>
          </div>

          <div className="flex flex-wrap gap-6 text-sm pt-1">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="w-4 h-4 accent-[#172D40]" />
              Currently active at premises
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isVerified}
                onChange={(e) => {
                  const next = e.target.checked;
                  setIsVerified(next);
                  if (!next) setIsPublished(false);
                }}
                className="w-4 h-4 accent-[#172D40]"
              />
              Registration verified
            </label>
            <label className={`inline-flex items-center gap-2 ${isVerified ? 'cursor-pointer' : 'opacity-50'}`}>
              <input type="checkbox" disabled={!isVerified} checked={isPublished && isVerified} onChange={(e) => setIsPublished(e.target.checked)} className="w-4 h-4 accent-[#172D40]" />
              Publish on public website
            </label>
          </div>

          {!isVerified && (
            <p className="flex items-center gap-1.5 text-xs text-[#8A5A00] font-semibold">
              <AlertCircle className="w-3.5 h-3.5" />
              Verify the pharmacist registration number before publishing publicly.
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={resetForm} className="px-4 py-2 rounded-lg border border-[#172D40]/20 text-xs font-semibold cursor-pointer">Cancel</button>
            <button type="submit" disabled={saving} className="px-5 py-2 rounded-lg bg-[#172D40] text-white text-xs font-bold hover:bg-[#0F1E2A] disabled:opacity-60 cursor-pointer">
              {saving ? 'Saving…' : 'Save Pharmacist'}
            </button>
          </div>
        </form>
      )}

      {pharmacists.length === 0 ? (
        <div className="bg-white border border-[#172D40]/10 rounded-2xl p-10 text-center text-sm text-[#71808A]">
          <UserCheck className="w-8 h-8 mx-auto mb-2 text-[#172D40]/35" />
          No registered pharmacists added yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pharmacists.map((ph) => (
            <div key={ph.id} className="bg-white border border-[#172D40]/12 rounded-xl p-5 flex items-start gap-4">
              <div className="w-16 h-16 rounded-xl border border-[#172D40]/12 bg-[#F6F5F0] overflow-hidden shrink-0 flex items-center justify-center">
                {ph.photoUrl ? (
                  <img src={ph.photoUrl} alt={ph.fullName} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                ) : (
                  <UserCheck className="w-6 h-6 text-[#172D40]/40" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-display text-lg font-bold text-[#172D40] truncate">{ph.fullName}</h3>
                <p className="text-xs text-[#71808A]">
                  {ph.qualification || 'Pharmacist'} · <span className="font-mono">{ph.registrationNumber}</span>
                </p>
                <p className="text-xs mt-2 font-semibold text-[#172D40]">
                  {ph.isActive ? 'Active' : 'Inactive'} ·{' '}
                  <span className={ph.isVerified ? 'text-[#172D40]' : 'text-[#8A5A00]'}>
                    {ph.isVerified ? 'Verified' : 'Unverified'}
                  </span>{' '}
                  · {ph.isPublished ? 'Published' : 'Private'}
                </p>
                <div className="mt-3 flex items-center gap-3">
                  <button type="button" onClick={() => openEdit(ph)} className="inline-flex items-center gap-1 text-xs font-semibold text-[#172D40] hover:underline cursor-pointer">
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button type="button" onClick={() => handleDelete(ph)} className="inline-flex items-center gap-1 text-xs font-semibold text-[#8F2D1D] hover:underline cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
