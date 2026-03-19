import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getProfile, updateProfile,
  getFamilyMembers, addFamilyMember, removeFamilyMember,
  getVehicles, addVehicle, removeVehicle
} from '@/services/resident/profileService';
import { useAuthStore } from '@/store/authStore';

export const useProfile = () => {
  const { user } = useAuthStore();
  return useQuery({ queryKey: ['profile', user?.id], queryFn: () => getProfile(user!.id), enabled: !!user });
};

export const useUpdateProfile = () => {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  return useMutation({
    mutationFn: (updates: any) => updateProfile(user!.id, updates),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['profile', user?.id] }),
  });
};

export const useFamilyMembers = () => {
  const { user } = useAuthStore();
  return useQuery({ queryKey: ['family', user?.id], queryFn: () => getFamilyMembers(user!.id), enabled: !!user });
};

export const useAddFamilyMember = () => {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  return useMutation({
    mutationFn: (member: any) => addFamilyMember({ ...member, profile_id: user!.id }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['family', user?.id] }),
  });
};

export const useRemoveFamilyMember = () => {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  return useMutation({
    mutationFn: (id: string) => removeFamilyMember(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['family', user?.id] }),
  });
};

export const useVehicles = () => {
  const { user } = useAuthStore();
  return useQuery({ queryKey: ['vehicles', user?.id], queryFn: () => getVehicles(user!.id), enabled: !!user });
};

export const useAddVehicle = () => {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  return useMutation({
    mutationFn: (vehicle: any) => addVehicle({ ...vehicle, profile_id: user!.id }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vehicles', user?.id] }),
  });
};

export const useRemoveVehicle = () => {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  return useMutation({
    mutationFn: (id: string) => removeVehicle(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vehicles', user?.id] }),
  });
};
