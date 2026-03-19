import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';

const SIZE_MAP: Record<AvatarSize, number> = { sm: 32, md: 44, lg: 64, xl: 80 };
const FONT_MAP: Record<AvatarSize, number> = { sm: 12, md: 16, lg: 24, xl: 30 };

const getColourFromName = (name: string): string => {
  const colours = ['#1A56DB', '#10B981', '#F59E0B', '#EF4444', '#7C3AED', '#0D9488', '#D97706'];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return colours[Math.abs(hash) % colours.length];
};

interface AvatarProps {
  initials: string;
  size?: AvatarSize;
  name?: string;
}

export const Avatar: React.FC<AvatarProps> = ({ initials, size = 'md', name }) => {
  const dim = SIZE_MAP[size];
  const bg = getColourFromName(name ?? initials);
  return (
    <View style={[styles.circle, { width: dim, height: dim, borderRadius: dim / 2, backgroundColor: bg }]}>
      <Text style={[styles.text, { fontSize: FONT_MAP[size] }]}>{initials.toUpperCase()}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center' },
  text: { color: '#FFFFFF', fontWeight: '700' },
});
