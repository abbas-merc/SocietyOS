import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { formatCurrency } from '@/utils/formatters';

interface Props { totalDue: number; onPayAll: () => void }

export const TotalDueCard: React.FC<Props> = ({ totalDue, onPayAll }) => {
  const paid = totalDue === 0;
  return (
    <View style={[styles.card, { backgroundColor: paid ? '#10B981' : '#EF4444' }]}>
      <View style={styles.left}>
        <Text style={styles.label}>Total Amount Due</Text>
        <Text style={styles.amount}>{formatCurrency(totalDue)}</Text>
        <Text style={styles.updated}>Last updated: Today</Text>
      </View>
      {paid ? (
        <Text style={styles.clear}>You're all clear ✓</Text>
      ) : (
        <TouchableOpacity style={styles.payBtn} onPress={onPayAll} accessibilityLabel="Pay all now">
          <Text style={styles.payBtnText}>Pay All Now</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16, padding: 20, marginHorizontal: 16, marginBottom: 4,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  left: { flex: 1 },
  label: { color: 'rgba(255,255,255,0.85)', fontSize: 13, marginBottom: 4 },
  amount: { color: '#FFF', fontSize: 34, fontWeight: '700', marginBottom: 4 },
  updated: { color: 'rgba(255,255,255,0.7)', fontSize: 12 },
  payBtn: {
    backgroundColor: '#FFF', borderRadius: 10, height: 40,
    paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center',
  },
  payBtnText: { color: '#EF4444', fontWeight: '600', fontSize: 14 },
  clear: { color: '#FFF', fontWeight: '600', fontSize: 15 },
});
