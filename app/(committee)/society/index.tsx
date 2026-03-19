import React, { useState, useMemo, useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput,
  ScrollView, SafeAreaView, Alert, ActivityIndicator, Modal, RefreshControl,
  Platform, Dimensions,
} from 'react-native';

const SCREEN_HEIGHT = Dimensions.get('window').height;
import { StatusBar } from 'expo-status-bar';
import { SlidersHorizontal, FileDown, X, Send, RefreshCw } from 'lucide-react-native';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/services/supabase';
import { getAllIssues } from '@/services/resident/issuesService';
import { useAllIssues, useUpdateIssue, usePostIssueUpdate } from '@/hooks/resident/useIssues';
import { IssueCard } from '@/components/resident/society/IssueCard';
import { BottomSheet } from '@/components/common/BottomSheet';
import { IssueCategory, IssueUrgency } from '@/types/issue.types';
import { formatDate } from '@/utils/formatters';
import { useQuery } from '@tanstack/react-query';
import { getAllParkingLogs } from '@/services/resident/parkingService';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import DateTimePicker from '@react-native-community/datetimepicker';

const ACCENT = '#059669';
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

const generateAndShareCSV = async (logs: any[]) => {
  const headers = ['Flat', 'Resident', 'Vehicle Reg', 'Bay', 'Entry Time', 'Exit Time', 'Amount', 'Status'];
  const rows = logs.map((log) => [
    log.profile?.flat_number ?? '', log.profile?.full_name ?? '', log.vehicle_reg ?? '',
    log.bay?.bay_number ?? '',
    log.entry_time ? new Date(log.entry_time).toLocaleString() : '',
    log.exit_time ? new Date(log.exit_time).toLocaleString() : '',
    log.total_amount ?? '', log.status ?? '',
  ]);
  const csvContent = [headers, ...rows].map((row) => row.map((cell) => `"${cell}"`).join(',')).join('\n');
  const filePath = `${FileSystem.cacheDirectory}parking_report_${Date.now()}.csv`;
  await FileSystem.writeAsStringAsync(filePath, csvContent, { encoding: FileSystem.EncodingType.UTF8 });
  await Sharing.shareAsync(filePath, { mimeType: 'text/csv', dialogTitle: 'Save Parking Report', UTI: 'public.comma-separated-values-text' });
};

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

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={[styles.detailValue, { textTransform: 'capitalize' }]}>{value}</Text>
    </View>
  );
}

function IssuesPanel() {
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
  const updateIssueMutation = useUpdateIssue();
  const postUpdateMutation = usePostIssueUpdate();
  const [selectedIssue, setSelectedIssue] = useState<any>(null);
  const [updateText, setUpdateText] = useState('');

  const issues = useMemo(() => {
    let filtered = [...allIssues];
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

  const handleResolve = () => {
    Alert.alert('Resolve Issue', 'Are you sure you want to mark this issue as resolved?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Resolve',
        style: 'default',
        onPress: async () => {
          try {
            await updateIssueMutation.mutateAsync({ id: selectedIssue.id, updates: { status: 'resolved' } as any });
            setSelectedIssue(null);
          } catch { Alert.alert('Error', 'Could not resolve issue. Please try again.'); }
        },
      },
    ]);
  };

  const handleMarkInProgress = async () => {
    try {
      await updateIssueMutation.mutateAsync({ id: selectedIssue.id, updates: { status: 'in_progress' } as any });
      setSelectedIssue((prev: any) => prev ? { ...prev, status: 'in_progress' } : null);
      refetch();
    } catch { Alert.alert('Error', 'Could not update issue status. Please try again.'); }
  };

  const handlePostUpdate = () => {
    if (!updateText.trim()) return;
    postUpdateMutation.mutate(
      { issueId: selectedIssue.id, message: updateText.trim() },
      {
        onSuccess: () => { setUpdateText(''); Alert.alert('Update Added', 'Your update has been posted.'); },
        onError: () => { Alert.alert('Error', 'Could not post update.'); },
      }
    );
  };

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
        <View style={styles.empty}>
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
      <BottomSheet visible={!!selectedIssue} onClose={() => { setSelectedIssue(null); setUpdateText(''); }} title={selectedIssue?.title} snapHeight={600}>
        {selectedIssue && (
          <View>
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 4 }}>
              <TouchableOpacity onPress={async () => { const fresh = await getAllIssues(); const updated = fresh.find((i: any) => i.id === selectedIssue.id); if (updated) setSelectedIssue(updated); }} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} style={{ padding: 6 }}>
                <RefreshCw size={16} color="#9CA3AF" />
              </TouchableOpacity>
            </View>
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
                    <Text style={styles.updateAuthor}>{u.author?.full_name ?? u.authorName}</Text>
                    <Text style={styles.updateMsg}>{u.message}</Text>
                    <Text style={styles.updateTime}>{formatDate(u.created_at ?? u.timestamp)}</Text>
                  </View>
                ))}
              </>
            )}

            <View style={styles.commentInputRow}>
              <TextInput style={styles.commentInput} placeholder="Type your update..." placeholderTextColor="#9CA3AF" value={updateText} onChangeText={setUpdateText} maxLength={300} />
              <TouchableOpacity style={[styles.sendBtn, { backgroundColor: updateText.trim() ? ACCENT : '#E5E7EB' }]} onPress={handlePostUpdate} disabled={!updateText.trim() || postUpdateMutation.isPending}>
                {postUpdateMutation.isPending ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Send size={18} color={updateText.trim() ? '#FFFFFF' : '#9CA3AF'} />}
              </TouchableOpacity>
            </View>

            {selectedIssue.status === 'open' && (
              <TouchableOpacity onPress={handleMarkInProgress} style={[styles.resolveBtn, { backgroundColor: '#F59E0B', marginTop: 12 }]} disabled={updateIssueMutation.isPending}>
                <Text style={styles.resolveBtnText}>{updateIssueMutation.isPending ? 'Updating...' : 'Mark as In Progress'}</Text>
              </TouchableOpacity>
            )}
            {selectedIssue.status !== 'resolved' && (
              <TouchableOpacity onPress={handleResolve} style={[styles.resolveBtn, { backgroundColor: ACCENT, marginTop: 8 }]} disabled={updateIssueMutation.isPending}>
                <Text style={styles.resolveBtnText}>{updateIssueMutation.isPending ? 'Resolving...' : 'Resolve'}</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </BottomSheet>
    </View>
  );
}

