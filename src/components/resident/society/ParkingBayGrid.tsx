import React from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { Car } from 'lucide-react-native';
import { ParkingBay } from '@/types/parking.types';

interface Props { bays: ParkingBay[] }

export const ParkingBayGrid: React.FC<Props> = ({ bays }) => (
  <View>
    <FlatList
      data={bays}
      numColumns={4}
      scrollEnabled={false}
      keyExtractor={(item: any) => `${item.bay_number ?? item.bayNumber ?? item.id}`}
      columnWrapperStyle={styles.row}
      renderItem={({ item }) => <BayCell bay={item} />}
    />
    <View style={styles.legend}>
      <LegendItem color="#D1FAE5" border="#10B981" label="Available" />
      <LegendItem color="#FEE2E2" border="#EF4444" label="Occupied" />
      <LegendItem color="#EBF0FF" border="#1A56DB" label="Your Spot" />
    </View>
  </View>
);

const BayCell: React.FC<{ bay: any }> = ({ bay }) => {
  const bayNum = bay.bay_number ?? bay.bayNumber;
  const isResident = bay.is_current_resident ?? bay.isCurrentResident;
  let bg = '#D1FAE5', border = '#10B981', bw = 1.5;
  if (isResident) { bg = '#EBF0FF'; border = '#1A56DB'; bw = 2; }
  else if (bay.status === 'occupied') { bg = '#FEE2E2'; border = '#EF4444'; }

  return (
    <View style={[styles.bay, { backgroundColor: bg, borderColor: border, borderWidth: bw }]}>
      {isResident ? (
        <>
          <Text style={[styles.bayNum, { color: '#1A56DB' }]}>{bayNum}</Text>
          <Text style={styles.youLabel}>You</Text>
        </>
      ) : bay.status === 'occupied' ? (
        <>
          <Car size={20} color="#EF4444" />
          <Text style={[styles.bayNum, { color: '#EF4444', fontSize: 12 }]}>{bayNum}</Text>
        </>
      ) : (
        <Text style={[styles.bayNum, { color: '#10B981' }]}>{bayNum}</Text>
      )}
    </View>
  );
};

const LegendItem: React.FC<{ color: string; border: string; label: string }> = ({ color, border, label }) => (
  <View style={styles.legendItem}>
    <View style={[styles.legendDot, { backgroundColor: color, borderColor: border }]} />
    <Text style={styles.legendText}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  row: { justifyContent: 'space-around', marginBottom: 8 },
  bay: {
    width: 72, height: 72, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center', marginHorizontal: 4,
  },
  bayNum: { fontSize: 16, fontWeight: '700' },
  youLabel: { fontSize: 11, color: '#1A56DB', fontWeight: '600' },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: 16, marginTop: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 14, height: 14, borderRadius: 4, borderWidth: 1.5 },
  legendText: { fontSize: 12, color: '#6B7280' },
});
