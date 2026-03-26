import React, { useState, useMemo, useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput,
  ScrollView, SafeAreaView, Alert, ActivityIndicator, Modal, RefreshControl,
  Platform, KeyboardAvoidingView, Image, Dimensions,
} from 'react-native';

const SCREEN_HEIGHT = Dimensions.get('window').height;
import { StatusBar } from 'expo-status-bar';
import { SlidersHorizontal, Plus, X, Send, Camera } from 'lucide-react-native';
import { useAllIssues, useUpdateIssue, usePostIssueUpdate } from '@/hooks/resident/useIssues';
import { IssueCard } from '@/components/resident/society/IssueCard';
import { BottomSheet } from '@/components/common/BottomSheet';
import { IssueCategory, IssueUrgency } from '@/types/issue.types';
import { formatDate } from '@/utils/formatters';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getAllParkingLogs, createParkingLog } from '@/services/resident/parkingService';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useAuthStore } from '@/store/authStore';
import { supabase } from '@/services/supabase';
import * as ImagePicker from 'expo-image-picker';

const ACCENT = '#EA580C';
const TOP_TABS = ['All Issues', 'Parking Logs'];
const STATUS_FILTERS = ['All', 'Open', 'In Progress', 'Resolved', 'Closed'];
const CATEGORIES: IssueCategory[] = ['maintenance', 'cleaning', 'security', 'utilities', 'admin', 'other'];
const URGENCIES: IssueUrgency[] = ['low', 'medium', 'high', 'urgent'];
const TIME_FILTERS = ['Any', 'Last 7 days', 'Last 30 days', 'Last 90 days', 'Custom'];
const PARKING_TIME_FILTERS = ['All Time', 'Today', 'This Week', 'This Month'];
const VEHICLE_TYPES = ['Car', 'Bike', 'Other'];
const PARKING_TYPES = ['Resident Parking', 'Guest Parking', 'Commercial Parking'];

function isWithinDays(dateStr: string, days: number): boolean {
  try {
    return (new Date().getTime() - new Date(dateStr).getTime()) <= days * 24 * 60 * 60 * 1000;
  } catch { return true; }
}

function filterParkingByTime(logs: any[], filter: string): any[] {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  switch (filter) {
    case 'Today': return logs.filter((log) => { try { return new Date(log.entry_time) >= startOfDay; } catch { return false; } });
    case 'This Week': {
      const startOfWeek = new Date(startOfDay);
      startOfWeek.setDate(startOfWeek.getDate() - now.getDay());
      return logs.filter((log) => { try { return new Date(log.entry_time) >= startOfWeek; } catch { return false; } });
    }
    case 'This Month': {
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      return logs.filter((log) => { try { return new Date(log.entry_time) >= startOfMonth; } catch { return false; } });
    }
    default: return logs;
  }
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={[styles.detailValue, { textTransform: 'capitalize' }]}>{value}</Text>
    </View>
  );
}

