export const SLUG_REGEX = /^[a-z0-9][a-z0-9-]*[a-z0-9]$/;
export const ID_REGEX = /^[a-zA-Z0-9_-]+$/;
export const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

export function sanitizeSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
}

export function isValidSlug(slug: string): boolean {
  return slug.length >= 2 && slug.length <= 64 && SLUG_REGEX.test(slug);
}

export function clampStr(val: string | undefined | null, maxLen: number): string {
  return (val ?? '').trim().slice(0, maxLen);
}

export function parsePositivePrice(val: unknown): number | undefined {
  if (val === '' || val === null || val === undefined) return undefined;
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0 || num > 1_000_000) return undefined;
  return Math.round(num * 100) / 100;
}

export function isSafeHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateImageFile(file: File, maxMb = 5): string | null {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    return 'Only JPG, PNG, or WebP images are allowed.';
  }
  if (file.size > maxMb * 1024 * 1024) {
    return `Image size must be under ${maxMb} MB.`;
  }
  return null;
}

export function validateDocumentFile(file: File, maxMb = 10): string | null {
  const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    return 'Only PDF, JPG, PNG, or WebP licence documents are allowed.';
  }
  if (file.size > maxMb * 1024 * 1024) {
    return `Document size must be under ${maxMb} MB.`;
  }
  return null;
}
