// Supabase project settings come from .env (never hard-code them).
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

export function isAuthConfigured(): boolean {
  return Boolean(supabaseUrl && supabaseKey) && !supabaseKey.startsWith("paste-") && !supabaseUrl.startsWith("paste-");
}

// Server-only. Bypasses row-level security, so it's used only for admin work and usage tracking.
export const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

export function isAdminConfigured(): boolean {
  return isAuthConfigured() && Boolean(serviceRoleKey) && !serviceRoleKey.startsWith("paste-");
}
