import { isSupabaseConfigured } from "@/lib/supabase/config";
import { LoginClient } from "./LoginClient";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const initialError =
    params.error === "perfil"
      ? "Tu usuario existe, pero todavía no se creó tu perfil en public.profiles. Revisá que el trigger de Supabase esté instalado."
      : undefined;

  return (
    <LoginClient
      supabaseConfigured={isSupabaseConfigured()}
      initialError={initialError}
    />
  );
}
