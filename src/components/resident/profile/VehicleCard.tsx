import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Car } from 'lucide-react-native';
import { Vehicle } from '@/types/resident.types';

interface Props { vehicle: Vehicle; onRemove: () => void }

export const VehicleCard: React.FC<Props> = ({ vehicle, onRemove }) => (
  <View style={styles.card}>
    <Car size={28} color="#1A56DB" />
    <View style={styles.info}>
      <Text style={styles.plate}>{vehicle.registrationPlate}</Text>
      <View style={styles.row}>
        <View style={styles.typeBadge}><Text style={styles.typeText}>{vehicle.type.toUpperCase()}</Text></View>
        <Text style={styles.model}>{vehicle.make} {vehicle.model}</Text>
      </View>
      <View style={styles.colorRow}>
        <View style={[styles.colorDot, { backgroundColor: vehicle.colourHex }]} />
        <Text style={styles.colorText}>{vehicle.colour}</Text>
      </View>
    </View>
    <TouchableOpacity onPress={onRemove} style={styles.removeBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
      <Text style={styles.removeText}>Remove</Text>
    </TouchableOpacity>
  </View>
);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FFFFFF', borderRadius: 14,
    borderWidth: 1, borderColor: '#E5E7EB',
    padding: 14, marginBottom: 10, gap: 12,
  },
  info: { flex: 1 },
  plate: { fontSize: 18, fontWeight: '700', color: '#111827', fontVariant: ['tabular-nums'], letterSpacing: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  typeBadge: { backgroundColor: '#EBF0FF', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  typeText: { fontSize: 10, fontWeight: '700', color: '#1A56DB' },
  model: { fontSize: 13, color: '#6B7280' },
  colorRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  colorDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 1, borderColor: '#E5E7EB' },
  colorText: { fontSize: 12, color: '#6B7280' },
  removeBtn: { padding: 4 },
  removeText: { color: '#EF4444', fontSize: 13, fontWeight: '600' },
});
