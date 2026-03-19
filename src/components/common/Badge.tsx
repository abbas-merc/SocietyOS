import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type BadgeVariant = 'open' | 'inProgress' | 'resolved' | 'closed' | 'urgent' | 'low' | 'medium' | 'high';

interface BadgeProps {
  variant: BadgeVariant;
  label?: string;
}

const BADGE_CONFIG: Record<BadgeVariant, { bg: string; text: string; label: string }> = {
  open: { bg: '#FEF3C7', text: '#D97706', label: 'Open' },
  inProgress: { bg: '#EBF0FF', text: '#1A56DB', label: 'In Progress' },
  resolved: { bg: '#D1FAE5', text: '#10B981', label: 'Resolved' },
  closed: { bg: '#F3F4F6', text: '#6B7280', label: 'Closed' },
  urgent: { bg: '#FEE2E2', text: '#EF4444', label: 'Urgent' },
  low: { bg: '#F3F4F6', text: '#6B7280', label: 'Low' },
  medium: { bg: '#FEF3C7', text: '#D97706', label: 'Medium' },
  high: { bg: '#FEE2E2', text: '#EF4444', label: 'High' },
};

export const Badge: React.FC<BadgeProps> = ({ variant, label }) => {
  const config = BADGE_CONFIG[variant];
  return (
    <View style={[styles.badge, { backgroundColor: config.bg }]}>
      <Text style={[styles.label, { color: config.text }]} accessibilityRole="text">
        {label ?? config.label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    height: 24,
    paddingHorizontal: 10,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  label: { fontSize: 12, fontWeight: '600' },
});
