// Shared by the admin scripts: a Supabase client with the secret (service role) key from .env.
import { createClient } from "@supabase/supabase-js";

export function fail(message) {
  console.error(`✖ ${message}`);
  process.exit(1);
}

export function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || url.startsWith("paste-")) fail("NEXT_PUBLIC_SUPABASE_URL is missing from .env.");
  if (!key || key.startsWith("paste-")) fail("SUPABASE_SERVICE_ROLE_KEY is missing from .env (Supabase -> Project Settings -> API Keys).");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function findUserByEmail(db, email) {
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) fail(`Couldn't list users: ${error.message}`);
    const hit = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (hit || data.users.length < 1000) return hit ?? null;
  }
}
