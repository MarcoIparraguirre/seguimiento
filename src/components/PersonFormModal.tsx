"use client";

import { useState, useTransition } from "react";
import { X, Loader2 } from "lucide-react";
import { createPersonAction, updatePersonAction } from "@/app/actions";
import {
  STATUS_LABELS,
  VISIBILITY_LABELS,
  type Person,
  type PersonStatus,
  type PersonVisibility,
  type Profile,
} from "@/types/database";
import { addDaysToDateString } from "@/lib/format";

interface PersonFormModalProps {
  mode: "create" | "edit";
  person?: Person;
  team: Profile[];
  currentUserId: string;
  isElder: boolean;
  onClose: () => void;
  onSaved?: (id?: string) => void;
}

const STATUSES: PersonStatus[] = [
  "nuevo",
  "activo",
  "intermitente",
  "desconectado",
];
const VISIBILITIES: PersonVisibility[] = [
  "all_leaders",
  "specific_leaders",
  "elders_only",
];
const GROUP_SUGGESTIONS = [
  "Adolescentes",
  "Fusión",
  "Jóvenes",
  "Adultos",
  "Matrimonios",
  "Mayores",
];

export function PersonFormModal({
  mode,
  person,
  team,
  currentUserId,
  isElder,
  onClose,
  onSaved,
}: PersonFormModalProps) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (formData: FormData) => {
    setError(null);
    startTransition(async () => {
      const result =
        mode === "create"
          ? await createPersonAction(formData)
          : await updatePersonAction(person!.id, formData);

      if (!result.ok) {
        setError(result.error ?? "No se pudo guardar la ficha.");
        return;
      }
      onSaved?.(result.id);
      onClose();
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1C1917]/40 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-xl rounded-t-2xl sm:rounded-2xl border border-[#E7E2DA] bg-[#FFFFFF] p-5 sm:p-6 shadow-xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="font-heading text-lg font-bold text-[#1C1917]">
              {mode === "create" ? "Agregar persona" : "Editar ficha"}
            </h2>
            <p className="text-xs text-[#78716C]">
              Podés cargar lo básico ahora e ir completando el resto con las charlas.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#78716C] hover:bg-[#F5F2EC] cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form action={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#57534E] mb-1">
                Nombre completo *
              </label>
              <input
                name="full_name"
                required
                defaultValue={person?.full_name ?? ""}
                placeholder="Ej.: Lucas Fernández"
                className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-sm focus:border-[#C25934] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#57534E] mb-1">
                Apodo / cómo le dicen
              </label>
              <input
                name="nickname"
                defaultValue={person?.nickname ?? ""}
                placeholder="Ej.: Luqui"
                className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-sm focus:border-[#C25934] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#57534E] mb-1">
                WhatsApp
              </label>
              <input
                name="phone"
                type="tel"
                defaultValue={person?.phone ?? ""}
                placeholder="+54 9 11 ..."
                className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-sm focus:border-[#C25934] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#57534E] mb-1">
                Instagram
              </label>
              <input
                name="instagram"
                defaultValue={person?.instagram ?? ""}
                placeholder="@usuario"
                className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-sm focus:border-[#C25934] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#57534E] mb-1">
                Fecha de nacimiento
              </label>
              <input
                name="birth_date"
                type="date"
                defaultValue={person?.birth_date ?? ""}
                className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-sm focus:border-[#C25934] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#57534E] mb-1">
                Grupo / etapa
              </label>
              <input
                name="group_name"
                list="group-suggestions"
                defaultValue={person?.group_name ?? ""}
                placeholder="Ej.: Fusión, Adultos, Matrimonios..."
                className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-sm focus:border-[#C25934] focus:bg-white focus:outline-none"
              />
              <datalist id="group-suggestions">
                {GROUP_SUGGESTIONS.map((g) => (
                  <option key={g} value={g} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#57534E] mb-1">
                ¿Cómo llegó?
              </label>
              <input
                name="how_they_arrived"
                defaultValue={person?.how_they_arrived ?? ""}
                placeholder="Ej.: Invitado por Santi, reunión general..."
                className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-sm focus:border-[#C25934] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#57534E] mb-1">
                Ocupación / estudio
              </label>
              <input
                name="occupation"
                defaultValue={person?.occupation ?? ""}
                placeholder="Ej.: Estudia diseño / trabaja en comercio"
                className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-sm focus:border-[#C25934] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#57534E] mb-1">
                Intereses (separados por coma)
              </label>
              <input
                name="interests"
                defaultValue={(person?.interests ?? []).join(", ")}
                placeholder="música, fútbol, fotografía..."
                className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-sm focus:border-[#C25934] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#57534E] mb-1">
                Estado actual
              </label>
              <select
                name="status"
                defaultValue={person?.status ?? "nuevo"}
                className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-sm focus:border-[#C25934] focus:bg-white focus:outline-none"
              >
                {STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#57534E] mb-1">
                Seguimiento cada (días)
              </label>
              <input
                name="follow_up_frequency_days"
                type="number"
                min={1}
                max={90}
                defaultValue={person?.follow_up_frequency_days ?? 7}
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
                defaultValue={
                  person?.next_follow_up_date ?? addDaysToDateString(7)
                }
                className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-sm focus:border-[#C25934] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#57534E] mb-1">
                Referente asignado
              </label>
              <select
                name="assigned_leader_id"
                defaultValue={person?.assigned_leader_id ?? currentUserId}
                className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-sm focus:border-[#C25934] focus:bg-white focus:outline-none"
              >
                <option value="">Sin asignar</option>
                {team
                  .filter((m) => m.is_active)
                  .map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.full_name} (
                      {member.role === "elder" ? "Anciano" : "Líder"})
                    </option>
                  ))}
              </select>
            </div>

            {mode === "create" && isElder && (
              <div>
                <label className="block text-xs font-semibold text-[#57534E] mb-1">
                  Visibilidad
                </label>
                <select
                  name="visibility"
                  defaultValue="all_leaders"
                  className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-sm focus:border-[#C25934] focus:bg-white focus:outline-none"
                >
                  {VISIBILITIES.map((v) => (
                    <option key={v} value={v}>
                      {VISIBILITY_LABELS[v]}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#57534E] mb-1">
              Notas generales
            </label>
            <textarea
              name="general_notes"
              rows={2}
              defaultValue={person?.general_notes ?? ""}
              placeholder="Contexto útil para recordar (para temas sensibles usá la nota confidencial en cada contacto)."
              className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-sm focus:border-[#C25934] focus:bg-white focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-[#F0C2C2] bg-[#FCEEEE] px-3 py-2 text-xs font-medium text-[#9E2E2E]">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E7E2DA] px-4 py-2.5 text-sm font-medium text-[#57534E] hover:bg-[#FAF8F5] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-2 rounded-xl bg-[#C25934] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#A84927] disabled:opacity-60 cursor-pointer"
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === "create" ? "Crear ficha" : "Guardar cambios"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
