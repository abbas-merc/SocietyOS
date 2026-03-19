import React, { useEffect } from 'react';
import {
  View, Text, StyleSheet, Dimensions, TouchableOpacity, ScrollView, Modal,
} from 'react-native';
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, runOnJS,
} from 'react-native-reanimated';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  title?: string;
  snapHeight?: number;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  visible, onClose, children, title, snapHeight = SCREEN_HEIGHT * 0.75,
}) => {
  const translateY = useSharedValue(snapHeight);

  useEffect(() => {
    if (visible) {
      translateY.value = withTiming(0, { duration: 300 });
    } else {
      translateY.value = withTiming(snapHeight, { duration: 250 });
    }
  }, [visible, snapHeight, translateY]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const pan = Gesture.Pan().onEnd((e) => {
    if (e.translationY > 80) {
      translateY.value = withTiming(snapHeight, { duration: 250 }, () => {
        runOnJS(onClose)();
      });
    } else {
      translateY.value = withTiming(0, { duration: 200 });
    }
  });

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.sheet, { height: snapHeight }, animStyle]}>
          <View style={styles.handle} />
          {title && <Text style={styles.title}>{title}</Text>}
          <ScrollView showsVerticalScrollIndicator={false} scrollEnabled contentContainerStyle={styles.content}>
            {children}
          </ScrollView>
        </Animated.View>
      </GestureDetector>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 12,
    paddingHorizontal: 16,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
  },
  title: { fontSize: 20, fontWeight: '700', color: '#111827', marginBottom: 16 },
  content: { paddingBottom: 40 },
});
