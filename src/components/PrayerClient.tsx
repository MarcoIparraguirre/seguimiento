"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { CheckCircle2, Circle, Lock, ShieldCheck } from "lucide-react";
import {
  toggleLeaderPrayerAnsweredAction,
  togglePersonPrayerAnsweredAction,
} from "@/app/actions";
import type {
  LeaderContact,
  Person,
  PersonContact,
  Profile,
} from "@/types/database";
import { formatShortDate, getDisplayName } from "@/lib/format";

interface PrayerClientProps {
  profile: Profile;
  personPrayers: PersonContact[];
  leaderPrayers: LeaderContact[];
  people: Person[];
  team: Profile[];
}

export function PrayerClient({
  profile,
  personPrayers,
  leaderPrayers,
  people,
  team,
}: PrayerClientProps) {
  const isElder = profile.role === "elder";
  const [tab, setTab] = useState<"people" | "leaders">("people");
  const [showAnswered, setShowAnswered] = useState(false);
  const [isPending, startTransition] = useTransition();

  const personMap = new Map(people.map((p) => [p.id, p]));
  const teamMap = new Map(team.map((m) => [m.id, m]));

  const filteredPersonPrayers = personPrayers.filter(
    (p) => p.prayer_answered === showAnswered
  );
  const filteredLeaderPrayers = leaderPrayers.filter(
    (p) => p.prayer_answered === showAnswered
  );

  const togglePerson = (p: PersonContact) => {
    startTransition(async () => {
      await togglePersonPrayerAnsweredAction(
        p.id,
        p.person_id,
        !p.prayer_answered
      );
    });
  };

  const toggleLeader = (p: LeaderContact) => {
    startTransition(async () => {
      await toggleLeaderPrayerAnsweredAction(
        p.id,
        p.leader_id,
        !p.prayer_answered
      );
    });
  };

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#C25934]">
          Intercesión
        </p>
        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1C1917] mt-0.5">
          Motivos de oración
        </h1>
        <p className="text-sm text-[#57534E] mt-1">
          Tener presentes los pedidos de cada semana ayuda a preguntar con interés real en el próximo contacto.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {isElder ? (
          <div className="inline-flex rounded-xl border border-[#E7E2DA] bg-[#FFFFFF] p-1">
            <button
              type="button"
              onClick={() => setTab("people")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                tab === "people"
                  ? "bg-[#FDF1EC] text-[#A84927]"
                  : "text-[#57534E]"
              }`}
            >
              Personas ({personPrayers.filter((p) => !p.prayer_answered).length})
            </button>
            <button
              type="button"
              onClick={() => setTab("leaders")}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                tab === "leaders"
                  ? "bg-[#FDF1EC] text-[#A84927]"
                  : "text-[#57534E]"
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Líderes ({leaderPrayers.filter((p) => !p.prayer_answered).length})
            </button>
          </div>
        ) : (
          <span />
        )}

        <div className="inline-flex rounded-xl border border-[#E7E2DA] bg-[#FFFFFF] p-1">
          <button
            type="button"
            onClick={() => setShowAnswered(false)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              !showAnswered ? "bg-[#F4F0E9] text-[#1C1917]" : "text-[#57534E]"
            }`}
          >
            Activos
          </button>
          <button
            type="button"
            onClick={() => setShowAnswered(true)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              showAnswered ? "bg-[#ECF7F1] text-[#23694B]" : "text-[#57534E]"
            }`}
          >
            Respondidos
          </button>
        </div>
      </div>

      {tab === "people" ? (
        filteredPersonPrayers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D6CFC4] bg-[#FFFFFF] p-8 text-center text-sm text-[#78716C]">
            {showAnswered
              ? "Todavía no hay motivos marcados como respondidos."
              : "No hay motivos de oración activos por ahora."}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredPersonPrayers.map((p) => {
              const person = personMap.get(p.person_id);
              return (
                <div
                  key={p.id}
                  className="rounded-2xl border border-[#E7E2DA] bg-[#FFFFFF] p-4 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {person ? (
                        <Link
                          href={`/personas/${person.id}`}
                          className="font-heading text-sm font-bold text-[#1C1917] hover:text-[#C25934]"
                        >
                          {person.full_name}
                        </Link>
                      ) : (
                        <span className="font-heading text-sm font-bold text-[#1C1917]">
                          Persona
                        </span>
                      )}
                      {p.is_confidential && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FCEEEE] px-2 py-0.5 text-[10px] font-semibold text-[#9E2E2E]">
                          <Lock className="h-2.5 w-2.5" />
                          Confidencial
                        </span>
                      )}
                      <span className="text-xs text-[#78716C]">
                        {formatShortDate(p.contacted_at)}
                      </span>
                    </div>
                    <p
                      className={`text-sm ${
                        p.prayer_answered
                          ? "line-through text-[#78716C]"
                          : "text-[#44403C]"
                      }`}
                    >
                      {p.prayer_request}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => togglePerson(p)}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer ${
                      p.prayer_answered
                        ? "bg-[#ECF7F1] text-[#23694B]"
                        : "border border-[#E7E2DA] bg-[#FAF8F5] text-[#44403C] hover:bg-[#EFEAE2]"
                    }`}
                  >
                    {p.prayer_answered ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <Circle className="h-4 w-4" />
                    )}
                    {p.prayer_answered ? "Respondida" : "Listo"}
                  </button>
                </div>
              );
            })}
          </div>
        )
      ) : filteredLeaderPrayers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D6CFC4] bg-[#FFFFFF] p-8 text-center text-sm text-[#78716C]">
          No hay motivos de oración de líderes en esta vista.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredLeaderPrayers.map((p) => {
            const leader = teamMap.get(p.leader_id);
            return (
              <div
                key={p.id}
                className="rounded-2xl border border-[#E3B7A4] bg-[#FFFCFA] p-4 flex items-start justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/equipo/${p.leader_id}`}
                      className="font-heading text-sm font-bold text-[#1C1917] hover:text-[#C25934]"
                    >
                      {leader ? getDisplayName(leader) : "Líder"}
                    </Link>
                    <span className="text-[11px] font-medium text-[#A84927]">
                      Solo ancianos
                    </span>
                    <span className="text-xs text-[#78716C]">
                      {formatShortDate(p.contacted_at)}
                    </span>
                  </div>
                  <p
                    className={`text-sm ${
                      p.prayer_answered
                        ? "line-through text-[#78716C]"
                        : "text-[#44403C]"
                    }`}
                  >
                    {p.prayer_request}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => toggleLeader(p)}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer ${
                    p.prayer_answered
                      ? "bg-[#ECF7F1] text-[#23694B]"
                      : "border border-[#E7E2DA] bg-white text-[#44403C] hover:bg-[#EFEAE2]"
                  }`}
                >
                  {p.prayer_answered ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <Circle className="h-4 w-4" />
                  )}
                  {p.prayer_answered ? "Respondida" : "Listo"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
