import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import { router } from 'expo-router';

interface ScreenHeaderProps {
  title: string;
  showBack?: boolean;
  rightElement?: React.ReactNode;
}

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({ title, showBack = false, rightElement }) => (
  <View style={styles.header}>
    {showBack ? (
      <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} accessibilityLabel="Go back">
        <ChevronLeft size={24} color="#111827" />
      </TouchableOpacity>
    ) : (
      <View style={styles.placeholder} />
    )}
    <Text style={styles.title}>{title}</Text>
    <View style={styles.right}>{rightElement ?? <View style={styles.placeholder} />}</View>
  </View>
);

const styles = StyleSheet.create({
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: { flex: 1, fontSize: 18, fontWeight: '700', color: '#111827', textAlign: 'center' },
  right: { minWidth: 40, alignItems: 'flex-end' },
  placeholder: { width: 24 },
});
