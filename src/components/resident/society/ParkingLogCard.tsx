import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { ParkingLog } from '@/types/parking.types';
import { formatDate, formatCurrency } from '@/utils/formatters';

const STATUS_COLOR: Record<string, string> = {
  active: '#1A56DB',
  completed_paid: '#10B981',
  completed_outstanding: '#F59E0B',
};

interface Props { log: ParkingLog }

export const ParkingLogCard: React.FC<Props> = ({ log }) => {
  const [expanded, setExpanded] = useState(false);
  const accentColor = STATUS_COLOR[log.status];

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => setExpanded(!expanded)}
      activeOpacity={0.85}
    >
      <View style={[styles.accent, { backgroundColor: accentColor }]} />
      <View style={styles.content}>
        {log.status === 'active' ? (
          <View style={styles.activeBadge}><Text style={styles.activeBadgeText}>Currently Parked</Text></View>
        ) : (
          <Text style={styles.dateRange}>{formatDate(log.entryTime)} – {log.exitTime ? formatDate(log.exitTime) : '—'}</Text>
        )}
        <View style={styles.row}>
          <Text style={styles.bayChip}>Bay {log.bayNumber}</Text>
          <Text style={styles.meta}>{log.plate}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.meta}>{log.nights != null ? `${log.nights} nights` : 'Ongoing'}</Text>
          <Text style={styles.amount}>{formatCurrency(log.amount)}</Text>
        </View>
        <Text style={[styles.statusText, { color: accentColor }]}>
          {log.status === 'active' ? 'Active' : log.status === 'completed_paid' ? '✓ Paid' : '⚠ Outstanding'}
        </Text>
        {expanded && (
          <View style={styles.expanded}>
            {log.invoiceNumber && <Text style={styles.invoice}>Invoice: {log.invoiceNumber}</Text>}
            {log.status === 'completed_outstanding' && (
              <TouchableOpacity style={styles.payBtn}>
                <Text style={styles.payBtnText}>Pay Now</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row', backgroundColor: '#FFFFFF',
    borderRadius: 14, borderWidth: 1, borderColor: '#E5E7EB',
    marginBottom: 10, overflow: 'hidden',
  },
  accent: { width: 4 },
  content: { flex: 1, padding: 12 },
  activeBadge: { backgroundColor: '#EBF0FF', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start', marginBottom: 6 },
  activeBadgeText: { color: '#1A56DB', fontSize: 12, fontWeight: '600' },
  dateRange: { fontSize: 13, color: '#6B7280', marginBottom: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  bayChip: { fontSize: 13, fontWeight: '600', color: '#111827' },
  meta: { fontSize: 12, color: '#6B7280' },
  amount: { fontSize: 16, fontWeight: '700', color: '#111827' },
  statusText: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  expanded: { marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#F3F4F6' },
  invoice: { fontSize: 12, color: '#6B7280', marginBottom: 8 },
  payBtn: { backgroundColor: '#1A56DB', borderRadius: 8, paddingVertical: 8, alignItems: 'center' },
  payBtnText: { color: '#FFF', fontWeight: '600', fontSize: 14 },
});
