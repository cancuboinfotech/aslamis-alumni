'use client';
import { useMemo, useRef, useState } from 'react';
import { BadgeCheck, Download, FileText, RotateCw, Search, Send, UserPlus } from 'lucide-react';
import Swal from 'sweetalert2';
import DigitalCard from './DigitalCard';
import { emptyProfile, type ProfileValues } from './ProfileFields';
import { alertBox, api, buildForm, checkFile, run, toast } from '@/lib/client';
import { calculateAge } from '@/lib/utils';
import type { EditableKey } from '@/lib/fields';
import type { AlumniEntry, BatchCode, CardData, Member } from '@/lib/types';

const OTHER = '__OTHER__';
type Tab = 'new' | 'renewal' | 'card';

function Field({
  label, ml, required, className = '', children,
}: { label: string; ml: string; required?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <label className="block text-sm font-semibold text-slate-800">
        {label} {required && <span className="text-red-500">*</span>}
        <span className="block ml-label font-normal">{ml}</span>
      </label>
      <div className="mt-1">{children}</div>
    </div>
  );
}

export default function MembershipClient({
  period, batchCodes, alumni,
}: { period: string; batchCodes: BatchCode[]; alumni: AlumniEntry[] }) {
  const [tab, setTab] = useState<Tab>('new');
  const [mode, setMode] = useState<'new' | 'renewal'>('new');
  const [form, setForm] = useState<ProfileValues>(emptyProfile);
  const [nameChoice, setNameChoice] = useState('');
  const [password, setPassword] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [renewCreds, setRenewCreds] = useState({ identifier: '', password: '' });
  const [renewTitle, setRenewTitle] = useState('');
  const [showForm, setShowForm] = useState(true);
  const [lookup, setLookup] = useState({ id: '', phone: '' });
  const [card, setCard] = useState<CardData | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const set = (k: EditableKey, v: string) => setForm((f) => ({ ...f, [k]: v }));

  // ---------- cascading dropdown data (Alumni_Directory + BATCH_CODE)
  const years = useMemo(() => {
    if (!form.batchMode) return [];
    const ys = new Set<string>();
    alumni.forEach((a) => a.batchMode === form.batchMode && a.academicYear && ys.add(a.academicYear));
    batchCodes.forEach((b) => b.batchMode === form.batchMode && b.academicYear && ys.add(b.academicYear));
    if (form.academicYear) ys.add(form.academicYear);
    return [...ys].sort().reverse();
  }, [alumni, batchCodes, form.batchMode, form.academicYear]);

  const names = useMemo(() => {
    if (!form.batchMode || !form.academicYear) return [];
    return [
      ...new Set(
        alumni
          .filter((a) => a.batchMode === form.batchMode && a.academicYear === form.academicYear)
          .map((a) => a.fullName),
      ),
    ].sort((a, b) => a.localeCompare(b));
  }, [alumni, form.batchMode, form.academicYear]);

  function onModeChange(v: string) {
    setForm((f) => ({ ...f, batchMode: v, academicYear: '', batchCode: '', fullName: '' }));
    setNameChoice('');
  }
  function onYearChange(v: string) {
    const match = batchCodes.find((b) => b.batchMode === form.batchMode && b.academicYear === v);
    setForm((f) => ({ ...f, academicYear: v, batchCode: match?.batchCode || '', fullName: '' }));
    setNameChoice('');
  }
  function onNameChoice(v: string) {
    setNameChoice(v);
    set('fullName', v === OTHER ? '' : v);
  }

  function resetForm() {
    setMode('new');
    setForm(emptyProfile());
    setNameChoice('');
    setPassword('');
    setFile(null);
    setRenewCreds({ identifier: '', password: '' });
    if (fileRef.current) fileRef.current.value = '';
  }

  function switchTab(t: Tab) {
    setTab(t);
    if (t === 'new') {
      resetForm();
      setShowForm(true);
    } else if (t === 'renewal') {
      setShowForm(false);
    }
  }

  // ---------- renewal
  async function handleRenewalLookup() {
    const { identifier, password: pass } = renewCreds;
    if (!identifier.trim() || !pass.trim()) return toast('warning', 'Enter both ID/Phone and Password');
    const res = await run(
      'Verifying member...',
      () => api<{ member: Member }>('/api/membership/renewal/verify', { json: { identifier, password: pass } }),
      'Verification Failed',
    );
    if (!res) return;
    const m = res.member;
    const next = emptyProfile();
    (Object.keys(next) as EditableKey[]).forEach((k) => (next[k] = m[k] || ''));
    setForm(next);
    const inList = alumni.some(
      (a) => a.batchMode === m.batchMode && a.academicYear === m.academicYear && a.fullName === m.fullName,
    );
    setNameChoice(inList ? m.fullName : OTHER);
    setMode('renewal');
    setPassword('');
    setRenewTitle(m.membershipId || m.fullName);
    setShowForm(true);
    toast('success', 'Profile loaded! Review and submit renewal.');
  }

  // ---------- submit
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      checkFile(file);
    } catch (err) {
      return alertBox('File Error', (err as Error).message);
    }
    if (!form.fullName.trim()) return alertBox('Missing Name', 'Please select or type your Full Name.');

    const res =
      mode === 'renewal'
        ? await run(
            'Submitting renewal...',
            () =>
              api('/api/membership/renewal', {
                form: buildForm({ ...form, ...renewCreds, newPassword: password }, file),
              }),
            'Submission Failed',
          )
        : await run(
            'Submitting application...',
            () => api('/api/membership/apply', { form: buildForm({ ...form, password }, file) }),
            'Submission Failed',
          );
    if (!res) return;
    await Swal.fire('Success!', res.message, 'success');
    resetForm();
    setTab('new');
    setShowForm(true);
  }

  // ---------- card lookup
  async function handleCardLookup() {
    if (!lookup.id.trim() || !lookup.phone.trim()) return toast('warning', 'Enter both Membership ID and Phone');
    const c = await run(
      'Looking up card...',
      () => api<CardData>('/api/membership/card', { json: { membershipId: lookup.id, phone: lookup.phone } }),
      'Not Found',
    );
    if (c) setCard(c);
  }

  const tabBtn = (t: Tab, icon: React.ReactNode, label: string) => (
    <button
      onClick={() => switchTab(t)}
      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition ${
        tab === t ? 'bg-brand-800 text-white' : 'text-slate-600 hover:bg-slate-100'
      }`}
    >
      {icon}
      {label}
    </button>
  );

  const filePreview = useMemo(
    () => (file && file.type.startsWith('image/') ? URL.createObjectURL(file) : ''),
    [file],
  );

  return (
    <section className="space-y-6">
      <div className="card p-2 inline-flex flex-wrap gap-1">
        {tabBtn('new', <UserPlus size={15} />, 'New Member')}
        {tabBtn('renewal', <RotateCw size={15} />, 'Renewal')}
        {tabBtn('card', <BadgeCheck size={15} />, 'Card Lookup')}
      </div>

      {tab === 'renewal' && (
        <div className="card p-6 space-y-4 max-w-2xl">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Existing Member Renewal <span className="ml-label font-normal ml-1">/ അംഗത്വ പുതുക്കൽ</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Enter your Membership ID or registered Phone Number and Password/PIN to load your profile.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Membership ID or Phone</label>
              <input
                value={renewCreds.identifier}
                onChange={(e) => setRenewCreds({ ...renewCreds, identifier: e.target.value })}
                placeholder="e.g. ASL-2020-01 or 9876543210"
                className="input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password / PIN</label>
              <input
                type="password"
                value={renewCreds.password}
                onChange={(e) => setRenewCreds({ ...renewCreds, password: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && handleRenewalLookup()}
                placeholder="Enter your password"
                className="input"
              />
            </div>
          </div>
          <button onClick={handleRenewalLookup} className="btn-primary">
            <Download size={15} /> Fetch My Profile
          </button>
        </div>
      )}

      {tab !== 'card' && showForm && (
        <form onSubmit={handleSubmit} className="card p-6 sm:p-8 space-y-6">
          <div className="border-b border-slate-200 pb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xl font-extrabold text-slate-900">
                {mode === 'renewal' ? `Renewal Application (${renewTitle})` : 'New Member Application'}
              </h3>
              <p className="ml-label mt-0.5">പുതിയ അംഗത്വ അപേക്ഷാ ഫോം — എല്ലാ വിവരങ്ങളും കൃത്യമായി പൂരിപ്പിക്കുക</p>
            </div>
            <span className="px-3 py-1 rounded-full bg-brand-50 text-brand-800 text-xs font-bold border border-brand-100">
              Period: {period}
            </span>
          </div>

          {/* 1. Batch & Personal */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-brand-800 mb-3">
              1. Batch &amp; Personal Information / ബാച്ചും വ്യക്തിഗത വിവരങ്ങളും
            </h4>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-4 p-4 rounded-2xl bg-emerald-50/60 border border-brand-100">
              <Field label="Batch Mode" ml="ബാച്ച് രീതി (OFFLINE / ONLINE)" required>
                <select required value={form.batchMode} onChange={(e) => onModeChange(e.target.value)} className="input">
                  <option value="">Select Mode</option>
                  <option value="OFFLINE">OFFLINE</option>
                  <option value="ONLINE">ONLINE</option>
                </select>
              </Field>
              <Field label="Academic Year" ml="അക്കാദമിക് വർഷം" required>
                <select
                  required
                  disabled={!form.batchMode}
                  value={form.academicYear}
                  onChange={(e) => onYearChange(e.target.value)}
                  className="input"
                >
                  <option value="">{form.batchMode ? 'Select Academic Year' : 'Select Mode First'}</option>
                  {years.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </Field>
              <Field label="Batch Code" ml="ബാച്ച് കോഡ് (ഓട്ടോ)">
                <input readOnly value={form.batchCode} placeholder="Auto-filled" className="input !bg-slate-100 font-mono text-brand-900 font-semibold" />
              </Field>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <Field
                label="Full Name"
                ml="പൂർണ്ണ പേര് (ലിസ്റ്റിൽ നിന്ന് തിരഞ്ഞെടുക്കുക അല്ലെങ്കിൽ Other)"
                required
                className="lg:col-span-2"
              >
                <div className="space-y-2">
                  <select value={nameChoice} onChange={(e) => onNameChoice(e.target.value)} className="input" required>
                    <option value="">
                      {form.batchMode && form.academicYear
                        ? 'Select Your Name / പേര് തിരഞ്ഞെടുക്കുക'
                        : 'Select Batch Mode & Academic Year First'}
                    </option>
                    {names.map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                    <option value={OTHER}>Other / പേര് ലിസ്റ്റിൽ ഇല്ല</option>
                  </select>
                  {nameChoice === OTHER && (
                    <input
                      required
                      autoFocus
                      value={form.fullName}
                      onChange={(e) => set('fullName', e.target.value)}
                      placeholder="Type your full name / നിങ്ങളുടെ പൂർണ്ണ പേര് ടൈപ്പ് ചെയ്യുക"
                      className="input"
                    />
                  )}
                </div>
              </Field>
              <Field label="Phone Number" ml="ഫോൺ നമ്പർ (WhatsApp)" required>
                <input required type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="+91 9876543210" className="input" />
              </Field>
              <Field label="Date of Birth" ml="ജനനതീയതി">
                <input type="date" value={form.dob} onChange={(e) => set('dob', e.target.value)} className="input" />
              </Field>
              <Field label="Age" ml="വയസ്സ് (സ്വയം കണക്കാക്കും)">
                <input readOnly value={calculateAge(form.dob)} className="input !bg-slate-50" />
              </Field>
              <Field label="Marital Status" ml="വൈവാഹിക നില">
                <select value={form.maritalStatus} onChange={(e) => set('maritalStatus', e.target.value)} className="input">
                  <option value="">Select</option>
                  <option>Single</option>
                  <option>Married</option>
                  <option>Other</option>
                </select>
              </Field>
              <Field label="Address" ml="മേൽവിലാസം" className="sm:col-span-2 lg:col-span-3">
                <textarea rows={2} value={form.address} onChange={(e) => set('address', e.target.value)} className="input" />
              </Field>
              <Field label="Family Details" ml="കുടുംബ വിവരങ്ങൾ" className="sm:col-span-2 lg:col-span-3">
                <textarea rows={2} value={form.familyDetails} onChange={(e) => set('familyDetails', e.target.value)} className="input" />
              </Field>
            </div>
          </div>

          {/* 2. Education */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-brand-800 mb-3">2. Education / വിദ്യാഭ്യാസ വിവരങ്ങൾ</h4>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Secular Education Qualification" ml="ഭൗതിക വിദ്യാഭ്യാസ യോഗ്യത">
                <input value={form.secularQualification} onChange={(e) => set('secularQualification', e.target.value)} placeholder="e.g. BA, MA, BSc, BTech, PhD" className="input" />
              </Field>
              <Field label="Secular Education Details" ml="ഭൗതിക വിദ്യാഭ്യാസ വിശദാംശങ്ങൾ">
                <input value={form.secularDetails} onChange={(e) => set('secularDetails', e.target.value)} placeholder="Institution / Subject / Year" className="input" />
              </Field>
              <Field label="Religious Education Qualification" ml="മത വിദ്യാഭ്യാസ യോഗ്യത">
                <input value={form.religiousQualification} onChange={(e) => set('religiousQualification', e.target.value)} placeholder="e.g. Hudawi, Faizy, Baqavi, Wafy" className="input" />
              </Field>
              <Field label="Religious Institution" ml="മത വിദ്യാഭ്യാസ സ്ഥാപനം">
                <input value={form.religiousInstitution} onChange={(e) => set('religiousInstitution', e.target.value)} placeholder="College / Dars name" className="input" />
              </Field>
            </div>
          </div>

          {/* 3. Profession */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-brand-800 mb-3">
              3. Profession &amp; Organization / ജോലി, സംഘടനാ വിവരങ്ങൾ
            </h4>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <Field label="Current Profession / Sector" ml="നിലവിലെ തൊഴിൽ മേഖല">
                <input value={form.professionSector} onChange={(e) => set('professionSector', e.target.value)} placeholder="e.g. Education, IT, Business, Religious" className="input" />
              </Field>
              <Field label="Job Title / Role" ml="തസ്തിക">
                <input value={form.jobTitle} onChange={(e) => set('jobTitle', e.target.value)} placeholder="e.g. Teacher, Engineer, Imam" className="input" />
              </Field>
              <Field label="Organization / Workplace Location" ml="സ്ഥാപനം / ജോലി സ്ഥലം">
                <input value={form.workplaceLocation} onChange={(e) => set('workplaceLocation', e.target.value)} className="input" />
              </Field>
              <Field label="Current Role in Organization" ml="സംഘടനയിലെ നിലവിലെ ചുമതല">
                <input value={form.orgRole} onChange={(e) => set('orgRole', e.target.value)} className="input" />
              </Field>
              <Field label="Current Role Details" ml="നിലവിലെ ചുമതലയുടെ വിശദാംശങ്ങൾ" className="sm:col-span-2">
                <input value={form.orgRoleDetails} onChange={(e) => set('orgRoleDetails', e.target.value)} className="input" />
              </Field>
              <Field label="Previous Major Responsibilities" ml="മുൻ പ്രധാന ചുമതലകൾ" className="sm:col-span-2 lg:col-span-3">
                <textarea rows={2} value={form.previousResponsibilities} onChange={(e) => set('previousResponsibilities', e.target.value)} className="input" />
              </Field>
            </div>
          </div>

          {/* 4. Password & photo */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-brand-800 mb-3">4. Portal Access &amp; Photo / പാസ്‌വേഡും ഫോട്ടോയും</h4>
            <div className="grid sm:grid-cols-2 gap-4 items-start">
              <Field label="Portal Password / PIN" ml="ലോഗിൻ പാസ്‌വേഡ് / പിൻ (കുറഞ്ഞത് 4 അക്ഷരങ്ങൾ)" required={mode === 'new'}>
                <input
                  type="password"
                  minLength={4}
                  required={mode === 'new'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'renewal' ? 'Leave blank to keep existing password' : 'Create password for future login'}
                  className="input"
                />
              </Field>
              <Field label="Profile Photo / Document" ml="ഫോട്ടോ / രേഖ (JPG, PNG, PDF - max 4.5MB)">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="file-input"
                />
                {file && (
                  <div className="mt-2 flex items-center gap-3">
                    {filePreview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={filePreview} alt="" className="w-12 h-12 rounded-lg object-cover border" />
                    ) : (
                      <FileText className="text-red-600" size={26} />
                    )}
                    <span className="text-xs text-slate-600 truncate">{file.name}</span>
                  </div>
                )}
              </Field>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">Applications are reviewed and sanctioned by the Admin committee.</p>
            <button type="submit" className="btn-primary !px-7 !py-3 font-bold">
              <Send size={15} /> {mode === 'renewal' ? 'Submit Renewal Request' : 'Submit Application'}
            </button>
          </div>
        </form>
      )}

      {tab === 'card' && (
        <div className="space-y-6 max-w-xl">
          <div className="card p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Lookup Digital Membership Card</h3>
            <p className="text-xs text-slate-500">Enter your sanctioned Membership ID and registered Phone Number.</p>
            <div className="grid sm:grid-cols-2 gap-3">
              <input value={lookup.id} onChange={(e) => setLookup({ ...lookup, id: e.target.value })} placeholder="Membership ID" className="input" />
              <input type="tel" value={lookup.phone} onChange={(e) => setLookup({ ...lookup, phone: e.target.value })} placeholder="Registered Phone Number" className="input" />
            </div>
            <button onClick={handleCardLookup} className="btn-primary">
              <Search size={15} /> Find My Card
            </button>
          </div>
          {card && <DigitalCard data={card} />}
        </div>
      )}
    </section>
  );
}
