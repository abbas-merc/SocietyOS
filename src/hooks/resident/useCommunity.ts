import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getAnnouncements, markAnnouncementRead,
  getChatThreads, getChatMessages, sendMessage,
  createAnnouncement, updateAnnouncement, getUnreadThreadCount,
} from '@/services/resident/communityService';
import { useAuthStore } from '@/store/authStore';
import { useReadStore } from '@/store/readStore';
import { useEffect } from 'react';
import { supabase } from '@/services/supabase';

export const useAnnouncements = () =>
  useQuery({ queryKey: ['announcements'], queryFn: getAnnouncements, staleTime: 1000 * 60 * 2 });

export const useMarkRead = () => {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  return useMutation({
    mutationFn: (announcementId: string) => markAnnouncementRead(announcementId, user!.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['announcements'] }),
  });
};

export const useChatThreads = () => {
  const { user } = useAuthStore();
  return useQuery({
    queryKey: ['chatThreads', user?.id],
    queryFn: () => getChatThreads(user!.id),
    enabled: !!user,
  });
};

export const useChatMessages = (threadId: string) =>
  useQuery({
    queryKey: ['chatMessages', threadId],
    queryFn: () => getChatMessages(threadId),
    enabled: !!threadId,
  });

export const useSendMessage = (threadId: string) => {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  return useMutation({
    mutationFn: (body: string) => sendMessage(threadId, user!.id, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chatMessages', threadId] });
      queryClient.invalidateQueries({ queryKey: ['chatThreads', user?.id] });
    },
  });
};

export const useCreateAnnouncement = () => {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  return useMutation({
    mutationFn: (announcement: { type: string; title: string; body: string }) =>
      createAnnouncement({ ...announcement, posted_by: user!.id }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['announcements'] }),
  });
};

export const useUnreadCount = () => {
  const { user } = useAuthStore();
  const isThreadRead = useReadStore((state) => state.isThreadRead);
  return useQuery({
    queryKey: ['unreadCount', user?.id],
    queryFn: async () => {
      const { threadIds } = await getUnreadThreadCount(user!.id);
      // Subtract threads the user has already read locally
      const unreadThreads = threadIds.filter((id) => !isThreadRead(id));
      return unreadThreads.length;
    },
    enabled: !!user,
    refetchInterval: 30000,
  });
};

export const useUpdateAnnouncement = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: { id: string; updates: { type?: string; title?: string; body?: string } }) =>
      updateAnnouncement(params.id, params.updates),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['announcements'] }),
  });
};

export const useRealtimeAnnouncements = () => {
  const queryClient = useQueryClient();
  useEffect(() => {
    const channel = supabase
      .channel('announcements-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'announcements' },
        () => queryClient.invalidateQueries({ queryKey: ['announcements'] })
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);
};
