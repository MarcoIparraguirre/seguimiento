"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Search, MessageCircle, ChevronRight } from "lucide-react";
import type { Person, PersonStatus, Profile } from "@/types/database";
import { StatusBadge, VisibilityBadge } from "@/components/Badges";
import { PersonFormModal } from "@/components/PersonFormModal";
import {
  formatRelativeDays,
  formatWhatsAppUrl,
  getAge,
  getDisplayName,
  getInitials,
} from "@/lib/format";

interface PersonDirectoryClientProps {
  profile: Profile;
  people: Person[];
  team: Profile[];
}

type FilterKey = "all" | "mine" | PersonStatus;

export function PersonDirectoryClient({
  profile,
  people,
  team,
}: PersonDirectoryClientProps) {
  const router = useRouter();
  const isElder = profile.role === "elder";
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [groupFilter, setGroupFilter] = useState<string>("all");
  const [showCreateModal, setShowCreateModal] = useState(false);

  const teamById = useMemo(() => {
    const map = new Map<string, Profile>();
    team.forEach((m) => map.set(m.id, m));
    return map;
  }, [team]);

  const availableGroups = useMemo(() => {
    return Array.from(
      new Set(
        people
          .map((p) => p.group_name?.trim())
          .filter((g): g is string => Boolean(g))
      )
    ).sort((a, b) => a.localeCompare(b));
  }, [people]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return people.filter((person) => {
      if (filter === "mine" && person.assigned_leader_id !== profile.id) {
        return false;
      }
      if (filter !== "all" && filter !== "mine" && person.status !== filter) {
        return false;
      }
      if (
        groupFilter !== "all" &&
        (person.group_name?.trim() ?? "") !== groupFilter
      ) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        person.full_name,
        person.nickname ?? "",
        person.group_name ?? "",
        person.occupation ?? "",
        ...(person.interests ?? []),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [people, search, filter, groupFilter, profile.id]);

  const filterButtons: { key: FilterKey; label: string }[] = [
    { key: "all", label: `Todos (${people.length})` },
    {
      key: "mine",
      label: `Mis asignados (${
        people.filter((p) => p.assigned_leader_id === profile.id).length
      })`,
    },
    { key: "nuevo", label: "Nuevos" },
    { key: "intermitente", label: "Intermitentes" },
    { key: "desconectado", label: "Desconectados" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#C25934]">
            Directorio
          </p>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1C1917] mt-0.5">
            Personas
          </h1>
          <p className="text-sm text-[#57534E] mt-1">
            {isElder
              ? "Ves a todas las personas, incluyendo fichas con visibilidad restringida."
              : "Las personas que acompañás aparecen destacadas. Podés ver a quienes están habilitados para todo el equipo."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C25934] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#A84927] self-start sm:self-auto cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Nueva persona
        </button>
      </div>

      {/* Búsqueda y filtros */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre, apodo, grupo, ocupación o interés..."
              className="w-full rounded-xl border border-[#E7E2DA] bg-[#FFFFFF] pl-10 pr-4 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#C25934] focus:outline-none"
            />
          </div>

          {availableGroups.length > 0 && (
            <select
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
              className="rounded-xl border border-[#E7E2DA] bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#1C1917] focus:border-[#C25934] focus:outline-none"
              aria-label="Filtrar por grupo"
            >
              <option value="all">Todos los grupos</option>
              {availableGroups.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {filterButtons.map((btn) => (
            <button
              key={btn.key}
              type="button"
              onClick={() => setFilter(btn.key)}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                filter === btn.key
                  ? "border-[#C25934] bg-[#FDF1EC] text-[#A84927]"
                  : "border-[#E7E2DA] bg-[#FFFFFF] text-[#57534E] hover:bg-[#F5F2EC]"
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Listado */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D6CFC4] bg-[#FFFFFF] p-8 text-center">
          <p className="text-sm font-semibold text-[#1C1917]">
            No hay personas que coincidan con este filtro.
          </p>
          <p className="text-xs text-[#78716C] mt-1">
            Probá cambiar la búsqueda o agregá una nueva ficha.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filtered.map((person) => {
            const isMine = person.assigned_leader_id === profile.id;
            const age = getAge(person.birth_date);
            const displayName = getDisplayName(person);
            const leader = person.assigned_leader_id
              ? teamById.get(person.assigned_leader_id)
              : null;
            const waUrl = formatWhatsAppUrl(person.phone);

            return (
              <div
                key={person.id}
                className={`rounded-2xl border bg-[#FFFFFF] p-4 flex flex-col justify-between gap-3 transition-colors ${
                  isMine
                    ? "border-[#E3B7A4] ring-1 ring-[#FDF1EC]"
                    : "border-[#E7E2DA]"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F4F0E9] text-xs font-bold text-[#44403C]">
                      {getInitials(displayName)}
                    </span>
                    <div className="min-w-0">
                      <Link
                        href={`/personas/${person.id}`}
                        className="font-heading text-sm font-bold text-[#1C1917] hover:text-[#C25934] block truncate"
                      >
                        {person.full_name}
                      </Link>
                      <p className="text-xs text-[#78716C]">
                        {person.nickname ? `“${person.nickname}”` : ""}
                        {person.nickname && age !== null ? " · " : ""}
                        {age !== null ? `${age} años` : ""}
                        {!person.nickname && age === null
                          ? person.occupation || "Sin datos extra"
                          : ""}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={person.status} />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {isMine && (
                    <span className="rounded-full bg-[#FDF1EC] px-2 py-0.5 text-[11px] font-semibold text-[#A84927]">
                      Tu seguimiento
                    </span>
                  )}
                  {person.group_name && (
                    <span className="rounded-full bg-[#F4F0E9] px-2 py-0.5 text-[11px] font-medium text-[#44403C]">
                      {person.group_name}
                    </span>
                  )}
                  {isElder && <VisibilityBadge visibility={person.visibility} />}
                  {!isMine && leader && (
                    <span className="rounded-full bg-[#F4F0E9] px-2 py-0.5 text-[11px] font-medium text-[#57534E]">
                      Ref.: {getDisplayName(leader)}
                    </span>
                  )}
                </div>

                {person.interests && person.interests.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {person.interests.slice(0, 4).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-[#FAF8F5] border border-[#E7E2DA] px-2 py-0.5 text-[11px] text-[#57534E]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-[#F0ECE4]">
                  <span className="text-xs text-[#78716C]">
                    Último contacto: {formatRelativeDays(person.last_contact_at)}
                  </span>
                  <div className="flex items-center gap-2">
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center rounded-lg border border-[#BBE2CC] bg-[#ECF7F1] p-1.5 text-[#23694B] hover:bg-[#DCF1E5]"
                        title="Abrir WhatsApp"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                      </a>
                    )}
                    <Link
                      href={`/personas/${person.id}`}
                      className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#C25934] hover:text-[#A84927]"
                    >
                      Abrir ficha <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showCreateModal && (
        <PersonFormModal
          mode="create"
          team={team}
          currentUserId={profile.id}
          isElder={isElder}
          onClose={() => setShowCreateModal(false)}
          onSaved={(id) => {
            if (id) router.push(`/personas/${id}`);
          }}
        />
      )}
    </div>
  );
}
