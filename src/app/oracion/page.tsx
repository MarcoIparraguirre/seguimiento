import { AppShell } from "@/components/AppShell";
import { PrayerClient } from "@/components/PrayerClient";
import { getActiveTeam, getSessionProfile, getVisiblePeople } from "@/lib/data";
import type { LeaderContact, PersonContact } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function OracionPage() {
  const { supabase, profile } = await getSessionProfile();

  const [personPrayersRes, leaderPrayersRes, people, team] = await Promise.all([
    supabase
      .from("person_contacts")
      .select("*")
      .not("prayer_request", "is", null)
      .order("contacted_at", { ascending: false }),
    profile.role === "elder"
      ? supabase
          .from("leader_contacts")
          .select("*")
          .not("prayer_request", "is", null)
          .order("contacted_at", { ascending: false })
      : Promise.resolve({ data: [] as LeaderContact[] }),
    getVisiblePeople(supabase),
    getActiveTeam(supabase),
  ]);

  return (
    <AppShell profile={profile}>
      <PrayerClient
        profile={profile}
        personPrayers={(personPrayersRes.data ?? []) as PersonContact[]}
        leaderPrayers={(leaderPrayersRes.data ?? []) as LeaderContact[]}
        people={people}
        team={team}
      />
    </AppShell>
  );
}
