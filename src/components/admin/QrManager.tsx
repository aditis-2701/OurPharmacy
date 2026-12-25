import React, { useEffect, useState } from 'react';
import { Download, FileDown, Copy, ExternalLink, RefreshCw } from 'lucide-react';
import type { StoreProfile, StoreSettings } from '@/src/types/pharma';
import { generateQrDataUrl, downloadQrPdf, downloadQrPng } from '@/src/lib/qr';
import { getStorePublicUrl } from '@/src/lib/utils';
import { useToast } from '@/src/contexts/ToastContext';

interface Props {
  profile: StoreProfile;
  settings: StoreSettings;
  onPreviewWebsite: () => void;
}

export function QrManager({ profile, settings, onPreviewWebsite }: Props) {
  const { notify } = useToast();
  const [qrSrc, setQrSrc] = useState('');
  const [useCustomDomain, setUseCustomDomain] = useState(Boolean(settings.customDomain));
  const [exporting, setExporting] = useState<'png' | 'pdf' | null>(null);

  const publicUrl = getStorePublicUrl(useCustomDomain ? settings.customDomain : undefined);
  const fullAddress = [profile.address, profile.city, profile.state, profile.pincode]
    .filter(Boolean)
    .join(', ');

  useEffect(() => {
    let active = true;
    generateQrDataUrl(publicUrl, profile.brandPrimaryColor || '#172D40')
      .then((data) => {
        if (active) setQrSrc(data);
      })
      .catch(() => {
        if (active) notify('Could not render QR code preview.', 'error');
      });
    return () => {
      active = false;
    };
  }, [publicUrl, profile.brandPrimaryColor, notify]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      notify('Website URL copied to clipboard.', 'success');
    } catch {
      notify('Copy failed. Please copy the URL manually.', 'error');
    }
  };

  const handlePng = async () => {
    setExporting('png');
    try {
      await downloadQrPng({
        url: publicUrl,
        pharmacyName: profile.name,
        primaryColor: profile.brandPrimaryColor,
      });
      notify('PNG QR standee downloaded.', 'success');
    } catch {
      notify('Failed to generate PNG standee.', 'error');
    } finally {
      setExporting(null);
    }
  };

  const handlePdf = async () => {
    setExporting('pdf');
    try {
      await downloadQrPdf({
        url: publicUrl,
        pharmacyName: profile.name,
        address: fullAddress,
        phone: profile.phone,
        primaryColor: profile.brandPrimaryColor,
      });
      notify('Print-ready A5 PDF standee downloaded.', 'success');
    } catch {
      notify('Failed to generate PDF standee.', 'error');
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#172D40]">Billing Counter QR Code</h2>
        <p className="text-sm text-[#71808A]">
          Download a counter-ready PNG or A5 printable PDF pointing directly to your pharmacy website.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-[#F6F5F0] border border-[#172D40]/15 rounded-2xl overflow-hidden text-center">
          <div className="py-5 px-4 text-white" style={{ backgroundColor: profile.brandPrimaryColor || '#172D40' }}>
            <h3 className="font-display text-xl font-bold leading-tight">{profile.name}</h3>
            <p className="text-[11px] font-semibold text-[#287C78] mt-1 tracking-wide">
              VERIFIED PHARMACY INFORMATION
            </p>
          </div>
          <div className="p-6">
            <div className="bg-white border border-[#172D40]/12 rounded-2xl p-4 inline-block">
              {qrSrc ? (
                <img src={qrSrc} alt={`QR code for ${profile.name}`} className="w-52 h-52 object-contain" />
              ) : (
                <div className="w-52 h-52 flex items-center justify-center text-xs text-[#71808A]">
                  <RefreshCw className="w-5 h-5 animate-spin mr-2" /> Generating…
                </div>
              )}
            </div>
            <p className="font-display text-lg font-bold text-[#172D40] mt-4">Scan to view pharmacy information</p>
            <p className="text-xs text-[#71808A] mt-1">Licences · Registered Pharmacist · Medicine Availability</p>
            <p className="font-mono text-[11px] text-[#172D40] mt-3 break-all">{publicUrl}</p>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#172D40]/12 rounded-2xl p-6 space-y-5">
          <div>
            <p className="text-xs font-bold text-[#172D40] mb-1.5">Active QR Website URL</p>
            <div className="flex items-center gap-2">
              <input type="text" readOnly value={publicUrl} className="flex-1 px-3.5 py-2 text-xs font-mono bg-[#F6F5F0]/60 rounded-lg border border-[#172D40]/15" />
              <button type="button" onClick={handleCopy} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#172D40]/20 text-xs font-semibold text-[#172D40] hover:bg-[#F6F5F0] cursor-pointer">
                <Copy className="w-3.5 h-3.5" /> Copy
              </button>
            </div>
          </div>

          {settings.customDomain && (
            <label className="flex items-center gap-2 text-xs font-semibold text-[#243746] cursor-pointer">
              <input type="checkbox" checked={useCustomDomain} onChange={(e) => setUseCustomDomain(e.target.checked)} className="w-4 h-4 accent-[#172D40]" />
              Use configured custom domain ({settings.customDomain})
            </label>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <button type="button" disabled={exporting !== null} onClick={handlePng} className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#172D40] text-white text-sm font-bold hover:bg-[#0F1E2A] disabled:opacity-60 cursor-pointer">
              <Download className="w-4 h-4" />
              {exporting === 'png' ? 'Generating PNG…' : 'Download PNG Standee'}
            </button>
            <button type="button" disabled={exporting !== null} onClick={handlePdf} className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg border border-[#172D40] text-[#172D40] text-sm font-bold hover:bg-[#F6F5F0] disabled:opacity-60 cursor-pointer">
              <FileDown className="w-4 h-4" />
              {exporting === 'pdf' ? 'Generating PDF…' : 'Download Print-Ready PDF'}
            </button>
          </div>

          <div className="pt-4 border-t border-[#172D40]/10 text-xs text-[#71808A] space-y-2 leading-relaxed">
            <p><strong>Print tip:</strong> Print the PDF at 100% scale on A5 matte cardstock for acrylic billing stands.</p>
            <button type="button" onClick={onPreviewWebsite} className="inline-flex items-center gap-1 font-bold text-[#172D40] hover:underline pt-1 cursor-pointer">
              Preview website <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
