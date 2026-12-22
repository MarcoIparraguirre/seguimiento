import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { TeamClient } from "@/components/TeamClient";
import { getActiveTeam, getSessionProfile, getVisiblePeople } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function EquipoPage() {
  const { supabase, profile } = await getSessionProfile();

  if (profile.role !== "elder") {
    redirect("/");
  }

  const [team, people] = await Promise.all([
    getActiveTeam(supabase),
    getVisiblePeople(supabase),
  ]);

  return (
    <AppShell profile={profile}>
      <TeamClient profile={profile} team={team} people={people} />
    </AppShell>
  );
}
