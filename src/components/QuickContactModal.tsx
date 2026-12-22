"use client";

import { useState, useTransition } from "react";
import { X, Lock, Loader2 } from "lucide-react";
import { createPersonContactAction } from "@/app/actions";
import { CHANNEL_LABELS, type ContactChannel } from "@/types/database";
import { addDaysToDateString, getTodayDateString } from "@/lib/format";

interface QuickContactModalProps {
  personId: string;
  personName: string;
  defaultFrequencyDays?: number;
  onClose: () => void;
  onSaved?: () => void;
}

const CHANNELS: ContactChannel[] = ["whatsapp", "llamada", "presencial", "otro"];

export function QuickContactModal({
  personId,
  personName,
  defaultFrequencyDays = 7,
  onClose,
  onSaved,
}: QuickContactModalProps) {
  const [channel, setChannel] = useState<ContactChannel>("whatsapp");
  const [isConfidential, setIsConfidential] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (formData: FormData) => {
    setError(null);
    formData.set("person_id", personId);
    formData.set("channel", channel);
    formData.set("is_confidential", isConfidential ? "true" : "false");

    startTransition(async () => {
      const result = await createPersonContactAction(formData);
      if (!result.ok) {
        setError(result.error ?? "No se pudo guardar el contacto.");
        return;
      }
      onSaved?.();
      onClose();
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1C1917]/40 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-contact-title"
    >
      <div className="w-full max-w-lg rounded-t-2xl sm:rounded-2xl border border-[#E7E2DA] bg-[#FFFFFF] p-5 sm:p-6 shadow-xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2
              id="quick-contact-title"
              className="font-heading text-lg font-bold text-[#1C1917]"
            >
              Registrar contacto
            </h2>
            <p className="text-sm text-[#57534E]">{personName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#78716C] hover:bg-[#F5F2EC] hover:text-[#1C1917] cursor-pointer"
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
                  className={`rounded-lg border px-2 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    channel === ch
                      ? "border-[#C25934] bg-[#FDF1EC] text-[#A84927]"
                      : "border-[#E7E2DA] bg-[#FAF8F5] text-[#57534E] hover:bg-[#F4F0E9]"
                  }`}
                >
                  {CHANNEL_LABELS[ch]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="qc-summary"
              className="block text-xs font-semibold text-[#57534E] mb-1.5"
            >
              Resumen breve *
            </label>
            <textarea
              id="qc-summary"
              name="summary"
              required
              rows={3}
              placeholder="¿Cómo está? ¿Qué te contó de su semana?"
              className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#C25934] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="qc-prayer"
              className="block text-xs font-semibold text-[#57534E] mb-1.5"
            >
              Motivo de oración (opcional)
            </label>
            <input
              id="qc-prayer"
              name="prayer_request"
              type="text"
              placeholder="Ej.: salud familiar, trabajo, estudio, decisión importante..."
              className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#C25934] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="qc-date"
                className="block text-xs font-semibold text-[#57534E] mb-1.5"
              >
                Fecha del contacto
              </label>
              <input
                id="qc-date"
                name="contacted_at"
                type="date"
                defaultValue={getTodayDateString()}
                className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#C25934] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="qc-next"
                className="block text-xs font-semibold text-[#57534E] mb-1.5"
              >
                Próximo recordatorio
              </label>
              <input
                id="qc-next"
                name="next_follow_up_date"
                type="date"
                defaultValue={addDaysToDateString(defaultFrequencyDays)}
                className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#C25934] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-start gap-2.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={isConfidential}
              onChange={(e) => setIsConfidential(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#C25934]"
            />
            <span className="text-xs text-[#44403C]">
              <span className="inline-flex items-center gap-1 font-semibold text-[#1C1917]">
                <Lock className="h-3 w-3 text-[#C25934]" />
                Nota confidencial
              </span>
              <span className="block text-[#78716C] mt-0.5">
                Solo vos y los ancianos podrán ver este registro.
              </span>
            </span>
          </label>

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
              Guardar contacto
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
