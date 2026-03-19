import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getMyIssues, getAllIssues, createIssue, updateIssue, deleteIssue, postIssueUpdate } from '@/services/resident/issuesService';
import { useAuthStore } from '@/store/authStore';

export const useMyIssues = (statusFilter?: string) => {
  const { user } = useAuthStore();
  return useQuery({
    queryKey: ['issues', user?.id],
    queryFn: () => getMyIssues(user!.id),
    enabled: !!user,
    select: (data) => statusFilter ? data.filter((i: any) => i.status === statusFilter) : data,
  });
};

export const useCreateIssue = () => {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  return useMutation({
    mutationFn: (issue: any) => createIssue({ ...issue, created_by: user!.id }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['issues', user?.id] }),
  });
};

export const useUpdateIssue = () => {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: { title?: string; description?: string; category?: string; urgency?: string } }) =>
      updateIssue(id, updates),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['issues', user?.id] }),
  });
};

export const useDeleteIssue = () => {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  return useMutation({
    mutationFn: (id: string) => deleteIssue(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['issues', user?.id] }),
  });
};

export const useAllIssues = () => {
  return useQuery({
    queryKey: ['allIssues'],
    queryFn: getAllIssues,
  });
};

export const usePostIssueUpdate = () => {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  return useMutation({
    mutationFn: (params: { issueId: string; message: string }) =>
      postIssueUpdate(params.issueId, user!.id, params.message),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allIssues'] });
      queryClient.invalidateQueries({ queryKey: ['issues'] });
    },
  });
};
