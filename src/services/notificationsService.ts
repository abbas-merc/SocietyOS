import { supabase } from '@/services/supabase';

export const getNotifications = async (userId: string, role: string) => {
  // 1. Announcements (all personas)
  const { data: announcements, error: annoError } = await supabase
    .from('announcements')
    .select('id, title, type, created_at')
    .eq('is_active', true)
    .order('created_at', { ascending: false })
    .limit(20);
  if (annoError) throw annoError;

  // 2. Messages: only from threads this user participates in
  const { data: threads } = await supabase
    .from('chat_threads')
    .select('id')
    .or(`participant_a.eq.${userId},participant_b.eq.${userId}`);
  const threadIds = (threads ?? []).map((t: any) => t.id);

  let messages: any[] = [];
  if (threadIds.length > 0) {
    const { data: recentMessages } = await supabase
      .from('chat_messages')
      .select('id, body, created_at, thread_id, sender:profiles!sender_id(full_name, flat_number)')
      .neq('sender_id', userId)
      .in('thread_id', threadIds)
      .order('created_at', { ascending: false })
      .limit(20);
    messages = recentMessages ?? [];
  }

  // 3. Issues: resident sees only their own; others see the 10 most recent
  let issueQuery = supabase
    .from('issues')
    .select('id, title, category, urgency, status, created_at, creator:profiles!created_by(full_name, flat_number)')
    .order('created_at', { ascending: false })
    .limit(10);
  if (role === 'resident') {
    issueQuery = issueQuery.eq('created_by', userId);
  }
  const { data: issues } = await issueQuery;

  return {
    announcements: announcements ?? [],
    messages,
    issues: issues ?? [],
  };
};
