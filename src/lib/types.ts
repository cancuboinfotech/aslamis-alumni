export type MemberStatus = 'Pending' | 'Approved' | 'Rejected' | 'Expired';

/** Editable profile fields (Sheet1 columns D–X). */
export interface MemberProfile {
  batchMode: string;
  academicYear: string;
  batchCode: string;
  fullName: string;
  dob: string;
  address: string;
  phone: string;
  secularQualification: string;
  secularDetails: string;
  religiousQualification: string;
  religiousInstitution: string;
  professionSector: string;
  jobTitle: string;
  workplaceLocation: string;
  maritalStatus: string;
  familyDetails: string;
  orgRole: string;
  orgRoleDetails: string;
  previousResponsibilities: string;
  photoUrl: string;
}

export interface Member extends MemberProfile {
  id: string;
  timestamp: string;
  membershipStatus: MemberStatus;
  membershipId: string;
  age: string;
  photoDisplayUrl: string;
  committeePeriod: string;
  applicationType: string;
  editRequestStatus: string;
  pendingEdit?: Record<string, string> | null;
  lastUpdated: string;
}

export interface PublicMember {
  membershipId: string;
  batchMode: string;
  academicYear: string;
  batchCode: string;
  fullName: string;
  professionSector: string;
  jobTitle: string;
  workplaceLocation: string;
  orgRole: string;
  photoDisplayUrl: string;
  committeePeriod: string;
}

export interface Committee {
  id: string;
  committeePeriod: string;
  fullName: string;
  designation: string;
  photoUrl: string;
  photoDisplayUrl: string;
  phone: string;
  displayOrder: number;
  isCurrent: boolean;
}

export interface Glimpse {
  id: string;
  committeePeriod: string;
  eventTitle: string;
  eventDate: string;
  description: string;
  imageUrls: string[];
  imageDisplayUrls: string[];
  createdAt: string;
}

export interface BatchCode {
  id: string;
  batchMode: string;
  academicYear: string;
  batchCode: string;
  prefix: string;
}

export interface AlumniEntry {
  id: string;
  batchMode: string;
  academicYear: string;
  fullName: string;
  admissionNumber?: string;
}

export interface PublicSettings {
  organizationName: string;
  mission: string;
  vision: string;
  currentCommitteePeriod: string;
  membershipEnabled: boolean;
  logoUrl: string;
  logoDisplayUrl: string;
}

export interface AdminSettings extends PublicSettings {
  adminUsername: string;
}

export interface PublicBootstrap {
  settings: PublicSettings;
  members: PublicMember[];
  committees: Committee[];
  committeePeriods: string[];
  defaultCommitteePeriod: string;
  glimpses: Glimpse[];
  glimpsePeriods: string[];
}

export interface CardData {
  organizationName: string;
  logoDisplayUrl?: string;
  fullName: string;
  membershipId: string;
  batchCode?: string;
  academicYear?: string;
  batchMode?: string;
  committeePeriod: string;
  jobTitle?: string;
  workplaceLocation?: string;
  orgRole?: string;
  photoDisplayUrl?: string;
}

export interface MemberDashboard {
  member: Member;
  settings: PublicSettings;
}

export interface AdminDashboard {
  settings: AdminSettings;
  allMembers: Member[];
  pendingApplications: Member[];
  pendingEdits: Member[];
  committees: Committee[];
  glimpses: Glimpse[];
  batchCodes: BatchCode[];
  alumniDirectory: AlumniEntry[];
}

export type SessionInfo =
  | { valid: false }
  | { valid: true; role: 'admin'; username: string }
  | { valid: true; role: 'member'; member: Member; settings: PublicSettings };
