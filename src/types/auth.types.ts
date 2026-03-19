export type UserRole = 'resident' | 'committee' | 'admin' | 'support';

export interface AuthUser {
  id: string;
  name: string;
  flatNumber: string;
  phone: string;
  role: UserRole;
  avatarInitials: string;
  email?: string;
  moveInDate?: string;
  ownership?: 'owner' | 'tenant';
  residentSince?: string;
}
