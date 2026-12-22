"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { parseInterestsInput, addDaysToDateString } from "@/lib/format";
import type {
  ContactChannel,
  PersonStatus,
  PersonVisibility,
  UserRole,
} from "@/types/database";

export interface ActionResult {
  ok: boolean;
  error?: string;
  id?: string;
}

const VALID_STATUSES: PersonStatus[] = [
  "nuevo",
  "activo",
  "intermitente",
  "desconectado",
];
const VALID_VISIBILITIES: PersonVisibility[] = [
  "all_leaders",
  "specific_leaders",
  "elders_only",
];
const VALID_CHANNELS: ContactChannel[] = [
  "whatsapp",
  "llamada",
  "presencial",
  "otro",
];

function cleanOptional(value: FormDataEntryValue | null): string | null {
  const str = String(value ?? "").trim();
  return str.length > 0 ? str : null;
}

function parsePositiveInt(
  value: FormDataEntryValue | null,
  fallback: number
): number {
  const n = Number.parseInt(String(value ?? ""), 10);
  if (Number.isNaN(n) || n <= 0) return fallback;
  return Math.min(n, 365);
}

// ============================================================================
// Autenticación
// ============================================================================

export async function signInAction(formData: FormData): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase no está configurado todavía." };
  }

  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { ok: false, error: "Ingresá tu email y contraseña." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return {
      ok: false,
      error:
        error.message === "Invalid login credentials"
          ? "Email o contraseña incorrectos."
          : error.message,
    };
  }

  await supabase.rpc("ensure_my_profile", { p_full_name: null });

  revalidatePath("/", "layout");
  redirect("/");
}

export async function signUpAction(formData: FormData): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase no está configurado todavía." };
  }

  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!fullName || !email || password.length < 6) {
    return {
      ok: false,
      error:
        "Completá tu nombre, email y una contraseña de al menos 6 caracteres.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
    },
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  if (data.session) {
    await supabase.rpc("ensure_my_profile", { p_full_name: fullName });
    revalidatePath("/", "layout");
    redirect("/");
  }

  return {
    ok: true,
    error:
      "Cuenta creada. Si tenés verificación de email activa en Supabase, confirmá tu correo para ingresar.",
  };
}

export async function signOutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}

// ============================================================================
// Personas
// ============================================================================

export async function createPersonAction(
  formData: FormData
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Sesión expirada." };

  const { data: me } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  const isElder = me?.role === "elder";

  const fullName = String(formData.get("full_name") ?? "").trim();
  if (!fullName) {
    return { ok: false, error: "El nombre completo es obligatorio." };
  }

  const rawStatus = String(formData.get("status") ?? "nuevo") as PersonStatus;
  const status = VALID_STATUSES.includes(rawStatus) ? rawStatus : "nuevo";

  const rawVisibility = String(
    formData.get("visibility") ?? "all_leaders"
  ) as PersonVisibility;
  const visibility: PersonVisibility =
    isElder && VALID_VISIBILITIES.includes(rawVisibility)
      ? rawVisibility
      : "all_leaders";

  const frequencyDays = parsePositiveInt(
    formData.get("follow_up_frequency_days"),
    7
  );
  const nextFollowUpDate =
    cleanOptional(formData.get("next_follow_up_date")) ??
    addDaysToDateString(frequencyDays);

  const assignedLeaderId =
    cleanOptional(formData.get("assigned_leader_id")) ?? user.id;

  const interests = parseInterestsInput(String(formData.get("interests") ?? ""));

  const { data, error } = await supabase
    .from("people")
    .insert({
      full_name: fullName,
      nickname: cleanOptional(formData.get("nickname")),
      birth_date: cleanOptional(formData.get("birth_date")),
      phone: cleanOptional(formData.get("phone")),
      instagram: cleanOptional(formData.get("instagram")),
      group_name: cleanOptional(formData.get("group_name")),
      occupation: cleanOptional(formData.get("occupation")),
      interests,
      how_they_arrived: cleanOptional(formData.get("how_they_arrived")),
      status,
      assigned_leader_id: assignedLeaderId,
      visibility,
      follow_up_frequency_days: frequencyDays,
      next_follow_up_date: nextFollowUpDate,
      general_notes: cleanOptional(formData.get("general_notes")),
      created_by: user.id,
    })
    .select("id")
    .single();

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/");
  revalidatePath("/personas");
  return { ok: true, id: data.id };
}