function IssuesPanel() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [activeStatus, setActiveStatus] = useState('All');
  const statusMap: Record<string, string | undefined> = { All: undefined, Open: 'open', 'In Progress': 'in_progress', Resolved: 'resolved', Closed: 'closed' };
  const [showFilterSheet, setShowFilterSheet] = useState(false);
  const [filterUrgency, setFilterUrgency] = useState('Any');
  const [filterCategory, setFilterCategory] = useState('Any');
  const [filterTime, setFilterTime] = useState('Any');
  const [customStartDate, setCustomStartDate] = useState<Date>(new Date(new Date().setDate(new Date().getDate() - 30)));
  const [customEndDate, setCustomEndDate] = useState<Date>(new Date());
  const [tempUrgency, setTempUrgency] = useState('Any');
  const [tempCategory, setTempCategory] = useState('Any');
  const [tempTime, setTempTime] = useState('Any');
  const [tempCustomStart, setTempCustomStart] = useState<Date>(new Date(new Date().setDate(new Date().getDate() - 30)));
  const [tempCustomEnd, setTempCustomEnd] = useState<Date>(new Date());
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const activeFilterCount = [filterUrgency, filterCategory, filterTime].filter((f) => f !== 'Any').length;

  const { data: allIssues = [], isLoading, refetch, isRefetching } = useAllIssues();
  const postUpdateMutation = usePostIssueUpdate();
  const updateIssueMutation = useUpdateIssue();
  const [selectedIssue, setSelectedIssue] = useState<any>(null);
  const [updateText, setUpdateText] = useState('');
  const [editVisible, setEditVisible] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editCategory, setEditCategory] = useState<IssueCategory>('maintenance');
  const [editUrgency, setEditUrgency] = useState<IssueUrgency>('medium');
  const issues = useMemo(() => {
    let filtered = allIssues.filter((i: any) => i.assigned_to === 'support');
    const statusValue = statusMap[activeStatus];
    if (statusValue) filtered = filtered.filter((i: any) => i.status === statusValue);
    if (filterUrgency !== 'Any') filtered = filtered.filter((i: any) => i.urgency === filterUrgency.toLowerCase());
    if (filterCategory !== 'Any') filtered = filtered.filter((i: any) => i.category === filterCategory.toLowerCase());
    if (filterTime !== 'Any') {
      if (filterTime === 'Custom') {
        const start = customStartDate.getTime();
        const end = customEndDate.getTime() + 24 * 60 * 60 * 1000;
        filtered = filtered.filter((i: any) => { try { const d = new Date(i.created_at ?? i.dateCreated).getTime(); return d >= start && d <= end; } catch { return true; } });
      } else {
        const daysMap: Record<string, number> = { 'Last 7 days': 7, 'Last 30 days': 30, 'Last 90 days': 90 };
        const days = daysMap[filterTime];
        if (days) filtered = filtered.filter((i: any) => isWithinDays(i.created_at ?? i.dateCreated, days));
      }
    }
    return filtered;
  }, [allIssues, activeStatus, filterUrgency, filterCategory, filterTime, customStartDate, customEndDate]);

  const openEdit = () => {
    setEditTitle(selectedIssue.title ?? '');
    setEditDescription(selectedIssue.description ?? '');
    setEditCategory(selectedIssue.category ?? 'maintenance');
    setEditUrgency(selectedIssue.urgency ?? 'medium');
    setEditVisible(true);
  };

  const handleSaveEdit = async () => {
    if (!editTitle.trim()) { Alert.alert('Title required'); return; }
    try {
      await updateIssueMutation.mutateAsync({ id: selectedIssue.id, updates: { title: editTitle.trim(), description: editDescription.trim(), category: editCategory, urgency: editUrgency } });
      setEditVisible(false);
      setSelectedIssue(null);
    } catch { Alert.alert('Error', 'Could not save changes. Please try again.'); }
  };

  const handlePostUpdate = () => {
    if (!updateText.trim()) return;
    postUpdateMutation.mutate(
      { issueId: selectedIssue.id, message: updateText.trim() },
      {
        onSuccess: () => {
          setUpdateText('');
          // Refresh the issue detail data
          queryClient.invalidateQueries({ queryKey: ['allIssues'] });
        },
        onError: () => { Alert.alert('Error', 'Could not post update.'); },
      }
    );
  };

  const handleRefreshDetail = async () => {
    setIsRefreshingDetail(true);
    await queryClient.invalidateQueries({ queryKey: ['allIssues'] });
    // Update selectedIssue with fresh data
    setTimeout(() => {
      setIsRefreshingDetail(false);
    }, 1000);
  };

  const handleMarkInProgress = async () => {
    try {
      await updateIssueMutation.mutateAsync({ id: selectedIssue.id, updates: { status: 'in_progress' } as any });
      queryClient.invalidateQueries({ queryKey: ['allIssues'] });
    } catch { Alert.alert('Error', 'Could not update issue status. Please try again.'); }
  };

  const handleResolve = () => {
    Alert.alert('Resolve Issue', 'Are you sure you want to mark this issue as resolved?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Resolve',
        onPress: async () => {
          try {
            await updateIssueMutation.mutateAsync({ id: selectedIssue.id, updates: { status: 'resolved' } as any });
            setSelectedIssue(null);
          } catch { Alert.alert('Error', 'Could not resolve issue. Please try again.'); }
        },
      },
    ]);
  };

  // Keep selectedIssue in sync with allIssues data
  useEffect(() => {
    if (selectedIssue) {
      const fresh = allIssues.find((i: any) => i.id === selectedIssue.id);
      if (fresh) setSelectedIssue(fresh);
    }
  }, [allIssues]);

  const openFilterSheet = () => {
    setTempUrgency(filterUrgency); setTempCategory(filterCategory); setTempTime(filterTime);
    setTempCustomStart(customStartDate); setTempCustomEnd(customEndDate);
    setShowFilterSheet(true);
  };

  const applyFilters = () => {
    setFilterUrgency(tempUrgency); setFilterCategory(tempCategory); setFilterTime(tempTime);
    setCustomStartDate(tempCustomStart); setCustomEndDate(tempCustomEnd);
    setShowFilterSheet(false);
  };

  const clearAllFilters = () => {
    const defStart = new Date(new Date().setDate(new Date().getDate() - 30));
    setTempUrgency('Any'); setTempCategory('Any'); setTempTime('Any'); setTempCustomStart(defStart); setTempCustomEnd(new Date());
    setFilterUrgency('Any'); setFilterCategory('Any'); setFilterTime('Any'); setCustomStartDate(defStart); setCustomEndDate(new Date());
    setShowFilterSheet(false);
  };

  const isMyIssue = (issue: any) => issue.created_by === user?.id;

  return (
    <View style={styles.panel}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8, marginBottom: 8 }} contentContainerStyle={styles.filterRow}>
        {STATUS_FILTERS.map((f) => (
          <TouchableOpacity key={f} style={[styles.chip, activeStatus === f && { backgroundColor: ACCENT, borderColor: ACCENT }]} onPress={() => setActiveStatus(f)}>
            <Text style={[styles.chipText, activeStatus === f && { color: '#FFFFFF' }]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.advancedFilterRow}>
        <TouchableOpacity style={styles.filterButton} onPress={openFilterSheet}>
          <SlidersHorizontal size={16} color="#6B7280" />
          <Text style={styles.filterButtonText}>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</Text>
        </TouchableOpacity>
        <Text style={styles.resultCount}>{issues.length} issue{issues.length !== 1 ? 's' : ''}</Text>
      </View>

      {isLoading ? (
        <View style={styles.empty}><ActivityIndicator color={ACCENT} /></View>
      ) : issues.length === 0 ? (
        <View style={styles.emptyCompact}>
          <Text style={styles.emptyText}>No issues found</Text>
          <Text style={styles.emptySubtext}>{activeFilterCount > 0 ? 'Try adjusting your filters' : 'No issues reported yet'}</Text>
        </View>
      ) : (
        <FlatList
          data={issues}
          keyExtractor={(item: any) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={ACCENT} />}
          renderItem={({ item }: any) => (
            <View>
              <IssueCard issue={item} onPress={() => setSelectedIssue(item)} />
              {(item.creator?.full_name || item.creator?.flat_number) && (
                <Text style={styles.reporterInfo}>
                  Reported by: {item.creator?.full_name ?? 'Unknown'}{item.creator?.flat_number ? ` · Flat ${item.creator.flat_number}` : ''}
                </Text>
              )}
            </View>
          )}
        />
      )}

      {/* Advanced Filter Sheet */}
      <BottomSheet visible={showFilterSheet} onClose={() => setShowFilterSheet(false)} title="Advanced Filters" snapHeight={tempTime === 'Custom' ? Math.round(SCREEN_HEIGHT * 0.85) : 480}>
        <Text style={styles.formLabel}>Urgency</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
          <View style={styles.chipRow}>
            {['Any', ...URGENCIES].map((u) => (
              <TouchableOpacity key={u} style={[styles.chip, tempUrgency === u && { backgroundColor: ACCENT, borderColor: ACCENT }]} onPress={() => setTempUrgency(u)}>
                <Text style={[styles.chipText, tempUrgency === u && { color: '#FFFFFF' }]}>{u === 'Any' ? 'Any' : u.charAt(0).toUpperCase() + u.slice(1)}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
        <Text style={styles.formLabel}>Category</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
          <View style={styles.chipRow}>
            {['Any', ...CATEGORIES].map((cat) => (
              <TouchableOpacity key={cat} style={[styles.chip, tempCategory === cat && { backgroundColor: ACCENT, borderColor: ACCENT }]} onPress={() => setTempCategory(cat)}>
                <Text style={[styles.chipText, tempCategory === cat && { color: '#FFFFFF' }]}>{cat === 'Any' ? 'Any' : cat.charAt(0).toUpperCase() + cat.slice(1)}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
        <Text style={styles.formLabel}>Time Period</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: tempTime === 'Custom' ? 12 : 24 }}>
          <View style={styles.chipRow}>
            {TIME_FILTERS.map((t) => (
              <TouchableOpacity key={t} style={[styles.chip, tempTime === t && { backgroundColor: ACCENT, borderColor: ACCENT }]} onPress={() => setTempTime(t)}>
                <Text style={[styles.chipText, tempTime === t && { color: '#FFFFFF' }]}>{t}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
        {tempTime === 'Custom' && (
          <View style={{ backgroundColor: '#F9FAFB', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#E5E7EB', marginBottom: 16 }}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 12 }}>Select Date Range</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <Text style={{ fontSize: 14, color: '#374151', fontWeight: '500' }}>From</Text>
              <TouchableOpacity onPress={() => { setShowEndPicker(false); setShowStartPicker(true); }} style={{ backgroundColor: 'white', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: showStartPicker ? ACCENT : '#E5E7EB' }}>
                <Text style={{ color: '#111827', fontSize: 14 }}>{tempCustomStart.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</Text>
              </TouchableOpacity>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 14, color: '#374151', fontWeight: '500' }}>To</Text>
              <TouchableOpacity onPress={() => { setShowStartPicker(false); setShowEndPicker(true); }} style={{ backgroundColor: 'white', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: showEndPicker ? ACCENT : '#E5E7EB' }}>
                <Text style={{ color: '#111827', fontSize: 14 }}>{tempCustomEnd.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</Text>
              </TouchableOpacity>
            </View>
            {showStartPicker && (
              <View style={{ marginTop: 10, backgroundColor: 'white', borderRadius: 12, overflow: 'visible', minHeight: 280 }}>
                <DateTimePicker value={tempCustomStart} mode="date" display={Platform.OS === 'ios' ? 'spinner' : 'default'} maximumDate={tempCustomEnd} onChange={(_e: any, d?: Date) => { if (Platform.OS === 'android') setShowStartPicker(false); if (d) setTempCustomStart(d); }} style={{ height: 200 }} textColor="#111827" />
                {Platform.OS === 'ios' && <TouchableOpacity onPress={() => setShowStartPicker(false)} style={{ alignSelf: 'flex-end', padding: 8 }}><Text style={{ color: ACCENT, fontWeight: '600' }}>Done</Text></TouchableOpacity>}
              </View>
            )}
            {showEndPicker && (
              <View style={{ marginTop: 10, backgroundColor: 'white', borderRadius: 12, overflow: 'visible', minHeight: 280 }}>
                <DateTimePicker value={tempCustomEnd} mode="date" display={Platform.OS === 'ios' ? 'spinner' : 'default'} minimumDate={tempCustomStart} maximumDate={new Date()} onChange={(_e: any, d?: Date) => { if (Platform.OS === 'android') setShowEndPicker(false); if (d) setTempCustomEnd(d); }} style={{ height: 200 }} textColor="#111827" />
                {Platform.OS === 'ios' && <TouchableOpacity onPress={() => setShowEndPicker(false)} style={{ alignSelf: 'flex-end', padding: 8 }}><Text style={{ color: ACCENT, fontWeight: '600' }}>Done</Text></TouchableOpacity>}
              </View>
            )}
          </View>
        )}
        <TouchableOpacity style={[styles.submitBtn, { backgroundColor: ACCENT }]} onPress={applyFilters}>
          <Text style={styles.submitBtnText}>Apply Filters</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.ghostBtn} onPress={clearAllFilters}>
          <Text style={styles.ghostBtnText}>Clear All</Text>
        </TouchableOpacity>
      </BottomSheet>

      {/* Issue Detail Sheet */}
      <BottomSheet visible={!!selectedIssue} onClose={() => { setSelectedIssue(null); setUpdateText(''); }} title="" snapHeight={600}>
        {selectedIssue && (
          <View style={{ flex: 1 }}>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 80 }} showsVerticalScrollIndicator={false}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 8 }}>{selectedIssue.title}</Text>
              <DetailRow label="Status" value={(selectedIssue.status ?? '').replace('_', ' ')} />
              <DetailRow label="Category" value={selectedIssue.category} />
              <DetailRow label="Urgency" value={selectedIssue.urgency} />
              <DetailRow label="Reported" value={formatDate(selectedIssue.created_at ?? selectedIssue.dateCreated)} />
              {(selectedIssue.creator?.full_name || selectedIssue.creator?.flat_number) && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Reported by</Text>
                  <Text style={styles.detailValue}>{selectedIssue.creator?.full_name ?? 'Unknown'}{selectedIssue.creator?.flat_number ? ` · ${selectedIssue.creator.flat_number}` : ''}</Text>
                </View>
              )}
              <Text style={styles.descTitle}>Description</Text>
              <Text style={styles.descText}>{selectedIssue.description}</Text>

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

              {isMyIssue(selectedIssue) && (
                <TouchableOpacity onPress={openEdit} style={styles.editIssueBtn}>
                  <Text style={styles.editIssueBtnText}>Edit Issue</Text>
                </TouchableOpacity>
              )}
              {selectedIssue.status === 'open' && (
                <TouchableOpacity
                  onPress={handleMarkInProgress}
                  style={styles.inProgressBtn}
                  disabled={updateIssueMutation.isPending}
                >
                  <Text style={styles.inProgressBtnText}>{updateIssueMutation.isPending ? 'Updating...' : 'Mark as In Progress'}</Text>
                </TouchableOpacity>
              )}
              {selectedIssue.status !== 'resolved' && selectedIssue.status !== 'closed' && (
                <TouchableOpacity
                  onPress={handleResolve}
                  style={styles.resolveBtn}
                  disabled={updateIssueMutation.isPending}
                >
                  <Text style={styles.resolveBtnText}>{updateIssueMutation.isPending ? 'Resolving...' : 'Resolve Issue'}</Text>
                </TouchableOpacity>
              )}
            </ScrollView>

            {/* Persistent chat-style input bar for adding updates */}
            <View style={styles.persistentInputBar}>
              <TextInput style={styles.persistentInput} placeholder="Type your update..." placeholderTextColor="#9CA3AF" value={updateText} onChangeText={setUpdateText} maxLength={300} />
              <TouchableOpacity style={[styles.sendBtn, { backgroundColor: updateText.trim() ? ACCENT : '#E5E7EB' }]} onPress={handlePostUpdate} disabled={!updateText.trim() || postUpdateMutation.isPending}>
                {postUpdateMutation.isPending ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Send size={18} color={updateText.trim() ? '#FFFFFF' : '#9CA3AF'} />}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </BottomSheet>

      {/* Edit Issue Modal (own issues only) */}
      <Modal visible={editVisible} animationType="slide" presentationStyle="pageSheet">
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Issue</Text>
              <TouchableOpacity onPress={() => setEditVisible(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <X size={22} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={{ padding: 24 }} keyboardShouldPersistTaps="handled">
              <Text style={styles.formLabel}>Title *</Text>
              <TextInput style={styles.formInput} value={editTitle} onChangeText={setEditTitle} placeholder="Issue title" placeholderTextColor="#9CA3AF" maxLength={80} />
              <Text style={styles.formLabel}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
                <View style={styles.chipRow}>
                  {CATEGORIES.map((cat) => (
                    <TouchableOpacity key={cat} style={[styles.chip, editCategory === cat && { backgroundColor: ACCENT, borderColor: ACCENT }]} onPress={() => setEditCategory(cat)}>
                      <Text style={[styles.chipText, editCategory === cat && { color: '#FFFFFF' }]}>{cat}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
              <Text style={styles.formLabel}>Urgency</Text>
              <View style={styles.chipRow}>
                {URGENCIES.map((u) => (
                  <TouchableOpacity key={u} style={[styles.chip, editUrgency === u && { backgroundColor: ACCENT, borderColor: ACCENT }]} onPress={() => setEditUrgency(u)}>
                    <Text style={[styles.chipText, editUrgency === u && { color: '#FFFFFF' }]}>{u}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={[styles.formLabel, { marginTop: 12 }]}>Description</Text>
              <TextInput style={[styles.formInput, { minHeight: 100, textAlignVertical: 'top' }]} value={editDescription} onChangeText={setEditDescription} placeholder="Describe the issue..." placeholderTextColor="#9CA3AF" multiline numberOfLines={4} textAlignVertical="top" maxLength={500} />
              <TouchableOpacity style={[styles.submitBtn, { backgroundColor: ACCENT }, updateIssueMutation.isPending && { opacity: 0.6 }]} onPress={handleSaveEdit} disabled={updateIssueMutation.isPending}>
                <Text style={styles.submitBtnText}>{updateIssueMutation.isPending ? 'Saving...' : 'Save Changes'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.ghostBtn} onPress={() => setEditVisible(false)}>
                <Text style={styles.ghostBtnText}>Cancel</Text>
              </TouchableOpacity>
            </ScrollView>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </Modal>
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

function ParkingPanel() {
  const queryClient = useQueryClient();
  const { data: parkingLogs = [], isLoading, refetch, isRefetching } = useQuery({ queryKey: ['allParkingLogs'], queryFn: getAllParkingLogs });
  const [timeFilter, setTimeFilter] = useState('All Time');
  const [flatSearch, setFlatSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  // Real-time sync: listen for new parking_logs inserts and invalidate query
  useEffect(() => {
    const channel = supabase
      .channel('support-parking-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'parking_logs' },
        () => queryClient.invalidateQueries({ queryKey: ['allParkingLogs'] })
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  // Add Parking Log form state
  const [vehicleReg, setVehicleReg] = useState('');
  const [driverName, setDriverName] = useState('');
  const [associatedFlat, setAssociatedFlat] = useState('');
  const [parkingType, setParkingType] = useState('Resident Parking');
  const [vehicleType, setVehicleType] = useState('Car');
  const [entryTime] = useState(new Date());
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Detail / Edit / Extend state
  const [selectedLog, setSelectedLog] = useState<any>(null);
  const [showEditLog, setShowEditLog] = useState(false);
  const [editDriverName, setEditDriverName] = useState('');
  const [editAssociatedFlat, setEditAssociatedFlat] = useState('');
  const [editParkingType, setEditParkingType] = useState('');
  const [editVehicleType, setEditVehicleType] = useState('');
  const [isEditSubmitting, setIsEditSubmitting] = useState(false);
  const [showExtend, setShowExtend] = useState(false);
  const [extendHours, setExtendHours] = useState('');
  const [isExtending, setIsExtending] = useState(false);

  const filteredLogs = useMemo(() => {
    let logs = filterParkingByTime(parkingLogs, timeFilter);
    if (flatSearch.trim()) {
      const search = flatSearch.trim().toLowerCase();
      logs = logs.filter((log: any) => (log.profile?.flat_number ?? '').toLowerCase().includes(search) || (log.profile?.full_name ?? '').toLowerCase().includes(search));
    }
    return logs;
  }, [parkingLogs, timeFilter, flatSearch]);

  const resetForm = () => {
    setVehicleReg(''); setDriverName(''); setAssociatedFlat(''); setParkingType('Resident Parking');
    setVehicleType('Car'); setPhotoUri(null);
  };

  const pickPhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please allow access to your photo library.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
      allowsEditing: true,
    });
    if (!result.canceled && result.assets.length > 0) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const uploadPhoto = async (logId: string): Promise<string | null> => {
    if (!photoUri) return null;
    try {
      const ext = photoUri.split('.').pop() ?? 'jpg';
      const fileName = `parking_${logId}_${Date.now()}.${ext}`;
      const response = await fetch(photoUri);
      const blob = await response.blob();
      const arrayBuffer = await new Response(blob).arrayBuffer();
      const { error } = await supabase.storage
        .from('issue-photos')
        .upload(`parking/${fileName}`, arrayBuffer, { contentType: `image/${ext}`, upsert: false });
      if (error) throw error;
      const { data: urlData } = supabase.storage.from('issue-photos').getPublicUrl(`parking/${fileName}`);
      return urlData.publicUrl;
    } catch {
      return null;
    }
  };

  const handleAddLog = async () => {
    if (!vehicleReg.trim()) { Alert.alert('Vehicle registration required'); return; }
    if (!driverName.trim()) { Alert.alert('Driver name required'); return; }

    setIsSubmitting(true);
    try {
      // Look up profile by associated flat
      let profileId: string | null = null;
      if (associatedFlat.trim()) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id')
          .eq('flat_number', associatedFlat.trim())
          .limit(1);
        profileId = profiles && profiles.length > 0 ? profiles[0].id : null;
      }

      // Insert parking log
      // NOTE: bay_id is set to null since the Bay Number field has been removed.
      // If the parking_logs table has a NOT NULL constraint on bay_id, run:
      // ALTER TABLE parking_logs ALTER COLUMN bay_id DROP NOT NULL;
      // in the Supabase SQL editor.
      //
      // Also, if the photo_url column does not exist, run:
      // ALTER TABLE parking_logs ADD COLUMN photo_url TEXT;
      // in the Supabase SQL editor.
      const { data: newLog, error } = await supabase
        .from('parking_logs')
        .insert({
          vehicle_reg: vehicleReg.trim().toUpperCase(),
          driver_name: driverName.trim(),
          visiting_flat: associatedFlat.trim() || null,
          vehicle_type: vehicleType,
          entry_time: entryTime.toISOString(),
          bay_id: null,
          profile_id: profileId,
          status: 'active',
          nights_count: 0,
          total_amount: 0,
          parking_type: parkingType,
        })
        .select()
        .single();

      if (error) throw error;

      // Upload photo if selected
      if (photoUri && newLog?.id) {
        const photoUrl = await uploadPhoto(newLog.id);
        if (photoUrl) {
          await supabase.from('parking_logs').update({ photo_url: photoUrl }).eq('id', newLog.id);
        }
      }

      setShowAddModal(false);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ['allParkingLogs'] });
      // If we linked a resident profile, invalidate their parking query so the log
      // appears immediately in their parking history tab.
      if (profileId) {
        queryClient.invalidateQueries({ queryKey: ['parkingLogs', profileId] });
      }
      Alert.alert('Success', 'Parking log has been recorded.');
    } catch (err: any) {
      Alert.alert('Error', `Could not record parking log. ${err?.message ?? 'Please try again.'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const statusLabel = (s: string) => ({ active: 'Active', completed_paid: 'Paid', completed_outstanding: 'Outstanding', expired: 'Expired' }[s] ?? s);
  const statusColor = (s: string) => ({ active: '#1A56DB', completed_paid: '#10B981', completed_outstanding: '#F59E0B', expired: '#9CA3AF' }[s] ?? '#9CA3AF');
  const getDisplayStatus = (log: any) => isExpired(log) ? 'expired' : log.status;

  const openEdit = () => {
    if (!selectedLog) return;
    setEditDriverName(selectedLog.driver_name ?? '');
    setEditAssociatedFlat(selectedLog.profile?.flat_number ?? selectedLog.visiting_flat ?? '');
    setEditParkingType(selectedLog.parking_type ?? '');
    setEditVehicleType(selectedLog.vehicle_type ?? '');
    setShowEditLog(true);
  };

  const handleSaveEdit = async () => {
    if (!selectedLog) return;
    setIsEditSubmitting(true);
    try {
      await supabase.from('parking_logs').update({
        driver_name: editDriverName.trim() || null,
        visiting_flat: editAssociatedFlat.trim() || null,
        parking_type: editParkingType || null,
        vehicle_type: editVehicleType || null,
      }).eq('id', selectedLog.id);
      queryClient.invalidateQueries({ queryKey: ['allParkingLogs'] });
      setShowEditLog(false);
      setSelectedLog((prev: any) => prev ? { ...prev, driver_name: editDriverName.trim() || null, visiting_flat: editAssociatedFlat.trim() || null, parking_type: editParkingType || null, vehicle_type: editVehicleType || null } : null);
    } catch {
      Alert.alert('Error', 'Could not save changes. Please try again.');
    } finally {
      setIsEditSubmitting(false);
    }
  };

  const handleDelete = () => {
    if (!selectedLog) return;
    Alert.alert('Delete Parking Log', 'Are you sure you want to delete this parking log?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await supabase.from('parking_logs').delete().eq('id', selectedLog.id);
            queryClient.invalidateQueries({ queryKey: ['allParkingLogs'] });
            setSelectedLog(null);
          } catch {
            Alert.alert('Error', 'Could not delete parking log. Please try again.');
          }
        }
      },
    ]);
  };

  const handleExtend = async () => {
    const hours = parseInt(extendHours, 10);
    if (isNaN(hours) || hours <= 0) { Alert.alert('Invalid', 'Enter a valid number of hours.'); return; }
    setIsExtending(true);
    try {
      const baseTime = selectedLog.expires_at
        ? new Date(selectedLog.expires_at)
        : new Date(new Date(selectedLog.entry_time).getTime() + 24 * 60 * 60 * 1000);
      const newExpiresAt = new Date(baseTime.getTime() + hours * 60 * 60 * 1000);
      await supabase.from('parking_logs').update({ expires_at: newExpiresAt.toISOString() }).eq('id', selectedLog.id);
      queryClient.invalidateQueries({ queryKey: ['allParkingLogs'] });
      setShowExtend(false);
      setExtendHours('');
      setSelectedLog((prev: any) => prev ? { ...prev, expires_at: newExpiresAt.toISOString() } : null);
    } catch {
      Alert.alert('Error', 'Could not extend duration. Please try again.');
    } finally {
      setIsExtending(false);
    }
  };

  return (
    <View style={styles.panel}>
      <View style={styles.parkingHeader}>
        <Text style={styles.logsTitle}>Parking Logs</Text>
        <TouchableOpacity style={[styles.addLogButton, { backgroundColor: ACCENT }]} onPress={() => setShowAddModal(true)}>
          <Plus size={18} color="#FFFFFF" />
          <Text style={styles.addLogButtonText}>Add Log</Text>
        </TouchableOpacity>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8, marginBottom: 8 }} contentContainerStyle={styles.filterRow}>
        {PARKING_TIME_FILTERS.map((f) => (
          <TouchableOpacity key={f} style={[styles.chip, timeFilter === f && { backgroundColor: ACCENT, borderColor: ACCENT }]} onPress={() => setTimeFilter(f)}>
            <Text style={[styles.chipText, timeFilter === f && { color: '#FFFFFF' }]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <View style={styles.searchContainer}>
        <TextInput style={styles.searchInput} placeholder="Filter by flat number..." placeholderTextColor="#9CA3AF" value={flatSearch} onChangeText={setFlatSearch} />
        {flatSearch.length > 0 && <TouchableOpacity style={styles.searchClear} onPress={() => setFlatSearch('')}><X size={16} color="#9CA3AF" /></TouchableOpacity>}
      </View>
      <Text style={styles.resultCount}>{filteredLogs.length} record{filteredLogs.length !== 1 ? 's' : ''}</Text>

      {isLoading ? (
        <View style={styles.empty}><ActivityIndicator color={ACCENT} /></View>
      ) : filteredLogs.length === 0 ? (
        <View style={styles.empty}><Text style={styles.emptyText}>No parking logs found</Text></View>
      ) : (
        <FlatList
          data={filteredLogs}
          keyExtractor={(item: any) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={ACCENT} />}
          renderItem={({ item }: any) => {
            const ds = getDisplayStatus(item);
            return (
              <TouchableOpacity style={styles.adminParkingCard} onPress={() => setSelectedLog(item)} activeOpacity={0.7}>
                <View style={[styles.parkingAccent, { backgroundColor: statusColor(ds) }]} />
                <View style={styles.parkingContent}>
                  <View style={styles.parkingRow}>
                    <Text style={styles.parkingFlat}>{item.profile?.flat_number ? `Flat ${item.profile.flat_number}` : item.visiting_flat ? `Flat ${item.visiting_flat}` : '—'} <Text style={styles.parkingResident}>{item.driver_name ?? ''}</Text></Text>
                    <View style={[styles.parkingStatusPill, { backgroundColor: statusColor(ds) + '1A' }]}>
                      <Text style={[styles.parkingStatusText, { color: statusColor(ds) }]}>{statusLabel(ds)}</Text>
                    </View>
                  </View>
                  <Text style={styles.parkingPlate}>{item.vehicle_reg ?? '—'}</Text>
                  <View style={styles.parkingRow}>
                    <Text style={styles.parkingMeta}>Bay {item.bay?.bay_number ?? item.bay_number ?? '—'}</Text>
                    <Text style={styles.parkingMeta}>{item.entry_time ? new Date(item.entry_time).toLocaleDateString() : '—'} → {item.exit_time ? new Date(item.exit_time).toLocaleDateString() : 'Active'}</Text>
                  </View>
                  <View style={styles.parkingRow}>
                    <Text style={styles.parkingMeta}>{item.entry_time ? new Date(item.entry_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}{item.exit_time ? ` – ${new Date(item.exit_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}</Text>
                    <Text style={styles.parkingAmount}>{item.total_amount != null ? `₹${item.total_amount}` : '—'}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      {/* Parking Log Detail Bottom Sheet */}
      <BottomSheet visible={!!selectedLog && !showEditLog && !showExtend} onClose={() => setSelectedLog(null)} title="Parking Log" snapHeight={540}>
        {selectedLog && (() => {
          const ds = getDisplayStatus(selectedLog);
          const DetailRowInline = ({ label, value }: { label: string; value: string }) => (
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
              <DetailRowInline label="Driver" value={selectedLog.driver_name ?? '—'} />
              <DetailRowInline label="Associated Flat" value={selectedLog.profile?.flat_number ?? selectedLog.visiting_flat ?? '—'} />
              <DetailRowInline label="Parking Type" value={selectedLog.parking_type ?? '—'} />
              <DetailRowInline label="Vehicle Type" value={selectedLog.vehicle_type ?? '—'} />
              <DetailRowInline label="Entry Time" value={selectedLog.entry_time ? new Date(selectedLog.entry_time).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'} />
              <DetailRowInline label="Duration" value={selectedLog.entry_time ? getDuration(selectedLog.entry_time) : '—'} />
              {selectedLog.expires_at && (
                <DetailRowInline label="Expires At" value={new Date(selectedLog.expires_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })} />
              )}
              <View style={styles.logActionRow}>
                <TouchableOpacity style={styles.logEditBtn} onPress={openEdit}>
                  <Text style={styles.logEditBtnText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.logDeleteBtn} onPress={handleDelete}>
                  <Text style={styles.logDeleteBtnText}>Delete</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.logExtendBtn} onPress={() => { setShowExtend(true); setExtendHours(''); }}>
                  <Text style={styles.logExtendBtnText}>Extend</Text>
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
              style={{ height: 50, borderRadius: 12, backgroundColor: isEditSubmitting ? '#FDBA74' : ACCENT, alignItems: 'center', justifyContent: 'center' }}
              onPress={handleSaveEdit}
              disabled={isEditSubmitting}>
              {isEditSubmitting ? <ActivityIndicator color="#fff" /> : <Text style={{ fontSize: 16, fontWeight: '700', color: '#fff' }}>Save Changes</Text>}
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>

      {/* Extend Duration Modal */}
      <Modal visible={showExtend} transparent animationType="fade" onRequestClose={() => setShowExtend(false)}>
        <TouchableOpacity style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center' }} activeOpacity={1} onPress={() => setShowExtend(false)}>
          <View style={{ width: '85%', backgroundColor: '#fff', borderRadius: 16, padding: 24 }} onStartShouldSetResponder={() => true}>
            <Text style={{ fontSize: 17, fontWeight: '700', color: '#111827', marginBottom: 6 }}>Extend Duration</Text>
            <Text style={{ fontSize: 13, color: '#6B7280', marginBottom: 16 }}>How many additional hours do you want to add?</Text>
            <TextInput
              style={{ borderWidth: 1.5, borderColor: ACCENT, borderRadius: 10, padding: 12, fontSize: 16, color: '#111827', marginBottom: 20, textAlign: 'center' }}
              value={extendHours}
              onChangeText={setExtendHours}
              keyboardType="numeric"
              placeholder="e.g. 2"
              autoFocus
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity style={{ flex: 1, height: 44, borderRadius: 10, borderWidth: 1.5, borderColor: '#D1D5DB', alignItems: 'center', justifyContent: 'center' }} onPress={() => setShowExtend(false)}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#6B7280' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ flex: 1, height: 44, borderRadius: 10, backgroundColor: isExtending ? '#FDBA74' : ACCENT, alignItems: 'center', justifyContent: 'center' }}
                onPress={handleExtend}
                disabled={isExtending}>
                {isExtending ? <ActivityIndicator color="#fff" size="small" /> : <Text style={{ fontSize: 14, fontWeight: '700', color: '#fff' }}>Extend</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Add Parking Log Modal */}
      <Modal visible={showAddModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowAddModal(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Parking Log</Text>
              <TouchableOpacity onPress={() => { setShowAddModal(false); resetForm(); }} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <X size={22} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
              <Text style={styles.formLabel}>Vehicle Registration *</Text>
              <TextInput
                style={styles.formInput}
                value={vehicleReg}
                onChangeText={(v) => setVehicleReg(v.toUpperCase())}
                placeholder="e.g. MH01AB1234"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="characters"
              />

              <Text style={styles.formLabel}>Driver Name *</Text>
              <TextInput style={styles.formInput} value={driverName} onChangeText={setDriverName} placeholder="Full name of driver" placeholderTextColor="#9CA3AF" />

              <Text style={styles.formLabel}>Associated Flat</Text>
              <TextInput style={styles.formInput} value={associatedFlat} onChangeText={setAssociatedFlat} placeholder="e.g. A-402" placeholderTextColor="#9CA3AF" />
              <Text style={styles.fieldHint}>Enter the flat number associated with this vehicle</Text>

              <Text style={[styles.formLabel, { marginTop: 8 }]}>Parking Type</Text>
              <View style={styles.parkingTypeRow}>
                {PARKING_TYPES.map((t) => (
                  <TouchableOpacity key={t} onPress={() => setParkingType(t)} style={[styles.parkingTypeChip, parkingType === t && { backgroundColor: ACCENT, borderColor: ACCENT }]}>
                    <Text style={[styles.parkingTypeChipText, parkingType === t && { color: '#FFFFFF' }]}>{t}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.formLabel, { marginTop: 8 }]}>Vehicle Type</Text>
              <View style={styles.vehicleTypeRow}>
                {VEHICLE_TYPES.map((t) => (
                  <TouchableOpacity key={t} onPress={() => setVehicleType(t)} style={[styles.vehicleTypeChip, vehicleType === t && { backgroundColor: ACCENT, borderColor: ACCENT }]}>
                    <Text style={[styles.vehicleTypeChipText, vehicleType === t && { color: '#FFFFFF' }]}>{t}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.formLabel, { marginTop: 8 }]}>Entry Time</Text>
              <View style={[styles.formInput, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#F3F4F6' }]}>
                <Text style={{ color: '#6B7280', fontSize: 15 }}>
                  {entryTime.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} {entryTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
                <Text style={{ color: '#9CA3AF', fontSize: 11 }}>Auto</Text>
              </View>

              <TouchableOpacity style={styles.photoButton} onPress={pickPhoto}>
                <Camera size={18} color={ACCENT} />
                <Text style={styles.photoButtonText}>{photoUri ? 'Change Photo' : 'Attach Photo'}</Text>
              </TouchableOpacity>
              {photoUri && (
                <View style={styles.photoPreviewContainer}>
                  <Image source={{ uri: photoUri }} style={styles.photoPreview} />
                  <TouchableOpacity style={styles.photoRemove} onPress={() => setPhotoUri(null)}>
                    <X size={14} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              )}

              <TouchableOpacity
                style={[styles.submitBtn, { backgroundColor: ACCENT, marginTop: 16 }, isSubmitting && { opacity: 0.6 }]}
                onPress={handleAddLog}
                disabled={isSubmitting}
              >
                {isSubmitting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.submitBtnText}>Record Parking Log</Text>}
              </TouchableOpacity>

              <TouchableOpacity onPress={() => { setShowAddModal(false); resetForm(); }} style={styles.ghostBtn}>
                <Text style={styles.ghostBtnText}>Cancel</Text>
              </TouchableOpacity>
            </ScrollView>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

export default function SupportSocietyScreen() {
  const [activeTab, setActiveTab] = useState(0);
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <View style={styles.header}><Text style={styles.headerTitle}>Society</Text></View>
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
      {activeTab === 0 ? <IssuesPanel /> : <ParkingPanel />}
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
  filterRow: { paddingHorizontal: 16, alignItems: 'center', gap: 8 },
  chip: { height: 34, paddingHorizontal: 14, paddingVertical: 0, borderRadius: 999, borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#FFFFFF', alignSelf: 'center', justifyContent: 'center' },
  chipText: { fontSize: 13, fontWeight: '600', color: '#6B7280' },
  chipRow: { flexDirection: 'row', gap: 8 },
  advancedFilterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 10 },
  filterButton: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFFFFF', borderRadius: 8, borderWidth: 1, borderColor: '#E5E7EB', paddingHorizontal: 12, paddingVertical: 8 },
  filterButtonText: { fontSize: 13, fontWeight: '600', color: '#374151' },
  resultCount: { fontSize: 12, color: '#9CA3AF', marginLeft: 16, marginBottom: 4 },
  listContent: { paddingHorizontal: 16, paddingBottom: 100 },
  empty: { alignItems: 'center', paddingTop: 40 },
  emptyCompact: { alignItems: 'center', paddingTop: 24 },
  emptyText: { fontSize: 16, fontWeight: '600', color: '#374151', marginBottom: 4 },
  emptySubtext: { fontSize: 13, color: '#9CA3AF' },
  reporterInfo: { fontSize: 11, color: '#9CA3AF', marginHorizontal: 16, marginTop: -8, marginBottom: 8 },
  formLabel: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 8 },
  formInput: { backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: '#111827', marginBottom: 16 },
  fieldHint: { fontSize: 11, color: '#9CA3AF', marginTop: -12, marginBottom: 16 },
  vehicleTypeRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  parkingTypeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  vehicleTypeChip: { flex: 1, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#FFFFFF', alignItems: 'center' },
  vehicleTypeChipText: { fontSize: 13, fontWeight: '600', color: '#6B7280' },
  parkingTypeChip: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#FFFFFF', alignItems: 'center' },
  parkingTypeChipText: { fontSize: 12, fontWeight: '600', color: '#6B7280' },
  submitBtn: { borderRadius: 12, height: 48, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  submitBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  ghostBtn: { borderRadius: 12, height: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#E5E7EB' },
  ghostBtnText: { color: '#6B7280', fontSize: 15, fontWeight: '600' },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  detailLabel: { fontSize: 13, color: '#6B7280' },
  detailValue: { fontSize: 13, fontWeight: '600', color: '#111827', maxWidth: '55%', textAlign: 'right' },
  descTitle: { fontSize: 13, fontWeight: '600', color: '#374151', marginTop: 14, marginBottom: 6 },
  descText: { fontSize: 14, color: '#374151', lineHeight: 21, marginBottom: 12 },
  updatesTitle: { fontSize: 13, fontWeight: '700', color: '#374151', marginTop: 8, marginBottom: 8 },
  updateCard: { backgroundColor: '#F9FAFB', borderRadius: 10, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: '#E5E7EB' },
  updateAuthor: { fontSize: 11, fontWeight: '600', color: '#6B7280', marginBottom: 4 },
  updateMsg: { fontSize: 14, color: '#111827' },
  updateTime: { fontSize: 11, color: '#9CA3AF', marginTop: 4 },
  persistentInputBar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#E5E7EB' },
  persistentInput: { flex: 1, backgroundColor: '#F9FAFB', borderRadius: 20, borderWidth: 1, borderColor: '#E5E7EB', paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: '#111827' },
  sendBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  editIssueBtn: { height: 44, borderRadius: 10, borderWidth: 1.5, borderColor: '#E5E7EB', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, marginTop: 16, alignSelf: 'flex-start' },
  editIssueBtnText: { fontSize: 14, fontWeight: '700', color: '#374151' },
  inProgressBtn: { height: 48, borderRadius: 12, borderWidth: 1.5, borderColor: '#F59E0B', alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  inProgressBtnText: { color: '#F59E0B', fontWeight: '700', fontSize: 14 },
  resolveBtn: { height: 48, borderRadius: 12, backgroundColor: ACCENT, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  resolveBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  parkingHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
  logsTitle: { fontSize: 16, fontWeight: '700', color: '#111827' },
  addLogButton: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
  addLogButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  searchContainer: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginBottom: 8, backgroundColor: '#F9FAFB', borderRadius: 10, borderWidth: 1, borderColor: '#E5E7EB', paddingHorizontal: 14 },
  searchInput: { flex: 1, height: 40, fontSize: 14, color: '#111827' },
  searchClear: { padding: 6 },
  adminParkingCard: { flexDirection: 'row', backgroundColor: '#FFFFFF', borderRadius: 12, borderWidth: 1, borderColor: '#E5E7EB', marginBottom: 10, overflow: 'hidden' },
  parkingAccent: { width: 4 },
  parkingContent: { flex: 1, padding: 14, gap: 4 },
  parkingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  parkingFlat: { fontSize: 14, fontWeight: '700', color: '#111827' },
  parkingResident: { fontSize: 13, fontWeight: '400', color: '#6B7280' },
  parkingStatusPill: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  parkingStatusText: { fontSize: 11, fontWeight: '700' },
  parkingPlate: { fontSize: 16, fontWeight: '800', color: '#111827', letterSpacing: 1 },
  parkingMeta: { fontSize: 12, color: '#9CA3AF' },
  parkingAmount: { fontSize: 14, fontWeight: '700', color: '#111827' },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
  photoButton: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderColor: ACCENT, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 12, alignSelf: 'flex-start', marginBottom: 12 },
  photoButtonText: { fontSize: 14, fontWeight: '600', color: ACCENT },
  photoPreviewContainer: { position: 'relative', width: 80, height: 80, marginBottom: 16 },
  photoPreview: { width: 80, height: 80, borderRadius: 10 },
  photoRemove: { position: 'absolute', top: -6, right: -6, width: 22, height: 22, borderRadius: 11, backgroundColor: '#EF4444', alignItems: 'center', justifyContent: 'center' },
  logActionRow: { flexDirection: 'row', gap: 8, marginTop: 20 },
  logEditBtn: { flex: 1, height: 44, borderRadius: 10, borderWidth: 1.5, borderColor: '#EA580C', alignItems: 'center', justifyContent: 'center' },
  logEditBtnText: { fontSize: 13, fontWeight: '700', color: '#EA580C' },
  logDeleteBtn: { flex: 1, height: 44, borderRadius: 10, backgroundColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center' },
  logDeleteBtnText: { fontSize: 13, fontWeight: '700', color: '#EF4444' },
  logExtendBtn: { flex: 1, height: 44, borderRadius: 10, backgroundColor: '#FFF7ED', borderWidth: 1.5, borderColor: '#EA580C', alignItems: 'center', justifyContent: 'center' },
  logExtendBtnText: { fontSize: 13, fontWeight: '700', color: '#EA580C' },
});
