export type AnnouncementType = 'general' | 'agm' | 'maintenance' | 'festival' | 'emergency';

export interface Announcement {
  id: string;
  type: AnnouncementType;
  title: string;
  body: string;
  date: string;
  attachments?: string[];
  isRead: boolean;
}

export interface ChatThread {
  id: string;
  recipientName: string;
  recipientFlat: string;
  lastMessage: string;
  lastTimestamp: string;
  unreadCount: number;
  avatarInitials: string;
}
