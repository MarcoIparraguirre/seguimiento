import type {
  PersonStatus,
  PersonVisibility,
  ContactChannel,
} from "@/types/database";
import {
  STATUS_LABELS,
  VISIBILITY_LABELS,
  CHANNEL_LABELS,
} from "@/types/database";
import {
  Eye,
  Lock,
  Users,
  MessageCircle,
  Phone,
  Coffee,
  Sparkles,
} from "lucide-react";

const STATUS_STYLES: Record<PersonStatus, string> = {
  nuevo: "bg-[#EFF4FF] text-[#1D4ED8] border-[#BFDBFE]",
  activo: "bg-[#ECF7F1] text-[#23694B] border-[#BBE2CC]",
  intermitente: "bg-[#FDF6E7] text-[#9A6313] border-[#F2D59B]",
  desconectado: "bg-[#FCEEEE] text-[#9E2E2E] border-[#F0C2C2]",
};

export function StatusBadge({ status }: { status: PersonStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${STATUS_STYLES[status]}`}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: "currentColor" }}
      />
      {STATUS_LABELS[status]}
    </span>
  );
}

export function VisibilityBadge({
  visibility,
}: {
  visibility: PersonVisibility;
}) {
  if (visibility === "all_leaders") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#E7E2DA] bg-[#FAF8F5] px-2 py-0.5 text-[11px] font-medium text-[#57534E] whitespace-nowrap">
        <Users className="h-3 w-3" />
        {VISIBILITY_LABELS[visibility]}
      </span>
    );
  }
  if (visibility === "specific_leaders") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#F2D59B] bg-[#FDF6E7] px-2 py-0.5 text-[11px] font-medium text-[#9A6313] whitespace-nowrap">
        <Eye className="h-3 w-3" />
        {VISIBILITY_LABELS[visibility]}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#F0C2C2] bg-[#FCEEEE] px-2 py-0.5 text-[11px] font-medium text-[#9E2E2E] whitespace-nowrap">
      <Lock className="h-3 w-3" />
      {VISIBILITY_LABELS[visibility]}
    </span>
  );
}

export function ChannelBadge({ channel }: { channel: ContactChannel }) {
  const Icon =
    channel === "whatsapp"
      ? MessageCircle
      : channel === "llamada"
      ? Phone
      : channel === "presencial"
      ? Coffee
      : Sparkles;

  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-[#F4F0E9] px-2 py-0.5 text-xs font-medium text-[#44403C]">
      <Icon className="h-3 w-3 text-[#C25934]" />
      {CHANNEL_LABELS[channel]}
    </span>
  );
}
