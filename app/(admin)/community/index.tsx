import React, { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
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
import { Plus, Search, X, Pencil } from 'lucide-react-native';
import { router } from 'expo-router';
import { useAuthStore } from '@/store/authStore';
import {
  useAnnouncements,
  useChatThreads,
  useRealtimeAnnouncements,
  useMarkRead,
  useCreateAnnouncement,
  useUpdateAnnouncement,
} from '@/hooks/resident/useCommunity';
import { getAllResidents, getOrCreateThread } from '@/services/resident/communityService';
import { ChatListItem } from '@/components/resident/community/ChatListItem';
import { BottomSheet } from '@/components/common/BottomSheet';
import { formatShortDate } from '@/utils/formatters';
import { useReadStore } from '@/store/readStore';

const TOP_TABS = ['Messages', 'Announcements'];

const ANNOUNCEMENT_TYPES = [
  { key: 'general', label: 'General', bg: '#EBF0FF', color: '#1A56DB' },
  { key: 'agm', label: 'AGM', bg: '#EDE9FE', color: '#7C3AED' },
  { key: 'maintenance', label: 'Maintenance', bg: '#FEF3C7', color: '#F59E0B' },
  { key: 'festival', label: 'Festival', bg: '#D1FAE5', color: '#10B981' },
  { key: 'emergency', label: 'Emergency', bg: '#FEE2E2', color: '#EF4444' },
];

// ── Messages Panel ───────────────────────────────────────────────────────────
function MessagesPanel() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const { data: chatThreads = [] } = useChatThreads();
  const [newChatVisible, setNewChatVisible] = useState(false);

  const { data: residents = [], isLoading: loadingResidents } = useQuery({
    queryKey: ['available-residents', user?.id],
    queryFn: () => getAllResidents(user!.id),
    enabled: newChatVisible && !!user?.id,
  });

  const filteredChats = chatThreads.filter((t: any) =>
    (t.recipientName ?? '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const startChat = async (otherId: string) => {
    try {
      setNewChatVisible(false);
      const threadId = await getOrCreateThread(user!.id, otherId);
      queryClient.invalidateQueries({ queryKey: ['available-residents', user?.id] });
      router.push(`/(admin)/community/chat?threadId=${threadId}`);
    } catch (e) {
      Alert.alert('Error', 'Could not start chat. Please try again.');
    }
  };

  const navigateToChat = (thread: any) => {
    router.push(`/(admin)/community/chat?threadId=${thread.id}`);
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
        onPress={() => setNewChatVisible(true)}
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
  const user = useAuthStore((s) => s.user);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<any>(null);
  const { data: announcements = [] } = useAnnouncements();
  const markRead = useMarkRead();
  const createAnnouncement = useCreateAnnouncement();
  const updateAnnouncementMutation = useUpdateAnnouncement();
  const markAnnouncementRead = useReadStore((state) => state.markAnnouncementRead);
  const isAnnouncementRead = useReadStore((state) => state.isAnnouncementRead);
  useRealtimeAnnouncements();

  // Create/Edit Announcement modal state
  const [createVisible, setCreateVisible] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<any>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState('general');
  const [newBody, setNewBody] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEditing = !!editingAnnouncement;

  // Mark announcement as read when detail opens
  useEffect(() => {
    if (selectedAnnouncement?.id) {
      markRead.mutate(selectedAnnouncement.id);
      markAnnouncementRead(selectedAnnouncement.id);
    }
  }, [selectedAnnouncement?.id]);

  const handlePostAnnouncement = async () => {
    if (!newTitle.trim() || !newBody.trim()) {
      Alert.alert('Missing Fields', 'Please fill in both the title and body.');
      return;
    }
    setIsSubmitting(true);
    try {
      if (isEditing) {
        await updateAnnouncementMutation.mutateAsync({
          id: editingAnnouncement.id,
          updates: { title: newTitle.trim(), type: newType, body: newBody.trim() },
        });
        setCreateVisible(false);
        setEditingAnnouncement(null);
        setNewTitle(''); setNewType('general'); setNewBody('');
        Alert.alert('Updated', 'Announcement updated successfully.');
      } else {
        await createAnnouncement.mutateAsync({
          title: newTitle.trim(),
          type: newType,
          body: newBody.trim(),
        });
        setCreateVisible(false);
        setNewTitle(''); setNewType('general'); setNewBody('');
        Alert.alert('Success', 'Announcement posted successfully.');
      }
    } catch (e) {
      Alert.alert('Error', isEditing ? 'Could not update announcement.' : 'Could not post announcement. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditAnnouncement = (ann: any) => {
    setEditingAnnouncement(ann);
    setNewTitle(ann.title ?? '');
    setNewType(ann.type ?? 'general');
    setNewBody(ann.body ?? '');
    setSelectedAnnouncement(null);
    setCreateVisible(true);
  };

  const selectedTypeConfig = ANNOUNCEMENT_TYPES.find((t) => t.key === newType);

  return (
    <View style={styles.panel}>
      <FlatList
        data={announcements}
        keyExtractor={(item: any) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: 4, paddingBottom: 100 }}
        ListHeaderComponent={<Text style={styles.sectionLabel}>Announcements</Text>}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No announcements yet</Text>
          </View>
        }
        renderItem={({ item: ann }: any) => {
          const typeConfig = ANNOUNCEMENT_TYPES.find((t) => t.key === ann.type) ?? ANNOUNCEMENT_TYPES[0];
          return (
            <TouchableOpacity
              onPress={() => setSelectedAnnouncement(ann)}
              activeOpacity={0.8}
              style={{ marginHorizontal: 16, marginBottom: 10, borderRadius: 12, backgroundColor: typeConfig.bg, flexDirection: 'row', overflow: 'hidden' }}
            >
              <View style={{ width: 4, backgroundColor: typeConfig.color }} />
              <View style={{ flex: 1, padding: 14 }}>
                <View style={{ backgroundColor: typeConfig.color, borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2, alignSelf: 'flex-start', marginBottom: 6 }}>
                  <Text style={{ color: '#FFF', fontSize: 10, fontWeight: '700' }}>{typeConfig.label}</Text>
                </View>
                <Text style={{ fontSize: 15, fontWeight: '600', color: '#111827', marginBottom: 4 }} numberOfLines={2}>{ann.title}</Text>
                <Text style={{ fontSize: 12, color: '#6B7280' }}>{formatShortDate(ann.created_at ?? ann.date)}</Text>
              </View>
              {!isAnnouncementRead(ann.id) && (
                <View style={{ position: 'absolute', top: 8, right: 8, width: 8, height: 8, borderRadius: 4, backgroundColor: '#EF4444' }} />
              )}
            </TouchableOpacity>
          );
        }}
      />

      {/* Create Announcement FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setCreateVisible(true)}
        accessibilityLabel="Create announcement"
      >
        <Plus size={24} color="#FFFFFF" />
      </TouchableOpacity>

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
            {selectedAnnouncement.posted_by === user?.id && (
              <TouchableOpacity
                style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 20, padding: 14, borderRadius: 12, borderWidth: 1.5, borderColor: '#1A56DB', alignSelf: 'flex-start' }}
                onPress={() => openEditAnnouncement(selectedAnnouncement)}
                accessibilityLabel="Edit announcement"
              >
                <Pencil size={16} color="#1A56DB" />
                <Text style={{ color: '#1A56DB', fontWeight: '600', fontSize: 14 }}>Edit</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </BottomSheet>

      {/* Create Announcement Modal */}
      <Modal visible={createVisible} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
          <View style={styles.newChatHeader}>
            <Text style={styles.newChatTitle}>{isEditing ? 'Edit Announcement' : 'Create Announcement'}</Text>
            <TouchableOpacity
              onPress={() => { setCreateVisible(false); setEditingAnnouncement(null); setNewTitle(''); setNewType('general'); setNewBody(''); }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <X size={22} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerStyle={{ padding: 20 }}
            keyboardShouldPersistTaps="handled"
          >
            {/* Title Input */}
            <Text style={styles.formLabel}>Title</Text>
            <TextInput
              style={styles.formInput}
              placeholder="Announcement title"
              placeholderTextColor="#9CA3AF"
              value={newTitle}
              onChangeText={setNewTitle}
              accessibilityLabel="Announcement title"
            />

            {/* Type Selector */}
            <Text style={[styles.formLabel, { marginTop: 20 }]}>Type</Text>
            <View style={styles.typeChipsRow}>
              {ANNOUNCEMENT_TYPES.map((t) => {
                const isSelected = newType === t.key;
                return (
                  <TouchableOpacity
                    key={t.key}
                    onPress={() => setNewType(t.key)}
                    style={[
                      styles.typeSelectChip,
                      {
                        backgroundColor: isSelected ? t.bg : '#F9FAFB',
                        borderColor: isSelected ? t.color : '#E5E7EB',
                      },
                    ]}
                    accessibilityLabel={`Type: ${t.label}`}
                  >
                    <Text
                      style={[
                        styles.typeSelectChipText,
                        { color: isSelected ? t.color : '#6B7280' },
                      ]}
                    >
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Body Input */}
            <Text style={[styles.formLabel, { marginTop: 20 }]}>Body</Text>
            <TextInput
              style={[styles.formInput, styles.formTextArea]}
              placeholder="Write announcement details..."
              placeholderTextColor="#9CA3AF"
              value={newBody}
              onChangeText={setNewBody}
              multiline
              textAlignVertical="top"
              accessibilityLabel="Announcement body"
            />

            {/* Post Button */}
            <TouchableOpacity
              style={[
                styles.postButton,
                (isSubmitting || !newTitle.trim() || !newBody.trim()) && { opacity: 0.5 },
              ]}
              onPress={handlePostAnnouncement}
              disabled={isSubmitting || !newTitle.trim() || !newBody.trim()}
              accessibilityLabel="Post announcement"
            >
              {isSubmitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.postButtonText}>{isEditing ? 'Save Changes' : 'Post Announcement'}</Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>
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
  activeTopTabLabel: { color: '#111827' },
  tabIndicatorTrack: { height: 2, backgroundColor: '#E5E7EB', marginTop: -1 },
  tabIndicatorBar: { height: 2, width: '50%', backgroundColor: '#111827' },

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

  // Create Announcement form
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  formInput: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#111827',
  },
  formTextArea: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
  typeChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeSelectChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  typeSelectChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  postButton: {
    backgroundColor: '#1A56DB',
    borderRadius: 12,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 28,
  },
  postButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
