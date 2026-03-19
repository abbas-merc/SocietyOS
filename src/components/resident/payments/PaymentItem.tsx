import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { PaymentDue } from '@/types/payment.types';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { Badge } from '@/components/common/Badge';

const ICONS: Record<string, string> = {
  maintenance: '🏢', parking: '🚗', donation: '🎉', other: '📋',
};
const STATUS_BADGE: Record<string, 'open' | 'inProgress' | 'resolved' | 'closed'> = {
  overdue: 'urgent' as any,
  unpaid: 'open' as any,
  optional: 'low' as any,
  paid: 'resolved' as any,
};

interface Props { due: PaymentDue; onPay: () => void }

export const PaymentItem: React.FC<Props> = ({ due, onPay }) => (
  <View style={styles.card}>
    <View style={styles.left}>
      <View style={styles.iconWrap}><Text style={styles.icon}>{ICONS[due.type]}</Text></View>
    </View>
    <View style={styles.mid}>
      <Text style={styles.label}>{due.label}</Text>
      {due.description && <Text style={styles.desc}>{due.description}</Text>}
      <View style={styles.row}>
        <Badge variant={STATUS_BADGE[due.status] ?? 'open'} label={due.status} />
        <Text style={styles.dueDate}>Due {formatDate(due.dueDate)}</Text>
      </View>
    </View>
    <View style={styles.right}>
      <Text style={styles.amount}>{formatCurrency(due.amount)}</Text>
      <TouchableOpacity style={styles.payBtn} onPress={onPay} accessibilityLabel={`Pay ${due.label}`}>
        <Text style={styles.payBtnText}>{due.status === 'optional' ? 'Contribute' : 'Pay'}</Text>
      </TouchableOpacity>
    </View>
  </View>
);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row', backgroundColor: '#FFFFFF',
    borderRadius: 14, borderWidth: 1, borderColor: '#E5E7EB',
    padding: 14, marginBottom: 10, alignItems: 'center',
  },
  left: { marginRight: 12 },
  iconWrap: {
    width: 44, height: 44, backgroundColor: '#F3F4F6',
    borderRadius: 12, alignItems: 'center', justifyContent: 'center',
  },
  icon: { fontSize: 20 },
  mid: { flex: 1 },
  label: { fontSize: 15, fontWeight: '600', color: '#111827', marginBottom: 2 },
  desc: { fontSize: 12, color: '#6B7280', marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dueDate: { fontSize: 11, color: '#9CA3AF' },
  right: { alignItems: 'flex-end', gap: 8 },
  amount: { fontSize: 16, fontWeight: '700', color: '#111827' },
  payBtn: {
    borderWidth: 1.5, borderColor: '#1A56DB', borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 5,
  },
  payBtnText: { color: '#1A56DB', fontWeight: '600', fontSize: 13 },
});
