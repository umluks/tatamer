import { ApplicationStatus, TenantStatus, VisualIdentity, ContactInfo, SocialLinks } from "./tenant.types";
import { UserRole } from "./auth.types";

export interface PlatformAdminRow {
  id: string;
  email: string;
  full_name: string;
  mfa_enabled: boolean;
  created_at: string;
}

export interface SubscriptionPlanRow {
  id: string;
  name: string;
  slug: string;
  description: string;
  monthly_price: number;
  max_students: number;
  max_teachers: number;
  max_units: number;
  features: string[];
  is_active: boolean;
  created_at: string;
}

export interface TenantApplicationRow {
  id: string;
  owner_name: string;
  owner_cpf: string;
  owner_email: string;
  owner_phone: string;
  owner_whatsapp: string;
  academy_name: string;
  trade_name: string;
  slug: string;
  description: string;
  foundation_year?: number;
  estimated_students?: string;
  address: ContactInfo["address"];
  contact_info: Omit<ContactInfo, "address">;
  visual_identity: VisualIdentity;
  social_links: SocialLinks;
  modalities: string[];
  age_groups: string[];
  selected_plan_id: string;
  status: ApplicationStatus;
  rejection_reason?: string;
  internal_notes?: string;
  reviewed_by?: string;
  reviewed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface TenantRow {
  id: string;
  slug: string;
  legal_name: string;
  trade_name: string;
  status: TenantStatus;
  subscription_plan_id: string;
  visual_identity: VisualIdentity;
  contact_info: ContactInfo;
  social_links: SocialLinks;
  description: string;
  master_lineage?: string[];
  created_at: string;
  updated_at: string;
}

export interface UserRow {
  id: string;
  tenant_id: string | null;
  email: string;
  full_name: string;
  cpf: string | null;
  phone: string | null;
  status: "active" | "inactive" | "suspended";
  created_at: string;
}

export interface ModalityRow {
  id: string;
  tenant_id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
}

export interface RankConfigRow {
  id: string;
  tenant_id: string;
  modality_id: string;
  rank_name: string;
  belt_color: string;
  order_index: number;
  min_classes_required: number;
  min_months_required: number;
  max_stripes: number;
  is_active: boolean;
}

export interface StudentRow {
  id: string;
  tenant_id: string;
  user_id: string;
  birth_date: string;
  gender: string | null;
  is_minor: boolean;
  emergency_contact: string | null;
  emergency_phone: string | null;
  medical_notes: string | null;
  photo_url?: string | null;
  waiver_signed_at?: string | null;
  waiver_signature?: string | null;
  last_retention_contact_at?: string | null;
  status: "active" | "inactive" | "suspended" | "pending";
  created_at: string;
}

export interface GuardianRow {
  id: string;
  tenant_id: string;
  user_id: string;
  relationship_type: string; // pai, mãe, tutor legal, etc.
  created_at: string;
}

export interface TeacherRow {
  id: string;
  tenant_id: string;
  user_id: string;
  biography: string | null;
  federation_registry: string | null;
  signature_image_url: string | null;
  is_active: boolean;
  created_at: string;
}

export interface ClassRow {
  id: string;
  tenant_id: string;
  modality_id: string;
  teacher_id: string | null;
  name: string;
  age_group: string;
  skill_level: string;
  max_capacity: number;
  is_active: boolean;
}

export interface ClassScheduleRow {
  id: string;
  tenant_id: string;
  class_id: string;
  day_of_week: number; // 0 = Domingo, 1 = Segunda ... 6 = Sábado
  start_time: string;  // "19:00"
  end_time: string;    // "20:30"
}

export interface AttendanceRow {
  id: string;
  tenant_id: string;
  class_id: string;
  student_id: string;
  session_date: string;
  checked_in_at: string;
  checkin_method: "qr_code" | "manual" | "teacher_app";
  teacher_notes: string | null;
}

export interface StudentGraduationRow {
  id: string;
  tenant_id: string;
  student_id: string;
  modality_id: string;
  rank_id: string;
  stripes: number;
  graduation_date: string;
  teacher_id: string | null;
  certificate_url: string | null;
}

export interface InvoiceRow {
  id: string;
  tenant_id: string;
  student_id: string;
  amount: number;
  due_date: string;
  paid_at: string | null;
  status: "pending" | "paid" | "overdue" | "waived" | "cancelled";
  payment_method: "pix_direct" | "cash" | "card_manual" | null;
  notes: string | null;
  created_at: string;
}

export interface LeadRow {
  id: string;
  tenant_id: string;
  name: string;
  email: string | null;
  whatsapp: string;
  requested_modality: string;
  age_group: string | null;
  preferred_schedule: string | null;
  status: "new" | "scheduled" | "attended" | "converted" | "lost";
  scheduled_for: string | null;
  notes: string | null;
  created_at: string;
}

export interface TechniqueRow {
  id: string;
  tenant_id: string;
  modality_id: string;
  title: string;
  category: string;
  curriculum_family?: string;
  difficulty_level?: "Iniciante" | "Intermediário" | "Avançado" | "Competição";
  description: string | null;
  video_url: string | null;
  recommended_rank_id: string | null;
  is_active: boolean;
  created_at: string;
}

export interface GraduationEventRow {
  id: string;
  tenant_id: string;
  title: string;
  event_date: string;
  modality_id: string | null;
  master_name: string | null;
  status: "draft" | "scheduled" | "completed" | "cancelled";
  notes: string | null;
  created_at: string;
}

export interface GraduationEventStudentRow {
  id: string;
  tenant_id: string;
  event_id: string;
  student_id: string;
  modality_id: string;
  target_rank_id: string;
  target_stripes: number;
  is_approved: boolean;
  created_at: string;
}

export interface KidsEvaluationRow {
  id: string;
  tenant_id: string;
  student_id: string;
  teacher_id: string | null;
  evaluation_date: string;
  period_label: string;
  discipline_score: number;
  respect_score: number;
  focus_score: number;
  teamwork_score: number;
  teacher_feedback: string | null;
  created_at: string;
}

