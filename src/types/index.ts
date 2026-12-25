export interface User {
  id: number;
  email: string;
  name?: string;
  firstName?: string | null;
  lastName?: string | null;
  role: string;
  accountId?: number;
  phoneNumber?: string | null;
  mobileNumber?: string | null;
  street?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  country?: string | null;
  twoFactorEnabled?: boolean;
  isVerified?: boolean;
}

export interface ChildContactLink {
  id?: number;
  contactId?: number;
  name: string;
  phoneNumber?: string;
  mobileNumber?: string | null;
  email?: string | null;
  relationship?: string | null;
}

export interface TagScanRecord {
  id: number;
  tagCode?: string;
  latitude?: number | null;
  longitude?: number | null;
  locationName?: string | null;
  accuracy?: number | null;
  createdAt: string;
}

export interface ChildTagSummary {
  id: number;
  tagCode: string;
  isActive: boolean;
  technologies?: string[];
  scansCount?: number;
  lastScan?: TagScanRecord | null;
}

export interface ChildProfile {
  id: number;
  name: string;
  firstName?: string | null;
  lastName?: string | null;
  dateOfBirth: string;
  gender?: string | null;
  bloodType?: string | null;
  languages?: string | null;
  allergySeverity?: string | null;
  allergies?: string | null;
  conditions?: string | null;
  medicalInfo?: string | null;
  emergencyInstructions?: string | null;
  photoUrl?: string | null;
  tags?: ChildTagSummary[];
  contacts?: ChildContactLink[];
}

export interface SmartTag {
  id: number;
  tagCode: string;
  isActive: boolean;
  childId?: number | null;
  technologies?: string[];
  createdAt?: string;
  child?: {
    id: number;
    name: string;
  } | null;
}

export interface EmergencyContact {
  id: number;
  name: string;
  firstName?: string | null;
  lastName?: string | null;
  relationship?: string | null;
  phoneNumber: string;
  mobileNumber?: string | null;
  email?: string | null;
  whatsapp?: string | null;
  street?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  country?: string | null;
  notes?: string | null;
  priority?: 'Primary' | 'Secondary' | 'Doctor' | 'Other' | null;
  children?: Array<{ id: number; name: string; relationship?: string | null }>;
}

export interface AccountNotification {
  id: number;
  accountId: number;
  type: 'scan' | 'gps' | 'security' | 'billing' | 'user' | 'child' | 'info' | string;
  title: string;
  message: string;
  link?: string | null;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}
