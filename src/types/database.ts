export type UserRole = "elder" | "leader";
export type PersonStatus = "nuevo" | "activo" | "intermitente" | "desconectado";
export type PersonVisibility =
  | "all_leaders"
  | "specific_leaders"
  | "elders_only";
export type ContactChannel = "whatsapp" | "llamada" | "presencial" | "otro";

export interface Profile {
  id: string;
  full_name: string;
  nickname: string | null;
  email: string;
  phone: string | null;
  instagram: string | null;
  birth_date: string | null;
  role: UserRole;
  is_active: boolean;
  follow_up_frequency_days: number;
  next_follow_up_date: string | null;
  last_contact_at: string | null;
  pastoral_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Person {
  id: string;
  full_name: string;
  nickname: string | null;
  birth_date: string | null;
  phone: string | null;
  instagram: string | null;
  group_name: string | null;
  occupation: string | null;
  interests: string[];
  how_they_arrived: string | null;
  status: PersonStatus;
  assigned_leader_id: string | null;
  visibility: PersonVisibility;
  follow_up_frequency_days: number;
  next_follow_up_date: string | null;
  last_contact_at: string | null;
  general_notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface PersonVisibilityGrant {
  person_id: string;
  leader_id: string;
  granted_by: string | null;
  created_at: string;
}

export interface PersonContact {
  id: string;
  person_id: string;
  author_id: string;
  contacted_at: string;
  channel: ContactChannel;
  summary: string;
  prayer_request: string | null;
  prayer_answered: boolean;
  is_confidential: boolean;
  next_follow_up_date: string | null;
  created_at: string;
}

export interface LeaderContact {
  id: string;
  leader_id: string;
  elder_id: string;
  contacted_at: string;
  channel: ContactChannel;
  summary: string;
  prayer_request: string | null;
  prayer_answered: boolean;
  next_follow_up_date: string | null;
  created_at: string;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  elder: "Anciano",
  leader: "Líder",
};

export const STATUS_LABELS: Record<PersonStatus, string> = {
  nuevo: "Nuevo",
  activo: "Activo",
  intermitente: "Intermitente",
  desconectado: "Desconectado",
};

export const VISIBILITY_LABELS: Record<PersonVisibility, string> = {
  all_leaders: "Todos los líderes",
  specific_leaders: "Líderes específicos",
  elders_only: "Solo ancianos",
};

export const VISIBILITY_DESCRIPTIONS: Record<PersonVisibility, string> = {
  all_leaders: "Visible para todo el equipo activo.",
  specific_leaders:
    "Solo el referente asignado, los líderes autorizados y ancianos.",
  elders_only: "Reservado exclusivamente para ancianos.",
};

export const CHANNEL_LABELS: Record<ContactChannel, string> = {
  whatsapp: "WhatsApp",
  llamada: "Llamada",
  presencial: "Presencial",
  otro: "Otro",
};
