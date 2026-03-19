import { supabase } from '@/services/supabase';

export const getAnnouncements = async () => {
  const { data, error } = await supabase
    .from('announcements')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false })
    .limit(20);
  if (error) throw error;
  return data ?? [];
};

export const markAnnouncementRead = async (announcementId: string, profileId: string) => {
  const { error } = await supabase
    .from('announcement_reads')
    .upsert({ profile_id: profileId, announcement_id: announcementId });
  if (error) throw error;
};

export const getChatThreads = async (myId: string) => {
  // 1. Fetch threads with participant profiles (no message embed — avoids FK issues)
  const { data: threads, error } = await supabase
    .from('chat_threads')
    .select(`
      *,
      participant_a_profile:profiles!participant_a(id, full_name, flat_number),
      participant_b_profile:profiles!participant_b(id, full_name, flat_number)
    `)
    .or(`participant_a.eq.${myId},participant_b.eq.${myId}`)
    .order('created_at', { ascending: false });
  if (error) throw error;
  if (!threads || threads.length === 0) return [];

  // 2. Fetch the latest message for each thread in one query
  const threadIds = threads.map((t: any) => t.id);
  const { data: allMessages } = await supabase
    .from('chat_messages')
    .select('thread_id, body, created_at')
    .in('thread_id', threadIds)
    .eq('is_deleted', false)
    .order('created_at', { ascending: false });

  // Build a map: threadId → latest message
  const latestByThread: Record<string, { body: string; created_at: string }> = {};
  for (const msg of allMessages ?? []) {
    if (!latestByThread[msg.thread_id]) {
      latestByThread[msg.thread_id] = msg;
    }
  }

  // 3. Transform into the ChatThread shape the UI expects
  return threads.map((thread: any) => {
    const isA = thread.participant_a === myId;
    const other = isA ? thread.participant_b_profile : thread.participant_a_profile;
    const otherName = other?.full_name ?? 'Unknown';
    const otherFlat = other?.flat_number ? `Flat ${other.flat_number}` : '';
    const lastMsg = latestByThread[thread.id];

    const initials = otherName
      .split(' ')
      .map((n: string) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

    return {
      id: thread.id,
      recipientName: otherName,
      recipientFlat: otherFlat,
      lastMessage: lastMsg?.body ?? '',
      lastTimestamp: lastMsg?.created_at ?? thread.created_at,
      unreadCount: 0,
      avatarInitials: initials,
    };
  });
};

export const getChatMessages = async (threadId: string) => {
  const { data, error } = await supabase
    .from('chat_messages')
    .select('id, thread_id, sender_id, body, created_at, sender:profiles!sender_id(full_name, flat_number)')
    .eq('thread_id', threadId)
    .neq('is_deleted', true)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
};

export const sendMessage = async (threadId: string, senderId: string, body: string) => {
  const { data, error } = await supabase
    .from('chat_messages')
    .insert({ thread_id: threadId, sender_id: senderId, body })
    .select()
    .single();
  if (error) throw error;
  return data;
};

export const getAllResidents = async (myId: string) => {
  // Find all profiles the current user already has a thread with
  const { data: threads } = await supabase
    .from('chat_threads')
    .select('participant_a, participant_b')
    .or(`participant_a.eq.${myId},participant_b.eq.${myId}`);

  const existingIds = (threads ?? []).map((t: any) =>
    t.participant_a === myId ? t.participant_b : t.participant_a
  );

  let query = supabase
    .from('profiles')
    .select('id, full_name, flat_number, role')
    .eq('is_active', true)
    .neq('id', myId)
    .order('flat_number');

  if (existingIds.length > 0) {
    query = query.not('id', 'in', `(${existingIds.join(',')})`);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
};

export const createAnnouncement = async (announcement: {
  posted_by: string;
  type: string;
  title: string;
  body: string;
}) => {
  const { data, error } = await supabase
    .from('announcements')
    .insert({ ...announcement, is_active: true, pinned: false })
    .select()
    .single();
  if (error) throw error;
  return data;
};

export const updateAnnouncement = async (
  id: string,
  updates: { type?: string; title?: string; body?: string },
) => {
  const { data, error } = await supabase
    .from('announcements')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
};

export const getUnreadThreadCount = async (myId: string): Promise<{ count: number; threadIds: string[] }> => {
  // Get all threads this user is part of
  const { data: threads } = await supabase
    .from('chat_threads')
    .select('id, participant_a, participant_b')
    .or(`participant_a.eq.${myId},participant_b.eq.${myId}`);

  if (!threads || threads.length === 0) return { count: 0, threadIds: [] };

  const threadIds = threads.map((t: any) => t.id);

  // Get the most recent message per thread that was NOT sent by this user
  const { data: messages } = await supabase
    .from('chat_messages')
    .select('thread_id')
    .in('thread_id', threadIds)
    .neq('sender_id', myId)
    .eq('is_deleted', false);

  if (!messages || messages.length === 0) return { count: 0, threadIds: [] };

  // Get unique thread IDs that have messages from others
  const uniqueThreadIds = [...new Set(messages.map((m: any) => m.thread_id))];
  return { count: uniqueThreadIds.length, threadIds: uniqueThreadIds };
};

export const getOrCreateThread = async (myId: string, otherId: string) => {
  const [a, b] = [myId, otherId].sort();

  // Check if thread already exists
  const { data: existing } = await supabase
    .from('chat_threads')
    .select('id')
    .eq('participant_a', a)
    .eq('participant_b', b)
    .single();

  if (existing) return existing.id;

  // Create new thread
  const { data: newThread, error } = await supabase
    .from('chat_threads')
    .insert({ participant_a: a, participant_b: b })
    .select('id')
    .single();

  if (error) throw error;
  return newThread!.id;
};
