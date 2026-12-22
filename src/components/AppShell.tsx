"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck2,
  Users,
  HeartHandshake,
  ShieldCheck,
  UserCircle2,
  LogOut,
  Flame,
} from "lucide-react";
import { signOutAction } from "@/app/actions";
import { ROLE_LABELS, type Profile } from "@/types/database";
import { getDisplayName, getInitials } from "@/lib/format";

interface AppShellProps {
  profile: Profile;
  children: React.ReactNode;
}

export function AppShell({ profile, children }: AppShellProps) {
  const pathname = usePathname();
  const isElder = profile.role === "elder";

  const navItems = [
    { href: "/", label: "Semana", fullLabel: "Esta semana", icon: CalendarCheck2 },
    { href: "/personas", label: "Personas", fullLabel: "Personas", icon: Users },
    { href: "/oracion", label: "Oración", fullLabel: "Oración", icon: HeartHandshake },
    ...(isElder
      ? [
          {
            href: "/equipo",
            label: "Equipo",
            fullLabel: "Equipo y líderes",
            icon: ShieldCheck,
          },
        ]
      : []),
    { href: "/perfil", label: "Perfil", fullLabel: "Mi perfil", icon: UserCircle2 },
  ];

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const displayName = getDisplayName(profile);

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1C1917] flex flex-col md:flex-row">
      {/* Sidebar escritorio */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-[#E7E2DA] bg-[#FFFFFF]">
        <div className="px-6 pt-6 pb-5 border-b border-[#F0ECE4]">
          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#C25934] text-white shadow-xs">
              <Flame className="h-5 w-5" />
            </span>
            <div>
              <span className="block font-heading text-lg font-bold tracking-tight leading-none text-[#1C1917]">
                Seguimiento
              </span>
              <span className="block text-[11px] font-medium text-[#78716C] mt-0.5">
                Cuidado pastoral
              </span>
            </div>
          </Link>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#FDF1EC] text-[#A84927]"
                    : "text-[#57534E] hover:bg-[#F5F2EC] hover:text-[#1C1917]"
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${
                    active ? "text-[#C25934]" : "text-[#78716C]"
                  }`}
                />
                {item.fullLabel}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#F0ECE4]">
          <div className="flex items-center gap-3 mb-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F4F0E9] text-xs font-semibold text-[#57534E]">
              {getInitials(displayName)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[#1C1917]">
                {displayName}
              </p>
              <span
                className={`inline-block text-[11px] font-medium ${
                  isElder ? "text-[#C25934]" : "text-[#2E7D5B]"
                }`}
              >
                {ROLE_LABELS[profile.role]}
              </span>
            </div>
          </div>
          <form action={signOutAction}>
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#E7E2DA] px-3 py-2 text-xs font-medium text-[#57534E] hover:bg-[#FAF8F5] hover:text-[#1C1917] transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Cerrar sesión
            </button>
          </form>
        </div>
      </aside>

      {/* Header móvil */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#E7E2DA] bg-[#FFFFFF]/95 backdrop-blur-xs px-4 py-3 md:hidden">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#C25934] text-white">
            <Flame className="h-4 w-4" />
          </span>
          <span className="font-heading text-base font-bold tracking-tight">
            Seguimiento
          </span>
        </Link>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            isElder
              ? "bg-[#FDF1EC] text-[#A84927]"
              : "bg-[#ECF7F1] text-[#23694B]"
          }`}
        >
          {ROLE_LABELS[profile.role]}
        </span>
      </header>

      {/* Contenido principal */}
      <main className="flex-1 md:pl-64 pb-24 md:pb-12">
        <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>

      {/* Navegación inferior móvil */}
      <nav className="fixed bottom-0 inset-x-0 z-30 flex items-center justify-around border-t border-[#E7E2DA] bg-[#FFFFFF]/95 backdrop-blur-xs px-1 py-1.5 md:hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition-colors ${
                active ? "text-[#C25934]" : "text-[#78716C]"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
