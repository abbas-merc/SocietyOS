import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withRepeat, withTiming } from 'react-native-reanimated';
import { Issue, IssueStatus, IssueUrgency } from '@/types/issue.types';
import { Badge } from '@/components/common/Badge';
import { formatDate } from '@/utils/formatters';

const ROLE_LABEL: Record<string, string> = {
  committee: 'Society Manager',
  support: 'Security',
  admin: 'Admin',
};

function daysOpen(dateStr: string): number {
  try {
    return Math.floor((Date.now() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24));
  } catch {
    return 0;
  }
}

const STATUS_PROGRESS: Record<IssueStatus, number> = {
  open: 0, in_progress: 0.5, resolved: 1, closed: 1,
};
const STATUS_COLOR: Record<IssueStatus, string> = {
  open: '#F59E0B', in_progress: '#1A56DB', resolved: '#10B981', closed: '#9CA3AF',
};
const URGENCY_BADGE: Record<IssueUrgency, 'low' | 'medium' | 'high' | 'urgent'> = {
  low: 'low', medium: 'medium', high: 'high', urgent: 'urgent',
};
const STATUS_BADGE: Record<IssueStatus, 'open' | 'inProgress' | 'resolved' | 'closed'> = {
  open: 'open', in_progress: 'inProgress', resolved: 'resolved', closed: 'closed',
};

interface Props { issue: Issue; onPress: () => void }

export const IssueCard: React.FC<Props> = ({ issue, onPress }) => {
  const opacity = useSharedValue(1);
  useEffect(() => {
    if (issue.urgency === 'urgent') {
      opacity.value = withRepeat(withTiming(0.6, { duration: 700 }), -1, true);
    }
  }, [issue.urgency, opacity]);
  const urgentStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  const progress = STATUS_PROGRESS[issue.status];
  const barColor = STATUS_COLOR[issue.status];

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.row1}>
        <Text style={styles.category}>{issue.category}</Text>
        {issue.urgency === 'urgent' ? (
          <Animated.View style={urgentStyle}>
            <Badge variant={URGENCY_BADGE[issue.urgency]} />
          </Animated.View>
        ) : (
          <Badge variant={URGENCY_BADGE[issue.urgency]} />
        )}
      </View>
      <Text style={styles.title} numberOfLines={2}>{issue.title}</Text>
      <View style={styles.row3}>
        <Badge variant={STATUS_BADGE[issue.status]} />
        <Text style={styles.date}>{formatDate((issue as any).created_at ?? issue.dateCreated)}</Text>
      </View>
      <View style={styles.metaRow}>
        <Text style={styles.metaText}>{daysOpen((issue as any).created_at ?? issue.dateCreated)} days open</Text>
        {((issue as any).updated_at ?? issue.updatedAt) ? (
          <Text style={styles.metaText}>Updated {formatDate((issue as any).updated_at ?? issue.updatedAt!)}</Text>
        ) : null}
      </View>
      {((issue as any).assigned_to ?? issue.assignedTo) ? (
        <Text style={styles.assignedText}>
          Assigned to: {ROLE_LABEL[(issue as any).assigned_to ?? issue.assignedTo ?? ''] ?? ((issue as any).assigned_to ?? issue.assignedTo)}
        </Text>
      ) : null}
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${progress * 100}%` as any, backgroundColor: barColor }]} />
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 16,
    marginBottom: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  row1: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  category: { fontSize: 13, color: '#6B7280', textTransform: 'capitalize' },
  title: { fontSize: 16, fontWeight: '600', color: '#111827', marginBottom: 10 },
  row3: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  date: { fontSize: 12, color: '#9CA3AF' },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  metaText: { fontSize: 11, color: '#9CA3AF' },
  assignedText: { fontSize: 12, color: '#6B7280', marginTop: 6 },
  progressBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    height: 3, backgroundColor: '#E5E7EB',
  },
  progressFill: { height: 3 },
});
