import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  Switch,
  ActivityIndicator,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LogOut, ChevronRight, Bell, Shield, HelpCircle, X, KeyRound, Eye, EyeOff, Camera, Pencil } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAuthStore } from '@/store/authStore';
import {
  useProfile,
  useUpdateProfile,
  useFamilyMembers,
  useAddFamilyMember,
  useRemoveFamilyMember,
  useVehicles,
  useAddVehicle,
  useRemoveVehicle,
} from '@/hooks/resident/useProfile';
import { FamilyMemberCard } from '@/components/resident/profile/FamilyMemberCard';
import { VehicleCard } from '@/components/resident/profile/VehicleCard';
import { formatDate } from '@/utils/formatters';

const TABS = ['Info', 'Family', 'Vehicles', 'Settings'];

// ── Info Tab ──────────────────────────────────────────────────────────────────
function InfoTab() {
  const { data: profile, isLoading } = useProfile();
  const updateProfile = useUpdateProfile();
  const user = useAuthStore((s) => s.user);
  const loadSession = useAuthStore((s) => s.loadSession);

  const [editVisible, setEditVisible] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Load avatar URL from profile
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
      const { supabase } = await import('@/services/supabase');
      const ext = asset.uri.split('.').pop() ?? 'jpg';
      const filePath = `${user!.id}/avatar.${ext}`;
      const response = await fetch(asset.uri);
      const blob = await response.blob();
      const arrayBuffer = await new Response(blob).arrayBuffer();

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, arrayBuffer, {
          contentType: `image/${ext}`,
          upsert: true,
        });
      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(filePath);
      // Append cache-buster so the image refreshes
      const freshUrl = `${publicUrl}?t=${Date.now()}`;

      await supabase.from('profiles').update({ avatar_url: freshUrl }).eq('id', user!.id);
      setAvatarUrl(freshUrl);
      Alert.alert('Updated', 'Your profile picture has been updated.');
    } catch (e) {
      Alert.alert('Error', 'Could not upload avatar. Please try again.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  if (isLoading) {
    return <View style={styles.loadingContainer}><ActivityIndicator color="#1A56DB" /></View>;
  }

  const name = profile?.full_name ?? user?.name ?? '';
  const flatNumber = profile?.flat_number ?? user?.flatNumber ?? '';
  const wing = profile?.wing ?? user?.wing ?? '';
  const initials = profile?.avatar_initials ?? user?.avatarInitials ?? '';
  const mobile = profile?.phone ?? '';
  const email = profile?.email ?? '';
  const ownership = profile?.ownership ?? 'owner';
  const moveInDate = profile?.move_in_date ?? '';
  const residentSince = profile?.resident_since ?? '';

  const openEdit = () => {
    setEditName(name);
    setEditPhone(mobile);
    setEditEmail(email);
    setEditVisible(true);
  };

  const saveEdit = async () => {
    try {
      await updateProfile.mutateAsync({
        full_name: editName.trim(),
        phone: editPhone.trim(),
        email: editEmail.trim(),
      });
      await loadSession();
      setEditVisible(false);
      Alert.alert('Saved', 'Your profile has been updated.');
    } catch (e) {
      Alert.alert('Error', 'Could not save changes. Please try again.');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.tabContent} showsVerticalScrollIndicator={false}>
      {/* Avatar */}
      <View style={styles.avatarSection}>
        <View style={{ position: 'relative' }}>
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatar} />
          ) : (
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
          )}
          <TouchableOpacity
            style={styles.avatarEditBtn}
            onPress={pickAvatar}
            disabled={uploadingAvatar}
            accessibilityLabel="Change profile picture"
          >
            {uploadingAvatar ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Camera size={14} color="#FFFFFF" />
            )}
          </TouchableOpacity>
        </View>
        <Text style={styles.profileName}>{name}</Text>
        <Text style={styles.profileFlat}>{flatNumber} · {wing}</Text>
        {residentSince ? <Text style={styles.profileSince}>Resident since {residentSince}</Text> : null}
        <TouchableOpacity style={styles.editBtn} onPress={openEdit} accessibilityLabel="Edit profile">
          <Text style={styles.editBtnText}>Edit Profile</Text>
        </TouchableOpacity>
      </View>

      {/* Personal Info Card */}
      <View style={styles.infoCard}>
        <Text style={styles.infoCardTitle}>Personal</Text>
        <InfoRow label="Name" value={name} />
        <InfoRow label="Mobile" value={mobile} />
        <InfoRow label="Email" value={email || 'Not set'} />
      </View>

      {/* Flat Details Card */}
      <View style={styles.infoCard}>
        <Text style={styles.infoCardTitle}>Flat Details</Text>
        <InfoRow label="Flat Number" value={flatNumber} />
        <InfoRow label="Wing" value={wing} />
        <InfoRow
          label="Ownership"
          value={ownership.charAt(0).toUpperCase() + ownership.slice(1)}
        />
        <InfoRow label="Move-in Date" value={moveInDate ? formatDate(moveInDate) : 'Not set'} last />
      </View>

      <View style={{ height: 40 }} />

      {/* Edit Profile Modal */}
      <Modal visible={editVisible} animationType="slide" presentationStyle="pageSheet">
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Profile</Text>
              <TouchableOpacity onPress={() => setEditVisible(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <X size={22} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.fieldLabel}>Full Name</Text>
              <TextInput
                value={editName}
                onChangeText={setEditName}
                style={styles.fieldInput}
                placeholder="Enter full name"
                placeholderTextColor="#9CA3AF"
              />

              <Text style={styles.fieldLabel}>Phone</Text>
              <TextInput
                value={editPhone}
                onChangeText={setEditPhone}
                keyboardType="phone-pad"
                style={styles.fieldInput}
                placeholder="Enter phone number"
                placeholderTextColor="#9CA3AF"
              />

              <Text style={styles.fieldLabel}>Email</Text>
              <TextInput
                value={editEmail}
                onChangeText={setEditEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                style={styles.fieldInput}
                placeholder="Enter email"
                placeholderTextColor="#9CA3AF"
              />

              <TouchableOpacity
                onPress={saveEdit}
                disabled={updateProfile.isPending}
                style={[styles.saveBtn, updateProfile.isPending && { opacity: 0.6 }]}
              >
                <Text style={styles.saveBtnText}>
                  {updateProfile.isPending ? 'Saving...' : 'Save Changes'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setEditVisible(false)}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollView>
  );
}

