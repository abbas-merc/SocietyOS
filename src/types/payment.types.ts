export type PaymentStatus = 'paid' | 'unpaid' | 'overdue' | 'optional';
export type PaymentType = 'maintenance' | 'parking' | 'donation' | 'other';

export interface PaymentDue {
  id: string;
  type: PaymentType;
  label: string;
  amount: number;
  dueDate: string;
  status: PaymentStatus;
  description?: string;
}

export interface PaymentHistory {
  id: string;
  type: PaymentType;
  label: string;
  amount: number;
  paidDate: string;
  transactionId: string;
  receiptUrl?: string;
}
