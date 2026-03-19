import { useQuery } from '@tanstack/react-query';
import { getMyDues, getMyPaymentHistory, getTotalDue } from '@/services/resident/paymentsService';
import { useAuthStore } from '@/store/authStore';

export const useMyDues = () => {
  const { user } = useAuthStore();
  return useQuery({ queryKey: ['dues', user?.id], queryFn: () => getMyDues(user!.id), enabled: !!user });
};

export const useMyPaymentHistory = () => {
  const { user } = useAuthStore();
  return useQuery({ queryKey: ['paymentHistory', user?.id], queryFn: () => getMyPaymentHistory(user!.id), enabled: !!user });
};

export const usePaymentsSummary = () => {
  const { data: dues = [], isLoading: duesLoading } = useMyDues();
  const { data: history = [], isLoading: historyLoading } = useMyPaymentHistory();
  return {
    dues,
    history,
    totalDue: getTotalDue(dues),
    isLoading: duesLoading || historyLoading,
  };
};
