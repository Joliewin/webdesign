import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

let client: SupabaseClient<Database> | undefined;

export function getSupabaseClient() {
  const url = import.meta.env.VITE_SUPABASE_URL ?? '';
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY ?? '';
  if (!url || !anonKey) throw new Error('Staff service is not configured.');
  client ??= createClient<Database>(url, anonKey);
  return client;
}