function InfoRow({ label, value, last = false }: { label: string; value: string; last?: boolean }) {
  return (
    <View style={[styles.infoRow, last && styles.infoRowLast]}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

// ── Family Tab ────────────────────────────────────────────────────────────────
const RELATIONS = ['Spouse', 'Child', 'Parent', 'Sibling', 'Other'];

function FamilyTab() {
  const { data: familyMembers = [], isLoading } = useFamilyMembers();
  const addMutation = useAddFamilyMember();
  const removeMutation = useRemoveFamilyMember();

  const [addVisible, setAddVisible] = useState(false);
  const [fullName, setFullName] = useState('');
  const [relation, setRelation] = useState('');
  const [dob, setDob] = useState('');

  const handleAdd = async () => {
    if (!fullName.trim() || !relation) {
      Alert.alert('Missing info', 'Please enter a name and select a relation.');
      return;
    }
    try {
      await addMutation.mutateAsync({
        full_name: fullName.trim(),
        relation: relation.toLowerCase(),
        date_of_birth: dob || undefined,
      });
      setFullName('');
      setRelation('');
      setDob('');
      setAddVisible(false);
    } catch (e) {
      Alert.alert('Error', 'Could not add family member. Please try again.');
    }
  };

  const handleRemove = (id: string, name: string) => {
    Alert.alert('Remove Family Member', `Remove ${name} from your family list?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await removeMutation.mutateAsync(id);
          } catch (e) {
            Alert.alert('Error', 'Could not remove. Please try again.');
          }
        },
      },
    ]);
  };

  if (isLoading) {
    return <View style={styles.loadingContainer}><ActivityIndicator color="#1A56DB" /></View>;
  }

  return (
    <ScrollView contentContainerStyle={styles.tabContent} showsVerticalScrollIndicator={false}>
      {/* Add button at top */}
      <TouchableOpacity
        onPress={() => setAddVisible(true)}
        style={styles.addBtn}
        accessibilityLabel="Add family member"
      >
        <Text style={styles.addBtnText}>+ Add Family Member</Text>
      </TouchableOpacity>

      <Text style={styles.tabSectionTitle}>
        {familyMembers.length} Family Member{familyMembers.length !== 1 ? 's' : ''}
      </Text>

      {familyMembers.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No family members added yet</Text>
        </View>
      ) : (
        familyMembers.map((member: any) => (
          <FamilyMemberCard
            key={member.id}
            member={{
              id: member.id,
              name: member.full_name ?? member.name,
              relation: member.relation,
              dateOfBirth: member.date_of_birth ?? member.dateOfBirth,
            }}
            onPress={() => handleRemove(member.id, member.full_name ?? member.name)}
          />
        ))
      )}

      <View style={{ height: 40 }} />

      {/* Add Member Modal */}
      <Modal visible={addVisible} animationType="slide" presentationStyle="pageSheet">
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Family Member</Text>
              <TouchableOpacity onPress={() => setAddVisible(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <X size={22} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.fieldLabel}>Full Name *</Text>
              <TextInput
                value={fullName}
                onChangeText={setFullName}
                placeholder="e.g. Priya Sharma"
                placeholderTextColor="#9CA3AF"
                style={styles.fieldInput}
              />

              <Text style={styles.fieldLabel}>Relation *</Text>
              <View style={styles.chipRow}>
                {RELATIONS.map((r) => (
                  <TouchableOpacity
                    key={r}
                    onPress={() => setRelation(r)}
                    style={[
                      styles.chip,
                      relation === r && styles.chipActive,
                    ]}
                  >
                    <Text style={[styles.chipText, relation === r && styles.chipTextActive]}>{r}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.fieldLabel}>Date of Birth (optional)</Text>
              <TextInput
                value={dob}
                onChangeText={setDob}
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#9CA3AF"
                style={styles.fieldInput}
              />

              <TouchableOpacity
                onPress={handleAdd}
                disabled={addMutation.isPending}
                style={[styles.saveBtn, addMutation.isPending && { opacity: 0.6 }]}
              >
                <Text style={styles.saveBtnText}>
                  {addMutation.isPending ? 'Adding...' : 'Add Member'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => setAddVisible(false)} style={styles.cancelBtn}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollView>
  );
}

// ── Vehicles Tab ──────────────────────────────────────────────────────────────
const VEHICLE_TYPES = ['Car', 'SUV', 'Bike', 'Other'];

function VehiclesTab() {
  const { data: vehicles = [], isLoading } = useVehicles();
  const addMutation = useAddVehicle();
  const removeMutation = useRemoveVehicle();

  const [addVisible, setAddVisible] = useState(false);
  const [registration, setRegistration] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [makeModel, setMakeModel] = useState('');
  const [colour, setColour] = useState('');

  const handleAdd = async () => {
    if (!registration.trim() || !vehicleType) {
      Alert.alert('Missing info', 'Please enter a registration number and select a vehicle type.');
      return;
    }
    try {
      await addMutation.mutateAsync({
        registration: registration.trim().toUpperCase(),
        vehicle_type: vehicleType.toLowerCase(),
        make_model: makeModel.trim() || undefined,
        colour: colour.trim() || undefined,
      });
      setRegistration('');
      setVehicleType('');
      setMakeModel('');
      setColour('');
      setAddVisible(false);
    } catch (e: any) {
      if (e.message?.includes('unique')) {
        Alert.alert('Already registered', 'This registration number is already in the system.');
      } else {
        Alert.alert('Error', 'Could not add vehicle. Please try again.');
      }
    }
  };

  const handleRemove = (id: string, reg: string) => {
    Alert.alert('Remove Vehicle', `Remove ${reg} from your registered vehicles?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await removeMutation.mutateAsync(id);
          } catch (e) {
            Alert.alert('Error', 'Could not remove vehicle. Please try again.');
          }
        },
      },
    ]);
  };

  if (isLoading) {
    return <View style={styles.loadingContainer}><ActivityIndicator color="#1A56DB" /></View>;
  }

  return (
    <ScrollView contentContainerStyle={styles.tabContent} showsVerticalScrollIndicator={false}>
      {/* Add button at top */}
      <TouchableOpacity
        onPress={() => setAddVisible(true)}
        style={styles.addBtn}
        accessibilityLabel="Add vehicle"
      >
        <Text style={styles.addBtnText}>+ Add Vehicle</Text>
      </TouchableOpacity>

      <Text style={styles.tabSectionTitle}>{vehicles.length} Vehicle{vehicles.length !== 1 ? 's' : ''} Registered</Text>

      {vehicles.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No vehicles registered yet</Text>
        </View>
      ) : (
        vehicles.map((v: any) => (
          <VehicleCard
            key={v.id}
            vehicle={{
              id: v.id,
              registrationPlate: v.registration ?? v.registrationPlate,
              type: v.vehicle_type ?? v.type,
              make: v.make_model?.split(' ')[0] ?? v.make ?? '',
              model: v.make_model?.split(' ').slice(1).join(' ') ?? v.model ?? '',
              colour: v.colour ?? '',
              colourHex: v.colour_hex ?? v.colourHex ?? '#6B7280',
            }}
            onRemove={() => handleRemove(v.id, v.registration ?? v.registrationPlate)}
          />
        ))
      )}

      <View style={{ height: 40 }} />

      {/* Add Vehicle Modal */}
      <Modal visible={addVisible} animationType="slide" presentationStyle="pageSheet">
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Vehicle</Text>
              <TouchableOpacity onPress={() => setAddVisible(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <X size={22} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.fieldLabel}>Registration Number *</Text>
              <TextInput
                value={registration}
                onChangeText={(t) => setRegistration(t.toUpperCase())}
                placeholder="e.g. MH01AB1234"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="characters"
                style={[styles.fieldInput, { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', letterSpacing: 2 }]}
              />

              <Text style={styles.fieldLabel}>Vehicle Type *</Text>
              <View style={styles.chipRow}>
                {VEHICLE_TYPES.map((t) => (
                  <TouchableOpacity
                    key={t}
                    onPress={() => setVehicleType(t)}
                    style={[
                      styles.chip,
                      vehicleType === t && styles.chipActive,
                    ]}
                  >
                    <Text style={[styles.chipText, vehicleType === t && styles.chipTextActive]}>{t}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.fieldLabel}>Make & Model (optional)</Text>
              <TextInput
                value={makeModel}
                onChangeText={setMakeModel}
                placeholder="e.g. Maruti Swift"
                placeholderTextColor="#9CA3AF"
                style={styles.fieldInput}
              />

              <Text style={styles.fieldLabel}>Colour (optional)</Text>
              <TextInput
                value={colour}
                onChangeText={setColour}
                placeholder="e.g. White"
                placeholderTextColor="#9CA3AF"
                style={styles.fieldInput}
              />

              <TouchableOpacity
                onPress={handleAdd}
                disabled={addMutation.isPending}
                style={[styles.saveBtn, addMutation.isPending && { opacity: 0.6 }]}
              >
                <Text style={styles.saveBtnText}>
                  {addMutation.isPending ? 'Adding...' : 'Add Vehicle'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => setAddVisible(false)} style={styles.cancelBtn}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollView>
  );
}

// ── Settings Tab ──────────────────────────────────────────────────────────────
function SettingsTab() {
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((s) => s.user);
  const [notifications, setNotifications] = useState(true);
  const [changePwVisible, setChangePwVisible] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [isSavingPw, setIsSavingPw] = useState(false);

  const openChangePw = () => {
    setCurrentPw(''); setNewPw(''); setConfirmPw('');
    setChangePwVisible(true);
  };

  const handleChangePassword = async () => {
    if (!currentPw) { Alert.alert('Required', 'Please enter your current password.'); return; }
    if (!newPw) { Alert.alert('Required', 'Please enter a new password.'); return; }
    if (newPw !== confirmPw) { Alert.alert('Mismatch', 'New password and confirm password do not match.'); return; }
    if (newPw.length < 6) { Alert.alert('Too short', 'Password must be at least 6 characters.'); return; }
    setIsSavingPw(true);
    try {
      const { supabase } = await import('@/services/supabase');
      const { data: { user: authUser } } = await supabase.auth.getUser();
      const email = authUser?.email ?? user?.email ?? '';
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password: currentPw });
      if (signInError) { Alert.alert('Incorrect password', 'Current password is incorrect.'); setIsSavingPw(false); return; }
      const { error } = await supabase.auth.updateUser({ password: newPw });
      if (error) throw error;
      setChangePwVisible(false);
      Alert.alert('Success', 'Your password has been updated.');
    } catch { Alert.alert('Error', 'Could not update password. Please try again.'); }
    finally { setIsSavingPw(false); }
  };

  const handleLogout = () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out of SocietyOS?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: async () => {
            await logout();
            // app/index.tsx will detect isAuthenticated = false
            // and automatically redirect to the login screen
          },
        },
      ]
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.tabContent} showsVerticalScrollIndicator={false}>
      {/* Preferences */}
      <View style={styles.settingsCard}>
        <Text style={styles.settingsGroupTitle}>Preferences</Text>
        <SettingsToggle
          icon={<Bell size={18} color="#374151" />}
          label="Push Notifications"
          value={notifications}
          onToggle={setNotifications}
          last
        />
      </View>

      {/* Account */}
      <View style={styles.settingsCard}>
        <Text style={styles.settingsGroupTitle}>Account</Text>
        <SettingsLink icon={<KeyRound size={18} color="#374151" />} label="Change Password" onPress={openChangePw} />
        <SettingsLink icon={<Shield size={18} color="#374151" />} label="Privacy Policy" />
        <SettingsLink icon={<HelpCircle size={18} color="#374151" />} label="Help & Support" last />
      </View>

      {/* Logout */}
      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} accessibilityLabel="Log out">
        <LogOut size={18} color="#EF4444" />
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>

      <Text style={styles.version}>SocietyOS v1.0.0</Text>
      <View style={{ height: 40 }} />

      {/* Change Password Modal */}
      <Modal visible={changePwVisible} animationType="slide" presentationStyle="pageSheet">
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
            <View style={[styles.modalHeader, { paddingHorizontal: 24, paddingTop: 16 }]}>
              <Text style={styles.modalTitle}>Change Password</Text>
              <TouchableOpacity onPress={() => setChangePwVisible(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <X size={22} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={{ padding: 24 }} keyboardShouldPersistTaps="handled">
              <Text style={styles.fieldLabel}>Current Password</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                <TextInput style={[styles.fieldInput, { flex: 1, marginBottom: 0 }]} value={currentPw} onChangeText={setCurrentPw} secureTextEntry={!showCurrentPw} placeholder="Enter current password" placeholderTextColor="#9CA3AF" />
                <TouchableOpacity onPress={() => setShowCurrentPw(!showCurrentPw)} style={{ padding: 10 }}>
                  {showCurrentPw ? <EyeOff size={18} color="#9CA3AF" /> : <Eye size={18} color="#9CA3AF" />}
                </TouchableOpacity>
              </View>
              <Text style={styles.fieldLabel}>New Password</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                <TextInput style={[styles.fieldInput, { flex: 1, marginBottom: 0 }]} value={newPw} onChangeText={setNewPw} secureTextEntry={!showNewPw} placeholder="New password (min 6 chars)" placeholderTextColor="#9CA3AF" />
                <TouchableOpacity onPress={() => setShowNewPw(!showNewPw)} style={{ padding: 10 }}>
                  {showNewPw ? <EyeOff size={18} color="#9CA3AF" /> : <Eye size={18} color="#9CA3AF" />}
                </TouchableOpacity>
              </View>
              <Text style={styles.fieldLabel}>Confirm New Password</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 24 }}>
                <TextInput style={[styles.fieldInput, { flex: 1, marginBottom: 0 }]} value={confirmPw} onChangeText={setConfirmPw} secureTextEntry={!showConfirmPw} placeholder="Confirm new password" placeholderTextColor="#9CA3AF" />
                <TouchableOpacity onPress={() => setShowConfirmPw(!showConfirmPw)} style={{ padding: 10 }}>
                  {showConfirmPw ? <EyeOff size={18} color="#9CA3AF" /> : <Eye size={18} color="#9CA3AF" />}
                </TouchableOpacity>
              </View>
              <TouchableOpacity onPress={handleChangePassword} disabled={isSavingPw} style={[styles.saveBtn, isSavingPw && { opacity: 0.6 }]}>
                {isSavingPw ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveBtnText}>Update Password</Text>}
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setChangePwVisible(false)} style={styles.cancelBtn}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </ScrollView>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollView>
  );
}

