import type { MemberProfile } from './types';

export type ProfileKey = keyof MemberProfile;

export const FIELD_LABELS: Record<ProfileKey | 'age', string> = {
  batchMode: 'Batch Mode',
  academicYear: 'Academic Year',
  batchCode: 'Batch Code',
  fullName: 'Full Name',
  dob: 'Date of Birth',
  age: 'Age',
  address: 'Address',
  phone: 'Phone Number',
  secularQualification: 'Secular Education',
  secularDetails: 'Secular Details',
  religiousQualification: 'Religious Education',
  religiousInstitution: 'Religious Institution',
  professionSector: 'Profession / Sector',
  jobTitle: 'Job Title',
  workplaceLocation: 'Workplace / Location',
  maritalStatus: 'Marital Status',
  familyDetails: 'Family Details',
  orgRole: 'Org Role',
  orgRoleDetails: 'Role Details',
  previousResponsibilities: 'Previous Responsibilities',
  photoUrl: 'Photo / Document',
};

/** Fields a member may edit / the admin may edit in the modal (photo handled separately). */
export const EDITABLE_KEYS = [
  'batchMode', 'academicYear', 'batchCode', 'fullName', 'dob', 'phone', 'address',
  'maritalStatus', 'familyDetails', 'secularQualification', 'secularDetails',
  'religiousQualification', 'religiousInstitution', 'professionSector', 'jobTitle',
  'workplaceLocation', 'orgRole', 'orgRoleDetails', 'previousResponsibilities',
] as const satisfies readonly ProfileKey[];

export type EditableKey = (typeof EDITABLE_KEYS)[number];

/** camelCase profile key -> members table column. */
export const FIELD_COLUMNS: Record<ProfileKey, string> = {
  batchMode: 'batch_mode',
  academicYear: 'academic_year',
  batchCode: 'batch_code',
  fullName: 'full_name',
  dob: 'dob',
  address: 'address',
  phone: 'phone',
  secularQualification: 'secular_qualification',
  secularDetails: 'secular_details',
  religiousQualification: 'religious_qualification',
  religiousInstitution: 'religious_institution',
  professionSector: 'profession_sector',
  jobTitle: 'job_title',
  workplaceLocation: 'workplace_location',
  maritalStatus: 'marital_status',
  familyDetails: 'family_details',
  orgRole: 'org_role',
  orgRoleDetails: 'org_role_details',
  previousResponsibilities: 'previous_responsibilities',
  photoUrl: 'photo_url',
};

export const TEXTAREA_KEYS: ProfileKey[] = ['address', 'familyDetails', 'previousResponsibilities'];
export const MARITAL_OPTIONS = ['Single', 'Married', 'Other'];
export const BATCH_MODES = ['OFFLINE', 'ONLINE'];
