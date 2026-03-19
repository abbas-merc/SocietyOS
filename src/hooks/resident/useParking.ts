import { useQuery } from '@tanstack/react-query';
import { getAllBays, getMyParkingLogs } from '@/services/resident/parkingService';
import { useAuthStore } from '@/store/authStore';

export const useParkingBays = () =>
  useQuery({ queryKey: ['parkingBays'], queryFn: getAllBays, staleTime: 30000 });

export const useMyParkingLogs = () => {
  const { user } = useAuthStore();
  return useQuery({
    queryKey: ['parkingLogs', user?.id],
    queryFn: () => getMyParkingLogs(user!.id),
    enabled: !!user,
  });
};
