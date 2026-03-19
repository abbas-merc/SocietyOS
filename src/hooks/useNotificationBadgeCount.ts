import { useQuery } from '@tanstack/react-query';
import { getNotifications } from '@/services/notificationsService';
import { useReadStore } from '@/store/readStore';

/**
 * Returns the total unread notification count for the bell icon badge.
 * Uses the same React Query cache key as the notifications screen so data
 * is shared and the home screen doesn't fire redundant requests.
 */
export const useNotificationBadgeCount = (userId: string, role: string): number => {
  // Subscribe to the Sets directly so the component re-renders when items are marked read
  const readAnnouncementIds = useReadStore((s) => s.readAnnouncementIds);
  const readThreadIds = useReadStore((s) => s.readThreadIds);
  const readIssueIds = useReadStore((s) => s.readIssueIds);

  const queryKey = role === 'resident'
    ? ['notifications', userId]
    : [`${role}-notifications`, userId];

  const { data } = useQuery({
    queryKey,
    queryFn: () => getNotifications(userId, role),
    enabled: !!userId,
    staleTime: 60_000,
  });

  const unreadAnnouncements = (data?.announcements ?? []).filter(
    (a: any) => !readAnnouncementIds.has(a.id)
  ).length;

  // Count unique unread thread IDs (multiple messages per thread = 1 notification)
  const seenThreadIds = new Set<string>();
  let unreadMessages = 0;
  for (const m of (data?.messages ?? [])) {
    if (!readThreadIds.has(m.thread_id) && !seenThreadIds.has(m.thread_id)) {
      seenThreadIds.add(m.thread_id);
      unreadMessages++;
    }
  }

  const unreadIssues = (data?.issues ?? []).filter(
    (i: any) => !readIssueIds.has(i.id)
  ).length;

  return unreadAnnouncements + unreadMessages + unreadIssues;
};
