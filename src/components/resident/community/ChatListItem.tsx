import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Avatar } from '@/components/common/Avatar';
import { ChatThread } from '@/types/community.types';
import { formatTimeAgo } from '@/utils/formatters';

interface Props { thread: ChatThread; onPress: () => void }

export const ChatListItem: React.FC<Props> = ({ thread, onPress }) => (
  <TouchableOpacity
    style={[styles.row, thread.unreadCount > 0 && styles.unreadBg]}
    onPress={onPress}
    activeOpacity={0.7}
  >
    <Avatar initials={thread.avatarInitials} name={thread.recipientName} size="md" />
    <View style={styles.middle}>
      <Text style={styles.name}>{thread.recipientName}</Text>
      <Text style={styles.flat}>{thread.recipientFlat}</Text>
      <Text style={styles.preview} numberOfLines={1}>{thread.lastMessage}</Text>
    </View>
    <View style={styles.right}>
      <Text style={styles.time}>{formatTimeAgo(thread.lastTimestamp)}</Text>
      {thread.unreadCount > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{thread.unreadCount}</Text>
        </View>
      )}
    </View>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  row: {
    height: 72, flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, backgroundColor: '#FFFFFF',
  },
  unreadBg: { backgroundColor: '#F9FAFB' },
  middle: { flex: 1, marginLeft: 12 },
  name: { fontSize: 16, fontWeight: '600', color: '#111827' },
  flat: { fontSize: 12, color: '#6B7280' },
  preview: { fontSize: 14, color: '#6B7280', marginTop: 2 },
  right: { alignItems: 'flex-end' },
  time: { fontSize: 12, color: '#9CA3AF' },
  badge: {
    marginTop: 4, backgroundColor: '#EF4444', borderRadius: 99,
    minWidth: 18, height: 18, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5,
  },
  badgeText: { color: '#FFF', fontSize: 10, fontWeight: '700' },
});
