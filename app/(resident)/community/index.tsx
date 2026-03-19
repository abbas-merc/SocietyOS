import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
  FlatList,
  Modal,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Plus, Search, X } from 'lucide-react-native';
import { router } from 'expo-router';
import { useAuthStore } from '@/store/authStore';
import {
  useAnnouncements,
  useChatThreads,
  useRealtimeAnnouncements,
  useMarkRead,
} from '@/hooks/resident/useCommunity';
import { getAllResidents, getOrCreateThread } from '@/services/resident/communityService';
import { AnnouncementCard } from '@/components/resident/community/AnnouncementCard';
import { ChatListItem } from '@/components/resident/community/ChatListItem';
import { BottomSheet } from '@/components/common/BottomSheet';
import { formatShortDate } from '@/utils/formatters';
import { useReadStore } from '@/store/readStore';

const TOP_TABS = ['Messages', 'Announcements'];

// ── Messages Panel ───────────────────────────────────────────────────────────
function MessagesPanel() {
  const user = useAuthStore((s) => s.user);
  const [searchQuery, setSearchQuery] = useState('');
  const { data: chatThreads = [] } = useChatThreads();

  // New Chat state
  const [newChatVisible, setNewChatVisible] = useState(false);
  const [residents, setResidents] = useState<any[]>([]);
  const [loadingResidents, setLoadingResidents] = useState(false);

  const filteredChats = chatThreads.filter((t: any) =>
    (t.recipientName ?? '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const openNewChat = async () => {
    setNewChatVisible(true);
    setLoadingResidents(true);
    try {
      const data = await getAllResidents(user!.id);
      setResidents(data);
    } catch (e) {
      Alert.alert('Error', 'Could not load residents.');
    } finally {
      setLoadingResidents(false);
    }
  };

  const startChat = async (otherId: string) => {
    try {
      setNewChatVisible(false);
      const threadId = await getOrCreateThread(user!.id, otherId);
      router.push(`/(resident)/community/chat?threadId=${threadId}`);
    } catch (e) {
      Alert.alert('Error', 'Could not start chat. Please try again.');
    }
  };

  const navigateToChat = (thread: any) => {
    router.push(`/(resident)/community/chat?threadId=${thread.id}`);
  };

  return (
    <View style={styles.panel}>
      <ScrollView
        contentContainerStyle={styles.messagesScroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Search */}
        <View style={styles.searchBar}>
          <Search size={16} color="#9CA3AF" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search conversations..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
            accessibilityLabel="Search conversations"
          />
        </View>

        {/* Chat List */}
        {filteredChats.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No conversations found</Text>
          </View>
        ) : (
          filteredChats.map((thread: any) => (
            <ChatListItem
              key={thread.id}
              thread={thread}
              onPress={() => navigateToChat(thread)}
            />
          ))
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={openNewChat}
        accessibilityLabel="New conversation"
      >
        <Plus size={24} color="#FFFFFF" />
      </TouchableOpacity>

      {/* New Chat Modal */}
      <Modal visible={newChatVisible} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
          <View style={styles.newChatHeader}>
            <Text style={styles.newChatTitle}>New Message</Text>
            <TouchableOpacity
              onPress={() => setNewChatVisible(false)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <X size={22} color="#6B7280" />
            </TouchableOpacity>
          </View>

          {loadingResidents ? (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
              <ActivityIndicator color="#1A56DB" />
            </View>
          ) : (
            <FlatList
              data={residents}
              keyExtractor={(item) => item.id}
              contentContainerStyle={{ paddingBottom: 40 }}
              renderItem={({ item }) => {
                const initials = (item.full_name ?? '')
                  .split(' ')
                  .map((n: string) => n[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase();

                return (
                  <TouchableOpacity
                    onPress={() => startChat(item.id)}
                    style={styles.residentRow}
                    accessibilityLabel={`Start chat with ${item.full_name}`}
                  >
                    <View style={styles.residentAvatar}>
                      <Text style={styles.residentInitials}>{initials}</Text>
                    </View>
                    <View>
                      <Text style={styles.residentName}>{item.full_name}</Text>
                      <Text style={styles.residentFlat}>Flat {item.flat_number}</Text>
                    </View>
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                <View style={{ padding: 32, alignItems: 'center' }}>
                  <Text style={{ color: '#6B7280', fontSize: 15 }}>No other residents found</Text>
                </View>
              }
            />
          )}
        </SafeAreaView>
      </Modal>
    </View>
  );
}

// ── Announcements Panel ──────────────────────────────────────────────────────
function AnnouncementsPanel() {
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<any>(null);
  const { data: announcements = [] } = useAnnouncements();
  const markRead = useMarkRead();
  const markAnnouncementRead = useReadStore((state) => state.markAnnouncementRead);
  const isAnnouncementRead = useReadStore((state) => state.isAnnouncementRead);
  useRealtimeAnnouncements();

  // Mark announcement as read when detail opens
  useEffect(() => {
    if (selectedAnnouncement?.id) {
      markRead.mutate(selectedAnnouncement.id);
      markAnnouncementRead(selectedAnnouncement.id);
    }
  }, [selectedAnnouncement?.id]);

  return (
    <View style={styles.panel}>
      <ScrollView
        contentContainerStyle={styles.announcementsScroll}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.sectionLabel}>Announcements</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.announcementsRow}
        >
          {announcements.map((ann: any) => (
            <View key={ann.id} style={{ position: 'relative' }}>
              <AnnouncementCard
                announcement={ann}
                onPress={() => setSelectedAnnouncement(ann)}
              />
              {!isAnnouncementRead(ann.id) && (
                <View style={{
                  position: 'absolute',
                  top: 6,
                  right: 6,
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  backgroundColor: '#EF4444',
                }} />
              )}
            </View>
          ))}
        </ScrollView>

        {announcements.length === 0 && (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No announcements yet</Text>
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Announcement Detail Bottom Sheet */}
      <BottomSheet
        visible={!!selectedAnnouncement}
        onClose={() => setSelectedAnnouncement(null)}
        title={selectedAnnouncement?.title}
        snapHeight={520}
      >
        {selectedAnnouncement && (
          <View>
            <View style={styles.sheetMeta}>
              <View style={styles.typeChip}>
                <Text style={styles.typeChipText}>{selectedAnnouncement.type.toUpperCase()}</Text>
              </View>
              <Text style={styles.sheetDate}>{formatShortDate(selectedAnnouncement.created_at ?? selectedAnnouncement.date)}</Text>
            </View>
            <Text style={styles.sheetBody}>{selectedAnnouncement.body}</Text>
          </View>
        )}
      </BottomSheet>
    </View>
  );
}

// ── Main Community Screen ────────────────────────────────────────────────────
export default function CommunityScreen() {
  const [activeTab, setActiveTab] = useState(0);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Community</Text>
      </View>
      {/* Top Tab Bar */}
      <View style={styles.tabBar}>
        {TOP_TABS.map((tab, i) => (
          <TouchableOpacity
            key={tab}
            style={[styles.topTab, activeTab === i && styles.activeTopTab]}
            onPress={() => setActiveTab(i)}
            accessibilityLabel={tab}
          >
            <Text style={[styles.topTabLabel, activeTab === i && styles.activeTopTabLabel]}>{tab}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={styles.tabIndicatorTrack}>
        <View style={[styles.tabIndicatorBar, { marginLeft: activeTab === 0 ? 0 : '50%' }]} />
      </View>

      {activeTab === 0 ? <MessagesPanel /> : <AnnouncementsPanel />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },

  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  topTab: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  activeTopTab: {},
  topTabLabel: { fontSize: 14, fontWeight: '600', color: '#9CA3AF' },
  activeTopTabLabel: { color: '#1A56DB' },
  tabIndicatorTrack: { height: 2, backgroundColor: '#E5E7EB', marginTop: -1 },
  tabIndicatorBar: { height: 2, width: '50%', backgroundColor: '#1A56DB' },

  panel: { flex: 1, backgroundColor: '#F9FAFB' },

  // Messages
  messagesScroll: { paddingBottom: 40 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    height: 40,
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
    paddingHorizontal: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyText: { fontSize: 14, color: '#9CA3AF' },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#1A56DB',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1A56DB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },

  // Announcements
  announcementsScroll: { paddingBottom: 40 },
  sectionLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#374151',
    paddingHorizontal: 16,
    marginTop: 16,
    marginBottom: 12,
  },
  announcementsRow: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  sheetMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  typeChip: {
    backgroundColor: '#EBF0FF',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  typeChipText: { fontSize: 11, fontWeight: '700', color: '#1A56DB' },
  sheetDate: { fontSize: 13, color: '#6B7280' },
  sheetBody: { fontSize: 15, color: '#374151', lineHeight: 24 },

  // New Chat Modal
  newChatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  newChatTitle: { fontSize: 20, fontWeight: '700', color: '#111827' },
  residentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  residentAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EBF0FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  residentInitials: { color: '#1A56DB', fontWeight: '700', fontSize: 14 },
  residentName: { fontSize: 16, fontWeight: '600', color: '#111827' },
  residentFlat: { fontSize: 13, color: '#6B7280', marginTop: 2 },
});
