import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  SafeAreaView, TextInput, Modal, Alert, ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { MessageSquare, Building2, Wallet, User, Bell, Plus, X } from 'lucide-react-native';
import { useAuthStore } from '@/store/authStore';
import { useAnnouncements, useCreateAnnouncement } from '@/hooks/resident/useCommunity';
import { useNotificationBadgeCount } from '@/hooks/useNotificationBadgeCount';
import { CategoryCard } from '@/components/resident/home/CategoryCard';
import { formatShortDate } from '@/utils/formatters';
import { getGreeting } from '@/utils/formatters';

const CATEGORIES = [
  { key: 'community', title: 'Community', description: 'Announcements, chats, and society updates', icon: <MessageSquare size={22} color="#1A56DB" />, iconBg: '#EBF0FF', route: '/(admin)/community' },
  { key: 'society', title: 'Society', description: 'Manage all issues and parking logs', icon: <Building2 size={22} color="#10B981" />, iconBg: '#D1FAE5', route: '/(admin)/society' },
  { key: 'payments', title: 'Payments', description: 'View dues and payment history', icon: <Wallet size={22} color="#F59E0B" />, iconBg: '#FEF3C7', route: '/(admin)/payments' },
  { key: 'profile', title: 'Profile', description: 'Family, vehicles, and settings', icon: <User size={22} color="#6B7280" />, iconBg: '#F3F4F6', route: '/(admin)/profile' },
];

const ANNOUNCEMENT_TYPES = [
  { key: 'general', label: 'General', bg: '#EBF0FF', color: '#1A56DB' },
  { key: 'agm', label: 'AGM', bg: '#EDE9FE', color: '#7C3AED' },
  { key: 'maintenance', label: 'Maintenance', bg: '#FEF3C7', color: '#F59E0B' },
  { key: 'festival', label: 'Festival', bg: '#D1FAE5', color: '#10B981' },
  { key: 'emergency', label: 'Emergency', bg: '#FEE2E2', color: '#EF4444' },
];

