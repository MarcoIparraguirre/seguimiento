import { AppShell } from "@/components/AppShell";
import { WeekDashboardClient } from "@/components/WeekDashboardClient";
import { getActiveTeam, getSessionProfile, getVisiblePeople } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { supabase, profile } = await getSessionProfile();
  const [people, team] = await Promise.all([
    getVisiblePeople(supabase),
    getActiveTeam(supabase),
  ]);

  return (
    <AppShell profile={profile}>
      <WeekDashboardClient profile={profile} people={people} team={team} />
    </AppShell>
  );
}
