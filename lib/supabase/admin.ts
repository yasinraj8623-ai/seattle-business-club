import "server-only";
import { createClient } from "@supabase/supabase-js";
import { secretKey, supabaseUrl } from "./env";

// Secret key: bypasses row level security. Only for trusted server code.
export const secretDb = () => createClient(supabaseUrl(), secretKey(), { auth: { persistSession: false } });
