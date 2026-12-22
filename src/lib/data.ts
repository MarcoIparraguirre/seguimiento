import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Person, Profile } from "@/types/database";

export async function getSessionProfile(): Promise<{
  supabase: Awaited<ReturnType<typeof createClient>>;
  user: { id: string; email?: string };
  profile: Profile;
}> {
  if (!isSupabaseConfigured()) {
    redirect("/login");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  let { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) {
    const { data: ensured, error } = await supabase.rpc("ensure_my_profile", {
      p_full_name:
        typeof user.user_metadata?.full_name === "string"
          ? user.user_metadata.full_name
          : null,
    });
    if (error || !ensured) {
      redirect("/login?error=perfil");
    }
    profile = ensured;
  }

  return {
    supabase,
    user: { id: user.id, email: user.email },
    profile: profile as Profile,
  };
}

export async function getActiveTeam(
  supabase: Awaited<ReturnType<typeof createClient>>
): Promise<Profile[]> {
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .order("role", { ascending: true })
    .order("full_name", { ascending: true });

  return (data ?? []) as Profile[];
}

export async function getVisiblePeople(
  supabase: Awaited<ReturnType<typeof createClient>>
): Promise<Person[]> {
  const { data } = await supabase
    .from("people")
    .select("*")
    .order("next_follow_up_date", { ascending: true, nullsFirst: true })
    .order("full_name", { ascending: true });

  return (data ?? []) as Person[];
}
