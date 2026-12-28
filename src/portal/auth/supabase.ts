// Loaded only inside /portal (dynamic import in AuthContext), so public pages don't carry it.
// The URL and publishable key are meant to be public. What people can read or change is
// decided by row-level security in the database. Never put a secret key in this repo.
import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  'https://punwhvriokijyigcusfc.supabase.co',
  'sb_publishable_ikbJGoKpyHYt6MOkvLf1dA_U06JTT7M',
  // Implicit flow: an emailed link works even when opened on a different device.
  { auth: { flowType: 'implicit', persistSession: true, detectSessionInUrl: true } },
);
