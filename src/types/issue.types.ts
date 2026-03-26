export type IssueStatus = 'open' | 'in_progress' | 'resolved' | 'closed';
export type IssueUrgency = 'low' | 'medium' | 'high' | 'urgent';
export type IssueCategory = 'maintenance' | 'cleaning' | 'security' | 'utilities' | 'admin' | 'other';

export interface IssueUpdate {
  id: string;
  message: string;
  authorName: string;
  authorRole: string;
  timestamp: string;
}

export interface Issue {
  id: string;
  title: string;
  description: string;
  category: IssueCategory;
  urgency: IssueUrgency;
  status: IssueStatus;
  dateCreated: string;
  updatedAt?: string;
  createdBy: string;
  assignedTo?: string;
  updates: IssueUpdate[];
  photos?: string[];
}
