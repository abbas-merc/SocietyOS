import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { FamilyMember } from '@/types/resident.types';
import { Avatar } from '@/components/common/Avatar';
import { formatDate } from '@/utils/formatters';

interface Props { member: FamilyMember; onPress: () => void }

export const FamilyMemberCard: React.FC<Props> = ({ member, onPress }) => (
  <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
    <Avatar initials={member.name.slice(0, 2).toUpperCase()} name={member.name} size="md" />
    <View style={styles.info}>
      <Text style={styles.name}>{member.name}</Text>
      {member.dateOfBirth && <Text style={styles.dob}>DOB: {formatDate(member.dateOfBirth)}</Text>}
    </View>
    <View style={styles.badge}>
      <Text style={styles.relation}>{member.relation}</Text>
    </View>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FFFFFF', borderRadius: 14,
    borderWidth: 1, borderColor: '#E5E7EB',
    padding: 14, marginBottom: 10,
  },
  info: { flex: 1, marginLeft: 12 },
  name: { fontSize: 16, fontWeight: '600', color: '#111827' },
  dob: { fontSize: 12, color: '#6B7280', marginTop: 2 },
  badge: { backgroundColor: '#EBF0FF', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  relation: { fontSize: 12, fontWeight: '600', color: '#1A56DB', textTransform: 'capitalize' },
});
