"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ShieldCheck,
  MessageCircle,
  Phone,
  ClipboardPlus,
  ChevronRight,
  Users,
} from "lucide-react";
import type { Person, Profile } from "@/types/database";
import { ROLE_LABELS } from "@/types/database";
import { QuickLeaderContactModal } from "@/components/QuickLeaderContactModal";
import {
  formatRelativeDays,
  formatShortDate,
  formatTelUrl,
  formatWhatsAppUrl,
  getDisplayName,
  getFollowUpUrgency,
  getInitials,
} from "@/lib/format";

interface TeamClientProps {
  profile: Profile;
  team: Profile[];
  people: Person[];
}

export function TeamClient({ profile, team, people }: TeamClientProps) {
  const [activeLeader, setActiveLeader] = useState<Profile | null>(null);

  const countByLeader = new Map<string, number>();
  people.forEach((p) => {
    if (p.assigned_leader_id) {
      countByLeader.set(
        p.assigned_leader_id,
        (countByLeader.get(p.assigned_leader_id) ?? 0) + 1
      );
    }
  });

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#C25934] inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5" />
          Solo ancianos
        </p>
        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1C1917] mt-0.5">
          Equipo y cuidado a líderes
        </h1>
        <p className="text-sm text-[#57534E] mt-1">
          Acompañá cómo está llevando la carga cada líder, ajustá roles y registrá charlas privadas.
        </p>
      </div>

      <div className="divide-y divide-[#EFEAE2] rounded-2xl border border-[#E7E2DA] bg-[#FFFFFF] overflow-hidden">
        {team.map((member) => {
          const isMe = member.id === profile.id;
          const displayName = getDisplayName(member);
          const count = countByLeader.get(member.id) ?? 0;
          const urgency = getFollowUpUrgency(member.next_follow_up_date);
          const waUrl = formatWhatsAppUrl(
            member.phone,
            `Hola ${displayName}! ¿Cómo venís esta semana?`
          );
          const telUrl = formatTelUrl(member.phone);

          return (
            <div
              key={member.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3 min-w-0">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F4F0E9] text-xs font-bold text-[#44403C]">
                  {getInitials(displayName)}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/equipo/${member.id}`}
                      className="font-heading text-sm font-bold text-[#1C1917] hover:text-[#C25934]"
                    >
                      {member.full_name}
                      {isMe ? " (vos)" : ""}
                    </Link>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        member.role === "elder"
                          ? "bg-[#FDF1EC] text-[#A84927]"
                          : "bg-[#ECF7F1] text-[#23694B]"
                      }`}
                    >
                      {ROLE_LABELS[member.role]}
                    </span>
                    {!member.is_active && (
                      <span className="rounded-full bg-[#EFEAE2] px-2 py-0.5 text-[11px] font-medium text-[#78716C]">
                        Inactivo
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-[#57534E]">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3 w-3 text-[#78716C]" />
                      {count} persona{count === 1 ? "" : "s"} a cargo
                    </span>
                    <span>
                      Último cuidado: {formatRelativeDays(member.last_contact_at)}
                    </span>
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
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pl-13 sm:pl-0">
                {waUrl && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center rounded-xl border border-[#BBE2CC] bg-[#ECF7F1] p-2 text-[#23694B] hover:bg-[#DCF1E5]"
                    title="WhatsApp"
                  >
                    <MessageCircle className="h-4 w-4" />
                  </a>
                )}
                {telUrl && (
                  <a
                    href={telUrl}
                    className="inline-flex items-center justify-center rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-2 text-[#44403C] hover:bg-[#EFEAE2]"
                    title="Llamar"
                  >
                    <Phone className="h-4 w-4" />
                  </a>
                )}
                {!isMe && (
                  <button
                    type="button"
                    onClick={() => setActiveLeader(member)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#C25934] px-3 py-2 text-xs font-semibold text-white hover:bg-[#A84927] cursor-pointer"
                  >
                    <ClipboardPlus className="h-3.5 w-3.5" />
                    Seguimiento
                  </button>
                )}
                <Link
                  href={`/equipo/${member.id}`}
                  className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#57534E] hover:text-[#1C1917] px-1"
                >
                  Ver <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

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
