import React, { useState, useMemo, useEffect } from 'react';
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
  Modal,
  RefreshControl,
  Image,
  Linking,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Plus, SlidersHorizontal, FileDown, X, Send, Play, RefreshCw } from 'lucide-react-native';
import { useAllIssues, useCreateIssue, useUpdateIssue, useDeleteIssue, usePostIssueUpdate } from '@/hooks/resident/useIssues';
import { IssueCard } from '@/components/resident/society/IssueCard';
import { ParkingLogCard } from '@/components/resident/society/ParkingLogCard';
import { BottomSheet } from '@/components/common/BottomSheet';
import { MediaPickerStrip, MediaFile } from '@/components/common/MediaPickerStrip';
import { uploadIssueMedia, updateIssuePhotoUrls, getAllIssues } from '@/services/resident/issuesService';
import { IssueCategory, IssueUrgency } from '@/types/issue.types';
import { formatDate } from '@/utils/formatters';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/services/supabase';
import { getAllParkingLogs } from '@/services/resident/parkingService';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Platform, Dimensions } from 'react-native';

const SCREEN_HEIGHT = Dimensions.get('window').height;

const TOP_TABS = ['All Issues', 'Parking Logs'];
const STATUS_FILTERS = ['All', 'Open', 'In Progress', 'Resolved', 'Closed'];
const CATEGORIES: IssueCategory[] = ['maintenance', 'cleaning', 'security', 'utilities', 'admin', 'other'];
const URGENCIES: IssueUrgency[] = ['low', 'medium', 'high', 'urgent'];
const TIME_FILTERS = ['Any', 'Last 7 days', 'Last 30 days', 'Last 90 days', 'Custom'];
const PARKING_TIME_FILTERS = ['All Time', 'Today', 'This Week', 'This Month'];
const ACCENT = '#1A56DB';
const VEHICLE_TYPES = ['Car', 'Bike', 'Other'];
const PARKING_TYPES = ['Resident Parking', 'Guest Parking', 'Commercial Parking'];

// ── Helper: filter issues by time range ──────────────────────────────────────
function isWithinDays(dateStr: string, days: number): boolean {
  try {
    const d = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    return diff <= days * 24 * 60 * 60 * 1000;
  } catch {
    return true;
  }
}

// ── Helper: filter parking logs by time range ────────────────────────────────
function filterParkingByTime(logs: any[], filter: string): any[] {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  switch (filter) {
    case 'Today':
      return logs.filter((log) => {
        try {
          return new Date(log.entry_time) >= startOfDay;
        } catch {
          return false;
        }
      });
    case 'This Week': {
      const dayOfWeek = now.getDay();
      const startOfWeek = new Date(startOfDay);
      startOfWeek.setDate(startOfWeek.getDate() - dayOfWeek);
      return logs.filter((log) => {
        try {
          return new Date(log.entry_time) >= startOfWeek;
        } catch {
          return false;
        }
      });
    }
    case 'This Month': {
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      return logs.filter((log) => {
        try {
          return new Date(log.entry_time) >= startOfMonth;
        } catch {
          return false;
        }
      });
    }
    default:
      return logs;
  }
}

// ── CSV Export helper ────────────────────────────────────────────────────────
const generateAndShareCSV = async (logs: any[]) => {
  const headers = ['Flat', 'Resident', 'Vehicle Reg', 'Bay', 'Entry Time', 'Exit Time', 'Amount', 'Status'];
  const rows = logs.map((log) => [
    log.profile?.flat_number ?? '',
    log.profile?.full_name ?? '',
    log.vehicle_reg ?? '',
    log.bay?.bay_number ?? '',
    log.entry_time ? new Date(log.entry_time).toLocaleString() : '',
    log.exit_time ? new Date(log.exit_time).toLocaleString() : '',
    log.total_amount ?? '',
    log.status ?? '',
  ]);
  const csvContent = [headers, ...rows].map((row) => row.map((cell) => `"${cell}"`).join(',')).join('\n');
  const fileName = `parking_report_${Date.now()}.csv`;
  const filePath = `${FileSystem.cacheDirectory}${fileName}`;
  await FileSystem.writeAsStringAsync(filePath, csvContent, { encoding: FileSystem.EncodingType.UTF8 });
  await Sharing.shareAsync(filePath, {
    mimeType: 'text/csv',
    dialogTitle: 'Save Parking Report',
    UTI: 'public.comma-separated-values-text',
  });
};

