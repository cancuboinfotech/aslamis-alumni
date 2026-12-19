/** Shared helpers (safe for both server and client). */

export function initials(name: string): string {
  return (
    String(name || 'A')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0] || '')
      .join('')
      .toUpperCase() || 'A'
  );
}

/** Legacy Google Drive links -> embeddable thumbnail URL. Other URLs pass through. */
export function toDisplayUrl(url: string | null | undefined): string {
  if (!url) return '';
  const str = String(url).trim();
  const m = str.match(/\/d\/([a-zA-Z0-9_-]{10,})/) || str.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (m && /drive\.google\.com|docs\.google\.com/.test(str)) {
    return `https://drive.google.com/thumbnail?id=${m[1]}&sz=w800`;
  }
  return str;
}

export function normalizePhoneDigits(phone: string | null | undefined): string {
  return String(phone || '').replace(/\D/g, '');
}

export function phonesMatch(a: string, b: string): boolean {
  const x = normalizePhoneDigits(a);
  const y = normalizePhoneDigits(b);
  if (!x || !y) return false;
  if (x === y) return true;
  return x.length >= 10 && y.length >= 10 && x.slice(-10) === y.slice(-10);
}

export function calculateAge(dob: string | null | undefined): string {
  if (!dob) return '';
  const d = new Date(dob);
  if (isNaN(d.getTime())) return '';
  const t = new Date();
  let age = t.getFullYear() - d.getFullYear();
  const m = t.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && t.getDate() < d.getDate())) age--;
  return age >= 0 ? String(age) : '';
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', hour12: false });
}

export function statusClasses(status: string): string {
  switch (status) {
    case 'Approved':
      return 'bg-emerald-100 text-emerald-800';
    case 'Pending':
      return 'bg-amber-100 text-amber-800';
    case 'Rejected':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-slate-100 text-slate-700';
  }
}
