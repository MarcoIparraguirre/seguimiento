import { notFound } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { PersonDetailClient } from "@/components/PersonDetailClient";
import { getActiveTeam, getSessionProfile } from "@/lib/data";
import type { Person, PersonContact } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function PersonDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase, profile } = await getSessionProfile();

  const [personRes, contactsRes, team, grantsRes] = await Promise.all([
    supabase.from("people").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("person_contacts")
      .select("*")
      .eq("person_id", id)
      .order("contacted_at", { ascending: false }),
    getActiveTeam(supabase),
    profile.role === "elder"
      ? supabase
          .from("person_visibility_grants")
          .select("leader_id")
          .eq("person_id", id)
      : Promise.resolve({ data: [] as { leader_id: string }[] }),
  ]);

  if (!personRes.data) {
    notFound();
  }

  return (
    <AppShell profile={profile}>
      <PersonDetailClient
        profile={profile}
        person={personRes.data as Person}
        contacts={(contactsRes.data ?? []) as PersonContact[]}
        team={team}
        grantedLeaderIds={(grantsRes.data ?? []).map((g) => g.leader_id)}
      />
    </AppShell>
  );
}
