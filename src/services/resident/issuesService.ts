import { supabase } from '@/services/supabase';

export const getMyIssues = async (profileId: string) => {
  const { data, error } = await supabase
    .from('issues')
    .select(`
      *,
      issue_updates(
        id, message, created_at,
        author:profiles!author_id(full_name, role)
      )
    `)
    .eq('created_by', profileId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
};

export const updateIssue = async (
  id: string,
  updates: {
    title?: string;
    description?: string;
    category?: string;
    urgency?: string;
    status?: string;
    assigned_to?: string;
  }
) => {
  const { data, error } = await supabase
    .from('issues')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
};

export const deleteIssue = async (id: string) => {
  const { error } = await supabase
    .from('issues')
    .delete()
    .eq('id', id);
  if (error) throw error;
};

export const getAllIssues = async () => {
  const { data, error } = await supabase
    .from('issues')
    .select(`
      *,
      creator:profiles!created_by(full_name, flat_number),
      issue_updates(
        id, message, created_at,
        author:profiles!author_id(full_name, role)
      )
    `)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
};

export const postIssueUpdate = async (issueId: string, authorId: string, message: string) => {
  const { data, error } = await supabase
    .from('issue_updates')
    .insert({ issue_id: issueId, author_id: authorId, message })
    .select()
    .single();
  if (error) throw error;
  return data;
};

export const createIssue = async (issue: {
  title: string;
  description?: string;
  category: string;
  urgency: string;
  created_by: string;
  assigned_to?: string;
  photo_urls?: string[];
}) => {
  const { data, error } = await supabase
    .from('issues')
    .insert({ status: 'open', ...issue })
    .select()
    .single();
  if (error) throw error;
  return data;
};

export const uploadIssueMedia = async (
  issueId: string,
  files: Array<{ uri: string; fileName: string; mimeType: string }>,
): Promise<string[]> => {
  const urls: string[] = [];
  for (const file of files) {
    const ext = file.fileName.split('.').pop() ?? 'jpg';
    const path = `${issueId}/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
    const response = await fetch(file.uri);
    const blob = await response.blob();
    const { error } = await supabase.storage
      .from('issue-photos')
      .upload(path, blob, { contentType: file.mimeType, upsert: false });
    if (error) throw error;
    const { data: { publicUrl } } = supabase.storage
      .from('issue-photos')
      .getPublicUrl(path);
    urls.push(publicUrl);
  }
  return urls;
};

export const updateIssuePhotoUrls = async (id: string, photoUrls: string[]): Promise<void> => {
  const { error } = await supabase
    .from('issues')
    .update({ photo_urls: photoUrls })
    .eq('id', id);
  if (error) throw error;
};
