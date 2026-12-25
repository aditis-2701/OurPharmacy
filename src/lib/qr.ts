import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';

export async function generateQrDataUrl(url: string, darkColor = '#172D40'): Promise<string> {
  return QRCode.toDataURL(url, {
    width: 640,
    margin: 2,
    errorCorrectionLevel: 'H',
    color: {
      dark: darkColor,
      light: '#FFFFFF',
    },
  });
}

export async function downloadQrPng(params: {
  url: string;
  pharmacyName: string;
  primaryColor?: string;
}): Promise<void> {
  const dark = params.primaryColor || '#172D40';
  const qrDataUrl = await generateQrDataUrl(params.url, dark);

  // Compose a crisp counter-ready PNG card using HTML5 Canvas
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 1140;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported in this browser.');

  // Warm cream card backdrop
  ctx.fillStyle = '#F6F5F0';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Top forest green header band
  ctx.fillStyle = dark;
  ctx.fillRect(0, 0, canvas.width, 190);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 46px "Baloo 2", system-ui, sans-serif';
  ctx.textAlign = 'center';
  const title = params.pharmacyName.length > 28 ? params.pharmacyName.slice(0, 27) + '…' : params.pharmacyName;
  ctx.fillText(title, canvas.width / 2, 108);

  ctx.fillStyle = '#287C78';
  ctx.font = '600 22px "Nunito Sans", system-ui, sans-serif';
  ctx.fillText('VERIFIED PHARMACY INFORMATION', canvas.width / 2, 152);

  // White QR container
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(140, 250, 620, 620, 24);
  ctx.fill();
  ctx.strokeStyle = 'rgba(17, 75, 56, 0.14)';
  ctx.lineWidth = 3;
  ctx.stroke();

  const img = new Image();
  img.crossOrigin = 'anonymous';
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Failed to render QR code image.'));
    img.src = qrDataUrl;
  });
  ctx.drawImage(img, 180, 290, 540, 540);

  // Instructions
  ctx.fillStyle = dark;
  ctx.font = 'bold 34px "Baloo 2", system-ui, sans-serif';
  ctx.fillText('Scan to view pharmacy information', canvas.width / 2, 955);

  ctx.fillStyle = '#71808A';
  ctx.font = '500 22px "Nunito Sans", system-ui, sans-serif';
  ctx.fillText('Licences · Registered Pharmacist · Medicine Availability', canvas.width / 2, 1002);

  ctx.fillStyle = dark;
  ctx.font = '600 20px "JetBrains Mono", monospace';
  const displayUrl = params.url.length > 48 ? params.url.slice(0, 47) + '…' : params.url;
  ctx.fillText(displayUrl, canvas.width / 2, 1068);

  ctx.fillStyle = '#71808A';
  ctx.font = '500 18px "Nunito Sans", system-ui, sans-serif';
  ctx.fillText('Powered by OurPharma', canvas.width / 2, 1110);

  const link = document.createElement('a');
  const safeName = params.pharmacyName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'pharmacy';
  link.download = `${safeName}-qr-standee.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function downloadQrPdf(params: {
  url: string;
  pharmacyName: string;
  address?: string;
  phone?: string;
  primaryColor?: string;
}): Promise<void> {
  const dark = params.primaryColor || '#172D40';
  const qrDataUrl = await generateQrDataUrl(params.url, dark);

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a5' });
  const w = pdf.internal.pageSize.getWidth();
  const h = pdf.internal.pageSize.getHeight();

  // Warm cream background
  pdf.setFillColor(253, 242, 228);
  pdf.rect(0, 0, w, h, 'F');

  // Header band
  const r = parseInt(dark.slice(1, 3), 16) || 17;
  const g = parseInt(dark.slice(3, 5), 16) || 75;
  const b = parseInt(dark.slice(5, 7), 16) || 56;
  pdf.setFillColor(r, g, b);
  pdf.rect(0, 0, w, 40, 'F');

  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(18);
  pdf.text(params.pharmacyName.slice(0, 42), w / 2, 20, { align: 'center' });

  pdf.setTextColor(141, 189, 66);
  pdf.setFontSize(9);
  pdf.text('BILLING COUNTER DIGITAL INFORMATION CARD', w / 2, 30, { align: 'center' });

  // White QR card
  pdf.setFillColor(255, 255, 255);
  pdf.roundedRect(24, 52, w - 48, w - 48, 6, 6, 'F');
  pdf.setDrawColor(210, 222, 215);
  pdf.roundedRect(24, 52, w - 48, w - 48, 6, 6, 'S');
  pdf.addImage(qrDataUrl, 'PNG', 32, 60, w - 64, w - 64);

  // Caption
  const yStart = 52 + (w - 48) + 14;
  pdf.setTextColor(r, g, b);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(14);
  pdf.text('Scan to view pharmacy information', w / 2, yStart, { align: 'center' });

  pdf.setTextColor(74, 96, 88);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.text('Drug Licences  ·  Registered Pharmacist  ·  Medicine Availability', w / 2, yStart + 7, { align: 'center' });

  if (params.address) {
    pdf.setFontSize(8.5);
    pdf.text(params.address.slice(0, 75), w / 2, yStart + 15, { align: 'center' });
  }
  if (params.phone) {
    pdf.text(`Phone: ${params.phone}`, w / 2, yStart + 21, { align: 'center' });
  }

  pdf.setTextColor(r, g, b);
  pdf.setFont('courier', 'normal');
  pdf.setFontSize(7.5);
  pdf.text(params.url, w / 2, h - 14, { align: 'center', maxWidth: w - 20 });

  pdf.setTextColor(110, 125, 120);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(7);
  pdf.text('Generated via OurPharma — Print at 100% scale for A5 acrylic standee', w / 2, h - 7, { align: 'center' });

  const safeName = params.pharmacyName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'pharmacy';
  pdf.save(`${safeName}-qr-standee.pdf`);
}
