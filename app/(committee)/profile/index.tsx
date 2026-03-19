import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView,
  Alert, ActivityIndicator, Modal, TextInput, KeyboardAvoidingView, Platform, Image,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { X, LogOut, Eye, EyeOff, Camera } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAuthStore } from '@/store/authStore';
import { useProfile, useUpdateProfile } from '@/hooks/resident/useProfile';
import { supabase } from '@/services/supabase';

const ACCENT = '#059669';

function InfoRow({ label, value, last = false }: { label: string; value: string; last?: boolean }) {
  return (
    <View style={[styles.infoRow, last && { borderBottomWidth: 0 }]}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

export default function CommitteeProfileScreen() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const { data: profile, isLoading } = useProfile();
  const updateProfile = useUpdateProfile();

  const [editVisible, setEditVisible] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  React.useEffect(() => {
    if (profile?.avatar_url) setAvatarUrl(profile.avatar_url);
  }, [profile?.avatar_url]);

  const pickAvatar = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please allow photo library access to change your avatar.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled || !result.assets.length) return;
    const asset = result.assets[0];
    setUploadingAvatar(true);
    try {
      const ext = asset.uri.split('.').pop() ?? 'jpg';
      const filePath = `${user!.id}/avatar.${ext}`;
      const response = await fetch(asset.uri);
      const blob = await response.blob();
      const arrayBuffer = await new Response(blob).arrayBuffer();
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, arrayBuffer, { contentType: `image/${ext}`, upsert: true });
      if (uploadError) throw uploadError;
      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(filePath);
      const freshUrl = `${publicUrl}?t=${Date.now()}`;
      await supabase.from('profiles').update({ avatar_url: freshUrl }).eq('id', user!.id);
      setAvatarUrl(freshUrl);
      Alert.alert('Updated', 'Your profile picture has been updated.');
    } catch {
      Alert.alert('Error', 'Could not upload avatar. Please try again.');
    } finally {
      setUploadingAvatar(false);
    }
  };
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isChangingPw, setIsChangingPw] = useState(false);

  const name = profile?.full_name ?? user?.name ?? '';
  const flatNumber = profile?.flat_number ?? user?.flatNumber ?? '';
  const wing = profile?.wing ?? user?.wing ?? '';
  const mobile = profile?.phone ?? '';
  const email = profile?.email ?? '';
  const initials = (name.split(' ').map((n: string) => n[0]).join('').slice(0, 2)).toUpperCase();

  const openEdit = () => {
    setEditName(name); setEditPhone(mobile); setEditEmail(email);
    setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
    setEditVisible(true);
  };

  const handleSaveProfile = async () => {
    if (!editName.trim()) { Alert.alert('Name required'); return; }
    setIsSaving(true);
    try {
      await updateProfile.mutateAsync({ full_name: editName.trim(), phone: editPhone.trim(), email: editEmail.trim() });
      setEditVisible(false);
      Alert.alert('Saved', 'Your profile has been updated.');
    } catch {
      Alert.alert('Error', 'Could not save changes. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const openChangePassword = () => {
    setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
    setShowCurrentPw(false); setShowNewPw(false); setShowConfirmPw(false);
    setPasswordVisible(true);
  };

  const handleChangePassword = async () => {
    if (!currentPassword) { Alert.alert('Current password required'); return; }
    if (!newPassword) { Alert.alert('New password required'); return; }
    if (newPassword !== confirmPassword) { Alert.alert('Passwords do not match', 'New password and confirm password must match.'); return; }
    if (newPassword.length < 6) { Alert.alert('Password too short', 'Password must be at least 6 characters.'); return; }
    setIsChangingPw(true);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email: email, password: currentPassword });
      if (signInError) { Alert.alert('Incorrect password', 'Current password is incorrect.'); setIsChangingPw(false); return; }
      const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
      if (updateError) { Alert.alert('Error', 'Could not update password. Please try again.'); setIsChangingPw(false); return; }
      setPasswordVisible(false);
      Alert.alert('Success', 'Password has been changed.');
    } catch {
      Alert.alert('Error', 'Could not change password. Please try again.');
    } finally {
      setIsChangingPw(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: async () => { await logout(); } },
    ]);
  };

  if (isLoading) {
    return <SafeAreaView style={styles.safe}><View style={styles.loadingContainer}><ActivityIndicator color={ACCENT} /></View></SafeAreaView>;
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.avatarSection}>
          <View style={{ position: 'relative' }}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={[styles.avatar, { backgroundColor: ACCENT }]} />
            ) : (
              <View style={[styles.avatar, { backgroundColor: ACCENT }]}>
                <Text style={styles.avatarText}>{initials}</Text>
              </View>
            )}
            <TouchableOpacity style={styles.avatarEditBtn} onPress={pickAvatar} disabled={uploadingAvatar} accessibilityLabel="Change profile picture">
              {uploadingAvatar ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Camera size={14} color="#FFFFFF" />}
            </TouchableOpacity>
          </View>
          <Text style={styles.profileName}>{name}</Text>
          <Text style={styles.profileFlat}>{flatNumber} · {wing}</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>Society Manager</Text>
          </View>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoCardTitle}>Personal Info</Text>
          <InfoRow label="Name" value={name} />
          <InfoRow label="Phone" value={mobile || 'Not set'} />
          <InfoRow label="Email" value={email || 'Not set'} />
          <InfoRow label="Flat" value={`${flatNumber} · ${wing}`} last />
        </View>

        <TouchableOpacity style={[styles.editBtn, { borderColor: ACCENT }]} onPress={openEdit}>
          <Text style={[styles.editBtnText, { color: ACCENT }]}>Edit Profile</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.editBtn, { borderColor: '#6B7280', marginBottom: 12 }]} onPress={openChangePassword}>
          <Text style={[styles.editBtnText, { color: '#6B7280' }]}>Change Password</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <LogOut size={18} color="#EF4444" />
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>

        <View style={{ height: 60 }} />
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal visible={editVisible} animationType="slide" presentationStyle="pageSheet">
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Profile</Text>
              <TouchableOpacity onPress={() => setEditVisible(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <X size={22} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={{ padding: 24 }} keyboardShouldPersistTaps="handled">
              <Text style={styles.fieldLabel}>Full Name *</Text>
              <TextInput style={styles.fieldInput} value={editName} onChangeText={setEditName} placeholder="Enter full name" placeholderTextColor="#9CA3AF" />

              <Text style={styles.fieldLabel}>Phone Number</Text>
              <TextInput style={styles.fieldInput} value={editPhone} onChangeText={setEditPhone} keyboardType="phone-pad" placeholder="Enter phone number" placeholderTextColor="#9CA3AF" />

              <Text style={styles.fieldLabel}>Email Address</Text>
              <TextInput style={styles.fieldInput} value={editEmail} onChangeText={setEditEmail} keyboardType="email-address" autoCapitalize="none" placeholder="Enter email" placeholderTextColor="#9CA3AF" />

              <TouchableOpacity onPress={handleSaveProfile} disabled={isSaving} style={[styles.saveBtn, { backgroundColor: ACCENT }, isSaving && { opacity: 0.6 }]}>
                {isSaving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveBtnText}>Save Changes</Text>}
              </TouchableOpacity>

              <TouchableOpacity onPress={() => setEditVisible(false)} style={styles.cancelBtn}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </ScrollView>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </Modal>

      {/* Change Password Modal */}
      <Modal visible={passwordVisible} animationType="slide" presentationStyle="pageSheet">
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
            <View style={[styles.modalHeader, { paddingHorizontal: 24, paddingTop: 16 }]}>
              <Text style={styles.modalTitle}>Change Password</Text>
              <TouchableOpacity onPress={() => setPasswordVisible(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <X size={22} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={{ padding: 24 }} keyboardShouldPersistTaps="handled">
              <Text style={styles.fieldLabel}>Current Password</Text>
              <View style={styles.passwordRow}>
                <TextInput style={[styles.fieldInput, { flex: 1 }]} value={currentPassword} onChangeText={setCurrentPassword} secureTextEntry={!showCurrentPw} placeholder="Current password" placeholderTextColor="#9CA3AF" />
                <TouchableOpacity onPress={() => setShowCurrentPw(!showCurrentPw)} style={styles.eyeBtn}>
                  {showCurrentPw ? <EyeOff size={18} color="#9CA3AF" /> : <Eye size={18} color="#9CA3AF" />}
                </TouchableOpacity>
              </View>

              <Text style={styles.fieldLabel}>New Password</Text>
              <View style={styles.passwordRow}>
                <TextInput style={[styles.fieldInput, { flex: 1 }]} value={newPassword} onChangeText={setNewPassword} secureTextEntry={!showNewPw} placeholder="New password (min 6 chars)" placeholderTextColor="#9CA3AF" />
                <TouchableOpacity onPress={() => setShowNewPw(!showNewPw)} style={styles.eyeBtn}>
                  {showNewPw ? <EyeOff size={18} color="#9CA3AF" /> : <Eye size={18} color="#9CA3AF" />}
                </TouchableOpacity>
              </View>

              <Text style={styles.fieldLabel}>Confirm New Password</Text>
              <View style={styles.passwordRow}>
                <TextInput style={[styles.fieldInput, { flex: 1 }]} value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry={!showConfirmPw} placeholder="Confirm new password" placeholderTextColor="#9CA3AF" />
                <TouchableOpacity onPress={() => setShowConfirmPw(!showConfirmPw)} style={styles.eyeBtn}>
                  {showConfirmPw ? <EyeOff size={18} color="#9CA3AF" /> : <Eye size={18} color="#9CA3AF" />}
                </TouchableOpacity>
              </View>

              <TouchableOpacity onPress={handleChangePassword} disabled={isChangingPw} style={[styles.saveBtn, { backgroundColor: ACCENT }, isChangingPw && { opacity: 0.6 }]}>
                {isChangingPw ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveBtnText}>Change Password</Text>}
              </TouchableOpacity>

              <TouchableOpacity onPress={() => setPasswordVisible(false)} style={styles.cancelBtn}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </ScrollView>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F9FAFB' },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: 16 },
  avatarSection: { alignItems: 'center', marginBottom: 24, paddingTop: 8 },
  avatar: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  avatarEditBtn: { position: 'absolute', bottom: 12, right: 0, width: 28, height: 28, borderRadius: 14, backgroundColor: ACCENT, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFFFFF' },
  avatarText: { fontSize: 28, fontWeight: '700', color: '#FFFFFF' },
  profileName: { fontSize: 20, fontWeight: '700', color: '#111827', marginBottom: 4 },
  profileFlat: { fontSize: 14, color: '#6B7280', marginBottom: 8 },
  roleBadge: { backgroundColor: '#D1FAE5', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 },
  roleBadgeText: { color: '#059669', fontSize: 12, fontWeight: '700' },
  infoCard: { backgroundColor: '#FFFFFF', borderRadius: 14, borderWidth: 1, borderColor: '#E5E7EB', marginBottom: 16, overflow: 'hidden' },
  infoCardTitle: { fontSize: 12, fontWeight: '700', color: '#9CA3AF', letterSpacing: 0.5, paddingHorizontal: 14, paddingTop: 12, paddingBottom: 8, backgroundColor: '#F9FAFB', borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  infoLabel: { fontSize: 13, color: '#6B7280' },
  infoValue: { fontSize: 13, fontWeight: '600', color: '#111827', maxWidth: '60%', textAlign: 'right' },
  editBtn: { borderWidth: 1.5, borderRadius: 12, height: 50, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  editBtnText: { fontSize: 15, fontWeight: '700' },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: '#FEE2E2', borderRadius: 12, height: 50, borderWidth: 1, borderColor: '#FECACA' },
  logoutText: { color: '#EF4444', fontWeight: '700', fontSize: 15 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#111827' },
  sectionDivider: { fontSize: 13, fontWeight: '700', color: '#374151', marginBottom: 16, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  sectionHint: { fontSize: 12, color: '#9CA3AF', marginTop: -12, marginBottom: 16 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6 },
  fieldInput: { borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 10, padding: 12, fontSize: 15, color: '#111827', marginBottom: 16, backgroundColor: '#F9FAFB' },
  passwordRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  eyeBtn: { padding: 10 },
  saveBtn: { borderRadius: 12, height: 52, alignItems: 'center', justifyContent: 'center', marginTop: 8, marginBottom: 12 },
  saveBtnText: { color: '#FFFFFF', fontWeight: '600', fontSize: 16 },
  cancelBtn: { padding: 16, alignItems: 'center' },
  cancelBtnText: { color: '#6B7280', fontSize: 16 },
});
