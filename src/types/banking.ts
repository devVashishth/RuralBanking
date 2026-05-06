export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  accountNumber: string;
  bankName: string;
  faceData: string; // base64 encoded face image
  isBlocked: boolean;
  registeredAt: Date;
}

export interface Transaction {
  id: string;
  type: 'credit' | 'debit';
  amount: number;
  description: string;
  timestamp: Date;
  status: 'approved' | 'pending' | 'blocked' | 'flagged';
  merchant?: string;
}

export interface Notification {
  id: string;
  message: string;
  type: 'warning' | 'success' | 'danger' | 'info';
  timestamp: Date;
  read: boolean;
  transactionId?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}
