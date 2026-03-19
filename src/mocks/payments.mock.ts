import { PaymentDue, PaymentHistory } from '@/types/payment.types';

export const mockPaymentsDue: PaymentDue[] = [
  {
    id: 'pd1',
    type: 'maintenance',
    label: 'Maintenance — March 2025',
    amount: 4200,
    dueDate: '2025-03-15',
    status: 'overdue',
    description: 'Monthly maintenance charge for March 2025',
  },
  {
    id: 'pd2',
    type: 'parking',
    label: 'Parking — February 2025',
    amount: 250,
    dueDate: '2025-03-10',
    status: 'unpaid',
    description: '5 nights × ₹50',
  },
  {
    id: 'pd3',
    type: 'donation',
    label: 'Holi Festival Contribution',
    amount: 500,
    dueDate: '2025-03-20',
    status: 'optional',
    description: 'Optional contribution for Holi celebration',
  },
];

export const mockPaymentHistory: PaymentHistory[] = [
  {
    id: 'ph1',
    type: 'maintenance',
    label: 'Maintenance — February 2025',
    amount: 4200,
    paidDate: '2025-02-12',
    transactionId: 'TXN20250212001',
  },
  {
    id: 'ph2',
    type: 'parking',
    label: 'Parking — January 2025',
    amount: 150,
    paidDate: '2025-02-05',
    transactionId: 'TXN20250205002',
  },
  {
    id: 'ph3',
    type: 'maintenance',
    label: 'Maintenance — January 2025',
    amount: 4200,
    paidDate: '2025-01-10',
    transactionId: 'TXN20250110001',
  },
  {
    id: 'ph4',
    type: 'donation',
    label: 'Republic Day Event',
    amount: 300,
    paidDate: '2025-01-20',
    transactionId: 'TXN20250120003',
  },
  {
    id: 'ph5',
    type: 'maintenance',
    label: 'Maintenance — December 2024',
    amount: 4200,
    paidDate: '2024-12-11',
    transactionId: 'TXN20241211001',
  },
  {
    id: 'ph6',
    type: 'parking',
    label: 'Parking — November 2024',
    amount: 200,
    paidDate: '2024-12-03',
    transactionId: 'TXN20241203002',
  },
];
