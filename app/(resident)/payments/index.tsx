import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { usePaymentsSummary } from '@/hooks/resident/usePayments';
import { TotalDueCard } from '@/components/resident/payments/TotalDueCard';
import { PaymentItem } from '@/components/resident/payments/PaymentItem';
import { PaymentHistoryCard } from '@/components/resident/payments/PaymentHistoryCard';

const HISTORY_FILTERS = ['All', 'Maintenance', 'Parking', 'Other'];

function filterHistory(items: any[], filter: string): any[] {
  switch (filter) {
    case 'Maintenance': return items.filter((i) => i.type === 'maintenance');
    case 'Parking': return items.filter((i) => i.type === 'parking');
    case 'Other': return items.filter((i) => i.type !== 'maintenance' && i.type !== 'parking');
    default: return items;
  }
}

export default function PaymentsScreen() {
  const [historyFilter, setHistoryFilter] = useState('All');
  const { dues, history, totalDue, isLoading } = usePaymentsSummary();

  const filteredHistory = filterHistory(history, historyFilter);

  const handlePay = (label: string) => {
    Alert.alert('Payment', `Initiating payment for: ${label}\n\n(Demo — no actual transaction)`, [
      { text: 'OK' },
    ]);
  };

  const handlePayAll = () => {
    Alert.alert('Pay All', `Paying total due: ₹${totalDue}\n\n(Demo — no actual transaction)`, [
      { text: 'OK' },
    ]);
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.empty}><ActivityIndicator color="#1A56DB" /></View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Payments</Text>
        </View>

        {/* Total Due Card */}
        <TotalDueCard totalDue={totalDue} onPayAll={handlePayAll} />

        {/* What's Due */}
        <Text style={styles.sectionTitle}>What's Due</Text>
        <View style={styles.section}>
          {dues.length === 0 ? (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No outstanding dues</Text>
            </View>
          ) : (
            dues.map((due: any) => (
              <PaymentItem key={due.id} due={due} onPay={() => handlePay(due.label ?? due.type)} />
            ))
          )}
        </View>

        {/* Payment History */}
        <Text style={styles.sectionTitle}>Payment History</Text>

        {/* Filter Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {HISTORY_FILTERS.map((f) => (
            <TouchableOpacity
              key={f}
              style={[styles.filterTab, historyFilter === f && styles.activeFilterTab]}
              onPress={() => setHistoryFilter(f)}
              accessibilityLabel={`Filter ${f}`}
            >
              <Text style={[styles.filterTabText, historyFilter === f && styles.activeFilterTabText]}>
                {f}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.historySection}>
          {filteredHistory.length === 0 ? (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No payment history</Text>
            </View>
          ) : (
            filteredHistory.map((item: any) => (
              <PaymentHistoryCard key={item.id} item={item} />
            ))
          )}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F9FAFB' },
  scroll: { paddingBottom: 40 },
  header: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    paddingHorizontal: 16,
    marginTop: 20,
    marginBottom: 12,
  },
  section: { paddingHorizontal: 16 },
  filterRow: {
    paddingHorizontal: 16,
    gap: 8,
    paddingBottom: 4,
    marginBottom: 4,
  },
  filterTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  activeFilterTab: {
    backgroundColor: '#1A56DB',
    borderColor: '#1A56DB',
  },
  filterTabText: { fontSize: 13, fontWeight: '600', color: '#6B7280' },
  activeFilterTabText: { color: '#FFFFFF' },
  historySection: {
    marginHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 14,
    overflow: 'hidden',
  },
  empty: { alignItems: 'center', paddingVertical: 24 },
  emptyText: { fontSize: 14, color: '#9CA3AF' },
});
