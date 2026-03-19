import { supabase } from '@/services/supabase';

export const getProfile = async (id: string) => {
  const { data, error } = await supabase
    .from('profiles').select('*').eq('id', id).single();
  if (error) throw error;
  return data;
};

export const updateProfile = async (id: string, updates: Record<string, any>) => {
  const { data, error } = await supabase
    .from('profiles').update(updates).eq('id', id).select().single();
  if (error) throw error;
  return data;
};

export const getFamilyMembers = async (profileId: string) => {
  const { data, error } = await supabase
    .from('family_members').select('*').eq('profile_id', profileId)
    .order('created_at');
  if (error) throw error;
  return data ?? [];
};

export const addFamilyMember = async (member: {
  profile_id: string;
  full_name: string;
  relation: string;
  date_of_birth?: string;
}) => {
  const { data, error } = await supabase
    .from('family_members').insert(member).select().single();
  if (error) throw error;
  return data;
};

export const removeFamilyMember = async (id: string) => {
  const { error } = await supabase
    .from('family_members').delete().eq('id', id);
  if (error) throw error;
};

export const getVehicles = async (profileId: string) => {
  const { data, error } = await supabase
    .from('vehicles').select('*')
    .eq('profile_id', profileId)
    .eq('is_active', true);
  if (error) throw error;
  return data ?? [];
};

export const addVehicle = async (vehicle: {
  profile_id: string;
  registration: string;
  vehicle_type: string;
  make_model?: string;
  colour?: string;
}) => {
  const { data, error } = await supabase
    .from('vehicles')
    .insert({ ...vehicle, registration: vehicle.registration.toUpperCase() })
    .select().single();
  if (error) throw error;
  return data;
};

export const removeVehicle = async (id: string) => {
  const { error } = await supabase
    .from('vehicles').update({ is_active: false }).eq('id', id);
  if (error) throw error;
};
