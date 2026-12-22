import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { LeaderDetailClient } from "@/components/LeaderDetailClient";
import { getActiveTeam, getSessionProfile } from "@/lib/data";
import type { LeaderContact, Person, Profile } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function EquipoMemberPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase, profile } = await getSessionProfile();

  if (profile.role !== "elder") {
    redirect("/");
  }

  const [memberRes, contactsRes, peopleRes, team] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("leader_contacts")
      .select("*")
      .eq("leader_id", id)
      .order("contacted_at", { ascending: false }),
    supabase
      .from("people")
      .select("*")
      .eq("assigned_leader_id", id)
      .order("full_name", { ascending: true }),
    getActiveTeam(supabase),
  ]);

  if (!memberRes.data) {
    notFound();
  }

  return (
    <AppShell profile={profile}>
      <LeaderDetailClient
        elderProfile={profile}
        member={memberRes.data as Profile}
        contacts={(contactsRes.data ?? []) as LeaderContact[]}
        assignedPeople={(peopleRes.data ?? []) as Person[]}
        allElders={team.filter((m) => m.role === "elder")}
      />
    </AppShell>
  );
}
