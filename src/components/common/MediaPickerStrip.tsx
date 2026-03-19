import React from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Play, Camera, ImageIcon, X } from 'lucide-react-native';

const MAX_FILES = 5;
const MAX_VIDEO_DURATION_MS = 60_000; // 60 seconds

export interface MediaFile {
  uri: string;
  type: 'image' | 'video';
  fileName: string;
  mimeType: string;
}

interface MediaPickerStripProps {
  files: MediaFile[];
  onFilesChange: (files: MediaFile[]) => void;
}

async function requestPermission(type: 'library' | 'camera'): Promise<boolean> {
  if (type === 'library') {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permission Required',
        'Please allow access to your photo library in Settings to attach photos or videos.',
      );
      return false;
    }
  } else {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permission Required',
        'Please allow access to your camera in Settings to take photos or videos.',
      );
      return false;
    }
  }
  return true;
}

export function MediaPickerStrip({ files, onFilesChange }: MediaPickerStripProps) {
  const atMax = files.length >= MAX_FILES;

  const addAssets = (assets: ImagePicker.ImagePickerAsset[]) => {
    const remaining = MAX_FILES - files.length;
    const toAdd = assets.slice(0, remaining).map((asset) => ({
      uri: asset.uri,
      type: (asset.type === 'video' ? 'video' : 'image') as 'image' | 'video',
      fileName: asset.fileName ?? `file_${Date.now()}`,
      mimeType: asset.type === 'video' ? 'video/mp4' : 'image/jpeg',
    }));
    onFilesChange([...files, ...toAdd]);
  };

  const openLibrary = async () => {
    if (atMax) {
      Alert.alert('Maximum Reached', 'You can attach up to 5 files per issue.');
      return;
    }
    const granted = await requestPermission('library');
    if (!granted) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      allowsMultipleSelection: true,
      quality: 0.8,
      videoMaxDuration: 60,
      selectionLimit: MAX_FILES - files.length,
    });

    if (!result.canceled) {
      const valid = result.assets.filter((a) => {
        if (a.type === 'video' && a.duration != null && a.duration > MAX_VIDEO_DURATION_MS) {
          Alert.alert('Video Too Long', `"${a.fileName ?? 'Video'}" exceeds the 60-second limit and was skipped.`);
          return false;
        }
        return true;
      });
      if (valid.length) addAssets(valid);
    }
  };

  const openCamera = async () => {
    if (atMax) {
      Alert.alert('Maximum Reached', 'You can attach up to 5 files per issue.');
      return;
    }
    const granted = await requestPermission('camera');
    if (!granted) return;

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images', 'videos'],
      quality: 0.8,
      videoMaxDuration: 60,
    });

    if (!result.canceled && result.assets.length > 0) {
      const asset = result.assets[0];
      if (asset.type === 'video' && asset.duration != null && asset.duration > MAX_VIDEO_DURATION_MS) {
        Alert.alert('Video Too Long', 'Videos must be 60 seconds or shorter.');
        return;
      }
      addAssets([asset]);
    }
  };

  const removeFile = (index: number) => {
    onFilesChange(files.filter((_, i) => i !== index));
  };

  return (
    <View>
      <View style={styles.buttonRow}>
        <TouchableOpacity
          style={[styles.pickerBtn, atMax && styles.pickerBtnDisabled]}
          onPress={openLibrary}
          accessibilityLabel="Pick from library"
        >
          <ImageIcon size={15} color={atMax ? '#9CA3AF' : '#374151'} />
          <Text style={[styles.pickerBtnText, atMax && styles.pickerBtnTextDisabled]}>Library</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.pickerBtn, atMax && styles.pickerBtnDisabled]}
          onPress={openCamera}
          accessibilityLabel="Take a photo or video"
        >
          <Camera size={15} color={atMax ? '#9CA3AF' : '#374151'} />
          <Text style={[styles.pickerBtnText, atMax && styles.pickerBtnTextDisabled]}>Camera</Text>
        </TouchableOpacity>
        <Text style={styles.fileCount}>{files.length}/{MAX_FILES}</Text>
      </View>

      {files.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.strip}
          contentContainerStyle={styles.stripContent}
        >
          {files.map((file, index) => (
            <View key={`${file.uri}-${index}`} style={styles.thumbWrapper}>
              {file.type === 'image' ? (
                <Image source={{ uri: file.uri }} style={styles.thumbImage} />
              ) : (
                <View style={styles.videoThumb}>
                  <Play size={20} color="#FFFFFF" fill="#FFFFFF" />
                  <Text style={styles.videoLabel}>VIDEO</Text>
                </View>
              )}
              <TouchableOpacity
                style={styles.removeBtn}
                onPress={() => removeFile(index)}
                accessibilityLabel={`Remove attachment ${index + 1}`}
                hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
              >
                <X size={9} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const THUMB = 76;

const styles = StyleSheet.create({
  buttonRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  pickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  pickerBtnDisabled: { opacity: 0.5 },
  pickerBtnText: { fontSize: 13, fontWeight: '600', color: '#374151' },
  pickerBtnTextDisabled: { color: '#9CA3AF' },
  fileCount: { marginLeft: 'auto', fontSize: 12, color: '#9CA3AF' },
  strip: { marginBottom: 8 },
  stripContent: { gap: 8, paddingVertical: 4 },
  thumbWrapper: { width: THUMB, height: THUMB, position: 'relative', overflow: 'visible' },
  thumbImage: { width: THUMB, height: THUMB, borderRadius: 10, backgroundColor: '#E5E7EB' },
  videoThumb: {
    width: THUMB,
    height: THUMB,
    borderRadius: 10,
    backgroundColor: '#1F2937',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  videoLabel: { fontSize: 9, fontWeight: '700', color: '#9CA3AF', letterSpacing: 1 },
  removeBtn: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 3,
  },
});
