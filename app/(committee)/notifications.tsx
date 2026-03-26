import React, { useCallback, useRef, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Animated, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { useReadStore } from '@/store/readStore';
import { getNotifications } from '@/services/notificationsService';
import { supabase } from '@/services/supabase';
import { Megaphone, MessageCircle, AlertTriangle, ChevronLeft, Trash2 } from 'lucide-react-native';
import { Swipeable } from 'react-native-gesture-handler';
import { formatTimeAgo } from '@/utils/formatters';

const ACCENT = '#059669';

const TYPE_COLORS: Record<string, string> = {
  general: '#1A56DB', agm: '#7C3AED', maintenance: '#F59E0B', festival: '#10B981', emergency: '#EF4444',
};

function urgencyAccent(urgency: string) {
  return urgency === 'urgent' ? '#EF4444' : urgency === 'high' ? '#F59E0B' : ACCENT;
}

function SwipeableRow({ children, onDelete }: { children: React.ReactNode; onDelete: () => void }) {
  const ref = useRef<Swipeable>(null);
  const renderRight = (_: Animated.AnimatedInterpolation<number>, dragX: Animated.AnimatedInterpolation<number>) => {
    const scale = dragX.interpolate({ inputRange: [-80, 0], outputRange: [1, 0.5], extrapolate: 'clamp' });
    return (
      <TouchableOpacity style={styles.deleteAction} onPress={() => { ref.current?.close(); onDelete(); }}>
        <Animated.View style={{ transform: [{ scale }] }}><Trash2 size={20} color="#FFF" /></Animated.View>
      </TouchableOpacity>
    );
  };
  return <Swipeable ref={ref} renderRightActions={renderRight} overshootRight={false}>{children}</Swipeable>;
}

export default function CommitteeNotificationsScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const readAnnouncementIds = useReadStore((s) => s.readAnnouncementIds);
  const readThreadIds = useReadStore((s) => s.readThreadIds);
  const readIssueIds = useReadStore((s) => s.readIssueIds);
  const markAnnouncementRead = useReadStore((s) => s.markAnnouncementRead);
  const markThreadRead = useReadStore((s) => s.markThreadRead);
  const markIssueRead = useReadStore((s) => s.markIssueRead);
  const dismissAll = useReadStore((s) => s.dismissAll);

  const { data } = useQuery({
    queryKey: ['committee-notifications', user?.id],
    queryFn: () => getNotifications(user!.id, 'committee'),
    enabled: !!user?.id,
  });

  useEffect(() => {
    const channel = supabase
      .channel('committee-notifications-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'announcements' },
        () => queryClient.invalidateQueries({ queryKey: ['committee-notifications', user?.id] })
      )
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' },
        () => queryClient.invalidateQueries({ queryKey: ['committee-notifications', user?.id] })
      )
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'issues' },
        () => queryClient.invalidateQueries({ queryKey: ['committee-notifications', user?.id] })
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user?.id]);

  const dismissAnnouncement = useCallback((id: string) => { markAnnouncementRead(id); }, [markAnnouncementRead]);
  const dismissMessage = useCallback((threadId: string) => { markThreadRead(threadId); }, [markThreadRead]);
  const dismissIssue = useCallback((id: string) => { markIssueRead(id); }, [markIssueRead]);

  const visibleAnnouncements = (data?.announcements ?? []).filter(
    (item: any) => !readAnnouncementIds.has(item.id)
  );
  const visibleMessages = (data?.messages ?? []).filter(
    (item: any) => !readThreadIds.has(item.thread_id)
  );
  const visibleIssues = (data?.issues ?? []).filter(
    (item: any) => !readIssueIds.has(item.id)
  );

  const handleClearAll = useCallback(() => {
    const annIds = visibleAnnouncements.map((a: any) => a.id);
    const threadIds = [...new Set(visibleMessages.map((m: any) => m.thread_id))];
    const issueIds = visibleIssues.map((i: any) => i.id);
    dismissAll(annIds, threadIds as string[], issueIds);
  }, [visibleAnnouncements, visibleMessages, visibleIssues, dismissAll]);

  const totalVisible = visibleAnnouncements.length + visibleMessages.length + visibleIssues.length;

  return (
    <View style={{ flex: 1, backgroundColor: '#F9FAFB' }}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
          <ChevronLeft size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={{ fontSize: 20, fontWeight: '700', color: '#111827', flex: 1 }}>Notifications</Text>
        {totalVisible > 0 && (
          <TouchableOpacity onPress={handleClearAll}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: '#EF4444' }}>Clear all</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView contentContainerStyle={{ padding: 16 }} showsVerticalScrollIndicator={false}>
        {/* Announcements */}
        <Text style={styles.sectionLabel}>New Announcements</Text>
        {visibleAnnouncements.length === 0 ? (
          <View style={styles.empty}><Text style={styles.emptyText}>No new announcements</Text></View>
        ) : visibleAnnouncements.map((item: any) => (
          <SwipeableRow key={item.id} onDelete={() => dismissAnnouncement(item.id)}>
            <TouchableOpacity
              onPress={() => { markAnnouncementRead(item.id); router.push('/(committee)/community'); }}
              style={styles.card}
            >
              <View style={{ width: 4, backgroundColor: TYPE_COLORS[item.type] ?? ACCENT }} />
              <View style={{ flex: 1, padding: 14 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                  <Megaphone size={14} color={TYPE_COLORS[item.type] ?? ACCENT} />
                  <Text style={{ fontSize: 12, fontWeight: '600', color: TYPE_COLORS[item.type] ?? ACCENT, textTransform: 'capitalize' }}>{item.type}</Text>
                </View>
                <Text style={styles.cardTitle}>{item.title}</Text>
                <Text style={styles.cardTime}>{formatTimeAgo(item.created_at)}</Text>
              </View>
            </TouchableOpacity>
          </SwipeableRow>
        ))}

        {/* New Issues */}
        <Text style={[styles.sectionLabel, { marginTop: 20 }]}>New Issues</Text>
        {visibleIssues.length === 0 ? (
          <View style={styles.empty}><Text style={styles.emptyText}>No new issues</Text></View>
        ) : visibleIssues.map((item: any) => (
          <SwipeableRow key={item.id} onDelete={() => dismissIssue(item.id)}>
            <TouchableOpacity
              onPress={() => { markIssueRead(item.id); router.push('/(committee)/society'); }}
              style={styles.card}
            >
              <View style={{ width: 4, backgroundColor: urgencyAccent(item.urgency) }} />
              <View style={{ flex: 1, padding: 14 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                  <AlertTriangle size={14} color={urgencyAccent(item.urgency)} />
                  <Text style={{ fontSize: 12, fontWeight: '600', color: '#6B7280', textTransform: 'capitalize' }}>{item.category} · {item.urgency}</Text>
                </View>
                <Text style={styles.cardTitle}>{item.title}</Text>
                {item.creator?.full_name ? (
                  <Text style={styles.cardSubtitle}>{item.creator.full_name} · Flat {item.creator.flat_number}</Text>
                ) : null}
                <Text style={styles.cardTime}>{formatTimeAgo(item.created_at)}</Text>
              </View>
            </TouchableOpacity>
          </SwipeableRow>
        ))}

        {/* Messages */}
        <Text style={[styles.sectionLabel, { marginTop: 20 }]}>New Messages</Text>
        {visibleMessages.length === 0 ? (
          <View style={styles.empty}><Text style={styles.emptyText}>No new messages</Text></View>
        ) : visibleMessages.map((item: any) => (
          <SwipeableRow key={item.id} onDelete={() => dismissMessage(item.thread_id)}>
            <TouchableOpacity
              onPress={() => { markThreadRead(item.thread_id); router.push(`/(committee)/community/chat?threadId=${item.thread_id}`); }}
              style={styles.card}
            >
              <View style={{ width: 4, backgroundColor: ACCENT }} />
              <View style={{ flex: 1, padding: 14 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                  <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: '#D1FAE5', justifyContent: 'center', alignItems: 'center' }}>
                    <MessageCircle size={16} color={ACCENT} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{item.sender?.full_name ?? 'Unknown'}</Text>
                    <Text style={{ fontSize: 12, color: '#6B7280' }}>Flat {item.sender?.flat_number ?? ''}</Text>
                  </View>
                </View>
                <Text style={{ fontSize: 13, color: '#6B7280', marginBottom: 4 }} numberOfLines={1}>{item.body}</Text>
                <Text style={styles.cardTime}>{formatTimeAgo(item.created_at)}</Text>
              </View>
            </TouchableOpacity>
          </SwipeableRow>
        ))}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, paddingTop: 56, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  sectionLabel: { fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 12 },
  card: { backgroundColor: 'white', borderRadius: 12, marginBottom: 10, overflow: 'hidden', borderWidth: 1, borderColor: '#E5E7EB', flexDirection: 'row' },
  cardTitle: { fontSize: 15, fontWeight: '600', color: '#111827' },
  cardSubtitle: { fontSize: 13, color: '#6B7280', marginTop: 2 },
  cardTime: { fontSize: 12, color: '#9CA3AF', marginTop: 4 },
  empty: { backgroundColor: 'white', borderRadius: 12, padding: 20, borderWidth: 1, borderColor: '#E5E7EB', alignItems: 'center', marginBottom: 4 },
  emptyText: { color: '#9CA3AF', fontSize: 14 },
  deleteAction: { backgroundColor: '#EF4444', justifyContent: 'center', alignItems: 'center', width: 72, borderRadius: 12, marginBottom: 10, marginLeft: 8 },
});
