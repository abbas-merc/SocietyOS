import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Bell } from 'lucide-react-native';
import { getGreeting } from '@/utils/formatters';

interface WelcomeBannerProps {
  name: string;
  flatNumber: string;
  badgeCount?: number;
  onBellPress?: () => void;
}

export const WelcomeBanner: React.FC<WelcomeBannerProps> = ({
  name, flatNumber, badgeCount = 0, onBellPress,
}) => (
  <View style={styles.banner}>
    <View style={styles.row}>
      <View style={styles.textCol}>
        <Text style={styles.greeting}>{getGreeting()}, {name.split(' ')[0]} 👋</Text>
        <Text style={styles.flat}>Flat {flatNumber}</Text>
      </View>
      <TouchableOpacity onPress={onBellPress} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} accessibilityLabel="Notifications">
        <View>
          <Bell size={24} color="#FFFFFF" />
          {badgeCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{badgeCount > 99 ? '99+' : badgeCount}</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    </View>
  </View>
);

const styles = StyleSheet.create({
  banner: {
    backgroundColor: '#1A56DB',
    borderRadius: 20,
    marginHorizontal: 16,
    padding: 20,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  textCol: { flex: 1 },
  greeting: { color: '#FFFFFF', fontSize: 18, fontWeight: '600', marginBottom: 4 },
  flat: { color: '#FFFFFF', fontSize: 13, opacity: 0.8 },
  badge: {
    position: 'absolute',
    top: -6,
    right: -8,
    backgroundColor: '#EF4444',
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: '#1A56DB',
  },
  badgeText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800', lineHeight: 11 },
});
