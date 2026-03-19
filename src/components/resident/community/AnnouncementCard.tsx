import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Announcement, AnnouncementType } from '@/types/community.types';
import { formatShortDate } from '@/utils/formatters';

const TYPE_CONFIG: Record<AnnouncementType, { bg: string; accent: string; label: string }> = {
  general: { bg: '#EBF0FF', accent: '#1A56DB', label: 'General' },
  agm: { bg: '#EDE9FE', accent: '#7C3AED', label: 'AGM' },
  maintenance: { bg: '#FEF3C7', accent: '#F59E0B', label: 'Maintenance' },
  festival: { bg: '#D1FAE5', accent: '#10B981', label: 'Festival' },
  emergency: { bg: '#FEE2E2', accent: '#EF4444', label: 'Emergency' },
};

interface Props {
  announcement: Announcement;
  onPress: () => void;
}

export const AnnouncementCard: React.FC<Props> = ({ announcement, onPress }) => {
  const config = TYPE_CONFIG[announcement.type];
  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: config.bg }]}
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityLabel={announcement.title}
    >
      <View style={[styles.accent, { backgroundColor: config.accent }]} />
      <View style={styles.content}>
        <View style={[styles.chip, { backgroundColor: config.accent }]}>
          <Text style={styles.chipText}>{config.label}</Text>
        </View>
        <Text style={styles.title} numberOfLines={2}>{announcement.title}</Text>
        <Text style={styles.date}>{formatShortDate(announcement.date)}</Text>
      </View>
      {!announcement.isRead && <View style={styles.unread} />}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    width: 180,
    height: 120,
    borderRadius: 16,
    marginRight: 12,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  accent: { width: 4, borderRadius: 2 },
  content: { flex: 1, padding: 12, justifyContent: 'space-between' },
  chip: {
    paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99,
    alignSelf: 'flex-start', marginBottom: 6,
  },
  chipText: { color: '#FFF', fontSize: 10, fontWeight: '700' },
  title: { fontSize: 14, fontWeight: '600', color: '#111827', flex: 1 },
  date: { fontSize: 11, color: '#6B7280' },
  unread: {
    position: 'absolute', top: 8, right: 8,
    width: 8, height: 8, borderRadius: 4, backgroundColor: '#EF4444',
  },
});
