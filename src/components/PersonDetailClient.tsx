"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  MessageCircle,
  Phone,
  AtSign,
  Pencil,
  ShieldCheck,
  Lock,
  Trash2,
  Loader2,
  CheckCircle2,
  Circle,
  Cake,
  Briefcase,
  Compass,
  CalendarClock,
} from "lucide-react";
import {
  createPersonContactAction,
  deletePersonAction,
  togglePersonPrayerAnsweredAction,
  updatePersonVisibilityAction,
} from "@/app/actions";
import {
  CHANNEL_LABELS,
  VISIBILITY_DESCRIPTIONS,
  VISIBILITY_LABELS,
  type ContactChannel,
  type Person,
  type PersonContact,
  type PersonVisibility,
  type Profile,
} from "@/types/database";
import {
  ChannelBadge,
  StatusBadge,
  VisibilityBadge,
} from "@/components/Badges";
import { PersonFormModal } from "@/components/PersonFormModal";
import {
  addDaysToDateString,
  formatBirthdayLabel,
  formatFullDateTime,
  formatInstagramUrl,
  formatRelativeDays,
  formatShortDate,
  formatTelUrl,
  formatWhatsAppUrl,
  getAge,
  getDisplayName,
  getTodayDateString,
} from "@/lib/format";

interface PersonDetailClientProps {
  profile: Profile;
  person: Person;
  contacts: PersonContact[];
  team: Profile[];
  grantedLeaderIds: string[];
}

const CHANNELS: ContactChannel[] = ["whatsapp", "llamada", "presencial", "otro"];
const VISIBILITIES: PersonVisibility[] = [
  "all_leaders",
  "specific_leaders",
  "elders_only",
];

