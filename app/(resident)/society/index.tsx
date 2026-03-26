import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ScrollView,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Image,
  Linking,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Plus, Play } from 'lucide-react-native';
import { useMyIssues, useCreateIssue, useUpdateIssue, useDeleteIssue } from '@/hooks/resident/useIssues';
import { useMyParkingLogs } from '@/hooks/resident/useParking';
import { IssueCard } from '@/components/resident/society/IssueCard';
import { IssueFilterBar } from '@/components/resident/society/IssueFilterBar';
import { ParkingLogCard } from '@/components/resident/society/ParkingLogCard';
import { BottomSheet } from '@/components/common/BottomSheet';
import { MediaPickerStrip, MediaFile } from '@/components/common/MediaPickerStrip';
import { uploadIssueMedia, updateIssuePhotoUrls } from '@/services/resident/issuesService';
import { useAuthStore } from '@/store/authStore';
import { supabase } from '@/services/supabase';
import { useQueryClient } from '@tanstack/react-query';
import { IssueCategory, IssueUrgency } from '@/types/issue.types';
import { formatDate } from '@/utils/formatters';

const TOP_TABS = ['My Issues', 'Parking'];
const CATEGORIES: IssueCategory[] = ['maintenance', 'cleaning', 'security', 'utilities', 'admin', 'other'];
const URGENCIES: IssueUrgency[] = ['low', 'medium', 'high', 'urgent'];

