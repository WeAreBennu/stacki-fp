// Submission service for admin management
// Part of Issue #15 - Implement Admin Submission Management

import { supabase } from '@/lib/db/supabase';
import type {
  Submission,
  SubmissionWithUser,
  SubmissionFilters,
  SubmissionListResponse,
  UpdateSubmissionInput,
  BulkUpdateInput,
} from './types';

export async function listSubmissions(
  filters: SubmissionFilters
): Promise<SubmissionListResponse> {
  const page = filters.page || 1;
  const limit = filters.limit || 50;
  const offset = (page - 1) * limit;

  let query = supabase
    .from('build_sheets')
    .select('*', { count: 'exact' });

  if (filters.status && filters.status.length > 0) {
    query = query.in('status', filters.status);
  }

  if (filters.user_id) {
    query = query.eq('user_id', filters.user_id);
  }

  if (filters.date_from) {
    query = query.gte('created_at', filters.date_from);
  }

  if (filters.date_to) {
    query = query.lte('created_at', filters.date_to);
  }

  if (filters.search) {
    query = query.or(`form_data::text.ilike.%${filters.search}%,review_notes.ilike.%${filters.search}%`);
  }

  query = query
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  const { data, error, count } = await query;

  if (error) {
    throw new Error(error.message);
  }

  // Fetch user details for each submission
  const submissions: SubmissionWithUser[] = await Promise.all(
    (data || []).map(async (item: any) => {
      const { data: user } = await supabase
        .from('profiles')
        .select('email, role')
        .eq('id', item.user_id)
        .single();

      let reviewer_email = null;
      if (item.reviewed_by) {
        const { data: reviewer } = await supabase
          .from('profiles')
          .select('email')
          .eq('id', item.reviewed_by)
          .single();
        reviewer_email = reviewer?.email || null;
      }

      return {
        ...item,
        user_email: user?.email || '',
        user_role: user?.role || '',
        reviewer_email,
      };
    })
  );

  return {
    submissions,
    total: count || 0,
    page,
    limit,
    totalPages: Math.ceil((count || 0) / limit),
  };
}

export async function getSubmission(id: string): Promise<SubmissionWithUser | null> {
  const { data, error } = await supabase
    .from('build_sheets')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return null;
    }
    throw new Error(error.message);
  }

  if (!data) {
    return null;
  }

  // Fetch user details
  const { data: user } = await supabase
    .from('profiles')
    .select('email, role')
    .eq('id', data.user_id)
    .single();

  let reviewer_email = null;
  if (data.reviewed_by) {
    const { data: reviewer } = await supabase
      .from('profiles')
      .select('email')
      .eq('id', data.reviewed_by)
      .single();
    reviewer_email = reviewer?.email || null;
  }

  return {
    ...data,
    user_email: user?.email || '',
    user_role: user?.role || '',
    reviewer_email,
  };
}

export async function updateSubmission(
  id: string,
  input: UpdateSubmissionInput
): Promise<Submission> {
  const updateData: any = {
    ...input,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from('build_sheets')
    .update(updateData)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function bulkUpdateSubmissions(input: BulkUpdateInput): Promise<void> {
  const updateData: any = {
    status: input.status,
    updated_at: new Date().toISOString(),
  };

  if (input.review_notes) {
    updateData.review_notes = input.review_notes;
  }

  const { error } = await supabase
    .from('build_sheets')
    .update(updateData)
    .in('id', input.ids);

  if (error) {
    throw new Error(error.message);
  }
}
