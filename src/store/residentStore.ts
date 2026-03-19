import { create } from 'zustand';
import { Issue } from '@/types/issue.types';
import { mockIssues } from '@/mocks/issues.mock';

interface ResidentState {
  issues: Issue[];
  setIssues: (issues: Issue[]) => void;
  addIssue: (issue: Issue) => void;
}

export const useResidentStore = create<ResidentState>((set) => ({
  issues: mockIssues,
  setIssues: (issues) => set({ issues }),
  addIssue: (issue) => set((state) => ({ issues: [issue, ...state.issues] })),
}));
