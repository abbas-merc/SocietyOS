import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { PaymentHistory } from '@/types/payment.types';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { ChevronDown, ChevronUp } from 'lucide-react-native';

interface Props { item: PaymentHistory }

export const PaymentHistoryCard: React.FC<Props> = ({ item }) => {
  const [expanded, setExpanded] = useState(false);
  return (
    <TouchableOpacity style={styles.row} onPress={() => setExpanded(!expanded)}>
      <View style={styles.left}>
        <Text style={styles.label}>{item.label}</Text>
        {expanded && (
          <View style={styles.detail}>
            <Text style={styles.meta}>Paid on {formatDate(item.paidDate)}</Text>
            <Text style={styles.meta}>TXN: {item.transactionId}</Text>
            <TouchableOpacity hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text style={styles.receipt}>↓ Download Receipt</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
      <View style={styles.right}>
        <Text style={styles.amount}>{formatCurrency(item.amount)}</Text>
        <View style={styles.paidBadge}><Text style={styles.paidText}>Paid</Text></View>
        {expanded ? <ChevronUp size={16} color="#9CA3AF" /> : <ChevronDown size={16} color="#9CA3AF" />}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
  },
  left: { flex: 1 },
  label: { fontSize: 14, fontWeight: '600', color: '#111827' },
  detail: { marginTop: 8, gap: 4 },
  meta: { fontSize: 12, color: '#6B7280' },
  receipt: { fontSize: 12, color: '#1A56DB', fontWeight: '600', marginTop: 4 },
  right: { alignItems: 'flex-end', gap: 4 },
  amount: { fontSize: 15, fontWeight: '700', color: '#111827' },
  paidBadge: { backgroundColor: '#D1FAE5', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
  paidText: { fontSize: 11, fontWeight: '600', color: '#10B981' },
});
