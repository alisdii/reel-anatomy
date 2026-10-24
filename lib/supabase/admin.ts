import "server-only";
import { createClient } from "@supabase/supabase-js";
import { serviceRoleKey, supabaseUrl } from "./config";

// Acts as the database owner and skips row-level security. Never import this from a Client Component,
// and always check who's asking (requireAdmin, or the signed-in user's own id) before using it.
export function createAdminClient() {
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
