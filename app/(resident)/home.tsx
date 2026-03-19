import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import { router, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { MessageSquare, Building2, Wallet, User } from 'lucide-react-native';
import { useAuthStore } from '@/store/authStore';
import { useAnnouncements } from '@/hooks/resident/useCommunity';
import { useNotificationBadgeCount } from '@/hooks/useNotificationBadgeCount';
import { WelcomeBanner } from '@/components/resident/home/WelcomeBanner';
import { CategoryCard } from '@/components/resident/home/CategoryCard';
import { formatShortDate } from '@/utils/formatters';

const CATEGORIES = [
  {
    key: 'community',
    title: 'Community',
    description: 'Announcements, chats, and society updates',
    icon: <MessageSquare size={22} color="#1A56DB" />,
    iconBg: '#EBF0FF',
    route: '/(resident)/community',
  },
  {
    key: 'society',
    title: 'Society',
    description: 'Report issues and manage guest parking',
    icon: <Building2 size={22} color="#10B981" />,
    iconBg: '#D1FAE5',
    route: '/(resident)/society',
  },
  {
    key: 'payments',
    title: 'Payments',
    description: 'View dues and payment history',
    icon: <Wallet size={22} color="#F59E0B" />,
    iconBg: '#FEF3C7',
    route: '/(resident)/payments',
  },
  {
    key: 'profile',
    title: 'Profile',
    description: 'Family, vehicles, and settings',
    icon: <User size={22} color="#6B7280" />,
    iconBg: '#F3F4F6',
    route: '/(resident)/profile',
  },
];

export default function HomeScreen() {
  const navRouter = useRouter();
  const user = useAuthStore((s) => s.user);
  const { data: announcements = [] } = useAnnouncements();
  const badgeCount = useNotificationBadgeCount(user?.id ?? '', 'resident');
  const latestAnnouncements = announcements.slice(0, 2);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Welcome Banner */}
        <WelcomeBanner
          name={user?.name ?? 'Resident'}
          flatNumber={user?.flatNumber ?? ''}
          badgeCount={badgeCount}
          onBellPress={() => navRouter.push('/(resident)/notifications')}
        />

        {/* Category Grid */}
        <Text style={styles.sectionTitle}>What would you like to do?</Text>
        <View style={styles.grid}>
          {CATEGORIES.map((cat) => (
            <CategoryCard
              key={cat.key}
              icon={cat.icon}
              title={cat.title}
              description={cat.description}
              iconBg={cat.iconBg}
              onPress={() => router.replace(cat.route as any)}
            />
          ))}
        </View>

        {/* Latest Announcements */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle2}>Latest Announcements</Text>
          <TouchableOpacity onPress={() => router.replace('/(resident)/community')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Text style={styles.seeAll}>See all</Text>
          </TouchableOpacity>
        </View>

        {latestAnnouncements.map((ann) => (
          <View key={ann.id} style={styles.announcementCard}>
            <View style={styles.announcementTop}>
              <View style={styles.typeBadge}>
                <Text style={styles.typeText}>{(ann.type ?? '').toUpperCase()}</Text>
              </View>
              <Text style={styles.annDate}>{formatShortDate(ann.created_at ?? ann.date)}</Text>
            </View>
            <Text style={styles.annTitle} numberOfLines={2}>{ann.title}</Text>
          </View>
        ))}

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F9FAFB' },
  scroll: { paddingTop: 16 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginTop: 24,
    marginHorizontal: 16,
    marginBottom: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: 12,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginTop: 24,
    marginBottom: 12,
  },
  sectionTitle2: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  seeAll: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1A56DB',
  },
  announcementCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 14,
    marginHorizontal: 16,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  announcementTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  typeBadge: {
    backgroundColor: '#EBF0FF',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  typeText: { fontSize: 10, fontWeight: '700', color: '#1A56DB' },
  annDate: { fontSize: 11, color: '#9CA3AF' },
  annTitle: { fontSize: 15, fontWeight: '600', color: '#111827', lineHeight: 21 },
});