// ── Issues Panel (Admin) ─────────────────────────────────────────────────────
function IssuesPanel() {
  // Status filter
  const [activeStatus, setActiveStatus] = useState('All');
  const statusMap: Record<string, string | undefined> = {
    All: undefined,
    Open: 'open',
    'In Progress': 'in_progress',
    Resolved: 'resolved',
    Closed: 'closed',
  };

  // Advanced filter state
  const [showFilterSheet, setShowFilterSheet] = useState(false);
  const [filterUrgency, setFilterUrgency] = useState<string>('Any');
  const [filterCategory, setFilterCategory] = useState<string>('Any');
  const [filterTime, setFilterTime] = useState<string>('Any');

  // Custom date range state
  const [customStartDate, setCustomStartDate] = useState<Date>(new Date(new Date().setDate(new Date().getDate() - 30)));
  const [customEndDate, setCustomEndDate] = useState<Date>(new Date());
  const [tempCustomStart, setTempCustomStart] = useState<Date>(new Date(new Date().setDate(new Date().getDate() - 30)));
  const [tempCustomEnd, setTempCustomEnd] = useState<Date>(new Date());
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);

  // Temp filter state (applied only on "Apply")
  const [tempUrgency, setTempUrgency] = useState<string>('Any');
  const [tempCategory, setTempCategory] = useState<string>('Any');
  const [tempTime, setTempTime] = useState<string>('Any');

  const activeFilterCount = [filterUrgency, filterCategory, filterTime].filter((f) => f !== 'Any').length;

  // All issues query
  const { data: allIssues = [], isLoading, refetch: refetchIssues, isRefetching: isRefetchingIssues } = useAllIssues();
  const createIssueMutation = useCreateIssue();
  const updateIssueMutation = useUpdateIssue();
  const deleteIssueMutation = useDeleteIssue();
  const postUpdateMutation = usePostIssueUpdate();

  const [selectedIssue, setSelectedIssue] = useState<any>(null);
  const [showNewIssue, setShowNewIssue] = useState(false);

  // Edit mode state
  const [editMode, setEditMode] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editCategory, setEditCategory] = useState<IssueCategory>('maintenance');
  const [editUrgency, setEditUrgency] = useState<IssueUrgency>('medium');

  // Comment state
  const [commentText, setCommentText] = useState('');
  const [isRefreshingDetail, setIsRefreshingDetail] = useState(false);

  const handleRefreshDetail = async () => {
    setIsRefreshingDetail(true);
    try {
      const freshIssues = await getAllIssues();
      const updated = freshIssues.find((i: any) => i.id === selectedIssue?.id);
      if (updated) setSelectedIssue(updated);
      refetchIssues();
    } catch {
      // Silently fail
    } finally {
      setIsRefreshingDetail(false);
    }
  };

  // New issue form
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<IssueCategory>('maintenance');
  const [newUrgency, setNewUrgency] = useState<IssueUrgency>('medium');
  const [newDescription, setNewDescription] = useState('');
  const [newMedia, setNewMedia] = useState<MediaFile[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filter issues
  const issues = useMemo(() => {
    let filtered = [...allIssues];

    // Status filter
    const statusValue = statusMap[activeStatus];
    if (statusValue) {
      filtered = filtered.filter((i: any) => i.status === statusValue);
    }

    // Urgency filter
    if (filterUrgency !== 'Any') {
      filtered = filtered.filter((i: any) => i.urgency === filterUrgency.toLowerCase());
    }

    // Category filter
    if (filterCategory !== 'Any') {
      filtered = filtered.filter((i: any) => i.category === filterCategory.toLowerCase());
    }

    // Time filter
    if (filterTime !== 'Any') {
      if (filterTime === 'Custom') {
        const start = customStartDate.getTime();
        const end = customEndDate.getTime() + 24 * 60 * 60 * 1000; // include end day
        filtered = filtered.filter((i: any) => {
          try {
            const d = new Date(i.created_at ?? i.dateCreated).getTime();
            return d >= start && d <= end;
          } catch {
            return true;
          }
        });
      } else {
        const daysMap: Record<string, number> = {
          'Last 7 days': 7,
          'Last 30 days': 30,
          'Last 90 days': 90,
        };
        const days = daysMap[filterTime];
        if (days) {
          filtered = filtered.filter((i: any) => isWithinDays(i.created_at ?? i.dateCreated, days));
        }
      }
    }

    return filtered;
  }, [allIssues, activeStatus, filterUrgency, filterCategory, filterTime, customStartDate, customEndDate]);

  const resetNewForm = () => {
    setNewTitle('');
    setNewCategory('maintenance');
    setNewUrgency('medium');
    setNewDescription('');
    setNewMedia([]);
  };

  const handleSubmit = async () => {
    if (!newTitle.trim()) {
      Alert.alert('Title required', 'Please enter a title for the issue.');
      return;
    }
    if (!newDescription.trim()) {
      Alert.alert('Description required', 'Please describe the issue.');
      return;
    }
    setIsSubmitting(true);
    try {
      const created = await createIssueMutation.mutateAsync({
        title: newTitle.trim(),
        description: newDescription.trim(),
        category: newCategory,
        urgency: newUrgency,
      });
      // Media upload is best-effort — don't fail the whole submission if it errors
      if (newMedia.length > 0 && created?.id) {
        try {
          const urls = await uploadIssueMedia(created.id, newMedia);
          await updateIssuePhotoUrls(created.id, urls);
        } catch {
          // Silently ignore media upload failures; issue was created successfully
        }
        refetchIssues();
      }
      setShowNewIssue(false);
      resetNewForm();
      Alert.alert('Issue Submitted', 'The issue has been reported successfully.');
    } catch {
      Alert.alert('Upload Failed', 'Could not submit the issue. Please try again.');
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
    if (!editTitle.trim()) {
      Alert.alert('Title required', 'Please enter a title.');
      return;
    }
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
    } catch {
      Alert.alert('Error', 'Could not save changes. Please try again.');
    }
  };

  const handleCloseIssue = () => {
    Alert.alert('Close Issue', 'Are you sure you want to close this issue?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Close Issue',
        onPress: async () => {
          try {
            await updateIssueMutation.mutateAsync({
              id: selectedIssue.id,
              updates: { status: 'closed' } as any,
            });
            setSelectedIssue(null);
          } catch {
            Alert.alert('Error', 'Could not close issue. Please try again.');
          }
        },
      },
    ]);
  };

  const handleMarkInProgress = async () => {
    try {
      await updateIssueMutation.mutateAsync({ id: selectedIssue.id, updates: { status: 'in_progress' } as any });
      setSelectedIssue((prev: any) => prev ? { ...prev, status: 'in_progress' } : null);
      refetchIssues();
    } catch {
      Alert.alert('Error', 'Could not update issue status. Please try again.');
    }
  };

  const handleDelete = () => {
    Alert.alert('Delete Issue', 'Are you sure you want to delete this issue? This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteIssueMutation.mutateAsync(selectedIssue.id);
            setSelectedIssue(null);
          } catch {
            Alert.alert('Error', 'Could not delete issue. Please try again.');
          }
        },
      },
    ]);
  };

  const handlePostComment = () => {
    if (!commentText.trim()) return;
    postUpdateMutation.mutate(
      { issueId: selectedIssue.id, message: commentText.trim() },
      {
        onSuccess: () => {
          setCommentText('');
          Alert.alert('Comment Posted', 'Your update has been added.');
        },
        onError: () => {
          Alert.alert('Error', 'Could not post comment. Please try again.');
        },
      }
    );
  };

  const closeDetail = () => {
    setSelectedIssue(null);
    setEditMode(false);
    setCommentText('');
  };

  const openFilterSheet = () => {
    setTempUrgency(filterUrgency);
    setTempCategory(filterCategory);
    setTempTime(filterTime);
    setTempCustomStart(customStartDate);
    setTempCustomEnd(customEndDate);
    setShowFilterSheet(true);
  };

  const applyFilters = () => {
    setFilterUrgency(tempUrgency);
    setFilterCategory(tempCategory);
    setFilterTime(tempTime);
    setCustomStartDate(tempCustomStart);
    setCustomEndDate(tempCustomEnd);
    setShowFilterSheet(false);
  };

  const clearAllFilters = () => {
    const defaultStart = new Date(new Date().setDate(new Date().getDate() - 30));
    const defaultEnd = new Date();
    setTempUrgency('Any');
    setTempCategory('Any');
    setTempTime('Any');
    setTempCustomStart(defaultStart);
    setTempCustomEnd(defaultEnd);
    setFilterUrgency('Any');
    setFilterCategory('Any');
    setFilterTime('Any');
    setCustomStartDate(defaultStart);
    setCustomEndDate(defaultEnd);
    setShowFilterSheet(false);
  };

  return (
    <View style={styles.panel}>
      {/* Row 1: Status chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginTop: 8, marginBottom: 8 }}
        contentContainerStyle={styles.filterRow}
      >
        {STATUS_FILTERS.map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.chip, activeStatus === f && styles.activeChip]}
            onPress={() => setActiveStatus(f)}
            accessibilityLabel={`Filter by ${f}`}
          >
            <Text style={[styles.chipText, activeStatus === f && styles.activeChipText]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Row 2: Advanced Filters button */}
      <View style={styles.advancedFilterRow}>
        <TouchableOpacity style={styles.filterButton} onPress={openFilterSheet} accessibilityLabel="Open advanced filters">
          <SlidersHorizontal size={16} color="#6B7280" />
          <Text style={styles.filterButtonText}>
            Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </Text>
        </TouchableOpacity>
        <Text style={styles.resultCount}>{issues.length} issue{issues.length !== 1 ? 's' : ''}</Text>
      </View>

      {isLoading ? (
        <View style={styles.empty}>
          <ActivityIndicator color="#111827" />
        </View>
      ) : issues.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No issues found</Text>
          <Text style={styles.emptySubtext}>
            {activeStatus === 'All' && activeFilterCount === 0
              ? 'Tap + to report a new issue'
              : 'Try adjusting your filters'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={issues}
          keyExtractor={(item: any) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={isRefetchingIssues} onRefresh={refetchIssues} tintColor="#111827" />}
          renderItem={({ item }: any) => (
            <View>
              <IssueCard issue={item} onPress={() => setSelectedIssue(item)} />
              {/* Reporter info below card */}
              {(item.creator?.full_name || item.creator?.flat_number) && (
                <Text style={styles.reporterInfo}>
                  Reported by: {item.creator?.full_name ?? 'Unknown'}
                  {item.creator?.flat_number ? ` \u00B7 Flat ${item.creator.flat_number}` : ''}
                </Text>
              )}
            </View>
          )}
        />
      )}

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={() => setShowNewIssue(true)} accessibilityLabel="Report new issue">
        <Plus size={24} color="#FFFFFF" />
      </TouchableOpacity>

      {/* Advanced Filter Bottom Sheet */}
      <BottomSheet
        visible={showFilterSheet}
        onClose={() => setShowFilterSheet(false)}
        title="Advanced Filters"
        snapHeight={tempTime === 'Custom' ? Math.round(SCREEN_HEIGHT * 0.85) : 480}
      >
        <Text style={styles.formLabel}>Urgency</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
          <View style={styles.chipRow}>
            {['Any', ...URGENCIES].map((u) => (
              <TouchableOpacity
                key={u}
                style={[styles.chip, tempUrgency === u && styles.activeChip]}
                onPress={() => setTempUrgency(u)}
              >
                <Text style={[styles.chipText, tempUrgency === u && styles.activeChipText]}>
                  {u === 'Any' ? 'Any' : u.charAt(0).toUpperCase() + u.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        <Text style={styles.formLabel}>Category</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
          <View style={styles.chipRow}>
            {['Any', ...CATEGORIES].map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[styles.chip, tempCategory === cat && styles.activeChip]}
                onPress={() => setTempCategory(cat)}
              >
                <Text style={[styles.chipText, tempCategory === cat && styles.activeChipText]}>
                  {cat === 'Any' ? 'Any' : cat.charAt(0).toUpperCase() + cat.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        <Text style={styles.formLabel}>Time Period</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: tempTime === 'Custom' ? 12 : 24 }}>
          <View style={styles.chipRow}>
            {TIME_FILTERS.map((t) => (
              <TouchableOpacity
                key={t}
                style={[styles.chip, tempTime === t && styles.activeChip]}
                onPress={() => setTempTime(t)}
              >
                <Text style={[styles.chipText, tempTime === t && styles.activeChipText]}>{t}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        {tempTime === 'Custom' && (
          <View style={{
            backgroundColor: '#F9FAFB',
            borderRadius: 12,
            padding: 14,
            borderWidth: 1,
            borderColor: '#E5E7EB',
            marginBottom: 16,
          }}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 12 }}>
              Select Date Range
            </Text>

            {/* From date row */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <Text style={{ fontSize: 14, color: '#374151', fontWeight: '500' }}>From</Text>
              <TouchableOpacity
                onPress={() => { setShowEndPicker(false); setShowStartPicker(true); }}
                style={{
                  backgroundColor: 'white',
                  borderRadius: 10,
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderWidth: 1,
                  borderColor: showStartPicker ? '#1A56DB' : '#E5E7EB',
                }}
              >
                <Text style={{ color: '#111827', fontSize: 14 }}>
                  {tempCustomStart.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </Text>
              </TouchableOpacity>
            </View>

            {/* To date row */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 14, color: '#374151', fontWeight: '500' }}>To</Text>
              <TouchableOpacity
                onPress={() => { setShowStartPicker(false); setShowEndPicker(true); }}
                style={{
                  backgroundColor: 'white',
                  borderRadius: 10,
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderWidth: 1,
                  borderColor: showEndPicker ? '#1A56DB' : '#E5E7EB',
                }}
              >
                <Text style={{ color: '#111827', fontSize: 14 }}>
                  {tempCustomEnd.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Inline date pickers */}
            {showStartPicker && (
              <View style={{ marginTop: 10, backgroundColor: 'white', borderRadius: 12, overflow: 'visible', minHeight: 280 }}>
                <DateTimePicker
                  value={tempCustomStart}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  maximumDate={tempCustomEnd}
                  onChange={(_event, date) => {
                    if (Platform.OS === 'android') setShowStartPicker(false);
                    if (date) setTempCustomStart(date);
                  }}
                  style={{ height: 200 }}
                  textColor="#111827"
                />
                {Platform.OS === 'ios' && (
                  <TouchableOpacity
                    onPress={() => setShowStartPicker(false)}
                    style={{ alignSelf: 'flex-end', paddingHorizontal: 16, paddingVertical: 8, marginTop: 4 }}
                  >
                    <Text style={{ color: '#1A56DB', fontWeight: '600', fontSize: 14 }}>Done</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            {showEndPicker && (
              <View style={{ marginTop: 10, backgroundColor: 'white', borderRadius: 12, overflow: 'visible', minHeight: 280 }}>
                <DateTimePicker
                  value={tempCustomEnd}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  minimumDate={tempCustomStart}
                  maximumDate={new Date()}
                  onChange={(_event, date) => {
                    if (Platform.OS === 'android') setShowEndPicker(false);
                    if (date) setTempCustomEnd(date);
                  }}
                  style={{ height: 200 }}
                  textColor="#111827"
                />
                {Platform.OS === 'ios' && (
                  <TouchableOpacity
                    onPress={() => setShowEndPicker(false)}
                    style={{ alignSelf: 'flex-end', paddingHorizontal: 16, paddingVertical: 8, marginTop: 4 }}
                  >
                    <Text style={{ color: '#1A56DB', fontWeight: '600', fontSize: 14 }}>Done</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>
        )}

        <TouchableOpacity style={styles.submitBtn} onPress={applyFilters} accessibilityLabel="Apply filters">
          <Text style={styles.submitBtnText}>Apply Filters</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.ghostBtn} onPress={clearAllFilters} accessibilityLabel="Clear all filters">
          <Text style={styles.ghostBtnText}>Clear All</Text>
        </TouchableOpacity>
      </BottomSheet>

      {/* Issue Detail Sheet */}
      <BottomSheet
        visible={!!selectedIssue}
        onClose={closeDetail}
        title={editMode ? 'Edit Issue' : selectedIssue?.title}
        snapHeight={editMode ? 580 : 620}
      >
        {selectedIssue && !editMode && (
          <View>
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 8 }}>
              <TouchableOpacity
                onPress={handleRefreshDetail}
                disabled={isRefreshingDetail}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6, padding: 6 }}
                accessibilityLabel="Refresh issue details"
              >
                {isRefreshingDetail ? (
                  <ActivityIndicator size="small" color="#6B7280" />
                ) : (
                  <RefreshCw size={16} color="#6B7280" />
                )}
                <Text style={{ fontSize: 12, color: '#6B7280' }}>Refresh</Text>
              </TouchableOpacity>
            </View>
            <DetailRow label="Status" value={(selectedIssue.status ?? '').replace('_', ' ')} />
            <DetailRow label="Category" value={selectedIssue.category} />
            <DetailRow label="Urgency" value={selectedIssue.urgency} />
            <DetailRow label="Reported" value={formatDate(selectedIssue.created_at ?? selectedIssue.dateCreated)} />
            {selectedIssue.assigned_to && <DetailRow label="Assigned to" value={selectedIssue.assigned_to} />}

            {/* Reporter info */}
            {(selectedIssue.creator?.full_name || selectedIssue.creator?.flat_number) && (
              <View style={styles.reporterDetailRow}>
                <Text style={styles.detailLabel}>Reported by</Text>
                <Text style={styles.detailValue}>
                  {selectedIssue.creator?.full_name ?? 'Unknown'}
                  {selectedIssue.creator?.flat_number ? ` \u00B7 ${selectedIssue.creator.flat_number}` : ''}
                </Text>
              </View>
            )}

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
                <Text style={styles.updatesTitle}>
                  Updates ({(selectedIssue.issue_updates ?? selectedIssue.updates).length})
                </Text>
                {(selectedIssue.issue_updates ?? selectedIssue.updates).map((u: any) => (
                  <View key={u.id} style={styles.updateCard}>
                    <Text style={styles.updateAuthor}>
                      {u.author?.full_name ?? u.authorName}
                    </Text>
                    <Text style={styles.updateMsg}>{u.message}</Text>
                    <Text style={styles.updateTime}>{formatDate(u.created_at ?? u.timestamp)}</Text>
                  </View>
                ))}
              </>
            )}

            {/* Comment input */}
            <View style={styles.commentInputRow}>
              <TextInput
                style={styles.commentInput}
                placeholder="Add a comment or update..."
                placeholderTextColor="#9CA3AF"
                value={commentText}
                onChangeText={setCommentText}
                maxLength={300}
              />
              <TouchableOpacity
                style={[styles.sendBtn, !commentText.trim() && styles.sendBtnDisabled]}
                onPress={handlePostComment}
                disabled={!commentText.trim() || postUpdateMutation.isPending}
                accessibilityLabel="Send comment"
              >
                {postUpdateMutation.isPending ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Send size={18} color={commentText.trim() ? '#FFFFFF' : '#9CA3AF'} />
                )}
              </TouchableOpacity>
            </View>

            {/* Admin action buttons */}
            {selectedIssue.status === 'open' && (
              <TouchableOpacity
                onPress={handleMarkInProgress}
                style={styles.inProgressBtn}
                disabled={updateIssueMutation.isPending}
                accessibilityLabel="Mark as in progress"
              >
                <Text style={styles.inProgressBtnText}>{updateIssueMutation.isPending ? 'Updating...' : 'Mark as In Progress'}</Text>
              </TouchableOpacity>
            )}
            <View style={styles.actionRow}>
              <TouchableOpacity onPress={openEditMode} style={styles.editBtn} accessibilityLabel="Edit issue">
                <Text style={styles.editBtnText}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleCloseIssue} style={styles.closeIssueBtn} accessibilityLabel="Close issue">
                <Text style={styles.closeIssueBtnText}>Close Issue</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleDelete} style={styles.deleteBtn} accessibilityLabel="Delete issue">
                <Text style={styles.deleteBtnText}>Delete</Text>
              </TouchableOpacity>
            </View>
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
                  <TouchableOpacity
                    key={cat}
                    style={[styles.chip, editCategory === cat && styles.activeChip]}
                    onPress={() => setEditCategory(cat)}
                  >
                    <Text style={[styles.chipText, editCategory === cat && styles.activeChipText]}>{cat}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
            <Text style={styles.formLabel}>Urgency</Text>
            <View style={styles.chipRow}>
              {URGENCIES.map((u) => (
                <TouchableOpacity
                  key={u}
                  style={[styles.chip, editUrgency === u && styles.activeChip]}
                  onPress={() => setEditUrgency(u)}
                >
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
              <TouchableOpacity
                key={cat}
                style={[styles.chip, newCategory === cat && styles.activeChip]}
                onPress={() => setNewCategory(cat)}
              >
                <Text style={[styles.chipText, newCategory === cat && styles.activeChipText]}>{cat}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
        <Text style={styles.formLabel}>Urgency</Text>
        <View style={styles.chipRow}>
          {URGENCIES.map((u) => (
            <TouchableOpacity
              key={u}
              style={[styles.chip, newUrgency === u && styles.activeChip]}
              onPress={() => setNewUrgency(u)}
            >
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

function isExpired(log: any): boolean {
  if (!log.entry_time) return false;
  const now = Date.now();
  if (log.expires_at) return new Date(log.expires_at).getTime() < now;
  return now - new Date(log.entry_time).getTime() > 24 * 60 * 60 * 1000;
}

function getDuration(entryTime: string): string {
  try {
    const ms = Date.now() - new Date(entryTime).getTime();
    const hours = Math.floor(ms / 3600000);
    const mins = Math.floor((ms % 3600000) / 60000);
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${mins}m`;
  } catch { return '—'; }
}

// ── Parking Panel (Admin) ────────────────────────────────────────────────────
function ParkingPanel() {
  const { data: parkingLogs = [], isLoading, refetch: refetchParking, isRefetching: isRefetchingParking } = useQuery({
    queryKey: ['allParkingLogs'],
    queryFn: getAllParkingLogs,
  });
  const parkingQueryClient = useQueryClient();

  // Realtime: auto-refresh when security adds a parking log
  useEffect(() => {
    const channel = supabase
      .channel('admin-parking-logs-realtime')
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'parking_logs' },
        () => parkingQueryClient.invalidateQueries({ queryKey: ['allParkingLogs'] })
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const [timeFilter, setTimeFilter] = useState('All Time');
  const [flatSearch, setFlatSearch] = useState('');
  const [showExportModal, setShowExportModal] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [selectedLog, setSelectedLog] = useState<any>(null);
  const [showEditLog, setShowEditLog] = useState(false);
  const [editDriverName, setEditDriverName] = useState('');
  const [editAssociatedFlat, setEditAssociatedFlat] = useState('');
  const [editParkingType, setEditParkingType] = useState('Resident Parking');
  const [editVehicleType, setEditVehicleType] = useState('Car');
  const [isEditSubmitting, setIsEditSubmitting] = useState(false);

  const filteredLogs = useMemo(() => {
    let logs = filterParkingByTime(parkingLogs, timeFilter);

    if (flatSearch.trim()) {
      const search = flatSearch.trim().toLowerCase();
      logs = logs.filter(
        (log: any) =>
          (log.profile?.flat_number ?? '').toLowerCase().includes(search) ||
          (log.profile?.full_name ?? '').toLowerCase().includes(search)
      );
    }

    return logs;
  }, [parkingLogs, timeFilter, flatSearch]);

  const handleExport = async () => {
    setExporting(true);
    try {
      await generateAndShareCSV(filteredLogs);
    } catch {
      Alert.alert('Export Error', 'Could not generate the report. Please try again.');
    } finally {
      setExporting(false);
      setShowExportModal(false);
    }
  };

  const getDisplayStatus = (log: any) => isExpired(log) ? 'expired' : log.status;
  const statusLabel = (status: string) => ({ active: 'Active', completed_paid: 'Paid', completed_outstanding: 'Outstanding', expired: 'Expired' }[status] ?? status);
  const statusColor = (status: string) => ({ active: '#1A56DB', completed_paid: '#10B981', completed_outstanding: '#F59E0B', expired: '#9CA3AF' }[status] ?? '#9CA3AF');

  const openEdit = () => {
    if (!selectedLog) return;
    setEditDriverName(selectedLog.driver_name ?? '');
    setEditAssociatedFlat(selectedLog.visiting_flat ?? selectedLog.profile?.flat_number ?? '');
    setEditParkingType(selectedLog.parking_type ?? 'Resident Parking');
    setEditVehicleType(selectedLog.vehicle_type ?? 'Car');
    setShowEditLog(true);
  };

  const handleSaveEdit = async () => {
    if (!selectedLog) return;
    setIsEditSubmitting(true);
    try {
      await supabase.from('parking_logs').update({
        driver_name: editDriverName.trim(),
        visiting_flat: editAssociatedFlat.trim() || null,
        parking_type: editParkingType,
        vehicle_type: editVehicleType,
      }).eq('id', selectedLog.id);
      parkingQueryClient.invalidateQueries({ queryKey: ['allParkingLogs'] });
      setShowEditLog(false);
      setSelectedLog(null);
    } catch { Alert.alert('Error', 'Could not save changes. Please try again.'); }
    finally { setIsEditSubmitting(false); }
  };

  const handleDelete = () => {
    Alert.alert('Delete Log', 'Are you sure you want to delete this parking log? This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try {
          await supabase.from('parking_logs').delete().eq('id', selectedLog.id);
          parkingQueryClient.invalidateQueries({ queryKey: ['allParkingLogs'] });
          setSelectedLog(null);
        } catch { Alert.alert('Error', 'Could not delete this log. Please try again.'); }
      }},
    ]);
  };

  return (
    <View style={styles.panel}>
      {/* Header with export button */}
      <View style={styles.parkingHeader}>
        <Text style={styles.logsTitle}>All Parking Logs</Text>
        <TouchableOpacity
          style={styles.exportButton}
          onPress={() => setShowExportModal(true)}
          accessibilityLabel="Export parking logs"
        >
          <FileDown size={20} color="#111827" />
        </TouchableOpacity>
      </View>

      {/* Time filter chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginTop: 8, marginBottom: 8 }}
        contentContainerStyle={styles.filterRow}
      >
        {PARKING_TIME_FILTERS.map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.chip, timeFilter === f && styles.activeChip]}
            onPress={() => setTimeFilter(f)}
            accessibilityLabel={`Filter by ${f}`}
          >
            <Text style={[styles.chipText, timeFilter === f && styles.activeChipText]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Flat search input */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Filter by flat number..."
          placeholderTextColor="#9CA3AF"
          value={flatSearch}
          onChangeText={setFlatSearch}
        />
        {flatSearch.length > 0 && (
          <TouchableOpacity style={styles.searchClear} onPress={() => setFlatSearch('')} accessibilityLabel="Clear search">
            <X size={16} color="#9CA3AF" />
          </TouchableOpacity>
        )}
      </View>

      {/* Results summary */}
      <Text style={styles.resultCount}>
        {filteredLogs.length} record{filteredLogs.length !== 1 ? 's' : ''}
      </Text>

      {isLoading ? (
        <View style={styles.empty}>
          <ActivityIndicator color="#111827" />
        </View>
      ) : filteredLogs.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No parking logs found</Text>
          <Text style={styles.emptySubtext}>Try adjusting your filters</Text>
        </View>
      ) : (
        <FlatList
          data={filteredLogs}
          keyExtractor={(item: any) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={isRefetchingParking} onRefresh={refetchParking} tintColor="#111827" />}
          renderItem={({ item }: any) => {
            const ds = getDisplayStatus(item);
            return (
              <TouchableOpacity style={styles.adminParkingCard} onPress={() => setSelectedLog(item)} activeOpacity={0.7}>
                <View style={[styles.parkingAccent, { backgroundColor: statusColor(ds) }]} />
                <View style={styles.parkingContent}>
                  {/* Flat and resident info */}
                  <View style={styles.parkingRow}>
                    <View>
                      <Text style={styles.parkingFlat}>
                        {item.profile?.flat_number ? `Flat ${item.profile.flat_number}` : item.visiting_flat ? `Flat ${item.visiting_flat}` : '—'}{' '}
                        <Text style={styles.parkingResident}>{item.driver_name ?? ''}</Text>
                      </Text>
                    </View>
                    <View style={[styles.parkingStatusPill, { backgroundColor: statusColor(ds) + '1A' }]}>
                      <Text style={[styles.parkingStatusText, { color: statusColor(ds) }]}>
                        {statusLabel(ds)}
                      </Text>
                    </View>
                  </View>

                  {/* Vehicle reg plate */}
                  <Text style={styles.parkingPlate}>{item.vehicle_reg ?? '—'}</Text>

                  {/* Bay + times */}
                  <View style={styles.parkingRow}>
                    <Text style={styles.parkingMeta}>
                      Bay {item.bay?.bay_number ?? '—'}
                    </Text>
                    <Text style={styles.parkingMeta}>
                      {item.entry_time ? new Date(item.entry_time).toLocaleDateString() : '—'}
                      {' \u2192 '}
                      {item.exit_time ? new Date(item.exit_time).toLocaleDateString() : 'Active'}
                    </Text>
                  </View>

                  {/* Amount */}
                  <View style={styles.parkingRow}>
                    <Text style={styles.parkingMeta}>
                      {item.entry_time ? new Date(item.entry_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      {item.exit_time ? ` \u2013 ${new Date(item.exit_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}
                    </Text>
                    <Text style={styles.parkingAmount}>
                      {item.total_amount != null ? `\u20B9${item.total_amount}` : '—'}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      {/* Parking Log Detail Bottom Sheet */}
      <BottomSheet visible={!!selectedLog && !showEditLog} onClose={() => setSelectedLog(null)} title="Parking Log" snapHeight={500}>
        {selectedLog && (() => {
          const ds = getDisplayStatus(selectedLog);
          const DetailRow = ({ label, value }: { label: string; value: string }) => (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' }}>
              <Text style={{ fontSize: 13, color: '#6B7280' }}>{label}</Text>
              <Text style={{ fontSize: 13, fontWeight: '600', color: '#111827', maxWidth: '60%', textAlign: 'right' }}>{value}</Text>
            </View>
          );
          return (
            <View style={{ paddingBottom: 20 }}>
              <Text style={[styles.parkingPlate, { marginBottom: 4 }]}>{selectedLog.vehicle_reg ?? '—'}</Text>
              <View style={[styles.parkingStatusPill, { alignSelf: 'flex-start', backgroundColor: statusColor(ds) + '1A', marginBottom: 14 }]}>
                <Text style={[styles.parkingStatusText, { color: statusColor(ds) }]}>{statusLabel(ds)}</Text>
              </View>
              <DetailRow label="Driver" value={selectedLog.driver_name ?? '—'} />
              <DetailRow label="Associated Flat" value={selectedLog.profile?.flat_number ?? selectedLog.visiting_flat ?? '—'} />
              <DetailRow label="Parking Type" value={selectedLog.parking_type ?? '—'} />
              <DetailRow label="Vehicle Type" value={selectedLog.vehicle_type ?? '—'} />
              <DetailRow label="Entry Time" value={selectedLog.entry_time ? new Date(selectedLog.entry_time).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'} />
              <DetailRow label="Duration" value={selectedLog.entry_time ? getDuration(selectedLog.entry_time) : '—'} />
              {selectedLog.expires_at && (
                <DetailRow label="Expires At" value={new Date(selectedLog.expires_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })} />
              )}
              <View style={styles.logActionRow}>
                <TouchableOpacity style={styles.logEditBtn} onPress={openEdit}>
                  <Text style={styles.logEditBtnText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.logDeleteBtn} onPress={handleDelete}>
                  <Text style={styles.logDeleteBtnText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })()}
      </BottomSheet>

      {/* Edit Parking Log Modal */}
      <Modal visible={showEditLog} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowEditLog(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: '#111827' }}>Edit Parking Log</Text>
            <TouchableOpacity onPress={() => setShowEditLog(false)}>
              <X size={22} color="#6B7280" />
            </TouchableOpacity>
          </View>
          <ScrollView style={{ flex: 1, padding: 20 }}>
            {selectedLog && (
              <View style={{ marginBottom: 16, padding: 12, backgroundColor: '#F9FAFB', borderRadius: 10 }}>
                <Text style={{ fontSize: 12, color: '#6B7280', marginBottom: 2 }}>Vehicle Registration (read-only)</Text>
                <Text style={{ fontSize: 15, fontWeight: '700', color: '#111827' }}>{selectedLog.vehicle_reg ?? '—'}</Text>
                <Text style={{ fontSize: 12, color: '#6B7280', marginTop: 8, marginBottom: 2 }}>Entry Time (read-only)</Text>
                <Text style={{ fontSize: 13, color: '#374151' }}>{selectedLog.entry_time ? new Date(selectedLog.entry_time).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}</Text>
              </View>
            )}
            <Text style={{ fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6 }}>Driver Name</Text>
            <TextInput
              style={{ borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 10, padding: 12, fontSize: 14, color: '#111827', marginBottom: 16 }}
              value={editDriverName}
              onChangeText={setEditDriverName}
              placeholder="Driver name"
            />
            <Text style={{ fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6 }}>Associated Flat</Text>
            <TextInput
              style={{ borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 10, padding: 12, fontSize: 14, color: '#111827', marginBottom: 16 }}
              value={editAssociatedFlat}
              onChangeText={setEditAssociatedFlat}
              placeholder="e.g. A-402"
            />
            <Text style={{ fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 8 }}>Parking Type</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
              {PARKING_TYPES.map((t) => (
                <TouchableOpacity key={t} onPress={() => setEditParkingType(t)}
                  style={{ paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1.5, borderColor: editParkingType === t ? ACCENT : '#D1D5DB', backgroundColor: editParkingType === t ? ACCENT + '1A' : '#fff' }}>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: editParkingType === t ? ACCENT : '#6B7280' }}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={{ fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 8 }}>Vehicle Type</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 32 }}>
              {VEHICLE_TYPES.map((t) => (
                <TouchableOpacity key={t} onPress={() => setEditVehicleType(t)}
                  style={{ paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1.5, borderColor: editVehicleType === t ? ACCENT : '#D1D5DB', backgroundColor: editVehicleType === t ? ACCENT + '1A' : '#fff' }}>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: editVehicleType === t ? ACCENT : '#6B7280' }}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
          <View style={{ padding: 20, borderTopWidth: 1, borderTopColor: '#F3F4F6' }}>
            <TouchableOpacity
              style={{ height: 50, borderRadius: 12, backgroundColor: isEditSubmitting ? '#93C5FD' : ACCENT, alignItems: 'center', justifyContent: 'center' }}
              onPress={handleSaveEdit}
              disabled={isEditSubmitting}>
              {isEditSubmitting ? <ActivityIndicator color="#fff" /> : <Text style={{ fontSize: 16, fontWeight: '700', color: '#fff' }}>Save Changes</Text>}
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>

      {/* Export Modal */}
      <Modal visible={showExportModal} transparent animationType="fade" onRequestClose={() => setShowExportModal(false)}>
        <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setShowExportModal(false)}>
          <View style={styles.modalCard} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Export Parking Report</Text>
              <TouchableOpacity onPress={() => setShowExportModal(false)} accessibilityLabel="Close export modal">
                <X size={22} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <Text style={styles.modalLabel}>Filter Summary</Text>
              <Text style={styles.modalValue}>Time: {timeFilter}</Text>
              {flatSearch.trim() ? <Text style={styles.modalValue}>Flat: {flatSearch.trim()}</Text> : null}
              <Text style={styles.modalValue}>{filteredLogs.length} record{filteredLogs.length !== 1 ? 's' : ''} to export</Text>
            </View>

            <TouchableOpacity
              style={[styles.submitBtn, filteredLogs.length === 0 && { opacity: 0.5 }]}
              onPress={handleExport}
              disabled={filteredLogs.length === 0 || exporting}
              accessibilityLabel="Generate CSV report"
            >
              {exporting ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.submitBtnText}>Generate Report</Text>
              )}
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

// ── Main Admin Society Screen ────────────────────────────────────────────────
export default function AdminSocietyScreen() {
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

  // Top tabs — admin uses #111827 instead of #1A56DB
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

  // Filter rows
  filterRow: { paddingHorizontal: 16, alignItems: 'center', gap: 8, flexDirection: 'row' },
  advancedFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 4,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  filterButtonText: { fontSize: 13, fontWeight: '600', color: '#6B7280' },
  resultCount: { fontSize: 12, color: '#9CA3AF', paddingHorizontal: 16, paddingBottom: 0 },

  // Reporter info
  reporterInfo: {
    fontSize: 12,
    color: '#6B7280',
    paddingHorizontal: 16,
    marginTop: -8,
    marginBottom: 12,
  },
  reporterDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },

  // Issues
  listContent: { paddingHorizontal: 16, paddingTop: 2, paddingBottom: 100 },
  empty: { alignItems: 'center', paddingTop: 40 },
  emptyText: { fontSize: 16, fontWeight: '600', color: '#6B7280', marginBottom: 8 },
  emptySubtext: { fontSize: 13, color: '#9CA3AF', textAlign: 'center' },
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

  // Detail sheet
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  detailLabel: { fontSize: 13, color: '#6B7280' },
  detailValue: { fontSize: 13, fontWeight: '600', color: '#111827' },
  descTitle: { fontSize: 14, fontWeight: '700', color: '#374151', marginTop: 16, marginBottom: 6 },
  descText: { fontSize: 14, color: '#6B7280', lineHeight: 21 },
  updatesTitle: { fontSize: 14, fontWeight: '700', color: '#374151', marginTop: 16, marginBottom: 8 },
  updateCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#111827',
  },
  updateAuthor: { fontSize: 12, fontWeight: '600', color: '#111827', marginBottom: 4 },
  updateMsg: { fontSize: 13, color: '#374151', lineHeight: 19 },
  updateTime: { fontSize: 11, color: '#9CA3AF', marginTop: 6 },

  // Comment input
  commentInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
    marginBottom: 8,
  },
  commentInput: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    color: '#111827',
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: '#E5E7EB',
  },

  // Form
  formLabel: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 8 },
  formInput: {
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#111827',
    marginBottom: 12,
  },
  textarea: { height: 100, paddingTop: 12 },
  chipRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 8 },
  chip: {
    height: 34,
    paddingHorizontal: 14,
    paddingVertical: 0,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    alignSelf: 'center',
    justifyContent: 'center',
  },
  activeChip: { backgroundColor: '#111827', borderColor: '#111827' },
  chipText: { fontSize: 12, fontWeight: '600', color: '#6B7280', textTransform: 'capitalize' },
  activeChipText: { color: '#FFFFFF' },
  submitBtn: {
    backgroundColor: '#111827',
    borderRadius: 12,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  submitBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  ghostBtn: {
    borderRadius: 12,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  ghostBtnText: { color: '#6B7280', fontSize: 15, fontWeight: '600' },

  // Action buttons
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  inProgressBtn: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#F59E0B',
    alignItems: 'center',
    marginTop: 16,
  },
  inProgressBtnText: { color: '#F59E0B', fontWeight: '600', fontSize: 14 },
  editBtn: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#1A56DB',
    alignItems: 'center',
  },
  editBtnText: { color: '#1A56DB', fontWeight: '600', fontSize: 14 },
  closeIssueBtn: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#9CA3AF',
    alignItems: 'center',
  },
  closeIssueBtnText: { color: '#6B7280', fontWeight: '600', fontSize: 14 },
  deleteBtn: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#EF4444',
    alignItems: 'center',
  },
  deleteBtnText: { color: '#EF4444', fontWeight: '600', fontSize: 14 },
  cancelBtn: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    marginTop: 8,
  },
  cancelBtnText: { color: '#6B7280', fontWeight: '600', fontSize: 15 },

  // Attachment thumbnails in detail view
  attachThumb: { width: 80, height: 80, borderRadius: 10, backgroundColor: '#E5E7EB' },
  attachVideoThumb: {
    width: 80, height: 80, borderRadius: 10, backgroundColor: '#1F2937',
    alignItems: 'center', justifyContent: 'center', gap: 4,
  },
  attachVideoLabel: { fontSize: 9, fontWeight: '700', color: '#9CA3AF', letterSpacing: 1 },

  // Parking panel
  parkingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 2,
  },
  logsTitle: { fontSize: 16, fontWeight: '600', color: '#111827' },
  exportButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Search
  searchContainer: {
    marginHorizontal: 16,
    marginTop: 0,
    marginBottom: 0,
    position: 'relative',
  },
  searchInput: {
    height: 36,
    backgroundColor: '#F9FAFB',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 16,
    paddingRight: 40,
    fontSize: 14,
    color: '#111827',
  },
  searchClear: {
    position: 'absolute',
    right: 12,
    top: 10,
  },

  // Admin parking log cards
  adminParkingCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 10,
    overflow: 'hidden',
  },
  parkingAccent: { width: 4 },
  parkingContent: { flex: 1, padding: 12 },
  parkingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  parkingFlat: { fontSize: 14, fontWeight: '700', color: '#111827' },
  parkingResident: { fontSize: 13, fontWeight: '400', color: '#6B7280' },
  parkingPlate: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    fontFamily: 'Courier',
    letterSpacing: 1,
    marginVertical: 4,
  },
  parkingMeta: { fontSize: 12, color: '#6B7280' },
  parkingAmount: { fontSize: 16, fontWeight: '700', color: '#111827' },
  parkingStatusPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
  },
  parkingStatusText: { fontSize: 12, fontWeight: '600' },

  // Export modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCard: {
    width: '85%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
  modalBody: { marginBottom: 20 },
  modalLabel: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 8 },
  modalValue: { fontSize: 13, color: '#6B7280', marginBottom: 4 },
  logActionRow: { flexDirection: 'row', gap: 10, marginTop: 20 },
  logEditBtn: { flex: 1, height: 44, borderRadius: 10, borderWidth: 1.5, borderColor: '#1A56DB', alignItems: 'center', justifyContent: 'center' },
  logEditBtnText: { fontSize: 14, fontWeight: '700', color: '#1A56DB' },
  logDeleteBtn: { flex: 1, height: 44, borderRadius: 10, backgroundColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center' },
  logDeleteBtnText: { fontSize: 14, fontWeight: '700', color: '#EF4444' },

});
