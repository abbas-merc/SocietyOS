import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface ReadState {
  readThreadIds: Set<string>;
  readAnnouncementIds: Set<string>;
  readIssueIds: Set<string>;
  markThreadRead: (threadId: string) => Promise<void>;
  markAnnouncementRead: (announcementId: string) => Promise<void>;
  markIssueRead: (issueId: string) => Promise<void>;
  dismissAll: (announcementIds: string[], threadIds: string[], issueIds: string[]) => Promise<void>;
  loadReadState: () => Promise<void>;
  isThreadRead: (threadId: string) => boolean;
  isAnnouncementRead: (announcementId: string) => boolean;
  isIssueRead: (issueId: string) => boolean;
}

export const useReadStore = create<ReadState>((set, get) => ({
  readThreadIds: new Set(),
  readAnnouncementIds: new Set(),
  readIssueIds: new Set(),

  loadReadState: async () => {
    try {
      const threads = await AsyncStorage.getItem('readThreadIds');
      const announcements = await AsyncStorage.getItem('readAnnouncementIds');
      const issues = await AsyncStorage.getItem('readIssueIds');
      set({
        readThreadIds: new Set(threads ? JSON.parse(threads) : []),
        readAnnouncementIds: new Set(announcements ? JSON.parse(announcements) : []),
        readIssueIds: new Set(issues ? JSON.parse(issues) : []),
      });
    } catch {
      // ignore
    }
  },

  markThreadRead: async (threadId: string) => {
    const current = get().readThreadIds;
    if (current.has(threadId)) return;
    const updated = new Set([...current, threadId]);
    set({ readThreadIds: updated });
    await AsyncStorage.setItem('readThreadIds', JSON.stringify([...updated]));
  },

  markAnnouncementRead: async (announcementId: string) => {
    const current = get().readAnnouncementIds;
    if (current.has(announcementId)) return;
    const updated = new Set([...current, announcementId]);
    set({ readAnnouncementIds: updated });
    await AsyncStorage.setItem('readAnnouncementIds', JSON.stringify([...updated]));
  },

  markIssueRead: async (issueId: string) => {
    const current = get().readIssueIds;
    if (current.has(issueId)) return;
    const updated = new Set([...current, issueId]);
    set({ readIssueIds: updated });
    await AsyncStorage.setItem('readIssueIds', JSON.stringify([...updated]));
  },

  dismissAll: async (announcementIds: string[], threadIds: string[], issueIds: string[]) => {
    const { readAnnouncementIds, readThreadIds, readIssueIds } = get();
    const newAnnouncements = new Set([...readAnnouncementIds, ...announcementIds]);
    const newThreads = new Set([...readThreadIds, ...threadIds]);
    const newIssues = new Set([...readIssueIds, ...issueIds]);
    set({ readAnnouncementIds: newAnnouncements, readThreadIds: newThreads, readIssueIds: newIssues });
    await Promise.all([
      AsyncStorage.setItem('readAnnouncementIds', JSON.stringify([...newAnnouncements])),
      AsyncStorage.setItem('readThreadIds', JSON.stringify([...newThreads])),
      AsyncStorage.setItem('readIssueIds', JSON.stringify([...newIssues])),
    ]);
  },

  isThreadRead: (threadId: string) => get().readThreadIds.has(threadId),
  isAnnouncementRead: (announcementId: string) => get().readAnnouncementIds.has(announcementId),
  isIssueRead: (issueId: string) => get().readIssueIds.has(issueId),
}));
