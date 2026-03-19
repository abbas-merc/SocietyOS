export const APP_NAME = 'SocietyOS';
export const OTP_LENGTH = 6;
export const MOCK_OTP = '123456';
export const OTP_RESEND_SECONDS = 60;

export const ISSUE_CATEGORIES = ['maintenance', 'cleaning', 'security', 'utilities', 'admin', 'other'] as const;
export const ISSUE_URGENCIES = ['low', 'medium', 'high', 'urgent'] as const;
export const ISSUE_STATUSES = ['open', 'in_progress', 'resolved', 'closed'] as const;

export const PAYMENT_TYPES = ['maintenance', 'parking', 'donation', 'other'] as const;

export const HIT_SLOP = { top: 8, bottom: 8, left: 8, right: 8 };
