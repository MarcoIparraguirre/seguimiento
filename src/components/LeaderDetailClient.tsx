"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  MessageCircle,
  Phone,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  Circle,
} from "lucide-react";
import {
  createLeaderContactAction,
  toggleLeaderPrayerAnsweredAction,
  updateMemberRoleAndStatusAction,
} from "@/app/actions";
import {
  CHANNEL_LABELS,
  ROLE_LABELS,
  type ContactChannel,
  type LeaderContact,
  type Person,
  type Profile,
  type UserRole,
} from "@/types/database";
import { ChannelBadge } from "@/components/Badges";
import {
  addDaysToDateString,
  formatFullDateTime,
  formatRelativeDays,
  formatShortDate,
  formatTelUrl,
  formatWhatsAppUrl,
  getDisplayName,
  getTodayDateString,
} from "@/lib/format";

interface LeaderDetailClientProps {
  elderProfile: Profile;
  member: Profile;
  contacts: LeaderContact[];
  assignedPeople: Person[];
  allElders: Profile[];
}

const CHANNELS: ContactChannel[] = ["whatsapp", "llamada", "presencial", "otro"];

export function LeaderDetailClient({
  elderProfile,
  member,
  contacts,
  assignedPeople,
  allElders,
}: LeaderDetailClientProps) {
  const [role, setRole] = useState<UserRole>(member.role);
  const [isActive, setIsActive] = useState<boolean>(member.is_active);
  const [freqDays, setFreqDays] = useState<number>(member.follow_up_frequency_days);
  const [pastoralNotes, setPastoralNotes] = useState<string>(
    member.pastoral_notes ?? ""
  );
  const [settingsMsg, setSettingsMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [isSavingSettings, startSavingSettings] = useTransition();

  const [channel, setChannel] = useState<ContactChannel>("whatsapp");
  const [contactError, setContactError] = useState<string | null>(null);
  const [contactSuccess, setContactSuccess] = useState(false);
  const [isSavingContact, startSavingContact] = useTransition();

  const elderMap = new Map(allElders.map((e) => [e.id, e]));
  const displayName = getDisplayName(member);
  const waUrl = formatWhatsAppUrl(
    member.phone,
    `Hola ${displayName}! ¿Cómo venís esta semana?`
  );
  const telUrl = formatTelUrl(member.phone);

  const handleSaveSettings = () => {
    setSettingsMsg(null);
    startSavingSettings(async () => {
      const res = await updateMemberRoleAndStatusAction(
        member.id,
        role,
        isActive,
        freqDays,
        pastoralNotes
      );
      if (!res.ok) {
        setSettingsMsg({
          type: "err",
          text: res.error ?? "No se pudo guardar.",
        });
        return;
      }
      setSettingsMsg({ type: "ok", text: "Cambios guardados." });
    });
  };

  const handleCreateContact = (formData: FormData) => {
    setContactError(null);
    setContactSuccess(false);
    formData.set("leader_id", member.id);
    formData.set("channel", channel);

    startSavingContact(async () => {
      const res = await createLeaderContactAction(formData);
      if (!res.ok) {
        setContactError(res.error ?? "No se pudo guardar.");
        return;
      }
      setContactSuccess(true);
      const form = document.getElementById(
        "leader-contact-form"
      ) as HTMLFormElement | null;
      form?.reset();
    });
  };

  const handleTogglePrayer = (contact: LeaderContact) => {
    startSavingContact(async () => {
      await toggleLeaderPrayerAnsweredAction(
        contact.id,
        member.id,
        !contact.prayer_answered
      );
    });
  };

  return (
    <div className="space-y-6">
      <Link
        href="/equipo"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#57534E] hover:text-[#1C1917]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Volver a Equipo
      </Link>

      {/* Cabecera */}
      <div className="rounded-2xl border border-[#E7E2DA] bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading text-2xl font-extrabold text-[#1C1917]">
                {member.full_name}
              </h1>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  member.role === "elder"
                    ? "bg-[#FDF1EC] text-[#A84927]"
                    : "bg-[#ECF7F1] text-[#23694B]"
                }`}
              >
                {ROLE_LABELS[member.role]}
              </span>
            </div>
            <p className="text-sm text-[#57534E] mt-1">
              {member.email} · Último acompañamiento:{" "}
              {formatRelativeDays(member.last_contact_at)} · Próx.:{" "}
              {formatShortDate(member.next_follow_up_date)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {waUrl && (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2E7D5B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#23694B]"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp
            </a>
          )}
          {telUrl && (
            <a
              href={telUrl}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#EFEAE2]"
            >
              <Phone className="h-4 w-4 text-[#C25934]" />
              Llamar
            </a>
          )}
        </div>

        {assignedPeople.length > 0 && (
          <div className="pt-3 border-t border-[#F0ECE4]">
            <p className="text-xs font-semibold text-[#57534E] mb-2">
              Personas a su cargo ({assignedPeople.length}):
            </p>
            <div className="flex flex-wrap gap-2">
              {assignedPeople.map((p) => (
                <Link
                  key={p.id}
                  href={`/personas/${p.id}`}
                  className="rounded-lg border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1 text-xs font-medium text-[#1C1917] hover:border-[#C25934]"
                >
                  {p.full_name}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Configuración pastoral */}
      <section className="rounded-2xl border border-[#E3B7A4] bg-[#FFFCFA] p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[#C25934]" />
          <h2 className="font-heading text-base font-bold text-[#1C1917]">
            Rol y notas pastorales (solo ancianos)
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#57534E] mb-1">
              Rol
            </label>
            <select
              value={role}
              disabled={member.id === elderProfile.id}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="w-full rounded-xl border border-[#E7E2DA] bg-white px-3 py-2 text-sm disabled:opacity-60"
            >
              <option value="leader">Líder</option>
              <option value="elder">Anciano</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#57534E] mb-1">
              Frecuencia de cuidado (días)
            </label>
            <input
              type="number"
              min={1}
              max={90}
              value={freqDays}
              onChange={(e) => setFreqDays(Number(e.target.value) || 14)}
              className="w-full rounded-xl border border-[#E7E2DA] bg-white px-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-end pb-2">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1C1917] cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                disabled={member.id === elderProfile.id}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 accent-[#C25934]"
              />
              Miembro activo
            </label>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#57534E] mb-1">
            Notas pastorales privadas
          </label>
          <textarea
            rows={2}
            value={pastoralNotes}
            onChange={(e) => setPastoralNotes(e.target.value)}
            placeholder="Notas internas visibles únicamente para ancianos..."
            className="w-full rounded-xl border border-[#E7E2DA] bg-white px-3 py-2 text-sm"
          />
        </div>

        {settingsMsg && (
          <p
            className={`rounded-lg px-3 py-2 text-xs font-medium ${
              settingsMsg.type === "ok"
                ? "bg-[#ECF7F1] text-[#23694B]"
                : "bg-[#FCEEEE] text-[#9E2E2E]"
            }`}
          >
            {settingsMsg.text}
          </p>
        )}

        <button
          type="button"
          onClick={handleSaveSettings}
          disabled={isSavingSettings}
          className="inline-flex items-center gap-2 rounded-xl bg-[#C25934] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A84927] disabled:opacity-60 cursor-pointer"
        >
          {isSavingSettings && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Guardar configuración
        </button>
      </section>

      {/* Registrar seguimiento Anciano -> Líder */}
      <section className="rounded-2xl border border-[#E7E2DA] bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
        <h2 className="font-heading text-lg font-bold text-[#1C1917]">
          Registrar acompañamiento a {displayName}
        </h2>

        <form
          id="leader-contact-form"
          action={handleCreateContact}
          className="space-y-4"
        >
          <div className="grid grid-cols-4 gap-2 max-w-md">
            {CHANNELS.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => setChannel(ch)}
                className={`rounded-lg border px-2 py-2 text-xs font-medium cursor-pointer ${
                  channel === ch
                    ? "border-[#C25934] bg-[#FDF1EC] text-[#A84927]"
                    : "border-[#E7E2DA] bg-[#FAF8F5] text-[#57534E]"
                }`}
              >
                {CHANNEL_LABELS[ch]}
              </button>
            ))}
          </div>

          <textarea
            name="summary"
            required
            rows={3}
            placeholder="¿Cómo está llevando el servicio y su vida personal?"
            className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:border-[#C25934] focus:bg-white focus:outline-none"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#57534E] mb-1">
                Motivo de oración
              </label>
              <input
                name="prayer_request"
                type="text"
                placeholder="Opcional..."
                className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#57534E] mb-1">
                Fecha
              </label>
              <input
                name="contacted_at"
                type="date"
                defaultValue={getTodayDateString()}
                className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#57534E] mb-1">
                Próximo acompañamiento
              </label>
              <input
                name="next_follow_up_date"
                type="date"
                defaultValue={addDaysToDateString(member.follow_up_frequency_days)}
                className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-sm"
              />
            </div>
          </div>

          {contactError && (
            <p className="rounded-lg bg-[#FCEEEE] px-3 py-2 text-xs font-medium text-[#9E2E2E]">
              {contactError}
            </p>
          )}
          {contactSuccess && (
            <p className="rounded-lg bg-[#ECF7F1] px-3 py-2 text-xs font-medium text-[#23694B]">
              Acompañamiento guardado.
            </p>
          )}

          <button
            type="submit"
            disabled={isSavingContact}
            className="inline-flex items-center gap-2 rounded-xl bg-[#C25934] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#A84927] disabled:opacity-60 cursor-pointer"
          >
            {isSavingContact && <Loader2 className="h-4 w-4 animate-spin" />}
            Guardar registro
          </button>
        </form>
      </section>

      {/* Historial privado */}
      <section className="space-y-3">
        <h2 className="font-heading text-lg font-bold text-[#1C1917]">
          Historial privado ({contacts.length})
        </h2>
        {contacts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D6CFC4] bg-[#FFFFFF] p-6 text-center text-sm text-[#78716C]">
            Todavía no hay registros de acompañamiento para {displayName}.
          </div>
        ) : (
          <div className="space-y-3">
            {contacts.map((c) => {
              const elder = elderMap.get(c.elder_id);
              return (
                <article
                  key={c.id}
                  className="rounded-2xl border border-[#E7E2DA] bg-[#FFFFFF] p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ChannelBadge channel={c.channel} />
                      <span className="text-xs text-[#78716C]">
                        por {elder ? getDisplayName(elder) : "Anciano"}
                      </span>
                    </div>
                    <time className="text-xs text-[#78716C]">
                      {formatFullDateTime(c.contacted_at)}
                    </time>
                  </div>
                  <p className="text-sm text-[#1C1917] whitespace-pre-line">
                    {c.summary}
                  </p>
                  {c.prayer_request && (
                    <div className="flex items-start justify-between gap-3 rounded-xl bg-[#FAF8F5] border border-[#EFEAE2] px-3 py-2">
                      <div className="text-xs">
                        <span className="font-semibold text-[#C25934] block">
                          Motivo de oración
                        </span>
                        <span
                          className={
                            c.prayer_answered
                              ? "line-through text-[#78716C]"
                              : "text-[#44403C]"
                          }
                        >
                          {c.prayer_request}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleTogglePrayer(c)}
                        className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                          c.prayer_answered
                            ? "bg-[#ECF7F1] text-[#23694B]"
                            : "bg-white border border-[#E7E2DA] text-[#57534E]"
                        }`}
                      >
                        {c.prayer_answered ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <Circle className="h-3.5 w-3.5" />
                        )}
                        {c.prayer_answered ? "Respondida" : "Marcar"}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
