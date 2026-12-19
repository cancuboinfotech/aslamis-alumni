'use client';
import Swal from 'sweetalert2';

/** fetch wrapper: JSON or FormData body, throws Error(message) on failure. */
export async function api<T = { success: boolean; message: string }>(
  url: string,
  opts: { method?: string; json?: unknown; form?: FormData } = {},
): Promise<T> {
  const res = await fetch(url, {
    method: opts.method || (opts.json !== undefined || opts.form ? 'POST' : 'GET'),
    headers: opts.json !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: opts.json !== undefined ? JSON.stringify(opts.json) : opts.form,
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return data as T;
}

/** Builds multipart body: JSON payload as `data`, plus optional file(s). */
export function buildForm(data: unknown, file?: File | null, files?: File[]): FormData {
  const fd = new FormData();
  fd.append('data', JSON.stringify(data));
  if (file) fd.append('file', file);
  (files || []).forEach((f) => fd.append('files', f));
  return fd;
}

export const MAX_FILE = 4.5 * 1024 * 1024;
export function checkFile(f: File | null | undefined) {
  if (f && f.size > MAX_FILE) throw new Error('File size must be under 4.5 MB.');
}

export function showLoader(msg = 'Please wait...') {
  Swal.fire({
    title: msg,
    html: '<span style="font-family:\'Noto Sans Malayalam\',sans-serif;font-size:13px;color:#64748b">ദയവായി കാത്തിരിക്കുക</span>',
    allowOutsideClick: false,
    allowEscapeKey: false,
    showConfirmButton: false,
    didOpen: () => Swal.showLoading(),
  });
}
export const hideLoader = () => Swal.close();

export function toast(icon: 'success' | 'error' | 'warning' | 'info', title: string) {
  Swal.fire({ toast: true, position: 'top-end', icon, title, showConfirmButton: false, timer: 3500, timerProgressBar: true });
}

export function alertBox(title: string, text: string, icon: 'success' | 'error' | 'warning' | 'info' = 'error') {
  return Swal.fire(title, text, icon);
}

export async function confirmBox(title: string, opts: { text?: string; confirm?: string; danger?: boolean } = {}) {
  const r = await Swal.fire({
    title,
    text: opts.text,
    icon: opts.danger ? 'warning' : 'question',
    showCancelButton: true,
    confirmButtonColor: opts.danger ? '#dc2626' : '#047857',
    confirmButtonText: opts.confirm || 'Yes',
  });
  return r.isConfirmed;
}

/** Runs an async action with loader + error alert. Returns the result or undefined on failure. */
export async function run<T>(loaderMsg: string, fn: () => Promise<T>, errTitle = 'Error'): Promise<T | undefined> {
  showLoader(loaderMsg);
  try {
    const r = await fn();
    hideLoader();
    return r;
  } catch (e) {
    hideLoader();
    await alertBox(errTitle, e instanceof Error ? e.message : String(e));
    return undefined;
  }
}
