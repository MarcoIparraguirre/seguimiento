"use client";

import { useState, useTransition } from "react";
import { X, Loader2 } from "lucide-react";
import { createLeaderContactAction } from "@/app/actions";
import { CHANNEL_LABELS, type ContactChannel } from "@/types/database";
import { addDaysToDateString, getTodayDateString } from "@/lib/format";

interface QuickLeaderContactModalProps {
  leaderId: string;
  leaderName: string;
  defaultFrequencyDays?: number;
  onClose: () => void;
}

const CHANNELS: ContactChannel[] = ["whatsapp", "llamada", "presencial", "otro"];

export function QuickLeaderContactModal({
  leaderId,
  leaderName,
  defaultFrequencyDays = 14,
  onClose,
}: QuickLeaderContactModalProps) {
  const [channel, setChannel] = useState<ContactChannel>("whatsapp");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (formData: FormData) => {
    setError(null);
    formData.set("leader_id", leaderId);
    formData.set("channel", channel);

    startTransition(async () => {
      const result = await createLeaderContactAction(formData);
      if (!result.ok) {
        setError(result.error ?? "No se pudo guardar el registro.");
        return;
      }
      onClose();
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1C1917]/40 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-t-2xl sm:rounded-2xl border border-[#E7E2DA] bg-[#FFFFFF] p-5 sm:p-6 shadow-xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="font-heading text-lg font-bold text-[#1C1917]">
              Cuidado pastoral a líder
            </h2>
            <p className="text-sm text-[#57534E]">
              {leaderName} · solo visible para ancianos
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
          <div>
            <label className="block text-xs font-semibold text-[#57534E] mb-1.5">
              Canal
            </label>
            <div className="grid grid-cols-4 gap-2">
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
          </div>

          <div>
            <label
              htmlFor="ql-summary"
              className="block text-xs font-semibold text-[#57534E] mb-1.5"
            >
              ¿Cómo está llevando la carga? *
            </label>
            <textarea
              id="ql-summary"
              name="summary"
              required
              rows={3}
              placeholder="Resumen de la charla, ánimo, necesidades o apoyo..."
              className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#C25934] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="ql-prayer"
              className="block text-xs font-semibold text-[#57534E] mb-1.5"
            >
              Motivo de oración (opcional)
            </label>
            <input
              id="ql-prayer"
              name="prayer_request"
              type="text"
              placeholder="Ej.: descanso, sabiduría con el grupo, familia..."
              className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#C25934] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="ql-date"
                className="block text-xs font-semibold text-[#57534E] mb-1.5"
              >
                Fecha
              </label>
              <input
                id="ql-date"
                name="contacted_at"
                type="date"
                defaultValue={getTodayDateString()}
                className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#C25934] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="ql-next"
                className="block text-xs font-semibold text-[#57534E] mb-1.5"
              >
                Próximo acompañamiento
              </label>
              <input
                id="ql-next"
                name="next_follow_up_date"
                type="date"
                defaultValue={addDaysToDateString(defaultFrequencyDays)}
                className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#C25934] focus:bg-white focus:outline-none"
              />
            </div>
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
              Guardar seguimiento
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
