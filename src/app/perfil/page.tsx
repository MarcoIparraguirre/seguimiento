import { AppShell } from "@/components/AppShell";
import { ProfileClient } from "@/components/ProfileClient";
import { getSessionProfile } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function PerfilPage() {
  const { profile } = await getSessionProfile();

  return (
    <AppShell profile={profile}>
      <ProfileClient profile={profile} />
    </AppShell>
  );
}