export async function updatePersonAction(
  personId: string,
  formData: FormData
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Sesión expirada." };

  const fullName = String(formData.get("full_name") ?? "").trim();
  if (!fullName) {
    return { ok: false, error: "El nombre completo es obligatorio." };
  }

  const rawStatus = String(formData.get("status") ?? "activo") as PersonStatus;
  const status = VALID_STATUSES.includes(rawStatus) ? rawStatus : "activo";

  const frequencyDays = parsePositiveInt(
    formData.get("follow_up_frequency_days"),
    7
  );

  const interests = parseInterestsInput(String(formData.get("interests") ?? ""));

  const payload: Record<string, unknown> = {
    full_name: fullName,
    nickname: cleanOptional(formData.get("nickname")),
    birth_date: cleanOptional(formData.get("birth_date")),
    phone: cleanOptional(formData.get("phone")),
    instagram: cleanOptional(formData.get("instagram")),
    group_name: cleanOptional(formData.get("group_name")),
    occupation: cleanOptional(formData.get("occupation")),
    interests,
    how_they_arrived: cleanOptional(formData.get("how_they_arrived")),
    status,
    follow_up_frequency_days: frequencyDays,
    next_follow_up_date: cleanOptional(formData.get("next_follow_up_date")),
    general_notes: cleanOptional(formData.get("general_notes")),
  };

  if (formData.has("assigned_leader_id")) {
    payload.assigned_leader_id = cleanOptional(
      formData.get("assigned_leader_id")
    );
  }

  const { error } = await supabase
    .from("people")
    .update(payload)
    .eq("id", personId);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/");
  revalidatePath("/personas");
  revalidatePath(`/personas/${personId}`);
  return { ok: true };
}

export async function updatePersonVisibilityAction(
  personId: string,
  assignedLeaderId: string | null,
  visibility: PersonVisibility,
  grantedLeaderIds: string[]
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Sesión expirada." };

  const { data: me } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (me?.role !== "elder") {
    return {
      ok: false,
      error: "Solo los ancianos pueden modificar la visibilidad.",
    };
  }

  if (!VALID_VISIBILITIES.includes(visibility)) {
    return { ok: false, error: "Nivel de visibilidad inválido." };
  }

  const { error: updateError } = await supabase
    .from("people")
    .update({
      assigned_leader_id: assignedLeaderId,
      visibility,
    })
    .eq("id", personId);

  if (updateError) {
    return { ok: false, error: updateError.message };
  }

  const { error: deleteError } = await supabase
    .from("person_visibility_grants")
    .delete()
    .eq("person_id", personId);

  if (deleteError) {
    return { ok: false, error: deleteError.message };
  }

  if (visibility === "specific_leaders" && grantedLeaderIds.length > 0) {
    const uniqueLeaders = Array.from(new Set(grantedLeaderIds));
    const rows = uniqueLeaders.map((leaderId) => ({
      person_id: personId,
      leader_id: leaderId,
      granted_by: user.id,
    }));
    const { error: insertError } = await supabase
      .from("person_visibility_grants")
      .insert(rows);

    if (insertError) {
      return { ok: false, error: insertError.message };
    }
  }

  revalidatePath("/");
  revalidatePath("/personas");
  revalidatePath(`/personas/${personId}`);
  return { ok: true };
}

export async function deletePersonAction(
  personId: string
): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("people").delete().eq("id", personId);
  if (error) {
    return { ok: false, error: error.message };
  }
  revalidatePath("/");
  revalidatePath("/personas");
  redirect("/personas");
}

// ============================================================================
// Contactos de personas y motivos de oración
// ============================================================================

