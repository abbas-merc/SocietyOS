import { supabase } from '@/services/supabase';

export const getAllBays = async () => {
  const { data, error } = await supabase
    .from('parking_bays')
    .select('*')
    .order('bay_number', { ascending: true });
  if (error) throw error;
  return data ?? [];
};

export const getAllParkingLogs = async () => {
  const { data, error } = await supabase
    .from('parking_logs')
    .select(`
      *,
      bay:parking_bays(bay_number),
      profile:profiles!profile_id(flat_number)
    `)
    .order('entry_time', { ascending: false });
  if (error) throw error;
  return data ?? [];
};

export const getMyParkingLogs = async (profileId: string) => {
  const { data, error } = await supabase
    .from('parking_logs')
    .select('*, bay:parking_bays(bay_number, label)')
    .eq('profile_id', profileId)
    .order('entry_time', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((log: any) => ({
    id: log.id,
    bayNumber: log.bay?.bay_number ?? log.bay_number,
    plate: log.vehicle_reg,
    entryTime: log.entry_time,
    exitTime: log.exit_time,
    nights: log.nights_count,
    amount: log.total_amount ?? 0,
    status: log.status,
    invoiceNumber: log.invoice_number,
  }));
};

export const createParkingLog = async (params: {
  vehicle_reg: string;
  driver_name: string;
  visiting_flat: string;
  vehicle_type: string;
  entry_time: string;
  bay_number: number;
}) => {
  // Step 1: Insert the parking log row first (without profile_id)
  const { data: inserted, error: insertError } = await supabase
    .from('parking_logs')
    .insert({
      vehicle_reg: params.vehicle_reg,
      driver_name: params.driver_name,
      visiting_flat: params.visiting_flat,
      vehicle_type: params.vehicle_type,
      entry_time: params.entry_time,
      bay_number: params.bay_number,
      profile_id: null,
      status: 'active',
      nights_count: 0,
      total_amount: 0,
    })
    .select()
    .single();

  if (insertError) throw insertError;
  if (!inserted) throw new Error('Failed to create parking log');

  // Step 2: Find the profile using ilike for case-insensitive matching
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id')
    .ilike('flat_number', params.visiting_flat)
    .limit(1);

  // Step 3: If a profile is found, update the parking log with profile_id
  if (profiles && profiles.length > 0) {
    const { error: updateError } = await supabase
      .from('parking_logs')
      .update({ profile_id: profiles[0].id })
      .eq('id', inserted.id);

    if (updateError) throw updateError;
  }

  return inserted;
};
