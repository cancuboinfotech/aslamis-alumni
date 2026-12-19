'use client';
import { BATCH_MODES, EDITABLE_KEYS, FIELD_LABELS, MARITAL_OPTIONS, TEXTAREA_KEYS, type EditableKey } from '@/lib/fields';

export type ProfileValues = Record<EditableKey, string>;

export function emptyProfile(): ProfileValues {
  return Object.fromEntries(EDITABLE_KEYS.map((k) => [k, ''])) as ProfileValues;
}

export function pickProfile(src: Partial<Record<EditableKey, unknown>>): ProfileValues {
  return Object.fromEntries(EDITABLE_KEYS.map((k) => [k, String(src[k] ?? '')])) as ProfileValues;
}

/** Generic editor for all editable profile fields (member edit request + admin edit modal). */
export default function ProfileFields({
  values, onChange,
}: { values: ProfileValues; onChange: (k: EditableKey, v: string) => void }) {
  return (
    <>
      {EDITABLE_KEYS.map((k) => {
        const common = { value: values[k], onChange: (e: { target: { value: string } }) => onChange(k, e.target.value), className: 'input !py-2' };
        let control;
        if (k === 'batchMode') {
          control = (
            <select {...common}>
              <option value="">Select</option>
              {BATCH_MODES.map((m) => <option key={m}>{m}</option>)}
            </select>
          );
        } else if (k === 'maritalStatus') {
          control = (
            <select {...common}>
              <option value="">Select</option>
              {MARITAL_OPTIONS.map((m) => <option key={m}>{m}</option>)}
            </select>
          );
        } else if (TEXTAREA_KEYS.includes(k)) {
          control = <textarea rows={2} {...common} />;
        } else {
          control = <input type={k === 'dob' ? 'date' : k === 'phone' ? 'tel' : 'text'} {...common} />;
        }
        return (
          <div key={k} className={TEXTAREA_KEYS.includes(k) ? 'sm:col-span-2 lg:col-span-3' : ''}>
            <label className="block text-xs font-semibold text-slate-700 mb-1">{FIELD_LABELS[k]}</label>
            {control}
          </div>
        );
      })}
    </>
  );
}