// ── Issues Panel ─────────────────────────────────────────────────────────────
function IssuesPanel() {
  const [activeFilter, setActiveFilter] = useState('All');
  const statusMap: Record<string, string | undefined> = {
    'All': undefined,
    'Open': 'open',
    'In Progress': 'in_progress',
    'Resolved': 'resolved',
    'Closed': 'closed',
  };
  const { data: issues = [], isLoading, refetch, isRefetching } = useMyIssues(statusMap[activeFilter]);
  const createIssueMutation = useCreateIssue();
  const updateIssueMutation = useUpdateIssue();
  const deleteIssueMutation = useDeleteIssue();
  const [selectedIssue, setSelectedIssue] = useState<any>(null);
  const [showNewIssue, setShowNewIssue] = useState(false);

  // Edit mode state
  const [editMode, setEditMode] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editCategory, setEditCategory] = useState<IssueCategory>('maintenance');
  const [editUrgency, setEditUrgency] = useState<IssueUrgency>('medium');

  // New issue form
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<IssueCategory>('maintenance');
  const [newUrgency, setNewUrgency] = useState<IssueUrgency>('medium');
  const [newDescription, setNewDescription] = useState('');
  const [newMedia, setNewMedia] = useState<MediaFile[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetNewForm = () => {
    setNewTitle('');
    setNewCategory('maintenance');
    setNewUrgency('medium');
    setNewDescription('');
    setNewMedia([]);
  };

  const CATEGORY_ASSIGNMENT: Record<string, string> = {
    maintenance: 'committee', cleaning: 'committee', utilities: 'committee',
    security: 'support', admin: 'admin', other: 'committee',
  };

  const handleSubmit = async () => {
    if (!newTitle.trim()) { Alert.alert('Title required', 'Please enter a title for the issue.'); return; }
    if (!newDescription.trim()) { Alert.alert('Description required', 'Please describe the issue.'); return; }
    setIsSubmitting(true);
    try {
      const created = await createIssueMutation.mutateAsync({
        title: newTitle.trim(),
        description: newDescription.trim(),
        category: newCategory,
        urgency: newUrgency,
        assigned_to: CATEGORY_ASSIGNMENT[newCategory] ?? 'committee',
      });
      // Media upload is best-effort — don't fail the whole submission if it errors
      if (newMedia.length > 0 && created?.id) {
        try {
          const urls = await uploadIssueMedia(created.id, newMedia);
          await updateIssuePhotoUrls(created.id, urls);
        } catch {
          // Silently ignore media upload failures; issue was created successfully
        }
        refetch();
      }
      setShowNewIssue(false);
      resetNewForm();
      Alert.alert('Issue Submitted', 'Your issue has been reported successfully.');
    } catch {
      Alert.alert('Upload Failed', 'Could not submit your issue. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditMode = () => {
    setEditTitle(selectedIssue.title ?? '');
    setEditDescription(selectedIssue.description ?? '');
    setEditCategory(selectedIssue.category ?? 'maintenance');
    setEditUrgency(selectedIssue.urgency ?? 'medium');
    setEditMode(true);
  };

  const handleSaveEdit = async () => {
    if (!editTitle.trim()) { Alert.alert('Title required', 'Please enter a title.'); return; }
    try {
      await updateIssueMutation.mutateAsync({
        id: selectedIssue.id,
        updates: {
          title: editTitle.trim(),
          description: editDescription.trim(),
          category: editCategory,
          urgency: editUrgency,
        },
      });
      setEditMode(false);
      setSelectedIssue(null);
    } catch (e) {
      Alert.alert('Error', 'Could not save changes. Please try again.');
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Issue',
      'Are you sure you want to delete this issue? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteIssueMutation.mutateAsync(selectedIssue.id);
              setSelectedIssue(null);
            } catch (e) {
              Alert.alert('Error', 'Could not delete issue. Please try again.');
            }
          },
        },
      ]
    );
  };

  const closeDetail = () => {
    setSelectedIssue(null);
    setEditMode(false);
  };

  return (
    <View style={styles.panel}>
      <IssueFilterBar active={activeFilter} onSelect={setActiveFilter} />

      {isLoading ? (
        <View style={styles.empty}><ActivityIndicator color="#1A56DB" /></View>
      ) : issues.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No issues found</Text>
          <Text style={styles.emptySubtext}>
            {activeFilter === 'All' ? 'Tap + to report a new issue' : `No ${activeFilter.toLowerCase()} issues`}
          </Text>
        </View>
      ) : (
        <FlatList
          data={issues}
          keyExtractor={(item: any) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#1A56DB" />}
          renderItem={({ item }: any) => (
            <IssueCard issue={item} onPress={() => setSelectedIssue(item)} />
          )}
        />
      )}

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={() => setShowNewIssue(true)} accessibilityLabel="Report new issue">
        <Plus size={24} color="#FFFFFF" />
      </TouchableOpacity>

      {/* Issue Detail Sheet */}
      <BottomSheet visible={!!selectedIssue} onClose={closeDetail} title={editMode ? 'Edit Issue' : selectedIssue?.title} snapHeight={editMode ? 580 : 560}>
        {selectedIssue && !editMode && (
          <View>
            <DetailRow label="Status" value={(selectedIssue.status ?? '').replace('_', ' ')} />
            <DetailRow label="Category" value={selectedIssue.category} />
            <DetailRow label="Urgency" value={selectedIssue.urgency} />
            <DetailRow label="Reported" value={formatDate(selectedIssue.created_at ?? selectedIssue.dateCreated)} />
            {selectedIssue.assigned_to && <DetailRow label="Assigned to" value={selectedIssue.assigned_to} />}
            <Text style={styles.descTitle}>Description</Text>
            <Text style={styles.descText}>{selectedIssue.description}</Text>
            {Array.isArray(selectedIssue.photo_urls) && selectedIssue.photo_urls.length > 0 && (
              <>
                <Text style={styles.descTitle}>Attachments</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                  <View style={{ flexDirection: 'row', gap: 8, paddingVertical: 4 }}>
                    {selectedIssue.photo_urls.map((url: string, idx: number) => {
                      const isVideo = /\.(mp4|mov|avi|webm)(\?|$)/i.test(url) || url.includes('/video');
                      return (
                        <TouchableOpacity
                          key={idx}
                          onPress={() => Linking.openURL(url)}
                          accessibilityLabel={`Open attachment ${idx + 1}`}
                        >
                          {isVideo ? (
                            <View style={styles.attachVideoThumb}>
                              <Play size={20} color="#FFFFFF" fill="#FFFFFF" />
                              <Text style={styles.attachVideoLabel}>VIDEO</Text>
                            </View>
                          ) : (
                            <Image source={{ uri: url }} style={styles.attachThumb} />
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </ScrollView>
              </>
            )}
            {(selectedIssue.issue_updates ?? selectedIssue.updates ?? []).length > 0 && (
              <>
                <Text style={styles.updatesTitle}>Updates ({(selectedIssue.issue_updates ?? selectedIssue.updates).length})</Text>
                {(selectedIssue.issue_updates ?? selectedIssue.updates).map((u: any) => (
                  <View key={u.id} style={styles.updateCard}>
                    <Text style={styles.updateAuthor}>{u.author?.full_name ?? u.authorName} · {u.author?.role ?? u.authorRole}</Text>
                    <Text style={styles.updateMsg}>{u.message}</Text>
                    <Text style={styles.updateTime}>{formatDate(u.created_at ?? u.timestamp)}</Text>
                  </View>
                ))}
              </>
            )}
            {/* Edit / Delete buttons — only for open or in_progress issues */}
            {(selectedIssue.status === 'open' || selectedIssue.status === 'in_progress') && (
              <View style={styles.actionRow}>
                <TouchableOpacity onPress={openEditMode} style={styles.editBtn} accessibilityLabel="Edit issue">
                  <Text style={styles.editBtnText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={handleDelete} style={styles.deleteBtn} accessibilityLabel="Delete issue">
                  <Text style={styles.deleteBtnText}>Delete</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
        {selectedIssue && editMode && (
          <View>
            <Text style={styles.formLabel}>Title *</Text>
            <TextInput
              style={styles.formInput}
              value={editTitle}
              onChangeText={setEditTitle}
              placeholder="Issue title"
              placeholderTextColor="#9CA3AF"
              maxLength={80}
            />
            <Text style={styles.formLabel}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              <View style={styles.chipRow}>
                {CATEGORIES.map((cat) => (
                  <TouchableOpacity key={cat} style={[styles.chip, editCategory === cat && styles.activeChip]} onPress={() => setEditCategory(cat)}>
                    <Text style={[styles.chipText, editCategory === cat && styles.activeChipText]}>{cat}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
            <Text style={styles.formLabel}>Urgency</Text>
            <View style={styles.chipRow}>
              {URGENCIES.map((u) => (
                <TouchableOpacity key={u} style={[styles.chip, editUrgency === u && styles.activeChip]} onPress={() => setEditUrgency(u)}>
                  <Text style={[styles.chipText, editUrgency === u && styles.activeChipText]}>{u}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={[styles.formLabel, { marginTop: 12 }]}>Description</Text>
            <TextInput
              style={[styles.formInput, styles.textarea]}
              value={editDescription}
              onChangeText={setEditDescription}
              placeholder="Describe the issue..."
              placeholderTextColor="#9CA3AF"
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              maxLength={500}
            />
            <View style={styles.actionRow}>
              <TouchableOpacity onPress={() => setEditMode(false)} style={styles.cancelBtn} accessibilityLabel="Cancel editing">
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSaveEdit}
                style={[styles.submitBtn, { flex: 1 }]}
                accessibilityLabel="Save changes"
                disabled={updateIssueMutation.isPending}
              >
                <Text style={styles.submitBtnText}>
                  {updateIssueMutation.isPending ? 'Saving...' : 'Save Changes'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </BottomSheet>

      {/* New Issue Sheet */}
      <BottomSheet visible={showNewIssue} onClose={() => { setShowNewIssue(false); resetNewForm(); }} title="Report New Issue" snapHeight={680}>
        <Text style={styles.formLabel}>Title *</Text>
        <TextInput
          style={styles.formInput}
          placeholder="Brief title for the issue"
          placeholderTextColor="#9CA3AF"
          value={newTitle}
          onChangeText={setNewTitle}
          maxLength={80}
        />
        <Text style={styles.formLabel}>Category</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
          <View style={styles.chipRow}>
            {CATEGORIES.map((cat) => (
              <TouchableOpacity key={cat} style={[styles.chip, newCategory === cat && styles.activeChip]} onPress={() => setNewCategory(cat)}>
                <Text style={[styles.chipText, newCategory === cat && styles.activeChipText]}>{cat}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
        <Text style={styles.formLabel}>Urgency</Text>
        <View style={styles.chipRow}>
          {URGENCIES.map((u) => (
            <TouchableOpacity key={u} style={[styles.chip, newUrgency === u && styles.activeChip]} onPress={() => setNewUrgency(u)}>
              <Text style={[styles.chipText, newUrgency === u && styles.activeChipText]}>{u}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={[styles.formLabel, { marginTop: 12 }]}>Description *</Text>
        <TextInput
          style={[styles.formInput, styles.textarea]}
          placeholder="Describe the issue in detail..."
          placeholderTextColor="#9CA3AF"
          value={newDescription}
          onChangeText={setNewDescription}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
          maxLength={500}
        />
        <Text style={[styles.formLabel, { marginTop: 12 }]}>Attachments</Text>
        <MediaPickerStrip files={newMedia} onFilesChange={setNewMedia} />
        <TouchableOpacity
          style={[styles.submitBtn, isSubmitting && { opacity: 0.7 }]}
          onPress={handleSubmit}
          disabled={isSubmitting}
          accessibilityLabel="Submit issue"
        >
          {isSubmitting ? (
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <ActivityIndicator color="#FFFFFF" size="small" />
              <Text style={styles.submitBtnText}>Submitting</Text>
            </View>
          ) : (
            <Text style={styles.submitBtnText}>Submit Issue</Text>
          )}
        </TouchableOpacity>
      </BottomSheet>
    </View>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={[styles.detailValue, { textTransform: 'capitalize' }]}>{value}</Text>
    </View>
  );
}

// ── Parking Panel ─────────────────────────────────────────────────────────────
function ParkingPanel() {
  const { data: parkingLogs = [], isLoading: logsLoading, refetch, isRefetching } = useMyParkingLogs();
  const parkingUser = useAuthStore((s) => s.user);
  const parkingQueryClient = useQueryClient();

  // Realtime: auto-refresh when security adds a parking log for this resident
  useEffect(() => {
    if (!parkingUser?.id) return;
    const channel = supabase
      .channel('parking-logs-realtime')
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'parking_logs', filter: `profile_id=eq.${parkingUser.id}` },
        () => parkingQueryClient.invalidateQueries({ queryKey: ['parkingLogs', parkingUser.id] })
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [parkingUser?.id]);

  return (
    <ScrollView
      style={styles.panel}
      contentContainerStyle={styles.parkingContent}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#1A56DB" />}
    >
      <Text style={styles.logsTitle}>My Parking Logs</Text>
      {logsLoading ? (
        <ActivityIndicator color="#1A56DB" />
      ) : parkingLogs.length === 0 ? (
        <View style={styles.empty}><Text style={styles.emptyText}>No parking history yet</Text></View>
      ) : (
        parkingLogs.map((log: any) => <ParkingLogCard key={log.id} log={log} />)
      )}
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

// ── Main Society Screen ───────────────────────────────────────────────────────
export default function SocietyScreen() {
  const [activeTab, setActiveTab] = useState(0);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Society</Text>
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

      {activeTab === 0 ? <IssuesPanel /> : <ParkingPanel />}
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

  // Issues
  listContent: { paddingHorizontal: 16, paddingBottom: 100 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 16 },
  emptyText: { fontSize: 16, fontWeight: '600', color: '#6B7280', marginBottom: 8 },
  emptySubtext: { fontSize: 13, color: '#9CA3AF', textAlign: 'center' },
  fab: {
    position: 'absolute', bottom: 24, right: 20,
    width: 56, height: 56, borderRadius: 28, backgroundColor: '#1A56DB',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#1A56DB', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35, shadowRadius: 8, elevation: 6,
  },
  detailRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
  },
  detailLabel: { fontSize: 13, color: '#6B7280' },
  detailValue: { fontSize: 13, fontWeight: '600', color: '#111827' },
  descTitle: { fontSize: 14, fontWeight: '700', color: '#374151', marginTop: 16, marginBottom: 6 },
  descText: { fontSize: 14, color: '#6B7280', lineHeight: 21 },
  updatesTitle: { fontSize: 14, fontWeight: '700', color: '#374151', marginTop: 16, marginBottom: 8 },
  updateCard: {
    backgroundColor: '#F9FAFB', borderRadius: 10, padding: 12, marginBottom: 8,
    borderLeftWidth: 3, borderLeftColor: '#1A56DB',
  },
  updateAuthor: { fontSize: 12, fontWeight: '600', color: '#1A56DB', marginBottom: 4 },
  updateMsg: { fontSize: 13, color: '#374151', lineHeight: 19 },
  updateTime: { fontSize: 11, color: '#9CA3AF', marginTop: 6 },
  formLabel: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 8 },
  formInput: {
    backgroundColor: '#F9FAFB', borderRadius: 10, borderWidth: 1, borderColor: '#E5E7EB',
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: '#111827', marginBottom: 12,
  },
  textarea: { height: 100, paddingTop: 12 },
  chipRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 8 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999,
    borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#FFFFFF',
    alignSelf: 'flex-start',
  },
  activeChip: { backgroundColor: '#1A56DB', borderColor: '#1A56DB' },
  chipText: { fontSize: 12, fontWeight: '600', color: '#6B7280', textTransform: 'capitalize' },
  activeChipText: { color: '#FFFFFF' },
  submitBtn: {
    backgroundColor: '#1A56DB', borderRadius: 12, height: 48,
    alignItems: 'center', justifyContent: 'center', marginTop: 8,
    shadowColor: '#1A56DB', shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25, shadowRadius: 6, elevation: 4,
  },
  submitBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },

  // Edit / Delete action buttons
  actionRow: {
    flexDirection: 'row', gap: 12, marginTop: 16,
  },
  editBtn: {
    flex: 1, padding: 14, borderRadius: 12,
    borderWidth: 1.5, borderColor: '#1A56DB',
    alignItems: 'center',
  },
  editBtnText: { color: '#1A56DB', fontWeight: '600', fontSize: 15 },
  deleteBtn: {
    flex: 1, padding: 14, borderRadius: 12,
    borderWidth: 1.5, borderColor: '#EF4444',
    alignItems: 'center',
  },
  deleteBtnText: { color: '#EF4444', fontWeight: '600', fontSize: 15 },
  cancelBtn: {
    flex: 1, padding: 14, borderRadius: 12,
    borderWidth: 1.5, borderColor: '#E5E7EB',
    alignItems: 'center', marginTop: 8,
  },
  cancelBtnText: { color: '#6B7280', fontWeight: '600', fontSize: 15 },

  // Attachment thumbnails in detail view
  attachThumb: { width: 80, height: 80, borderRadius: 10, backgroundColor: '#E5E7EB' },
  attachVideoThumb: {
    width: 80, height: 80, borderRadius: 10, backgroundColor: '#1F2937',
    alignItems: 'center', justifyContent: 'center', gap: 4,
  },
  attachVideoLabel: { fontSize: 9, fontWeight: '700', color: '#9CA3AF', letterSpacing: 1 },

  // Parking
  parkingContent: { paddingHorizontal: 16, paddingTop: 8 },
  logsTitle: { fontSize: 16, fontWeight: '600', color: '#111827', marginTop: 0, marginBottom: 12 },
});
