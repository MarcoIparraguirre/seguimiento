"use client";

import { useState, useTransition } from "react";
import { Flame, Loader2, ShieldCheck, CheckCircle2, Database } from "lucide-react";
import { signInAction, signUpAction } from "@/app/actions";

interface LoginClientProps {
  supabaseConfigured: boolean;
  initialError?: string;
}

export function LoginClient({
  supabaseConfigured,
  initialError,
}: LoginClientProps) {
  const [tab, setTab] = useState<"signin" | "signup">("signin");
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (formData: FormData) => {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const result =
        tab === "signin"
          ? await signInAction(formData)
          : await signUpAction(formData);

      if (!result) return;
      if (!result.ok) {
        setError(result.error ?? "Ocurrió un error al autenticar.");
      } else if (result.error) {
        setNotice(result.error);
      }
    });
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-md">
        <div className="flex flex-col items-center text-center mb-7">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#C25934] text-white shadow-sm mb-3">
            <Flame className="h-6 w-6" />
          </span>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-[#1C1917]">
            Seguimiento
          </h1>
          <p className="text-sm text-[#57534E] mt-1">
            Acompañamiento pastoral semanal para todas las edades
          </p>
        </div>

        {!supabaseConfigured ? (
          <div className="rounded-2xl border border-[#F2D59B] bg-[#FFFFFF] p-6 shadow-xs space-y-4">
            <div className="flex items-start gap-3">
              <Database className="h-5 w-5 text-[#B7791F] shrink-0 mt-0.5" />
              <div>
                <h2 className="font-heading text-base font-bold text-[#1C1917]">
                  Falta conectar Supabase
                </h2>
                <p className="text-sm text-[#57534E] mt-1">
                  La aplicación está lista, pero todavía no encuentra las
                  credenciales de tu proyecto en el entorno.
                </p>
              </div>
            </div>

            <ol className="space-y-2.5 text-sm text-[#44403C] list-decimal list-inside bg-[#FAF8F5] rounded-xl border border-[#E7E2DA] p-4">
              <li>
                Ejecutá{" "}
                <code className="rounded bg-[#EFEAE2] px-1.5 py-0.5 text-xs">
                  supabase/migrations/0001_initial_schema.sql
                </code>{" "}
                en tu proyecto de Supabase.
              </li>
              <li>
                Copiá{" "}
                <code className="rounded bg-[#EFEAE2] px-1.5 py-0.5 text-xs">
                  .env.example
                </code>{" "}
                a{" "}
                <code className="rounded bg-[#EFEAE2] px-1.5 py-0.5 text-xs">
                  .env.local
                </code>{" "}
                con tu URL y clave pública (publishable o anon).
              </li>
              <li>Reiniciá el servidor de desarrollo y recargá esta página.</li>
            </ol>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#E7E2DA] bg-[#FFFFFF] p-6 shadow-xs">
            <div className="grid grid-cols-2 rounded-xl bg-[#F4F0E9] p-1 mb-5">
              <button
                type="button"
                onClick={() => {
                  setTab("signin");
                  setError(null);
                  setNotice(null);
                }}
                className={`rounded-lg py-2 text-sm font-semibold transition-colors cursor-pointer ${
                  tab === "signin"
                    ? "bg-[#FFFFFF] text-[#1C1917] shadow-xs"
                    : "text-[#57534E] hover:text-[#1C1917]"
                }`}
              >
                Ingresar
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab("signup");
                  setError(null);
                  setNotice(null);
                }}
                className={`rounded-lg py-2 text-sm font-semibold transition-colors cursor-pointer ${
                  tab === "signup"
                    ? "bg-[#FFFFFF] text-[#1C1917] shadow-xs"
                    : "text-[#57534E] hover:text-[#1C1917]"
                }`}
              >
                Crear cuenta
              </button>
            </div>

            <form action={handleSubmit} className="space-y-4">
              {tab === "signup" && (
                <div>
                  <label
                    htmlFor="full_name"
                    className="block text-xs font-semibold text-[#57534E] mb-1"
                  >
                    Nombre y apellido
                  </label>
                  <input
                    id="full_name"
                    name="full_name"
                    type="text"
                    required
                    placeholder="Tu nombre"
                    className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#C25934] focus:bg-white focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-semibold text-[#57534E] mb-1"
                >
                  Correo electrónico
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="tu@correo.com"
                  className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#C25934] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-xs font-semibold text-[#57534E] mb-1"
                >
                  Contraseña
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={
                    tab === "signin" ? "current-password" : "new-password"
                  }
                  placeholder="Mínimo 6 caracteres"
                  className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#C25934] focus:bg-white focus:outline-none"
                />
              </div>

              {tab === "signup" && (
                <div className="flex items-start gap-2.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-3 text-xs text-[#57534E]">
                  <ShieldCheck className="h-4 w-4 text-[#C25934] shrink-0 mt-0.5" />
                  <p>
                    La primera cuenta registrada se asigna automáticamente como{" "}
                    <strong className="text-[#1C1917]">Anciano</strong>. Quienes
                    se sumen después ingresan como{" "}
                    <strong className="text-[#1C1917]">Líderes</strong> (y los
                    ancianos pueden ajustar roles desde Equipo).
                  </p>
                </div>
              )}

              {error && (
                <p className="rounded-xl border border-[#F0C2C2] bg-[#FCEEEE] px-3 py-2.5 text-xs font-medium text-[#9E2E2E]">
                  {error}
                </p>
              )}

              {notice && (
                <p className="flex items-start gap-2 rounded-xl border border-[#BBE2CC] bg-[#ECF7F1] px-3 py-2.5 text-xs font-medium text-[#23694B]">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{notice}</span>
                </p>
              )}

              <button
                type="submit"
                disabled={isPending}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C25934] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#A84927] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {tab === "signin" ? "Ingresar" : "Crear mi cuenta"}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
