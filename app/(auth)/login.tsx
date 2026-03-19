import {
  View, Text, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, Alert,
  ActivityIndicator, ScrollView
} from 'react-native';
import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/store/authStore';

export default function LoginScreen() {
  const router = useRouter();
  const signIn = useAuthStore((state) => state.signIn);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const validate = (): boolean => {
    let valid = true;
    setEmailError('');
    setPasswordError('');

    if (!email.trim()) {
      setEmailError('Please enter your email address.');
      valid = false;
    } else if (!email.includes('@')) {
      setEmailError('Please enter a valid email address.');
      valid = false;
    }

    if (!password) {
      setPasswordError('Please enter your password.');
      valid = false;
    }

    return valid;
  };

  const handleLogin = async () => {
    if (!validate()) return;
    setLoading(true);
    const error = await signIn(email, password);
    setLoading(false);

    if (error) {
      Alert.alert('Login Failed', error);
      return;
    }

    // Get the updated user from the store after sign in
    const currentUser = useAuthStore.getState().user;
    if (!currentUser) return;

    // Navigate based on role
    switch (currentUser.role) {
      case 'admin':
        router.replace('/(admin)/home');
        break;
      case 'committee':
        router.replace('/(committee)/home');
        break;
      case 'support':
        router.replace('/(support)/home');
        break;
      case 'resident':
      default:
        router.replace('/(resident)/home');
        break;
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#FFFFFF' }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={{
          flex: 1,
          paddingHorizontal: 24,
          justifyContent: 'center',
          paddingVertical: 60,
        }}>

          {/* App title */}
          <View style={{ alignItems: 'center', marginBottom: 48 }}>
            <Text style={{
              fontSize: 38,
              fontWeight: '800',
              color: '#1A56DB',
              letterSpacing: -1,
            }}>
              SocietyOS
            </Text>
            <Text style={{
              fontSize: 16,
              color: '#6B7280',
              marginTop: 8,
              textAlign: 'center',
            }}>
              Your society, simplified.
            </Text>
          </View>

          {/* Login card */}
          <View style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 20,
            padding: 24,
            borderWidth: 1,
            borderColor: '#E5E7EB',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.06,
            shadowRadius: 8,
            elevation: 3,
          }}>
            <Text style={{
              fontSize: 22,
              fontWeight: '700',
              color: '#111827',
              marginBottom: 4,
            }}>
              Welcome back
            </Text>
            <Text style={{
              fontSize: 15,
              color: '#6B7280',
              marginBottom: 28,
            }}>
              Sign in to continue
            </Text>

            {/* Email */}
            <Text style={{
              fontSize: 14,
              fontWeight: '600',
              color: '#374151',
              marginBottom: 6,
            }}>
              Email Address
            </Text>
            <TextInput
              value={email}
              onChangeText={(t) => { setEmail(t); setEmailError(''); }}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              returnKeyType="next"
              style={{
                height: 52,
                borderWidth: emailError ? 1.5 : 1,
                borderColor: emailError ? '#EF4444' : '#E5E7EB',
                borderRadius: 10,
                paddingHorizontal: 16,
                fontSize: 16,
                backgroundColor: '#F9FAFB',
                color: '#111827',
                marginBottom: emailError ? 4 : 16,
              }}
            />
            {!!emailError && (
              <Text style={{
                fontSize: 12,
                color: '#EF4444',
                marginBottom: 12,
              }}>
                {emailError}
              </Text>
            )}

            {/* Password */}
            <Text style={{
              fontSize: 14,
              fontWeight: '600',
              color: '#374151',
              marginBottom: 6,
            }}>
              Password
            </Text>
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              height: 52,
              borderWidth: passwordError ? 1.5 : 1,
              borderColor: passwordError ? '#EF4444' : '#E5E7EB',
              borderRadius: 10,
              backgroundColor: '#F9FAFB',
              marginBottom: passwordError ? 4 : 24,
            }}>
              <TextInput
                value={password}
                onChangeText={(t) => { setPassword(t); setPasswordError(''); }}
                placeholder="Enter your password"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoComplete="password"
                returnKeyType="done"
                onSubmitEditing={handleLogin}
                style={{
                  flex: 1,
                  height: '100%',
                  paddingHorizontal: 16,
                  fontSize: 16,
                  color: '#111827',
                }}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={{ paddingHorizontal: 14 }}
              >
                {showPassword ? <EyeOff size={20} color="#6B7280" /> : <Eye size={20} color="#6B7280" />}
              </TouchableOpacity>
            </View>
            {!!passwordError && (
              <Text style={{
                fontSize: 12,
                color: '#EF4444',
                marginBottom: 20,
              }}>
                {passwordError}
              </Text>
            )}

            {/* Sign In button */}
            <TouchableOpacity
              onPress={handleLogin}
              disabled={loading}
              style={{
                height: 52,
                backgroundColor: loading ? '#93C5FD' : '#1A56DB',
                borderRadius: 12,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text style={{
                  color: 'white',
                  fontSize: 16,
                  fontWeight: '600',
                }}>
                  Sign In
                </Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Footer */}
          <Text style={{
            textAlign: 'center',
            color: '#9CA3AF',
            fontSize: 13,
            marginTop: 32,
            lineHeight: 20,
          }}>
            {'Don\'t have an account?\nContact your society secretary to get registered.'}
          </Text>

        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
