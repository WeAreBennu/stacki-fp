// Resolves a submission's reviewed_by id to the reviewer's email, for the
// internal PDF copy's "Reviewed by" line. Never throws: a lookup failure
// should not block the download, it should just print nothing.
import { createServerClient } from '@/lib/db/supabase';

const supabase = createServerClient();

export async function lookupReviewerEmail(reviewedBy: string | null | undefined): Promise<string | null> {
  if (!reviewedBy) return null;

  const { data } = await supabase.from('profiles').select('email').eq('id', reviewedBy).single();
  return data?.email ?? null;
}
