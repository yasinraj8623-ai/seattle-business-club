import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publishableKey, supabaseUrl } from "./env";

// Anonymous reads for public pages. No cookies, so those pages can still be cached.
export const publicDb = () => createClient(supabaseUrl(), publishableKey(), { auth: { persistSession: false } });
