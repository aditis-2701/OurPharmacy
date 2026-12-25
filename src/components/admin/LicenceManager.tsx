import React, { useState, useRef } from 'react';
import { FileText, Plus, Trash2, Upload, Eye, ExternalLink, Edit3, X } from 'lucide-react';
import type { Licence, LicenceDoc } from '@/src/types/pharma';
import { LICENCE_TYPES } from '@/src/types/pharma';
import { saveLicence, deleteLicence, uploadLicenceDocument } from '@/src/lib/firestoreApi';
import { validateDocumentFile } from '@/src/lib/validation';
import { daysUntilDateString } from '@/src/lib/utils';
import { getReadableErrorMessage } from '@/src/lib/firebase';
import { useToast } from '@/src/contexts/ToastContext';

interface Props {
  defaultHolderName: string;
  defaultAddress: string;
  licences: Licence[];
  licenceDocs: LicenceDoc[];
  onRefresh: () => Promise<void>;
}

export function LicenceManager({
  defaultHolderName,
  defaultAddress,
  licences,
  licenceDocs,
  onRefresh,
}: Props) {
  const { notify } = useToast();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);

  const [licenceNumber, setLicenceNumber] = useState('');
  const [licenceType, setLicenceType] = useState<string>(LICENCE_TYPES[0]);
  const [holderName, setHolderName] = useState(defaultHolderName);
  const [premisesAddress, setPremisesAddress] = useState(defaultAddress);
  const [issuedDate, setIssuedDate] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingFor, setUploadingFor] = useState<string | null>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const uploadTargetRef = useRef<string | null>(null);

  const docByLicenceId = new Map(licenceDocs.map((d) => [d.licenceId, d]));

  const resetForm = () => {
    setEditingId(null);
    setLicenceNumber('');
    setLicenceType(LICENCE_TYPES[0]);
    setHolderName(defaultHolderName);
    setPremisesAddress(defaultAddress);
    setIssuedDate('');
    setValidUntil('');
    setIsPublished(true);
    setShowForm(false);
  };

  const openEdit = (lic: Licence) => {
    setEditingId(lic.id);
    setLicenceNumber(lic.licenceNumber);
    setLicenceType(lic.licenceType);
    setHolderName(lic.holderName);
    setPremisesAddress(lic.premisesAddress ?? '');
    setIssuedDate(lic.issuedDate ?? '');
    setValidUntil(lic.validUntil ?? '');
    setIsPublished(lic.isPublished);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!licenceNumber.trim() || !holderName.trim()) {
      notify('Licence number and holder name are required.', 'error');
      return;
    }
    setSaving(true);
    try {
      const existingDoc = editingId ? docByLicenceId.get(editingId) : undefined;
      await saveLicence(
        {
          licenceNumber,
          licenceType,
          holderName,
          premisesAddress,
          issuedDate,
          validUntil,
          hasDocument: Boolean(existingDoc),
          isPublished,
        },
        editingId ?? undefined
      );
      await onRefresh();
      notify(editingId ? 'Licence updated.' : 'Licence saved to cloud.', 'success');
      resetForm();
    } catch (err) {
      notify(getReadableErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (lic: Licence) => {
    const docRec = docByLicenceId.get(lic.id);
    try {
      await deleteLicence(lic.id, docRec?.storagePath);
      await onRefresh();
      notify('Licence removed.', 'success');
    } catch (err) {
      notify(getReadableErrorMessage(err), 'error');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetLicenceId = uploadTargetRef.current;
    if (!file || !targetLicenceId) return;
    const err = validateDocumentFile(file, 10);
    if (err) {
      notify(err, 'error');
      return;
    }
    setUploadingFor(targetLicenceId);
    try {
      await uploadLicenceDocument(targetLicenceId, file);
      await onRefresh();
      notify('Private licence scan uploaded securely to Firebase Storage.', 'success');
    } catch (uploadErr) {
      notify(getReadableErrorMessage(uploadErr), 'error');
    } finally {
      setUploadingFor(null);
      uploadTargetRef.current = null;
      if (uploadInputRef.current) uploadInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <input
        ref={uploadInputRef}
        type="file"
        accept="application/pdf,image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#172D40]">Drug Licences</h2>
          <p className="text-sm text-[#71808A]">
            Publicly display licence metadata while keeping uploaded PDF/image scans strictly private.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewMode((p) => !p)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#172D40]/20 bg-white text-xs font-semibold text-[#172D40] hover:bg-[#F6F5F0] cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            {previewMode ? 'Exit Public Preview' : 'Preview Public View'}
          </button>
          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#172D40] text-white text-xs font-bold hover:bg-[#0F1E2A] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Licence
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="bg-white border border-[#172D40]/20 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-[#172D40]">
              {editingId ? 'Edit Licence' : 'New Drug Licence'}
            </h3>
            <button type="button" onClick={resetForm} className="text-[#71808A] hover:text-[#172D40] cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-bold text-[#172D40]">Licence Number *</span>
              <input
                type="text"
                required
                maxLength={80}
                value={licenceNumber}
                onChange={(e) => setLicenceNumber(e.target.value)}
                placeholder="e.g. UP-LKO-20-123456"
                className="mt-1.5 w-full px-3.5 py-2 text-sm font-mono rounded-lg border border-[#172D40]/18"
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-[#172D40]">Licence Type *</span>
              <select
                value={licenceType}
                onChange={(e) => setLicenceType(e.target.value)}
                className="mt-1.5 w-full px-3.5 py-2 text-sm rounded-lg border border-[#172D40]/18 bg-white"
              >
                {LICENCE_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-bold text-[#172D40]">Licence Holder Name *</span>
              <input
                type="text"
                required
                maxLength={140}
                value={holderName}
                onChange={(e) => setHolderName(e.target.value)}
                className="mt-1.5 w-full px-3.5 py-2 text-sm rounded-lg border border-[#172D40]/18"
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-[#172D40]">Premises Address</span>
              <input
                type="text"
                maxLength={300}
                value={premisesAddress}
                onChange={(e) => setPremisesAddress(e.target.value)}
                className="mt-1.5 w-full px-3.5 py-2 text-sm rounded-lg border border-[#172D40]/18"
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-[#172D40]">Issue Date</span>
              <input type="date" value={issuedDate} onChange={(e) => setIssuedDate(e.target.value)} className="mt-1.5 w-full px-3.5 py-2 text-sm font-mono rounded-lg border border-[#172D40]/18" />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-[#172D40]">Valid Until</span>
              <input type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} className="mt-1.5 w-full px-3.5 py-2 text-sm font-mono rounded-lg border border-[#172D40]/18" />
            </label>
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-[#243746] cursor-pointer">
            <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} className="w-4 h-4 accent-[#172D40]" />
            Publish metadata (number, type, holder, validity) on website
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={resetForm} className="px-4 py-2 rounded-lg border border-[#172D40]/20 text-xs font-semibold cursor-pointer">Cancel</button>
            <button type="submit" disabled={saving} className="px-5 py-2 rounded-lg bg-[#172D40] text-white text-xs font-bold hover:bg-[#0F1E2A] disabled:opacity-60 cursor-pointer">
              {saving ? 'Saving…' : 'Save Licence'}
            </button>
          </div>
        </form>
      )}

      {licences.length === 0 ? (
        <div className="bg-white border border-[#172D40]/10 rounded-2xl p-10 text-center text-sm text-[#71808A]">
          <FileText className="w-8 h-8 mx-auto mb-2 text-[#172D40]/35" />
          No drug licences added yet. Add Form 20, Form 21, or hospital licences to display them on your website.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {licences
            .filter((l) => (!previewMode ? true : l.isPublished))
            .map((lic) => {
              const docRec = docByLicenceId.get(lic.id);
              const daysLeft = daysUntilDateString(lic.validUntil);
              return (
                <div key={lic.id} className="bg-white border border-[#172D40]/12 rounded-xl p-5 flex flex-col">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="text-xs font-semibold text-[#71808A]">{lic.licenceType}</span>
                    <span className="text-xs font-bold text-[#172D40]">{lic.isPublished ? 'Published' : 'Draft'}</span>
                  </div>
                  <p className="font-mono text-base font-medium text-[#172D40] tabular-nums">{lic.licenceNumber}</p>
                  <p className="text-sm text-[#71808A] mt-1">Holder: {lic.holderName}</p>
                  <p className="text-xs text-[#71808A] mt-1 tabular-nums">
                    Valid until: {lic.validUntil || 'Not set'}
                    {daysLeft !== null && daysLeft <= 30 && (
                      <span className={daysLeft < 0 ? ' text-[#8F2D1D] font-bold' : ' text-[#9A6300] font-bold'}>
                        {' '}({daysLeft < 0 ? 'Expired' : `Expires in ${daysLeft}d`})
                      </span>
                    )}
                  </p>
                  {!previewMode && (
                    <div className="mt-4 pt-3 border-t border-[#172D40]/8 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={uploadingFor === lic.id}
                          onClick={() => {
                            uploadTargetRef.current = lic.id;
                            uploadInputRef.current?.click();
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#172D40] hover:underline cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          {uploadingFor === lic.id ? 'Uploading…' : docRec ? 'Replace Private Scan' : 'Upload Private Scan'}
                        </button>
                        {docRec && (
                          <a href={docRec.downloadUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-[#287C78] hover:underline">
                            View <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => openEdit(lic)} className="p-1.5 rounded-md text-[#71808A] hover:text-[#172D40] hover:bg-[#F6F5F0] cursor-pointer" aria-label="Edit licence">
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => handleDelete(lic)} className="p-1.5 rounded-md text-[#8F2D1D] hover:bg-[#F38A70]/15 cursor-pointer" aria-label="Delete licence">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}