export default function AdminHomeScreen() {
  const user = useAuthStore((s) => s.user);
  const { data: announcements = [] } = useAnnouncements();
  const createAnnouncementMutation = useCreateAnnouncement();
  const latestAnnouncements = announcements.slice(0, 2);
  const badgeCount = useNotificationBadgeCount(user?.id ?? '', 'admin');

  const [showCreate, setShowCreate] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annType, setAnnType] = useState('general');
  const [annBody, setAnnBody] = useState('');

  const handlePostAnnouncement = async () => {
    if (!annTitle.trim()) { Alert.alert('Title required'); return; }
    if (!annBody.trim()) { Alert.alert('Body required'); return; }
    try {
      await createAnnouncementMutation.mutateAsync({
        type: annType,
        title: annTitle.trim(),
        body: annBody.trim(),
      });
      setShowCreate(false);
      setAnnTitle(''); setAnnType('general'); setAnnBody('');
      Alert.alert('Posted', 'Announcement has been posted.');
    } catch {
      Alert.alert('Error', 'Could not post announcement.');
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Welcome Banner — dark admin variant */}
        <View style={styles.banner}>
          <View style={styles.bannerRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.greeting}>{getGreeting()}, {(user?.name ?? 'Admin').split(' ')[0]} 👋</Text>
              <Text style={styles.flat}>Flat {user?.flatNumber ?? ''}</Text>
              <View style={styles.adminBadge}>
                <Text style={styles.adminBadgeText}>Admin</Text>
              </View>
            </View>
            <TouchableOpacity onPress={() => router.push('/(admin)/notifications')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} accessibilityLabel="Notifications">
              <View>
                <Bell size={24} color="#FFFFFF" />
                {badgeCount > 0 && (
                  <View style={styles.notifBadge}>
                    <Text style={styles.notifBadgeText}>{badgeCount > 99 ? '99+' : badgeCount}</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Category Grid */}
        <Text style={styles.sectionTitle}>What would you like to do?</Text>
        <View style={styles.grid}>
          {CATEGORIES.map((cat) => (
            <CategoryCard key={cat.key} icon={cat.icon} title={cat.title} description={cat.description} iconBg={cat.iconBg} onPress={() => router.replace(cat.route as any)} />
          ))}
        </View>

        {/* Latest Announcements */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle2}>Latest Announcements</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <TouchableOpacity onPress={() => router.replace('/(admin)/community')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text style={styles.seeAll}>See all</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setShowCreate(true)} style={styles.plusBtn} accessibilityLabel="Create announcement">
              <Plus size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>

        {latestAnnouncements.map((ann: any) => (
          <View key={ann.id} style={styles.announcementCard}>
            <View style={styles.announcementTop}>
              <View style={styles.typeBadge}><Text style={styles.typeText}>{(ann.type ?? '').toUpperCase()}</Text></View>
              <Text style={styles.annDate}>{formatShortDate(ann.created_at ?? ann.date)}</Text>
            </View>
            <Text style={styles.annTitle} numberOfLines={2}>{ann.title}</Text>
          </View>
        ))}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Create Announcement Modal */}
      <Modal visible={showCreate} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>New Announcement</Text>
            <TouchableOpacity onPress={() => setShowCreate(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <X size={22} color="#6B7280" />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ padding: 24 }} showsVerticalScrollIndicator={false}>
            <Text style={styles.formLabel}>Title *</Text>
            <TextInput style={styles.formInput} value={annTitle} onChangeText={setAnnTitle} placeholder="Announcement title" placeholderTextColor="#9CA3AF" maxLength={120} />

            <Text style={styles.formLabel}>Type</Text>
            <View style={styles.chipRow}>
              {ANNOUNCEMENT_TYPES.map((t) => (
                <TouchableOpacity key={t.key} onPress={() => setAnnType(t.key)} style={[styles.typeChip, { backgroundColor: annType === t.key ? t.bg : '#FFFFFF', borderColor: annType === t.key ? t.color : '#E5E7EB' }]}>
                  <Text style={[styles.typeChipLabel, { color: annType === t.key ? t.color : '#6B7280' }]}>{t.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.formLabel}>Body *</Text>
            <TextInput style={[styles.formInput, { minHeight: 120, textAlignVertical: 'top' }]} value={annBody} onChangeText={setAnnBody} placeholder="Write the full announcement..." placeholderTextColor="#9CA3AF" multiline numberOfLines={6} maxLength={2000} />

            <TouchableOpacity onPress={handlePostAnnouncement} disabled={createAnnouncementMutation.isPending} style={[styles.postBtn, createAnnouncementMutation.isPending && { opacity: 0.6 }]}>
              {createAnnouncementMutation.isPending ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.postBtnText}>Post Announcement</Text>}
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F9FAFB' },
  scroll: { paddingTop: 16 },
  banner: { backgroundColor: '#111827', borderRadius: 20, marginHorizontal: 16, padding: 20 },
  bannerRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  greeting: { color: '#FFFFFF', fontSize: 18, fontWeight: '600', marginBottom: 4 },
  flat: { color: '#FFFFFF', fontSize: 13, opacity: 0.7 },
  adminBadge: { backgroundColor: '#374151', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start', marginTop: 8 },
  adminBadgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  notifBadge: { position: 'absolute', top: -6, right: -8, backgroundColor: '#EF4444', borderRadius: 8, minWidth: 16, height: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3, borderWidth: 1.5, borderColor: '#111827' },
  notifBadgeText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800', lineHeight: 11 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#111827', marginTop: 24, marginHorizontal: 16, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, gap: 12 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: 16, marginTop: 24, marginBottom: 12 },
  sectionTitle2: { fontSize: 16, fontWeight: '600', color: '#111827' },
  seeAll: { fontSize: 13, fontWeight: '600', color: '#111827' },
  plusBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#1A56DB', alignItems: 'center', justifyContent: 'center' },
  announcementCard: { backgroundColor: '#FFFFFF', borderRadius: 14, borderWidth: 1, borderColor: '#E5E7EB', padding: 14, marginHorizontal: 16, marginBottom: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 3, elevation: 1 },
  announcementTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  typeBadge: { backgroundColor: '#EBF0FF', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  typeText: { fontSize: 10, fontWeight: '700', color: '#1A56DB' },
  annDate: { fontSize: 11, color: '#9CA3AF' },
  annTitle: { fontSize: 15, fontWeight: '600', color: '#111827', lineHeight: 21 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#111827' },
  formLabel: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 8 },
  formInput: { backgroundColor: '#F9FAFB', borderRadius: 10, borderWidth: 1, borderColor: '#E5E7EB', paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: '#111827', marginBottom: 16 },
  chipRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 16 },
  typeChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  typeChipLabel: { fontSize: 12, fontWeight: '600' },
  postBtn: { backgroundColor: '#1A56DB', borderRadius: 12, height: 52, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  postBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
});