export async function createPersonContactAction(
  formData: FormData
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Sesión expirada." };

  const personId = String(formData.get("person_id") ?? "").trim();
  const summary = String(formData.get("summary") ?? "").trim();
  if (!personId || !summary) {
    return { ok: false, error: "Escribí un breve resumen del contacto." };
  }

  const rawChannel = String(
    formData.get("channel") ?? "whatsapp"
  ) as ContactChannel;
  const channel = VALID_CHANNELS.includes(rawChannel) ? rawChannel : "whatsapp";

  const contactedAtRaw = cleanOptional(formData.get("contacted_at"));
  const contactedAt = contactedAtRaw
    ? new Date(`${contactedAtRaw}T12:00:00`).toISOString()
    : new Date().toISOString();

  const isConfidential = formData.get("is_confidential") === "true";

  const { error } = await supabase.from("person_contacts").insert({
    person_id: personId,
    author_id: user.id,
    contacted_at: contactedAt,
    channel,
    summary,
    prayer_request: cleanOptional(formData.get("prayer_request")),
    is_confidential: isConfidential,
    next_follow_up_date: cleanOptional(formData.get("next_follow_up_date")),
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/");
  revalidatePath("/personas");
  revalidatePath(`/personas/${personId}`);
  revalidatePath("/oracion");
  return { ok: true };
}

export async function togglePersonPrayerAnsweredAction(
  contactId: string,
  personId: string,
  answered: boolean
): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("person_contacts")
    .update({ prayer_answered: answered })
    .eq("id", contactId);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/oracion");
  revalidatePath(`/personas/${personId}`);
  return { ok: true };
}

// ============================================================================
// Cuidado pastoral Anciano -> Líder
// ============================================================================

export async function createLeaderContactAction(
  formData: FormData
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Sesión expirada." };

  const leaderId = String(formData.get("leader_id") ?? "").trim();
  const summary = String(formData.get("summary") ?? "").trim();
  if (!leaderId || !summary) {
    return { ok: false, error: "Escribí un breve resumen del seguimiento." };
  }

  const rawChannel = String(
    formData.get("channel") ?? "whatsapp"
  ) as ContactChannel;
  const channel = VALID_CHANNELS.includes(rawChannel) ? rawChannel : "whatsapp";

  const contactedAtRaw = cleanOptional(formData.get("contacted_at"));
  const contactedAt = contactedAtRaw
    ? new Date(`${contactedAtRaw}T12:00:00`).toISOString()
    : new Date().toISOString();

  const { error } = await supabase.from("leader_contacts").insert({
    leader_id: leaderId,
    elder_id: user.id,
    contacted_at: contactedAt,
    channel,
    summary,
    prayer_request: cleanOptional(formData.get("prayer_request")),
    next_follow_up_date: cleanOptional(formData.get("next_follow_up_date")),
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/");
  revalidatePath("/equipo");
  revalidatePath(`/equipo/${leaderId}`);
  revalidatePath("/oracion");
  return { ok: true };
}

export async function toggleLeaderPrayerAnsweredAction(
  contactId: string,
  leaderId: string,
  answered: boolean
): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("leader_contacts")
    .update({ prayer_answered: answered })
    .eq("id", contactId);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/oracion");
  revalidatePath(`/equipo/${leaderId}`);
  return { ok: true };
}

export async function updateMemberRoleAndStatusAction(
  memberId: string,
  role: UserRole,
  isActive: boolean,
  followUpFrequencyDays: number,
  pastoralNotes: string | null
): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      role,
      is_active: isActive,
      follow_up_frequency_days: Math.max(1, Math.min(365, followUpFrequencyDays)),
      pastoral_notes: pastoralNotes?.trim() || null,
    })
    .eq("id", memberId);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/");
  revalidatePath("/equipo");
  revalidatePath(`/equipo/${memberId}`);
  return { ok: true };
}

// ============================================================================
// Perfil propio
// ============================================================================

export async function updateOwnProfileAction(
  formData: FormData
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Sesión expirada." };

  const fullName = String(formData.get("full_name") ?? "").trim();
  if (!fullName) {
    return { ok: false, error: "Tu nombre no puede estar vacío." };
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: fullName,
      nickname: cleanOptional(formData.get("nickname")),
      phone: cleanOptional(formData.get("phone")),
      instagram: cleanOptional(formData.get("instagram")),
      birth_date: cleanOptional(formData.get("birth_date")),
    })
    .eq("id", user.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/", "layout");
  revalidatePath("/perfil");
  return { ok: true };
}
