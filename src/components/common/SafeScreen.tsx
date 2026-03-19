import React from 'react';
import { SafeAreaView, ScrollView, StyleSheet, ViewStyle } from 'react-native';

interface SafeScreenProps {
  children: React.ReactNode;
  scrollable?: boolean;
  backgroundColor?: string;
  style?: ViewStyle;
  contentContainerStyle?: ViewStyle;
}

export const SafeScreen: React.FC<SafeScreenProps> = ({
  children,
  scrollable = false,
  backgroundColor = '#F9FAFB',
  style,
  contentContainerStyle,
}) => {
  if (scrollable) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor }, style]}>
        <ScrollView
          contentContainerStyle={[styles.scroll, contentContainerStyle]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      </SafeAreaView>
    );
  }
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor }, style]}>
      {children}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { flexGrow: 1 },
});
