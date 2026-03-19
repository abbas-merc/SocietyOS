import { create } from 'zustand';
import { supabase } from '@/services/supabase';

interface User {
  id: string;
  name: string;
  flatNumber: string;
  email: string;
  role: 'resident' | 'committee' | 'admin' | 'support';
  avatarInitials: string;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  loadSession: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<string | null>;
  logout: () => Promise<void>;
}

const buildUser = (profile: any): User => ({
  id: profile.id,
  name: profile.full_name ?? 'Resident',
  flatNumber: profile.flat_number ?? '',
  email: profile.email ?? '',
  role: profile.role ?? 'resident',
  avatarInitials: (profile.full_name ?? 'R')
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase(),
});

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,

  loadSession: async () => {
    try {
      await supabase.auth.signOut();
      set({ user: null, isAuthenticated: false, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  // Called when the user submits the login form.
  // Returns null on success, or an error message string on failure.
  signIn: async (email, password) => {
    try {
      console.log('Attempting sign in for:', email);

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) {
        console.log('Auth error:', error.message);
        return 'Incorrect email or password. Please try again.';
      }

      if (!data.user) {
        console.log('No user returned from auth');
        return 'Login failed. Please try again.';
      }

      console.log('Auth success, user id:', data.user.id);

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single();

      if (profileError) {
        console.log('Profile fetch error:', profileError.message);
        return 'Profile not found. Please contact your society secretary.';
      }

      if (!profile) {
        console.log('Profile is null for id:', data.user.id);
        return 'Profile not found. Please contact your society secretary.';
      }

      console.log('Profile found:', profile.full_name, '| role:', profile.role);

      set({
        user: buildUser(profile),
        isAuthenticated: true,
      });

      return null;
    } catch (e) {
      console.log('Unexpected error:', e);
      return 'Something went wrong. Please try again.';
    }
  },

  // Clears the session from the device and resets the store.
  logout: async () => {
    await supabase.auth.signOut();
    set({ user: null, isAuthenticated: false });
  },
}));