function SettingsToggle({
  icon, label, value, onToggle, last = false,
}: { icon: React.ReactNode; label: string; value: boolean; onToggle: (v: boolean) => void; last?: boolean }) {
  return (
    <View style={[styles.settingsRow, last && styles.settingsRowLast]}>
      <View style={styles.settingsLeft}>
        {icon}
        <Text style={styles.settingsLabel}>{label}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ false: '#E5E7EB', true: '#1A56DB' }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

function SettingsLink({ icon, label, last = false, onPress }: { icon: React.ReactNode; label: string; last?: boolean; onPress?: () => void }) {
  return (
    <TouchableOpacity style={[styles.settingsRow, last && styles.settingsRowLast]} onPress={onPress}>
      <View style={styles.settingsLeft}>
        {icon}
        <Text style={styles.settingsLabel}>{label}</Text>
      </View>
      <ChevronRight size={16} color="#9CA3AF" />
    </TouchableOpacity>
  );
}

// ── Main Profile Screen ───────────────────────────────────────────────────────
export default function ProfileScreen() {
  const [activeTab, setActiveTab] = useState(0);

  const renderTab = () => {
    switch (activeTab) {
      case 0: return <InfoTab />;
      case 1: return <FamilyTab />;
      case 2: return <VehiclesTab />;
      case 3: return <SettingsTab />;
      default: return <InfoTab />;
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      {/* Top Tab Bar */}
      <View style={styles.tabBar}>
        {TABS.map((tab, i) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === i && styles.activeTab]}
            onPress={() => setActiveTab(i)}
            accessibilityLabel={tab}
          >
            <Text style={[styles.tabLabel, activeTab === i && styles.activeTabLabel]}>{tab}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={styles.indicator}>
        <View
          style={[
            styles.indicatorBar,
            { marginLeft: `${(activeTab / TABS.length) * 100}%` as any },
          ]}
        />
      </View>

      {/* Tab Content */}
      <View style={styles.content}>
        {renderTab()}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F9FAFB' },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
  },
  activeTab: {},
  tabLabel: { fontSize: 13, fontWeight: '600', color: '#9CA3AF' },
  activeTabLabel: { color: '#1A56DB' },
  indicator: {
    height: 2,
    backgroundColor: '#E5E7EB',
    marginTop: -1,
  },
  indicatorBar: {
    height: 2,
    width: '25%',
    backgroundColor: '#1A56DB',
  },
  content: { flex: 1 },

  // Tab content
  tabContent: { padding: 16 },
  tabSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 12,
  },

  // Avatar / Info
  avatarSection: { alignItems: 'center', marginBottom: 24 },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#1A56DB',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: '#1A56DB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  avatarText: { fontSize: 28, fontWeight: '700', color: '#FFFFFF' },
  avatarEditBtn: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#1A56DB',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  profileName: { fontSize: 20, fontWeight: '700', color: '#111827', marginBottom: 4 },
  profileFlat: { fontSize: 14, color: '#6B7280', marginBottom: 4 },
  profileSince: { fontSize: 12, color: '#9CA3AF', marginBottom: 16 },
  editBtn: {
    borderWidth: 1.5,
    borderColor: '#1A56DB',
    borderRadius: 10,
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  editBtnText: { color: '#1A56DB', fontWeight: '600', fontSize: 14 },

  // Info cards
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 0,
    marginBottom: 16,
    overflow: 'hidden',
  },
  infoCardTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#9CA3AF',
    letterSpacing: 0.5,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 8,
    backgroundColor: '#F9FAFB',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  infoRowLast: { borderBottomWidth: 0 },
  infoLabel: { fontSize: 13, color: '#6B7280' },
  infoValue: { fontSize: 13, fontWeight: '600', color: '#111827', maxWidth: '60%', textAlign: 'right' },

  // Family / Vehicles add btn
  addBtn: {
    borderWidth: 1.5,
    borderColor: '#1A56DB',
    borderStyle: 'dashed',
    borderRadius: 12,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  addBtnText: { color: '#1A56DB', fontWeight: '600', fontSize: 14 },

  // Empty state
  emptyContainer: { alignItems: 'center', paddingVertical: 48 },
  emptyText: { fontSize: 15, color: '#9CA3AF' },

  // Settings
  settingsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 16,
    overflow: 'hidden',
  },
  settingsGroupTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9CA3AF',
    letterSpacing: 0.5,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 8,
    backgroundColor: '#F9FAFB',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  settingsRowLast: { borderBottomWidth: 0 },
  settingsLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  settingsLabel: { fontSize: 14, color: '#374151', fontWeight: '500' },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
    height: 50,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  logoutText: { color: '#EF4444', fontWeight: '700', fontSize: 15 },
  version: { textAlign: 'center', fontSize: 12, color: '#9CA3AF' },

  // Modal shared styles
  modalContainer: { flex: 1, padding: 24, backgroundColor: '#FFFFFF' },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#111827' },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6 },
  fieldInput: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    color: '#111827',
    marginBottom: 16,
    backgroundColor: '#F9FAFB',
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  chipActive: { backgroundColor: '#1A56DB', borderColor: '#1A56DB' },
  chipText: { color: '#374151', fontWeight: '500', fontSize: 14 },
  chipTextActive: { color: '#FFFFFF' },
  saveBtn: {
    backgroundColor: '#1A56DB',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 12,
  },
  saveBtnText: { color: '#FFFFFF', fontWeight: '600', fontSize: 16 },
  cancelBtn: { padding: 16, alignItems: 'center' },
  cancelBtnText: { color: '#6B7280', fontSize: 16 },
});
