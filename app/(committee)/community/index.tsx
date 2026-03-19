import React, { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView,
  TextInput, FlatList, Modal, ActivityIndicator, Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Plus, Search, X, Pencil } from 'lucide-react-native';
import { router } from 'expo-router';
import { useAuthStore } from '@/store/authStore';
import {
  useAnnouncements, useChatThreads, useRealtimeAnnouncements,
  useMarkRead, useCreateAnnouncement, useUpdateAnnouncement,
} from '@/hooks/resident/useCommunity';
import { getAllResidents, getOrCreateThread } from '@/services/resident/communityService';
import { ChatListItem } from '@/components/resident/community/ChatListItem';
import { BottomSheet } from '@/components/common/BottomSheet';
import { formatShortDate } from '@/utils/formatters';
import { useReadStore } from '@/store/readStore';

const ACCENT = '#059669';
const TOP_TABS = ['Messages', 'Announcements'];
const ANNOUNCEMENT_TYPES = [
  { key: 'general', label: 'General', bg: '#EBF0FF', color: '#1A56DB' },
  { key: 'agm', label: 'AGM', bg: '#EDE9FE', color: '#7C3AED' },
  { key: 'maintenance', label: 'Maintenance', bg: '#FEF3C7', color: '#F59E0B' },
  { key: 'festival', label: 'Festival', bg: '#D1FAE5', color: '#10B981' },
  { key: 'emergency', label: 'Emergency', bg: '#FEE2E2', color: '#EF4444' },
];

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
      router.push(`/(committee)/community/chat?threadId=${threadId}`);
    } catch { Alert.alert('Error', 'Could not start chat. Please try again.'); }
  };

  return (
    <View style={styles.panel}>
      <ScrollView contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        <View style={styles.searchBar}>
          <Search size={16} color="#9CA3AF" />
          <TextInput style={styles.searchInput} placeholder="Search conversations..." placeholderTextColor="#9CA3AF" value={searchQuery} onChangeText={setSearchQuery} />
        </View>
        {filteredChats.length === 0 ? (
          <View style={styles.emptyContainer}><Text style={styles.emptyText}>No conversations found</Text></View>
        ) : (
          filteredChats.map((thread: any) => (
            <ChatListItem key={thread.id} thread={thread} onPress={() => router.push(`/(committee)/community/chat?threadId=${thread.id}`)} />
          ))
        )}
      </ScrollView>
      <TouchableOpacity style={[styles.fab, { backgroundColor: ACCENT }]} onPress={() => setNewChatVisible(true)}>
        <Plus size={24} color="#FFFFFF" />
      </TouchableOpacity>
      <Modal visible={newChatVisible} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
          <View style={styles.newChatHeader}>
            <Text style={styles.newChatTitle}>New Message</Text>
            <TouchableOpacity onPress={() => setNewChatVisible(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <X size={22} color="#6B7280" />
            </TouchableOpacity>
          </View>
          {loadingResidents ? (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}><ActivityIndicator color={ACCENT} /></View>
          ) : (
            <FlatList
              data={residents}
              keyExtractor={(item) => item.id}
              contentContainerStyle={{ paddingBottom: 40 }}
              renderItem={({ item }) => {
                const initials = (item.full_name ?? '').split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase();
                return (
                  <TouchableOpacity onPress={() => startChat(item.id)} style={styles.residentRow}>
                    <View style={[styles.residentAvatar, { backgroundColor: '#D1FAE5' }]}>
                      <Text style={[styles.residentInitials, { color: ACCENT }]}>{initials}</Text>
                    </View>
                    <View>
                      <Text style={styles.residentName}>{item.full_name}</Text>
                      <Text style={styles.residentFlat}>Flat {item.flat_number}</Text>
                    </View>
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={<View style={{ padding: 32, alignItems: 'center' }}><Text style={{ color: '#6B7280', fontSize: 15 }}>No residents found</Text></View>}
            />
          )}
        </SafeAreaView>
      </Modal>
    </View>
  );
}

function AnnouncementsPanel() {
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<any>(null);
  const { data: announcements = [] } = useAnnouncements();
  const markRead = useMarkRead();
  const createAnnouncement = useCreateAnnouncement();
  const updateAnnouncementMutation = useUpdateAnnouncement();
  const user = useAuthStore((s) => s.user);
  const markAnnouncementRead = useReadStore((state) => state.markAnnouncementRead);
  const isAnnouncementRead = useReadStore((state) => state.isAnnouncementRead);
  useRealtimeAnnouncements();
  const [createVisible, setCreateVisible] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<any>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState('general');
  const [newBody, setNewBody] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isEditing = !!editingAnnouncement;

  useEffect(() => {
    if (selectedAnnouncement?.id) {
      markRead.mutate(selectedAnnouncement.id);
      markAnnouncementRead(selectedAnnouncement.id);
    }
  }, [selectedAnnouncement?.id]);

  const handlePost = async () => {
    if (!newTitle.trim() || !newBody.trim()) { Alert.alert('Missing Fields', 'Please fill in title and body.'); return; }
    setIsSubmitting(true);
    try {
      if (isEditing) {
        await updateAnnouncementMutation.mutateAsync({ id: editingAnnouncement.id, updates: { title: newTitle.trim(), type: newType, body: newBody.trim() } });
      } else {
        await createAnnouncement.mutateAsync({ title: newTitle.trim(), type: newType, body: newBody.trim() });
      }
      setCreateVisible(false); setEditingAnnouncement(null); setNewTitle(''); setNewType('general'); setNewBody('');
      Alert.alert('Success', isEditing ? 'Announcement updated.' : 'Announcement posted successfully.');
    } catch { Alert.alert('Error', 'Could not save announcement. Please try again.'); }
    finally { setIsSubmitting(false); }
  };

  const openEditAnnouncement = (ann: any) => {
    setEditingAnnouncement(ann);
    setNewTitle(ann.title); setNewType(ann.type ?? 'general'); setNewBody(ann.body ?? '');
    setSelectedAnnouncement(null);
    setCreateVisible(true);
  };

  return (
    <View style={styles.panel}>
      <FlatList
        data={announcements}
        keyExtractor={(item: any) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: 4, paddingBottom: 100 }}
        ListHeaderComponent={<Text style={styles.sectionLabel}>Announcements</Text>}
        ListEmptyComponent={<View style={styles.emptyContainer}><Text style={styles.emptyText}>No announcements yet</Text></View>}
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

      <TouchableOpacity style={[styles.fab, { backgroundColor: ACCENT }]} onPress={() => setCreateVisible(true)}>
        <Plus size={24} color="#FFFFFF" />
      </TouchableOpacity>

      <BottomSheet visible={!!selectedAnnouncement} onClose={() => setSelectedAnnouncement(null)} title={selectedAnnouncement?.title} snapHeight={520}>
        {selectedAnnouncement && (
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <View style={{ backgroundColor: '#EBF0FF', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 3 }}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#1A56DB' }}>{selectedAnnouncement.type.toUpperCase()}</Text>
              </View>
              <Text style={{ fontSize: 13, color: '#6B7280' }}>{formatShortDate(selectedAnnouncement.created_at ?? selectedAnnouncement.date)}</Text>
            </View>
            <Text style={{ fontSize: 15, color: '#374151', lineHeight: 24 }}>{selectedAnnouncement.body}</Text>
            {selectedAnnouncement.posted_by === user?.id && (
              <TouchableOpacity onPress={() => openEditAnnouncement(selectedAnnouncement)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 16, alignSelf: 'flex-start', backgroundColor: '#F3F4F6', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 10 }}>
                <Pencil size={14} color={ACCENT} />
                <Text style={{ fontSize: 13, fontWeight: '600', color: ACCENT }}>Edit</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </BottomSheet>

      <Modal visible={createVisible} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
          <View style={styles.newChatHeader}>
            <Text style={styles.newChatTitle}>{isEditing ? 'Edit Announcement' : 'Create Announcement'}</Text>
            <TouchableOpacity onPress={() => { setCreateVisible(false); setEditingAnnouncement(null); }} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <X size={22} color="#6B7280" />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
            <Text style={styles.formLabel}>Title</Text>
            <TextInput style={styles.formInput} placeholder="Announcement title" placeholderTextColor="#9CA3AF" value={newTitle} onChangeText={setNewTitle} />
            <Text style={[styles.formLabel, { marginTop: 20 }]}>Type</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
              {ANNOUNCEMENT_TYPES.map((t) => (
                <TouchableOpacity key={t.key} onPress={() => setNewType(t.key)} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, backgroundColor: newType === t.key ? t.bg : '#F9FAFB', borderColor: newType === t.key ? t.color : '#E5E7EB' }}>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: newType === t.key ? t.color : '#6B7280' }}>{t.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.formLabel}>Body</Text>
            <TextInput style={[styles.formInput, { minHeight: 120, textAlignVertical: 'top' }]} placeholder="Write announcement details..." placeholderTextColor="#9CA3AF" value={newBody} onChangeText={setNewBody} multiline textAlignVertical="top" />
            <TouchableOpacity style={[{ backgroundColor: ACCENT, borderRadius: 12, height: 52, alignItems: 'center', justifyContent: 'center', marginTop: 28 }, (isSubmitting || !newTitle.trim() || !newBody.trim()) && { opacity: 0.5 }]} onPress={handlePost} disabled={isSubmitting || !newTitle.trim() || !newBody.trim()}>
              {isSubmitting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '700' }}>{isEditing ? 'Update Announcement' : 'Post Announcement'}</Text>}
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

export default function CommitteeCommunityScreen() {
  const [activeTab, setActiveTab] = useState(0);
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <View style={styles.header}><Text style={styles.headerTitle}>Community</Text></View>
      <View style={styles.tabBar}>
        {TOP_TABS.map((tab, i) => (
          <TouchableOpacity key={tab} style={styles.topTab} onPress={() => setActiveTab(i)}>
            <Text style={[styles.topTabLabel, activeTab === i && { color: ACCENT }]}>{tab}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={styles.tabIndicatorTrack}>
        <View style={[styles.tabIndicatorBar, { marginLeft: activeTab === 0 ? 0 : '50%', backgroundColor: ACCENT }]} />
      </View>
      {activeTab === 0 ? <MessagesPanel /> : <AnnouncementsPanel />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
  tabBar: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  topTab: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  topTabLabel: { fontSize: 14, fontWeight: '600', color: '#9CA3AF' },
  tabIndicatorTrack: { height: 2, backgroundColor: '#E5E7EB', marginTop: -1 },
  tabIndicatorBar: { height: 2, width: '50%' },
  panel: { flex: 1, backgroundColor: '#F9FAFB' },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F9FAFB', borderRadius: 10, height: 40, marginHorizontal: 16, marginTop: 16, marginBottom: 8, paddingHorizontal: 12, gap: 8, borderWidth: 1, borderColor: '#E5E7EB' },
  searchInput: { flex: 1, fontSize: 14, color: '#111827' },
  emptyContainer: { alignItems: 'center', paddingVertical: 32 },
  emptyText: { fontSize: 14, color: '#9CA3AF' },
  fab: { position: 'absolute', bottom: 24, right: 20, width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 6 },
  sectionLabel: { fontSize: 15, fontWeight: '600', color: '#374151', paddingHorizontal: 16, marginTop: 16, marginBottom: 12 },
  newChatHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  newChatTitle: { fontSize: 20, fontWeight: '700', color: '#111827' },
  residentRow: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  residentAvatar: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  residentInitials: { fontWeight: '700', fontSize: 14 },
  residentName: { fontSize: 16, fontWeight: '600', color: '#111827' },
  residentFlat: { fontSize: 13, color: '#6B7280', marginTop: 2 },
  formLabel: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 8 },
  formInput: { backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: '#111827' },
});
