import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet, Dimensions } from 'react-native';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 16 - 16 - 12) / 2;

interface CategoryCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  iconBg: string;
  onPress: () => void;
}

export const CategoryCard: React.FC<CategoryCardProps> = ({
  icon, title, description, iconBg, onPress,
}) => (
  <TouchableOpacity style={[styles.card, { width: CARD_WIDTH }]} onPress={onPress} activeOpacity={0.8} accessibilityLabel={title}>
    <View style={[styles.iconWrap, { backgroundColor: iconBg }]}>{icon}</View>
    <Text style={styles.title}>{title}</Text>
    <Text style={styles.desc} numberOfLines={2}>{description}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  card: {
    height: 160,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
    justifyContent: 'flex-start',
  },
  iconWrap: {
    width: 44, height: 44, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center', marginBottom: 10,
  },
  title: { fontSize: 16, fontWeight: '600', color: '#111827', marginBottom: 6 },
  desc: { fontSize: 12, color: '#6B7280', lineHeight: 17 },
});
