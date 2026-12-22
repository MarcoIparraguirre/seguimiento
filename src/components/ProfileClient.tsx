"use client";

import { useState, useTransition } from "react";
import { Loader2, LogOut } from "lucide-react";
import { signOutAction, updateOwnProfileAction } from "@/app/actions";
import { ROLE_LABELS, type Profile } from "@/types/database";

export function ProfileClient({ profile }: { profile: Profile }) {
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (formData: FormData) => {
    setMsg(null);
    startTransition(async () => {
      const res = await updateOwnProfileAction(formData);
      if (!res.ok) {
        setMsg({ type: "err", text: res.error ?? "No se pudo actualizar." });
        return;
      }
      setMsg({ type: "ok", text: "Tu perfil fue actualizado." });
    });
  };

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#C25934]">
          Cuenta
        </p>
        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1C1917] mt-0.5">
          Mi perfil
        </h1>
        <p className="text-sm text-[#57534E] mt-1">
          Rol actual:{" "}
          <strong className="text-[#1C1917]">
            {ROLE_LABELS[profile.role]}
          </strong>{" "}
          · {profile.email}
        </p>
      </div>

      <form
        action={handleSubmit}
        className="rounded-2xl border border-[#E7E2DA] bg-[#FFFFFF] p-5 sm:p-6 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#57534E] mb-1">
              Nombre completo *
            </label>
            <input
              name="full_name"
              required
              defaultValue={profile.full_name}
              className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-sm focus:border-[#C25934] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#57534E] mb-1">
              Apodo
            </label>
            <input
              name="nickname"
              defaultValue={profile.nickname ?? ""}
              className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-sm focus:border-[#C25934] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#57534E] mb-1">
              WhatsApp
            </label>
            <input
              name="phone"
              type="tel"
              defaultValue={profile.phone ?? ""}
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
              defaultValue={profile.instagram ?? ""}
              placeholder="@usuario"
              className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-sm focus:border-[#C25934] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#57534E] mb-1">
            Fecha de nacimiento
          </label>
          <input
            name="birth_date"
            type="date"
            defaultValue={profile.birth_date ?? ""}
            className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-sm focus:border-[#C25934] focus:bg-white focus:outline-none"
          />
        </div>

        {msg && (
          <p
            className={`rounded-lg px-3 py-2 text-xs font-medium ${
              msg.type === "ok"
                ? "bg-[#ECF7F1] text-[#23694B]"
                : "bg-[#FCEEEE] text-[#9E2E2E]"
            }`}
          >
            {msg.text}
          </p>
        )}

        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-2 rounded-xl bg-[#C25934] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#A84927] disabled:opacity-60 cursor-pointer"
        >
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          Guardar perfil
        </button>
      </form>

      <form action={signOutAction} className="md:hidden">
        <button
          type="submit"
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E7E2DA] bg-[#FFFFFF] px-4 py-3 text-sm font-semibold text-[#57534E] hover:bg-[#F5F2EC]"
        >
          <LogOut className="h-4 w-4" />
          Cerrar sesión
        </button>
      </form>
    </div>
  );
}
