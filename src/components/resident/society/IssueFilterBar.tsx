import React from 'react';
import { ScrollView, TouchableOpacity, Text, StyleSheet } from 'react-native';

const FILTERS = ['All', 'Open', 'In Progress', 'Resolved', 'Closed'];

interface Props { active: string; onSelect: (f: string) => void }

export const IssueFilterBar: React.FC<Props> = ({ active, onSelect }) => (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    contentContainerStyle={styles.container}
  >
    {FILTERS.map((f) => (
      <TouchableOpacity
        key={f}
        style={[styles.chip, active === f && styles.activeChip]}
        onPress={() => onSelect(f)}
        accessibilityLabel={`Filter by ${f}`}
      >
        <Text style={[styles.label, active === f && styles.activeLabel]}>{f}</Text>
      </TouchableOpacity>
    ))}
  </ScrollView>
);

const styles = StyleSheet.create({
  container: { paddingHorizontal: 16, paddingVertical: 12, gap: 8, flexDirection: 'row' },
  chip: {
    height: 32, paddingHorizontal: 14, borderRadius: 9999,
    borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#FFFFFF',
    alignItems: 'center', justifyContent: 'center',
  },
  activeChip: { backgroundColor: '#1A56DB', borderColor: '#1A56DB' },
  label: { fontSize: 12, fontWeight: '600', color: '#6B7280' },
  activeLabel: { color: '#FFFFFF' },
});
