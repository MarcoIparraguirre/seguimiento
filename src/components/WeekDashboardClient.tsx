"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  MessageCircle,
  Phone,
  ClipboardPlus,
  Cake,
  AlertCircle,
  Clock,
  CheckCircle2,
  ShieldCheck,
  ChevronRight,
} from "lucide-react";
import type { Person, Profile } from "@/types/database";
import { StatusBadge, VisibilityBadge } from "@/components/Badges";
import { QuickContactModal } from "@/components/QuickContactModal";
import { QuickLeaderContactModal } from "@/components/QuickLeaderContactModal";
import {
  formatRelativeDays,
  formatShortDate,
  formatTelUrl,
  formatWhatsAppUrl,
  getAge,
  getDisplayName,
  getFollowUpUrgency,
  getInitials,
  getUpcomingBirthdayDays,
} from "@/lib/format";

interface WeekDashboardClientProps {
  profile: Profile;
  people: Person[];
  team: Profile[];
}

export function WeekDashboardClient({
  profile,
  people,
  team,
}: WeekDashboardClientProps) {
  const isElder = profile.role === "elder";
  const [scope, setScope] = useState<"mine" | "all">("mine");
  const [activePerson, setActivePerson] = useState<Person | null>(null);
  const [activeLeader, setActiveLeader] = useState<Profile | null>(null);

  const teamById = useMemo(() => {
    const map = new Map<string, Profile>();
    team.forEach((m) => map.set(m.id, m));
    return map;
  }, [team]);

  const scopedPeople = useMemo(() => {
    const hasAssigned = people.some((p) => p.assigned_leader_id === profile.id);
    if (scope === "mine" && hasAssigned) {
      return people.filter((p) => p.assigned_leader_id === profile.id);
    }
    return people;
  }, [people, scope, profile.id]);

  const prioritizedPeople = useMemo(() => {
    const rank = { overdue: 0, due_soon: 1, ok: 2 };
    return [...scopedPeople].sort((a, b) => {
      const ua = getFollowUpUrgency(a.next_follow_up_date);
      const ub = getFollowUpUrgency(b.next_follow_up_date);
      if (rank[ua] !== rank[ub]) return rank[ua] - rank[ub];
      const da = a.next_follow_up_date ?? "0000-01-01";
      const db = b.next_follow_up_date ?? "0000-01-01";
      return da.localeCompare(db);
    });
  }, [scopedPeople]);

  const overdueCount = scopedPeople.filter(
    (p) => getFollowUpUrgency(p.next_follow_up_date) === "overdue"
  ).length;
  const dueSoonCount = scopedPeople.filter(
    (p) => getFollowUpUrgency(p.next_follow_up_date) === "due_soon"
  ).length;

  const upcomingBirthdays = useMemo(() => {
    return people
      .map((p) => ({ person: p, days: getUpcomingBirthdayDays(p.birth_date) }))
      .filter(
        (item): item is { person: Person; days: number } =>
          item.days !== null && item.days <= 14
      )
      .sort((a, b) => a.days - b.days);
  }, [people]);

  const leadersToCare = useMemo(() => {
    if (!isElder) return [];
    return team
      .filter((m) => m.is_active && m.id !== profile.id)
      .sort((a, b) => {
        const da = a.next_follow_up_date ?? "0000-01-01";
        const db = b.next_follow_up_date ?? "0000-01-01";
        return da.localeCompare(db);
      });
  }, [isElder, team, profile.id]);

  const hasAssignedToMe = people.some(
    (p) => p.assigned_leader_id === profile.id
  );

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#C25934]">
            Esta semana en Seguimiento
          </p>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1C1917] mt-0.5">
            Hola, {getDisplayName(profile)}
          </h1>
          <p className="text-sm text-[#57534E] mt-1">
            Prioridad semanal de contactos, cumpleaños y acompañamiento pastoral.
          </p>
        </div>

        {hasAssignedToMe && (
          <div className="inline-flex rounded-xl border border-[#E7E2DA] bg-[#FFFFFF] p-1 self-start">
            <button
              type="button"
              onClick={() => setScope("mine")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                scope === "mine"
                  ? "bg-[#FDF1EC] text-[#A84927]"
                  : "text-[#57534E] hover:text-[#1C1917]"
              }`}
            >
              Mis asignados
            </button>
            <button
              type="button"
              onClick={() => setScope("all")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                scope === "all"
                  ? "bg-[#FDF1EC] text-[#A84927]"
                  : "text-[#57534E] hover:text-[#1C1917]"
              }`}
            >
              Todos
            </button>
          </div>
        )}
      </div>

      {/* Resumen compacto */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-[#E7E2DA] bg-[#FFFFFF] p-3.5 sm:p-4">
          <div className="flex items-center gap-2 text-[#9E2E2E]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="text-xs font-semibold">Atrasados</span>
          </div>
          <p className="font-heading text-2xl font-extrabold text-[#1C1917] mt-1">
            {overdueCount}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E7E2DA] bg-[#FFFFFF] p-3.5 sm:p-4">
          <div className="flex items-center gap-2 text-[#9A6313]">
            <Clock className="h-4 w-4 shrink-0" />
            <span className="text-xs font-semibold">Esta semana</span>
          </div>
          <p className="font-heading text-2xl font-extrabold text-[#1C1917] mt-1">
            {dueSoonCount}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E7E2DA] bg-[#FFFFFF] p-3.5 sm:p-4">
          <div className="flex items-center gap-2 text-[#C25934]">
            <Cake className="h-4 w-4 shrink-0" />
            <span className="text-xs font-semibold">Cumples (14d)</span>
          </div>
          <p className="font-heading text-2xl font-extrabold text-[#1C1917] mt-1">
            {upcomingBirthdays.length}
          </p>
        </div>
      </div>

      {/* Lista priorizada */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg font-bold text-[#1C1917]">
            Seguimiento semanal
          </h2>
          <Link
            href="/personas"
            className="text-xs font-semibold text-[#C25934] hover:text-[#A84927] inline-flex items-center gap-0.5"
          >
            Ver directorio <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {prioritizedPeople.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D6CFC4] bg-[#FFFFFF] p-8 text-center">
            <p className="text-sm font-semibold text-[#1C1917]">
              Todavía no hay personas cargadas.
            </p>
            <p className="text-xs text-[#78716C] mt-1">
              Empezá cargando las primeras fichas desde el directorio para activar tus recordatorios semanales.
            </p>
            <Link
              href="/personas"
              className="inline-flex items-center justify-center rounded-xl bg-[#C25934] px-4 py-2 text-sm font-semibold text-white hover:bg-[#A84927] mt-4"
            >
              Ir a Personas
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-[#EFEAE2] rounded-2xl border border-[#E7E2DA] bg-[#FFFFFF] overflow-hidden">
            {prioritizedPeople.map((person) => {
              const urgency = getFollowUpUrgency(person.next_follow_up_date);
              const age = getAge(person.birth_date);
              const displayName = getDisplayName(person);
              const assignedLeader = person.assigned_leader_id
                ? teamById.get(person.assigned_leader_id)
                : null;
              const waUrl = formatWhatsAppUrl(
                person.phone,
                `Hola ${displayName}! ¿Cómo andás esta semana? Te escribo para saber cómo estás.`
              );
              const telUrl = formatTelUrl(person.phone);

              return (
                <div
                  key={person.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FCFBF9] transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        urgency === "overdue"
                          ? "bg-[#FCEEEE] text-[#9E2E2E]"
                          : urgency === "due_soon"
                          ? "bg-[#FDF6E7] text-[#9A6313]"
                          : "bg-[#ECF7F1] text-[#23694B]"
                      }`}
                    >
                      {getInitials(displayName)}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/personas/${person.id}`}
                          className="font-heading text-sm font-bold text-[#1C1917] hover:text-[#C25934] truncate"
                        >
                          {person.full_name}
                          {person.nickname ? ` (“${person.nickname}”)` : ""}
                        </Link>
                        {age !== null && (
                          <span className="text-xs text-[#78716C]">
                            {age} años
                          </span>
                        )}
                        {person.group_name && (
                          <span className="rounded-md bg-[#F4F0E9] px-2 py-0.5 text-[11px] font-medium text-[#57534E]">
                            {person.group_name}
                          </span>
                        )}
                        <StatusBadge status={person.status} />
                        {isElder && person.visibility !== "all_leaders" && (
                          <VisibilityBadge visibility={person.visibility} />
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-[#57534E]">
                        <span>
                          Último contacto:{" "}
                          <strong className="font-semibold text-[#1C1917]">
                            {formatRelativeDays(person.last_contact_at)}
                          </strong>
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            urgency === "overdue"
                              ? "text-[#9E2E2E]"
                              : urgency === "due_soon"
                              ? "text-[#9A6313]"
                              : "text-[#23694B]"
                          }`}
                        >
                          {urgency === "overdue" ? (
                            <AlertCircle className="h-3 w-3" />
                          ) : urgency === "due_soon" ? (
                            <Clock className="h-3 w-3" />
                          ) : (
                            <CheckCircle2 className="h-3 w-3" />
                          )}
                          Próx.: {formatShortDate(person.next_follow_up_date)}
                        </span>
                        {assignedLeader && (
                          <span className="text-[#78716C]">
                            Ref.: {getDisplayName(assignedLeader)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 sm:shrink-0 pl-13 sm:pl-0">
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center rounded-xl border border-[#BBE2CC] bg-[#ECF7F1] px-2.5 py-2 text-xs font-semibold text-[#23694B] hover:bg-[#DCF1E5]"
                        title="Abrir WhatsApp"
                      >
                        <MessageCircle className="h-4 w-4" />
                      </a>
                    )}
                    {telUrl && (
                      <a
                        href={telUrl}
                        className="inline-flex items-center justify-center rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-2 text-xs font-semibold text-[#44403C] hover:bg-[#F0ECE4]"
                        title="Llamar"
                      >
                        <Phone className="h-4 w-4" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setActivePerson(person)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#C25934] px-3 py-2 text-xs font-semibold text-white hover:bg-[#A84927] cursor-pointer"
                    >
                      <ClipboardPlus className="h-3.5 w-3.5" />
                      Registrar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Sección Anciano: Cuidado a líderes */}
      {isElder && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-lg font-bold text-[#1C1917] inline-flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#C25934]" />
              Cuidado a líderes
            </h2>
            <Link
              href="/equipo"
              className="text-xs font-semibold text-[#C25934] hover:text-[#A84927] inline-flex items-center gap-0.5"
            >
              Ver equipo <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {leadersToCare.length === 0 ? (
            <div className="rounded-2xl border border-[#E7E2DA] bg-[#FFFFFF] p-5 text-sm text-[#57534E]">
              Cuando otros líderes se registren, aparecerán acá para que puedas acompañar su carga y registrar seguimiento privado.
            </div>
          ) : (
            <div className="divide-y divide-[#EFEAE2] rounded-2xl border border-[#E7E2DA] bg-[#FFFFFF] overflow-hidden">
              {leadersToCare.map((member) => {
                const urgency = getFollowUpUrgency(member.next_follow_up_date);
                const displayName = getDisplayName(member);
                const waUrl = formatWhatsAppUrl(
                  member.phone,
                  `Hola ${displayName}! ¿Cómo venís esta semana? ¿Necesitás una mano con algo?`
                );
                return (
                  <div
                    key={member.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <Link
                        href={`/equipo/${member.id}`}
                        className="font-heading text-sm font-bold text-[#1C1917] hover:text-[#C25934]"
                      >
                        {member.full_name}
                      </Link>
                      <p className="text-xs text-[#57534E] mt-0.5">
                        {member.role === "elder" ? "Anciano" : "Líder"} · Último
                        acompañamiento:{" "}
                        <strong className="text-[#1C1917]">
                          {formatRelativeDays(member.last_contact_at)}
                        </strong>{" "}
                        ·{" "}
                        <span
                          className={
                            urgency === "overdue"
                              ? "text-[#9E2E2E] font-medium"
                              : urgency === "due_soon"
                              ? "text-[#9A6313] font-medium"
                              : "text-[#23694B] font-medium"
                          }
                        >
                          Próx.: {formatShortDate(member.next_follow_up_date)}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center rounded-xl border border-[#BBE2CC] bg-[#ECF7F1] px-2.5 py-2 text-xs font-semibold text-[#23694B] hover:bg-[#DCF1E5]"
                          title="WhatsApp"
                        >
                          <MessageCircle className="h-4 w-4" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setActiveLeader(member)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#EFEAE2] cursor-pointer"
                      >
                        <ClipboardPlus className="h-3.5 w-3.5 text-[#C25934]" />
                        Registrar charla
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Próximos cumpleaños */}
      {upcomingBirthdays.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-heading text-lg font-bold text-[#1C1917] inline-flex items-center gap-2">
            <Cake className="h-5 w-5 text-[#C25934]" />
            Próximos cumpleaños
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {upcomingBirthdays.map(({ person, days }) => {
              const displayName = getDisplayName(person);
              const greetingUrl = formatWhatsAppUrl(
                person.phone,
                `¡Feliz cumple ${displayName}! Qué alegría compartir comunidad con vos, que tengas un gran día.`
              );
              return (
                <div
                  key={person.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#E7E2DA] bg-[#FFFFFF] p-4"
                >
                  <div>
                    <Link
                      href={`/personas/${person.id}`}
                      className="font-heading text-sm font-bold text-[#1C1917] hover:text-[#C25934]"
                    >
                      {person.full_name}
                    </Link>
                    <p className="text-xs text-[#57534E] mt-0.5">
                      {days === 0
                        ? "¡Cumple hoy!"
                        : days === 1
                        ? "Cumple mañana"
                        : `En ${days} días`}
                    </p>
                  </div>
                  {greetingUrl && (
                    <a
                      href={greetingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#FDF1EC] px-3 py-2 text-xs font-semibold text-[#A84927] hover:bg-[#FAE3D8]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Saludar
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {activePerson && (
        <QuickContactModal
          personId={activePerson.id}
          personName={activePerson.full_name}
          defaultFrequencyDays={activePerson.follow_up_frequency_days}
          onClose={() => setActivePerson(null)}
        />
      )}

      {activeLeader && (
        <QuickLeaderContactModal
          leaderId={activeLeader.id}
          leaderName={activeLeader.full_name}
          defaultFrequencyDays={activeLeader.follow_up_frequency_days}
          onClose={() => setActiveLeader(null)}
        />
      )}
    </div>
  );
}
