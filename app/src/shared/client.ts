// Lemuria Worlds does not call Playground's data API directly. Platform features that relied on it
// (world drafts, shared worlds, social rooms in the database) show their offline preview instead.
// Sign-in and realtime rooms go through the plug in src/plugs/playground-auth.ts.
import type {SupabaseClient} from '@supabase/supabase-js';
export const backend: SupabaseClient | null = null;
