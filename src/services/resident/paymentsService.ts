import { supabase } from '@/services/supabase';

export const getMyDues = async (profileId: string) => {
  const { data, error } = await supabase
    .from('payment_dues')
    .select('*')
    .eq('profile_id', profileId)
    .neq('status', 'paid')
    .order('due_date', { ascending: true });
  if (error) throw error;
  return data ?? [];
};

export const getMyPaymentHistory = async (profileId: string) => {
  const { data, error } = await supabase
    .from('payment_history')
    .select('*')
    .eq('profile_id', profileId)
    .order('paid_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
};

export const getTotalDue = (dues: any[]): number =>
  dues.reduce((sum, due) => sum + Number(due.amount), 0);