export function PersonDetailClient({
  profile,
  person,
  contacts,
  team,
  grantedLeaderIds: initialGrantedIds,
}: PersonDetailClientProps) {
  const isElder = profile.role === "elder";
  const [showEditModal, setShowEditModal] = useState(false);

  const [channel, setChannel] = useState<ContactChannel>("whatsapp");
  const [isConfidential, setIsConfidential] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);
  const [contactSuccess, setContactSuccess] = useState(false);
  const [isSavingContact, startSavingContact] = useTransition();

  const [visibility, setVisibility] = useState<PersonVisibility>(
    person.visibility
  );
  const [assignedLeaderId, setAssignedLeaderId] = useState<string>(
    person.assigned_leader_id ?? ""
  );
  const [grantedIds, setGrantedIds] = useState<string[]>(initialGrantedIds);
  const [visMsg, setVisMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [isSavingVis, startSavingVis] = useTransition();
  const [isDeleting, startDeleting] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const teamById = useMemo(() => {
    const map = new Map<string, Profile>();
    team.forEach((m) => map.set(m.id, m));
    return map;
  }, [team]);

  const activeLeaders = useMemo(
    () => team.filter((m) => m.is_active && m.role === "leader"),
    [team]
  );

  const age = getAge(person.birth_date);
  const displayName = getDisplayName(person);
  const assignedLeader = person.assigned_leader_id
    ? teamById.get(person.assigned_leader_id)
    : null;
  const waUrl = formatWhatsAppUrl(
    person.phone,
    `Hola ${displayName}! ¿Cómo estás esta semana?`
  );
  const telUrl = formatTelUrl(person.phone);
  const igUrl = formatInstagramUrl(person.instagram);

  const handleCreateContact = (formData: FormData) => {
    setContactError(null);
    setContactSuccess(false);
    formData.set("person_id", person.id);
    formData.set("channel", channel);
    formData.set("is_confidential", isConfidential ? "true" : "false");

    startSavingContact(async () => {
      const res = await createPersonContactAction(formData);
      if (!res.ok) {
        setContactError(res.error ?? "No se pudo guardar el contacto.");
        return;
      }
      setContactSuccess(true);
      setIsConfidential(false);
      const form = document.getElementById(
        "person-contact-form"
      ) as HTMLFormElement | null;
      form?.reset();
    });
  };

  const handleToggleGrant = (leaderId: string) => {
    setGrantedIds((prev) =>
      prev.includes(leaderId)
        ? prev.filter((id) => id !== leaderId)
        : [...prev, leaderId]
    );
  };

  const handleSaveVisibility = () => {
    setVisMsg(null);
    startSavingVis(async () => {
      const res = await updatePersonVisibilityAction(
        person.id,
        assignedLeaderId || null,
        visibility,
        visibility === "specific_leaders" ? grantedIds : []
      );
      if (!res.ok) {
        setVisMsg({
          type: "err",
          text: res.error ?? "No se pudo actualizar la visibilidad.",
        });
        return;
      }
      setVisMsg({ type: "ok", text: "Visibilidad y referente actualizados." });
    });
  };

  const handleTogglePrayer = (contact: PersonContact) => {
    startSavingContact(async () => {
      await togglePersonPrayerAnsweredAction(
        contact.id,
        person.id,
        !contact.prayer_answered
      );
    });
  };

  const handleDeletePerson = () => {
    startDeleting(async () => {
      await deletePersonAction(person.id);
    });
  };

  return (
    <div className="space-y-6">
      <Link
        href="/personas"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#57534E] hover:text-[#1C1917]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Volver a Personas
      </Link>

      {/* Cabecera de ficha */}
      <div className="rounded-2xl border border-[#E7E2DA] bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading text-2xl font-extrabold tracking-tight text-[#1C1917]">
                {person.full_name}
              </h1>
              {person.group_name && (
                <span className="rounded-full bg-[#F4F0E9] px-2.5 py-0.5 text-xs font-semibold text-[#44403C]">
                  {person.group_name}
                </span>
              )}
              <StatusBadge status={person.status} />
              {isElder && <VisibilityBadge visibility={person.visibility} />}
            </div>
            <p className="text-sm text-[#57534E] mt-1">
              {person.nickname ? `Le dicen “${person.nickname}”` : ""}
              {person.nickname && age !== null ? " · " : ""}
              {age !== null ? `${age} años` : ""}
              {(person.nickname || age !== null) && assignedLeader ? " · " : ""}
              {assignedLeader
                ? `Referente: ${assignedLeader.full_name}`
                : "Sin referente asignado"}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowEditModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs font-semibold text-[#44403C] hover:bg-[#EFEAE2] self-start cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" />
            Editar datos
          </button>
        </div>

        {/* Acciones rápidas */}
        <div className="flex flex-wrap gap-2">
          {waUrl && (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2E7D5B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#23694B]"
            >
              <MessageCircle className="h-4 w-4" />
              Escribir por WhatsApp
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
          {igUrl && (
            <a
              href={igUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#EFEAE2]"
            >
              <AtSign className="h-4 w-4 text-[#C25934]" />
              {person.instagram}
            </a>
          )}
        </div>

        {/* Datos clave */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-[#F0ECE4] text-xs">
          <div className="flex items-start gap-2">
            <CalendarClock className="h-4 w-4 text-[#C25934] shrink-0 mt-0.5" />
            <div>
              <span className="block text-[#78716C]">Seguimiento</span>
              <span className="font-semibold text-[#1C1917]">
                Últ.: {formatRelativeDays(person.last_contact_at)} · Próx.:{" "}
                {formatShortDate(person.next_follow_up_date)}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <Cake className="h-4 w-4 text-[#C25934] shrink-0 mt-0.5" />
            <div>
              <span className="block text-[#78716C]">Cumpleaños</span>
              <span className="font-semibold text-[#1C1917]">
                {formatBirthdayLabel(person.birth_date)}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <Briefcase className="h-4 w-4 text-[#C25934] shrink-0 mt-0.5" />
            <div>
              <span className="block text-[#78716C]">Ocupación / estudio</span>
              <span className="font-semibold text-[#1C1917]">
                {person.occupation || "—"}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <Compass className="h-4 w-4 text-[#C25934] shrink-0 mt-0.5" />
            <div>
              <span className="block text-[#78716C]">Cómo llegó</span>
              <span className="font-semibold text-[#1C1917]">
                {person.how_they_arrived || "—"}
              </span>
            </div>
          </div>
        </div>

        {person.interests && person.interests.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {person.interests.map((tag) => (
              <span
                key={tag}
                className="rounded-md border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1 text-xs text-[#57534E]"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        {person.general_notes && (
          <div className="rounded-xl bg-[#FAF8F5] border border-[#EFEAE2] p-3 text-sm text-[#44403C]">
            <span className="block text-[11px] font-semibold uppercase tracking-wide text-[#78716C] mb-0.5">
              Notas generales
            </span>
            {person.general_notes}
          </div>
        )}
      </div>

      {/* Panel solo Ancianos: Visibilidad y asignación */}
      {isElder && (
        <section className="rounded-2xl border border-[#E3B7A4] bg-[#FFFCFA] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#C25934]" />
            <div>
              <h2 className="font-heading text-base font-bold text-[#1C1917]">
                Visibilidad y asignación (Ancianos)
              </h2>
              <p className="text-xs text-[#57534E]">
                Decidí quiénes pueden ver esta ficha y su historial de contactos.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#57534E] mb-1.5">
                Líder / referente asignado
              </label>
              <select
                value={assignedLeaderId}
                onChange={(e) => setAssignedLeaderId(e.target.value)}
                className="w-full rounded-xl border border-[#E7E2DA] bg-[#FFFFFF] px-3 py-2 text-sm focus:border-[#C25934] focus:outline-none"
              >
                <option value="">Sin asignar</option>
                {team
                  .filter((m) => m.is_active)
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.full_name} ({m.role === "elder" ? "Anciano" : "Líder"})
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#57534E] mb-1.5">
                ¿Quién puede ver esta ficha?
              </label>
              <div className="space-y-2">
                {VISIBILITIES.map((opt) => (
                  <label
                    key={opt}
                    className={`flex items-start gap-2.5 rounded-xl border p-3 cursor-pointer transition-colors ${
                      visibility === opt
                        ? "border-[#C25934] bg-[#FDF1EC]"
                        : "border-[#E7E2DA] bg-[#FFFFFF]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="visibility_opt"
                      checked={visibility === opt}
                      onChange={() => setVisibility(opt)}
                      className="mt-0.5 accent-[#C25934]"
                    />
                    <span>
                      <span className="block text-xs font-bold text-[#1C1917]">
                        {VISIBILITY_LABELS[opt]}
                      </span>
                      <span className="block text-[11px] text-[#57534E]">
                        {VISIBILITY_DESCRIPTIONS[opt]}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {visibility === "specific_leaders" && (
            <div className="rounded-xl border border-[#E7E2DA] bg-[#FFFFFF] p-4 space-y-2">
              <p className="text-xs font-semibold text-[#1C1917]">
                Líderes autorizados además del referente asignado:
              </p>
              {activeLeaders.length === 0 ? (
                <p className="text-xs text-[#78716C]">
                  Todavía no hay líderes activos registrados.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {activeLeaders.map((leader) => (
                    <label
                      key={leader.id}
                      className="flex items-center gap-2 rounded-lg border border-[#EFEAE2] bg-[#FAF8F5] px-3 py-2 text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={grantedIds.includes(leader.id)}
                        onChange={() => handleToggleGrant(leader.id)}
                        className="accent-[#C25934]"
                      />
                      <span className="font-medium text-[#1C1917]">
                        {leader.full_name}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}

          {visMsg && (
            <p
              className={`rounded-lg px-3 py-2 text-xs font-medium ${
                visMsg.type === "ok"
                  ? "bg-[#ECF7F1] text-[#23694B]"
                  : "bg-[#FCEEEE] text-[#9E2E2E]"
              }`}
            >
              {visMsg.text}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F0E2DB]">
            <button
              type="button"
              onClick={handleSaveVisibility}
              disabled={isSavingVis}
              className="inline-flex items-center gap-2 rounded-xl bg-[#C25934] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A84927] disabled:opacity-60 cursor-pointer"
            >
              {isSavingVis && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Guardar visibilidad y asignación
            </button>

            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9E2E2E] hover:underline cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Eliminar ficha
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#9E2E2E] font-medium">
                  ¿Seguro?
                </span>
                <button
                  type="button"
                  onClick={handleDeletePerson}
                  disabled={isDeleting}
                  className="rounded-lg bg-[#9E2E2E] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#822525] cursor-pointer"
                >
                  {isDeleting ? "Eliminando..." : "Sí, eliminar"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-lg border border-[#E7E2DA] bg-white px-2.5 py-1.5 text-xs font-medium text-[#57534E] cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Registrar nuevo contacto */}
      <section className="rounded-2xl border border-[#E7E2DA] bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
        <h2 className="font-heading text-lg font-bold text-[#1C1917]">
          Registrar contacto
        </h2>

        <form
          id="person-contact-form"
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
            placeholder="Escribí un breve resumen de la charla o mensaje..."
            className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:border-[#C25934] focus:bg-white focus:outline-none"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1">
              <label className="block text-xs font-semibold text-[#57534E] mb-1">
                Motivo de oración
              </label>
              <input
                name="prayer_request"
                type="text"
                placeholder="Opcional..."
                className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-sm focus:border-[#C25934] focus:bg-white focus:outline-none"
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
                className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-sm focus:border-[#C25934] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#57534E] mb-1">
                Próximo recordatorio
              </label>
              <input
                name="next_follow_up_date"
                type="date"
                defaultValue={addDaysToDateString(
                  person.follow_up_frequency_days
                )}
                className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-sm focus:border-[#C25934] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-[#44403C] cursor-pointer">
              <input
                type="checkbox"
                checked={isConfidential}
                onChange={(e) => setIsConfidential(e.target.checked)}
                className="h-4 w-4 accent-[#C25934]"
              />
              <Lock className="h-3.5 w-3.5 text-[#C25934]" />
              Marcar como confidencial (solo vos y ancianos)
            </label>

            <button
              type="submit"
              disabled={isSavingContact}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C25934] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#A84927] disabled:opacity-60 cursor-pointer"
            >
              {isSavingContact && <Loader2 className="h-4 w-4 animate-spin" />}
              Guardar contacto
            </button>
          </div>

          {contactError && (
            <p className="rounded-lg bg-[#FCEEEE] px-3 py-2 text-xs font-medium text-[#9E2E2E]">
              {contactError}
            </p>
          )}
          {contactSuccess && (
            <p className="rounded-lg bg-[#ECF7F1] px-3 py-2 text-xs font-medium text-[#23694B]">
              Contacto registrado. Se actualizó la fecha del próximo recordatorio.
            </p>
          )}
        </form>
      </section>

      {/* Historial */}
      <section className="space-y-3">
        <h2 className="font-heading text-lg font-bold text-[#1C1917]">
          Historial de seguimiento ({contacts.length})
        </h2>

        {contacts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D6CFC4] bg-[#FFFFFF] p-6 text-center text-sm text-[#78716C]">
            Todavía no hay contactos registrados con {displayName}.
          </div>
        ) : (
          <div className="space-y-3">
            {contacts.map((contact) => {
              const author = teamById.get(contact.author_id);
              return (
                <article
                  key={contact.id}
                  className={`rounded-2xl border p-4 space-y-2.5 ${
                    contact.is_confidential
                      ? "border-[#F0C2C2] bg-[#FFFAFA]"
                      : "border-[#E7E2DA] bg-[#FFFFFF]"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <ChannelBadge channel={contact.channel} />
                      {contact.is_confidential && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#F0C2C2] bg-[#FCEEEE] px-2 py-0.5 text-[11px] font-medium text-[#9E2E2E]">
                          <Lock className="h-3 w-3" />
                          Confidencial
                        </span>
                      )}
                      <span className="text-xs text-[#78716C]">
                        por{" "}
                        <strong className="text-[#44403C]">
                          {author ? getDisplayName(author) : "Equipo"}
                        </strong>
                      </span>
                    </div>
                    <time className="text-xs text-[#78716C]">
                      {formatFullDateTime(contact.contacted_at)}
                    </time>
                  </div>

                  <p className="text-sm text-[#1C1917] whitespace-pre-line">
                    {contact.summary}
                  </p>

                  {contact.prayer_request && (
                    <div className="flex items-start justify-between gap-3 rounded-xl bg-[#FAF8F5] border border-[#EFEAE2] px-3 py-2">
                      <div className="text-xs">
                        <span className="font-semibold text-[#C25934] block">
                          Motivo de oración
                        </span>
                        <span
                          className={
                            contact.prayer_answered
                              ? "line-through text-[#78716C]"
                              : "text-[#44403C]"
                          }
                        >
                          {contact.prayer_request}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleTogglePrayer(contact)}
                        className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                          contact.prayer_answered
                            ? "bg-[#ECF7F1] text-[#23694B]"
                            : "bg-white border border-[#E7E2DA] text-[#57534E] hover:bg-[#F4F0E9]"
                        }`}
                      >
                        {contact.prayer_answered ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <Circle className="h-3.5 w-3.5" />
                        )}
                        {contact.prayer_answered ? "Respondida" : "Marcar"}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {showEditModal && (
        <PersonFormModal
          mode="edit"
          person={person}
          team={team}
          currentUserId={profile.id}
          isElder={isElder}
          onClose={() => setShowEditModal(false)}
        />
      )}
    </div>
  );
}
