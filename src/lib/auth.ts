import { createClient } from "@/lib/supabase/server";

export type RequireAdminResult =
  | {
      ok: true;
      supabase: Awaited<ReturnType<typeof createClient>>;
      userId: string;
    }
  | {
      ok: false;
      error: string;
      supabase: Awaited<ReturnType<typeof createClient>>;
    };

/** Gate for every mutating server action. Proxy alone is not enough. */
export async function requireAdmin(): Promise<RequireAdminResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      ok: false,
      error: "You must be signed in to do that.",
      supabase,
    };
  }

  return { ok: true, supabase, userId: user.id };
}
