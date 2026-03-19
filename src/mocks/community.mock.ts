import { Announcement, ChatThread } from '@/types/community.types';

export const mockAnnouncements: Announcement[] = [
  {
    id: 'a1',
    type: 'agm',
    title: 'Annual General Meeting — March 30, 2025',
    body: 'Dear Residents,\n\nThe Annual General Meeting of Sunrise Heights Housing Society will be held on Sunday, March 30, 2025 at 10:00 AM in the Community Hall (Ground Floor).\n\nAgenda:\n1. Review of FY 2024-25 accounts\n2. Election of new committee members\n3. Approval of maintenance fee revision for FY 2025-26\n4. Any other matter with permission of the chair\n\nAll residents are requested to attend. Proxy forms available at the society office.\n\nRegards,\nSociety Secretary',
    date: '2025-03-12T09:00:00Z',
    isRead: false,
  },
  {
    id: 'a2',
    type: 'maintenance',
    title: 'Water Supply Interruption — March 15',
    body: 'Dear Residents,\n\nPlease be informed that water supply will be interrupted on Saturday, March 15, 2025 from 10:00 AM to 4:00 PM due to annual overhead tank cleaning and pipeline maintenance.\n\nWe request all residents to store sufficient water for the duration.\n\nThank you for your cooperation.\n\nSociety Management',
    date: '2025-03-11T14:00:00Z',
    isRead: false,
  },
  {
    id: 'a3',
    type: 'festival',
    title: 'Holi Celebrations — March 14',
    body: 'Dear Residents,\n\nJoin us for a colourful Holi celebration on Friday, March 14, 2025 at the society garden from 9:00 AM onwards!\n\nActivities:\n- Organic colour play\n- Traditional sweets & thandai\n- Music and dance\n- Kids special activities\n\nEntry: Free for all residents\nGuests: ₹100 per guest\n\nCome dressed in white!\n\nCulture Committee',
    date: '2025-03-10T10:00:00Z',
    isRead: true,
  },
  {
    id: 'a4',
    type: 'general',
    title: 'New Visitor Management System',
    body: 'Dear Residents,\n\nWe have implemented a new digital visitor management system at the main gate effective March 1, 2025.\n\nHow it works:\n- Visitors will be asked to show their ID at the gate\n- Gate staff will call you for approval\n- You can pre-approve guests via the society app\n- Delivery personnel will be managed via OTP verification\n\nFor any queries, contact the society office.',
    date: '2025-03-01T08:00:00Z',
    isRead: true,
  },
  {
    id: 'a5',
    type: 'general',
    title: 'Parking Rules Reminder',
    body: 'Dear Residents,\n\nWe would like to remind all residents of the guest parking rules:\n\n1. Guest parking is limited to 7 days maximum per visit\n2. Charges: ₹50 per night\n3. Residents must register guest vehicles at the gate\n4. No commercial vehicles in guest parking\n5. Vehicles will be towed at owner\'s expense after 7 days\n\nKindly cooperate to ensure fair access for all residents.\n\nParking Committee',
    date: '2025-02-25T11:00:00Z',
    isRead: true,
  },
];

export const mockChatThreads: ChatThread[] = [
  {
    id: 'c1',
    recipientName: 'Priya Sharma',
    recipientFlat: 'A-401',
    lastMessage: 'Sure, I can keep it for you! Come pick it up anytime.',
    lastTimestamp: '2025-03-12T18:30:00Z',
    unreadCount: 2,
    avatarInitials: 'PS',
  },
  {
    id: 'c2',
    recipientName: 'Rahul Mehta',
    recipientFlat: 'B-201',
    lastMessage: 'The plumber said he can come on Friday morning.',
    lastTimestamp: '2025-03-11T10:15:00Z',
    unreadCount: 0,
    avatarInitials: 'RM',
  },
  {
    id: 'c3',
    recipientName: 'Anita Desai',
    recipientFlat: 'C-302',
    lastMessage: 'Happy to join the terrace garden committee!',
    lastTimestamp: '2025-03-09T20:00:00Z',
    unreadCount: 1,
    avatarInitials: 'AD',
  },
  {
    id: 'c4',
    recipientName: 'Vikram Nair',
    recipientFlat: 'D-104',
    lastMessage: 'Thanks for the parking tip, will keep that in mind.',
    lastTimestamp: '2025-03-07T09:45:00Z',
    unreadCount: 0,
    avatarInitials: 'VN',
  },
];
