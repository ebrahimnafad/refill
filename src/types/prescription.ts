export interface Prescription {
  key: string;
  insuranceApproval: string;
  membershipId: string;
  loyaltyName: string;
  loyaltyPhone: string;
  descriptions: string[];
  netValue: number;
  firstSeenDate: string;
  status: "queue" | "due" | "scheduled" | "dispensed" | "notified";
  notifiedVia?: "message" | "call";
  source?: "vip";
  dueDate?: string;
  notes?: string;
  history?: HistoryEntry[];
  createdAt: string;
}

export interface HistoryEntry {
  action: string;
  timestamp: string;
  details?: string;
}

export interface Ghost {
  id: string;
  key: string;
  prevState: Prescription | null;
  label: string;
  name: string;
}

export interface AppStore {
  sheetUrl: string;
  vipSheetUrl: string;
  lastSync: string | null;
  prescriptions: Record<string, Prescription>;
  settings: AppSettings;
}

export interface AppSettings {
  soundEnabled: boolean;
  autoSyncInterval: number;
  reducedMotion: boolean;
  confirmActions: boolean;
  defaultSort: "date" | "value" | "name";
  theme: "dark" | "light" | "system";
  pharmacyName: string;
  branchNumber: string;
  branchAddress: string;
  mapsLink: string;
}