function ParkingPanel() {
  const { data: parkingLogs = [], isLoading, refetch, isRefetching } = useQuery({ queryKey: ['allParkingLogs'], queryFn: getAllParkingLogs });
  const queryClient = useQueryClient();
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

  // Realtime subscription for parking logs
  useEffect(() => {
    const channel = supabase
      .channel('committee-parking-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'parking_logs' },
        () => queryClient.invalidateQueries({ queryKey: ['allParkingLogs'] })
      )
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'parking_logs' },
        () => queryClient.invalidateQueries({ queryKey: ['allParkingLogs'] })
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const filteredLogs = useMemo(() => {
    let logs = filterParkingByTime(parkingLogs, timeFilter);
    if (flatSearch.trim()) {
      const search = flatSearch.trim().toLowerCase();
      logs = logs.filter((log: any) => (log.profile?.flat_number ?? '').toLowerCase().includes(search) || (log.profile?.full_name ?? '').toLowerCase().includes(search));
    }
    return logs;
  }, [parkingLogs, timeFilter, flatSearch]);

  const handleExport = async () => {
    setExporting(true);
    try { await generateAndShareCSV(filteredLogs); }
    catch { Alert.alert('Export Error', 'Could not generate the report. Please try again.'); }
    finally { setExporting(false); setShowExportModal(false); }
  };

  const getDisplayStatus = (log: any) => isExpired(log) ? 'expired' : log.status;
  const statusLabel = (s: string) => ({ active: 'Active', completed_paid: 'Paid', completed_outstanding: 'Outstanding', expired: 'Expired' }[s] ?? s);
  const statusColor = (s: string) => ({ active: '#1A56DB', completed_paid: '#10B981', completed_outstanding: '#F59E0B', expired: '#9CA3AF' }[s] ?? '#9CA3AF');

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
      queryClient.invalidateQueries({ queryKey: ['allParkingLogs'] });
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
          queryClient.invalidateQueries({ queryKey: ['allParkingLogs'] });
          setSelectedLog(null);
        } catch { Alert.alert('Error', 'Could not delete this log. Please try again.'); }
      }},
    ]);
  };

  return (
    <View style={styles.panel}>
      <View style={styles.parkingHeader}>
        <Text style={styles.logsTitle}>All Parking Logs</Text>
        <TouchableOpacity style={styles.exportButton} onPress={() => setShowExportModal(true)}>
          <FileDown size={20} color="#111827" />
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
                    <Text style={styles.parkingMeta}>Bay {item.bay?.bay_number ?? '—'}</Text>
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

      {/* Parking Log Detail Sheet */}
      <BottomSheet visible={!!selectedLog && !showEditLog} onClose={() => setSelectedLog(null)} title="Parking Log" snapHeight={500}>
        {selectedLog && (() => {
          const ds = getDisplayStatus(selectedLog);
          return (
            <View>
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
              {selectedLog.expires_at && <DetailRow label="Expires At" value={new Date(selectedLog.expires_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })} />}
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
        <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Edit Parking Log</Text>
            <TouchableOpacity onPress={() => setShowEditLog(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <X size={22} color="#6B7280" />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
            <Text style={styles.formLabel}>Vehicle Registration</Text>
            <View style={[styles.formInput, { backgroundColor: '#F3F4F6', justifyContent: 'center' }]}>
              <Text style={{ color: '#6B7280', fontSize: 15 }}>{selectedLog?.vehicle_reg ?? '—'}</Text>
            </View>
            <Text style={styles.formLabel}>Entry Time</Text>
            <View style={[styles.formInput, { backgroundColor: '#F3F4F6', justifyContent: 'center' }]}>
              <Text style={{ color: '#6B7280', fontSize: 14 }}>{selectedLog?.entry_time ? new Date(selectedLog.entry_time).toLocaleString() : '—'}</Text>
            </View>
            <Text style={styles.formLabel}>Driver Name</Text>
            <TextInput style={styles.formInput} value={editDriverName} onChangeText={setEditDriverName} placeholder="Driver name" placeholderTextColor="#9CA3AF" />
            <Text style={styles.formLabel}>Associated Flat</Text>
            <TextInput style={styles.formInput} value={editAssociatedFlat} onChangeText={setEditAssociatedFlat} placeholder="e.g. A-402" placeholderTextColor="#9CA3AF" />
            <Text style={styles.formLabel}>Parking Type</Text>
            <View style={[styles.chipRow, { marginBottom: 16 }]}>
              {PARKING_TYPES.map((t) => (
                <TouchableOpacity key={t} onPress={() => setEditParkingType(t)} style={[styles.chip, editParkingType === t && { backgroundColor: ACCENT, borderColor: ACCENT }]}>
                  <Text style={[styles.chipText, editParkingType === t && { color: '#FFFFFF' }]}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.formLabel}>Vehicle Type</Text>
            <View style={[styles.chipRow, { marginBottom: 16 }]}>
              {VEHICLE_TYPES.map((t) => (
                <TouchableOpacity key={t} onPress={() => setEditVehicleType(t)} style={[styles.chip, editVehicleType === t && { backgroundColor: ACCENT, borderColor: ACCENT }]}>
                  <Text style={[styles.chipText, editVehicleType === t && { color: '#FFFFFF' }]}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity style={[styles.submitBtn, { backgroundColor: ACCENT }, isEditSubmitting && { opacity: 0.6 }]} onPress={handleSaveEdit} disabled={isEditSubmitting}>
              {isEditSubmitting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.submitBtnText}>Save Changes</Text>}
            </TouchableOpacity>
            <TouchableOpacity style={styles.ghostBtn} onPress={() => setShowEditLog(false)}>
              <Text style={styles.ghostBtnText}>Cancel</Text>
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <Modal visible={showExportModal} transparent animationType="fade" onRequestClose={() => setShowExportModal(false)}>
        <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setShowExportModal(false)}>
          <View style={styles.modalCard} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Export Parking Report</Text>
              <TouchableOpacity onPress={() => setShowExportModal(false)}><X size={22} color="#6B7280" /></TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              <Text style={styles.modalLabel}>Filter Summary</Text>
              <Text style={styles.modalValue}>Time: {timeFilter}</Text>
              {flatSearch.trim() ? <Text style={styles.modalValue}>Flat: {flatSearch.trim()}</Text> : null}
              <Text style={styles.modalValue}>{filteredLogs.length} record{filteredLogs.length !== 1 ? 's' : ''} to export</Text>
            </View>
            <TouchableOpacity style={[styles.exportConfirmBtn, { backgroundColor: ACCENT }, exporting && { opacity: 0.6 }]} onPress={handleExport} disabled={exporting}>
              {exporting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.exportConfirmText}>Export CSV</Text>}
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

export default function CommitteeSocietyScreen() {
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
  emptyText: { fontSize: 16, fontWeight: '600', color: '#374151', marginBottom: 4 },
  emptySubtext: { fontSize: 13, color: '#9CA3AF' },
  reporterInfo: { fontSize: 11, color: '#9CA3AF', marginHorizontal: 16, marginTop: -8, marginBottom: 8 },
  formLabel: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 8 },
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
  commentInputRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 },
  commentInput: { flex: 1, backgroundColor: '#F9FAFB', borderRadius: 10, borderWidth: 1, borderColor: '#E5E7EB', paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: '#111827' },
  sendBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
  addUpdateBtn: { flex: 1, height: 44, borderRadius: 10, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  addUpdateBtnText: { fontSize: 14, fontWeight: '700' },
  resolveBtn: { flex: 1, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  resolveBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  parkingHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
  logsTitle: { fontSize: 16, fontWeight: '700', color: '#111827' },
  exportButton: { width: 40, height: 40, borderRadius: 10, backgroundColor: '#F9FAFB', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#E5E7EB' },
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
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalCard: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 24, width: '100%', maxWidth: 400 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
  modalBody: { gap: 6, marginBottom: 24 },
  modalLabel: { fontSize: 13, fontWeight: '600', color: '#6B7280', marginBottom: 4 },
  modalValue: { fontSize: 14, color: '#111827' },
  exportConfirmBtn: { borderRadius: 12, height: 50, alignItems: 'center', justifyContent: 'center' },
  exportConfirmText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  logActionRow: { flexDirection: 'row', gap: 10, marginTop: 20 },
  logEditBtn: { flex: 1, height: 44, borderRadius: 10, borderWidth: 1.5, borderColor: '#059669', alignItems: 'center', justifyContent: 'center' },
  logEditBtnText: { fontSize: 14, fontWeight: '700', color: '#059669' },
  logDeleteBtn: { flex: 1, height: 44, borderRadius: 10, backgroundColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center' },
  logDeleteBtnText: { fontSize: 14, fontWeight: '700', color: '#EF4444' },
});
