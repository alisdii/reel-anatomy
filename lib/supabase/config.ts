// Supabase project settings come from .env (never hard-code them).
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

export function isAuthConfigured(): boolean {
  return Boolean(supabaseUrl && supabaseKey) && !supabaseKey.startsWith("paste-") && !supabaseUrl.startsWith("paste-");
}
