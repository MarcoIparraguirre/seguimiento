import { AppShell } from "@/components/AppShell";
import { PersonDirectoryClient } from "@/components/PersonDirectoryClient";
import { getActiveTeam, getSessionProfile, getVisiblePeople } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function PersonasPage() {
  const { supabase, profile } = await getSessionProfile();
  const [people, team] = await Promise.all([
    getVisiblePeople(supabase),
    getActiveTeam(supabase),
  ]);

  return (
    <AppShell profile={profile}>
      <PersonDirectoryClient profile={profile} people={people} team={team} />
    </AppShell>
  );
}
