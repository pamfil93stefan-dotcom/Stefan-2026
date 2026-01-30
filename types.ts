
export enum PVStatus {
  DRAFT = 'Draft',
  SIGNED = 'Semnat',
  FINAL = 'Final',
  ARCHIVED = 'Arhivat'
}

export interface PVItem {
  id: string;
  description: string;
  quantity: number;
  unit: string;
  condition: string;
  observations: string;
}

export interface Party {
  name: string;
  identity: string; // CIF or CNP
  regCom?: string;  // Nr. Reg. Com.
  representative?: string;
  role: string;
}

export interface AuditLog {
  action: string;
  timestamp: string;
  user: string;
}

export interface ProcesVerbal {
  id: string;
  number: string;
  date: string;
  type: string;
  sender: Party;
  receiver: Party;
  items: PVItem[];
  images: string[]; // base64 strings
  status: PVStatus;
  signatures: {
    sender?: string; // base64
    receiver?: string; // base64
  };
  audit: AuditLog[];
}
