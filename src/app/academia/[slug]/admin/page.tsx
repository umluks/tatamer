"use client";

import { useEffect, useState, use, useMemo } from "react";
import Link from "next/link";
import { usePersistedTab } from "@/lib/usePersistedTab";
import { 
  Users, 
  Calendar, 
  Award, 
  Clock, 
  Plus, 
  Search, 
  CheckCircle2, 
  XCircle, 
  Shield, 
  Sparkles, 
  Baby, 
  FileText, 
  Download,
  AlertCircle,
  RefreshCw,
  Phone,
  Check,
  CreditCard,
  QrCode,
  DollarSign,
  Copy,
  ExternalLink,
  Upload,
  MessageSquare,
  BookOpen,
  Bell,
  Send,
  Lock,
  KeyRound,
  ShieldCheck,
  Edit2,
  Trash2,
  Power,
  Globe,
  Mail,
  Camera,
  X,
  MapPin,
  Eye,
  Building2
} from "lucide-react";
import { formatCurrency, maskCpf, maskPhone, maskPixKey, maskEmail, maskCep, maskCurrency, unmaskCurrency, getContrastTextColor } from "@/lib/utils";
import { QRCodeDisplay } from "@/components/ui/QRCodeDisplay";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { InactivityGuard } from "@/components/auth/InactivityGuard";
import { VisualIdentityManager } from "@/components/tatame/VisualIdentityManager";
import { PeopleManagementSection } from "@/components/tatame/PeopleManagementSection";
import { TechniquesLibrarySection } from "@/components/tatame/TechniquesLibrarySection";
import { PushNotificationToggle } from "@/components/pwa/PushNotificationToggle";
import { generatePixPayload } from "@/lib/pix";
import { AppSidebar, NavCategory } from "@/components/layout/AppSidebar";
import { AppHeader } from "@/components/layout/AppHeader";
import { MetricCard } from "@/components/ui/MetricCard";

interface AdminDashboardProps {
  params: Promise<{ slug: string }>;
}

export default function TenantAdminDashboard({ params }: AdminDashboardProps) {
  const { slug } = use(params);

  const [activeTab, setActiveTab] = usePersistedTab<
    "dashboard" | "people" | "students" | "teachers" | "admins" | "classes" | "attendance" | "financial" | "crm" | "techniques" | "announcements" | "cbjj" | "settings"
  >("dashboard", ["dashboard", "people", "students", "teachers", "admins", "classes", "attendance", "financial", "crm", "techniques", "announcements", "cbjj", "settings"]);

  // Estados do Consultor de Graduação CBJJ / IBJJF
  const [cbjjQuery, setCbjjQuery] = useState("");
  const [cbjjAnswer, setCbjjAnswer] = useState<string | null>(null);
  const [isCbjjLoading, setIsCbjjLoading] = useState(false);
  const [cbjjStudentId, setCbjjStudentId] = useState("");
  const [cbjjTargetBelt, setCbjjTargetBelt] = useState("Azul");
  const [cbjjValidationResult, setCbjjValidationResult] = useState<any>(null);
  const [isValidatingCbjj, setIsValidatingCbjj] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [admins, setAdmins] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [financialReport, setFinancialReport] = useState<any>(null);
  const [leads, setLeads] = useState<any[]>([]);
  const [techniques, setTechniques] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);

  // Estados de Modais
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [isTeacherModalOpen, setIsTeacherModalOpen] = useState(false);
  const [viewingTeacher, setViewingTeacher] = useState<any | null>(null);
  const [editingTeacher, setEditingTeacher] = useState<any | null>(null);
  const [teacherPhotoUrl, setTeacherPhotoUrl] = useState("");
  const [pendingTeacherPhotoFile, setPendingTeacherPhotoFile] = useState<File | null>(null);
  const [isTeacherSaving, setIsTeacherSaving] = useState(false);
  const [isUploadingTeacherPhoto, setIsUploadingTeacherPhoto] = useState(false);
  const [teacherModalError, setTeacherModalError] = useState("");
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [adminEditing, setAdminEditing] = useState<any | null>(null);
  const [adminPhotoUrl, setAdminPhotoUrl] = useState("");
  const [pendingAdminPhotoFile, setPendingAdminPhotoFile] = useState<File | null>(null);
  const [isUploadingAdminPhoto, setIsUploadingAdminPhoto] = useState(false);
  const [adminForm, setAdminForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    cpf: "",
    status: "active",
    password: "",
    passwordConfirm: "",
    sendWelcomeEmail: true,
  });
  const [isAdminSaving, setIsAdminSaving] = useState(false);
  const [adminFormError, setAdminFormError] = useState("");
  const [isClassModalOpen, setIsClassModalOpen] = useState(false);
  const [isGraduationModalOpen, setIsGraduationModalOpen] = useState(false);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [isPixModalOpen, setIsPixModalOpen] = useState(false);
  const [isPayInvoiceModalOpen, setIsPayInvoiceModalOpen] = useState(false);
  const [isTechniqueModalOpen, setIsTechniqueModalOpen] = useState(false);
  const [isAnnouncementModalOpen, setIsAnnouncementModalOpen] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<any | null>(null);
  const [viewingAnnouncement, setViewingAnnouncement] = useState<any | null>(null);

  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [selectedStudentForGraduation, setSelectedStudentForGraduation] = useState<any>(null);
  const [currentPixData, setCurrentPixData] = useState<any>(null);
  const [isDownloadingZip, setIsDownloadingZip] = useState(false);

  // Estados de IA e CBJJ no Cadastro de Alunos (Kids vs Adultos)
  const [studentCbjjAnalysis, setStudentCbjjAnalysis] = useState<any>(null);
  const [studentLLMAdvice, setStudentLLMAdvice] = useState<string | null>(null);
  const [isLoadingStudentLLM, setIsLoadingStudentLLM] = useState(false);

  // Configurações PIX da Academia
  const [pixSettings, setPixSettings] = useState({
    keyType: "cpf" as "cpf" | "cnpj" | "email" | "phone" | "random",
    pixKey: "",
    amount: "",
    receiverName: "",
    city: "BRASIL",
    qrCodeCustomImageUrl: "",
  });
  const [isSavingPix, setIsSavingPix] = useState(false);

  // Geração Automática em tempo real do QR Code PIX (BR Code Oficial BACEN)
  const autoGeneratedPix = useMemo(() => {
    if (!pixSettings.pixKey || pixSettings.pixKey.trim().length < 3) return null;
    try {
      const parsedAmount = pixSettings.amount ? parseFloat(pixSettings.amount.replace(",", ".")) : undefined;
      const validAmount = parsedAmount && !isNaN(parsedAmount) && parsedAmount > 0 ? parsedAmount : undefined;
      const payload = generatePixPayload({
        key: pixSettings.pixKey,
        keyType: pixSettings.keyType,
        receiverName: pixSettings.receiverName || data?.tenant?.trade_name || "ACADEMIA",
        city: data?.tenant?.contact_info?.address?.city || "BRASIL",
        amount: validAmount,
        reference: "MENSALIDADE",
      });
      return {
        payload,
        amount: validAmount,
      };
    } catch (e) {
      return null;
    }
  }, [pixSettings.pixKey, pixSettings.keyType, pixSettings.amount, pixSettings.receiverName, data?.tenant?.trade_name, data?.tenant?.contact_info?.address?.city]);

  // Estados de Autenticação do Administrador da Academia
  const [adminUser, setAdminUser] = useState<any>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Esqueci Minha Senha (Dojô)
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(false);
  const [forgotIdentifier, setForgotIdentifier] = useState("");
  const [forgotSuccess, setForgotSuccess] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);

  // Estados do Gerador Instantâneo de PIX com Valor Exato
  const [customPixAmount, setCustomPixAmount] = useState("100.00");
  const [customPixRef, setCustomPixRef] = useState("Mensalidade Tatame");
  const [generatedCustomPix, setGeneratedCustomPix] = useState<any>(null);
  const [isGeneratingCustomPix, setIsGeneratingCustomPix] = useState(false);
  const [qrCodeUploadError, setQrCodeUploadError] = useState("");

  // Formulário Nova Cobrança
  const [invoiceForm, setInvoiceForm] = useState({
    studentId: "",
    amount: "150.00",
    dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    notes: "Mensalidade de Artes Marciais",
  });

  // Formulário Baixa Manual
  const [payForm, setPayForm] = useState({
    method: "pix_direct" as "pix_direct" | "cash" | "card_manual",
    notes: "Recebido via transferência PIX direta",
  });

  // Formulário Nova Técnica
  const [techniqueForm, setTechniqueForm] = useState({
    title: "",
    category: "Finalizações",
    modalityId: "",
    description: "",
    videoUrl: "",
  });

  // Estados de Aprovação, Busca, Ordenação e Paginação de Alunos
  const [studentStatusFilter, setStudentStatusFilter] = useState<"all" | "active" | "inactive" | "pending" | "rejected">("all");
  const [studentSearch, setStudentSearch] = useState("");
  const [studentSortBy, setStudentSortBy] = useState<"name_asc" | "name_desc" | "newest" | "oldest">("name_asc");
  const [studentPage, setStudentPage] = useState(1);
  const STUDENTS_PER_PAGE = 15;
  const [isApprovingModalOpen, setIsApprovingModalOpen] = useState(false);
  const [studentToApprove, setStudentToApprove] = useState<any | null>(null);
  const [approvalForm, setApprovalForm] = useState({
    initialModalityId: "",
    initialRankId: "",
    initialStripes: 0,
  });
  const [isProcessingApproval, setIsProcessingApproval] = useState(false);

  // Estados de Gestão de Aluno (Visualizar, Editar, Reset Senha)
  const [selectedStudentForView, setSelectedStudentForView] = useState<any | null>(null);
  const [selectedStudentForEdit, setSelectedStudentForEdit] = useState<any | null>(null);
  const [isEditStudentModalOpen, setIsEditStudentModalOpen] = useState(false);
  const [editStudentForm, setEditStudentForm] = useState({
    fullName: "",
    email: "",
    cpf: "",
    phone: "",
    birthDate: "",
    gender: "male",
    emergencyContact: "",
    emergencyPhone: "",
    bloodType: "",
    medicalNotes: "",
    status: "active",
  });
  const [isSavingStudentEdit, setIsSavingStudentEdit] = useState(false);
  const [editStudentError, setEditStudentError] = useState("");

  const [resetPasswordStudent, setResetPasswordStudent] = useState<any | null>(null);
  const [isResetPasswordModalOpen, setIsResetPasswordModalOpen] = useState(false);
  const [newPasswordInput, setNewPasswordInput] = useState("");
  const [resetPasswordResult, setResetPasswordResult] = useState<string | null>(null);
  const [isResettingPassword, setIsResettingPassword] = useState(false);

  // Estados de Edição dos Dados da Academia
  const [academySettingsForm, setAcademySettingsForm] = useState({
    tradeName: "",
    legalName: "",
    slogan: "",
    description: "",
    phone: "",
    whatsapp: "",
    email: "",
    street: "",
    number: "",
    neighborhood: "",
    city: "",
    state: "",
    zip: "",
    primaryColor: "#C62828",
    secondaryColor: "#111111",
    logoUrl: "",
  });
  const [isSavingAcademySettings, setIsSavingAcademySettings] = useState(false);
  const [academySettingsFeedback, setAcademySettingsFeedback] = useState<string | null>(null);

  // Estados de Edição de Presença / Chamada
  const [editingAttendanceAdmin, setEditingAttendanceAdmin] = useState<any | null>(null);
  const [isEditAttendanceAdminOpen, setIsEditAttendanceAdminOpen] = useState(false);
  const [isSavingAttendanceAdmin, setIsSavingAttendanceAdmin] = useState(false);

  const handleOpenApproveModal = (st: any) => {
    setStudentToApprove(st);
    const defaultMod = data?.tenant?.modalities?.[0]?.id || "";
    const firstRank = data?.tenant?.modalities?.[0]?.ranks_config?.[0]?.id || "";
    setApprovalForm({
      initialModalityId: defaultMod,
      initialRankId: firstRank,
      initialStripes: 0,
    });
    setIsApprovingModalOpen(true);
  };

  const handleConfirmApproval = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!studentToApprove) return;
    setIsProcessingApproval(true);

    try {
      const res = await fetch(`/api/tenants/${slug}/students/${studentToApprove.id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "approve",
          initialModalityId: approvalForm.initialModalityId || undefined,
          initialRankId: approvalForm.initialRankId || undefined,
          initialStripes: Number(approvalForm.initialStripes) || 0,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao aprovar aluno.");

      setFeedback("✓ Matrícula aprovada com sucesso! O acesso do atleta ao tatame foi liberado.");
      setIsApprovingModalOpen(false);
      setStudentToApprove(null);
      loadData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsProcessingApproval(false);
    }
  };

  const handleRejectStudent = async (studentId: string, studentName: string) => {
    if (!confirm(`Deseja realmente recusar o cadastro do atleta "${studentName}"?`)) return;

    try {
      const res = await fetch(`/api/tenants/${slug}/students/${studentId}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reject" }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao recusar cadastro.");

      setFeedback("Solicitação de cadastro do aluno recusada.");
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Funções de Gestão de Aluno (Visualizar, Editar, Excluir, Reset de Senha)
  const handleOpenEditStudent = (st: any) => {
    setSelectedStudentForEdit(st);
    setEditStudentForm({
      fullName: st.app_users?.full_name || "",
      email: st.app_users?.email || "",
      cpf: st.app_users?.cpf ? maskCpf(st.app_users.cpf) : "",
      phone: st.app_users?.phone ? maskPhone(st.app_users.phone) : "",
      birthDate: st.birth_date || "",
      gender: st.gender || "male",
      emergencyContact: st.emergency_contact || (st.student_guardians?.[0]?.guardians?.app_users?.full_name || ""),
      emergencyPhone: maskPhone(st.emergency_phone || (st.student_guardians?.[0]?.guardians?.app_users?.phone || "")),
      bloodType: st.blood_type || "",
      medicalNotes: st.medical_notes || "",
      status: st.status || "active",
    });
    setEditStudentError("");
    setIsEditStudentModalOpen(true);
  };

  const isMinorChronological = (birthDateStr: string): boolean => {
    if (!birthDateStr) return false;
    const birth = new Date(`${birthDateStr}T12:00:00`);
    if (Number.isNaN(birth.getTime())) return false;
    const now = new Date();
    let exactAge = now.getFullYear() - birth.getFullYear();
    if (
      now.getMonth() < birth.getMonth() ||
      (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate())
    ) {
      exactAge -= 1;
    }
    return exactAge < 18;
  };

  // Validação de menor de idade (exigido para atletas)
  const handleSaveStudentEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentForEdit) return;
    setIsSavingStudentEdit(true);
    setEditStudentError("");

    const minorCheck = isMinorChronological(editStudentForm.birthDate);
    if (minorCheck) {
      if (!editStudentForm.emergencyContact?.trim() || !editStudentForm.emergencyPhone?.trim()) {
        setEditStudentError("Para alunos menores de 18 anos, é obrigatório preencher o Nome e Telefone do Responsável.");
        setIsSavingStudentEdit(false);
        return;
      }
    }

    try {
      const res = await fetch(`/api/tenants/${slug}/students/${selectedStudentForEdit.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: editStudentForm.fullName,
          email: editStudentForm.email,
          cpf: editStudentForm.cpf,
          phone: editStudentForm.phone,
          birthDate: editStudentForm.birthDate,
          gender: editStudentForm.gender,
          emergencyContact: editStudentForm.emergencyContact,
          emergencyPhone: editStudentForm.emergencyPhone,
          medicalNotes: editStudentForm.medicalNotes,
          status: editStudentForm.status,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao salvar alterações do aluno.");

      setFeedback("✓ Dados do aluno atualizados com sucesso!");
      setIsEditStudentModalOpen(false);
      setSelectedStudentForEdit(null);
      loadData();
    } catch (err: any) {
      setEditStudentError(err.message);
    } finally {
      setIsSavingStudentEdit(false);
    }
  };

  const handleDeleteStudent = async (studentId: string, studentName: string) => {
    if (!confirm(`Tem certeza que deseja excluir o cadastro do atleta "${studentName}"? Esta ação removerá a matrícula e o histórico associado.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/tenants/${slug}/students/${studentId}`, {
        method: "DELETE",
      });

      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao excluir aluno.");

      setFeedback("✓ Aluno excluído com sucesso do sistema.");
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleToggleStudentStatus = async (st: any) => {
    const isCurrentlyActive = st.status === "active";
    const newStatus = isCurrentlyActive ? "inactive" : "active";
    const actionLabel = isCurrentlyActive ? "inativar" : "reativar";
    const studentName = st.app_users?.full_name || "o aluno";

    if (!confirm(`Deseja realmente ${actionLabel} a matrícula do atleta "${studentName}"?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/tenants/${slug}/students/${st.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || `Erro ao ${actionLabel} aluno.`);

      setFeedback(`✓ Aluno "${studentName}" ${newStatus === "active" ? "ativado" : "inativado"} com sucesso!`);
      if (selectedStudentForView && selectedStudentForView.id === st.id) {
        setSelectedStudentForView((prev: any) => prev ? { ...prev, status: newStatus } : null);
      }
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleOpenResetPassword = (st: any) => {
    setResetPasswordStudent(st);
    setNewPasswordInput(`Tatame@${Math.floor(1000 + Math.random() * 9000)}`);
    setResetPasswordResult(null);
    setIsResetPasswordModalOpen(true);
  };

  const handleConfirmResetPassword = async () => {
    if (!resetPasswordStudent) return;
    setIsResettingPassword(true);

    try {
      const res = await fetch(`/api/tenants/${slug}/students/${resetPasswordStudent.id}/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword: newPasswordInput }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao resetar senha.");

      setResetPasswordResult(json.tempPassword || newPasswordInput);
      setFeedback(`✓ Senha do atleta ${resetPasswordStudent.app_users?.full_name} resetada com sucesso!`);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsResettingPassword(false);
    }
  };

  // Funções de Edição dos Dados da Academia
  const handleSaveAcademySettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingAcademySettings(true);
    setAcademySettingsFeedback(null);

    try {
      const res = await fetch(`/api/tenants/${slug}/institutional`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tradeName: academySettingsForm.tradeName,
          legalName: academySettingsForm.legalName,
          slogan: academySettingsForm.slogan,
          description: academySettingsForm.description,
          phone: academySettingsForm.phone,
          whatsapp: academySettingsForm.whatsapp,
          email: academySettingsForm.email,
          address: {
            street: academySettingsForm.street,
            number: academySettingsForm.number,
            neighborhood: academySettingsForm.neighborhood,
            city: academySettingsForm.city,
            state: academySettingsForm.state,
            zip: academySettingsForm.zip,
          },
          visualIdentity: {
            primaryColor: academySettingsForm.primaryColor,
            secondaryColor: academySettingsForm.secondaryColor,
            logoUrl: academySettingsForm.logoUrl,
          },
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao atualizar dados da academia.");

      setAcademySettingsFeedback("✓ Informações da academia salvas e sincronizadas com a Landing Page!");
      setFeedback("✓ Dados da academia atualizados com sucesso!");
      loadData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsSavingAcademySettings(false);
    }
  };

  // Funções de Gestão de Presença no Tatame
  const handleOpenEditAttendanceAdmin = (att: any) => {
    setEditingAttendanceAdmin({
      id: att.id,
      sessionDate: att.session_date,
      notes: att.teacher_notes || "",
    });
    setIsEditAttendanceAdminOpen(true);
  };

  const handleSaveEditAttendanceAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAttendanceAdmin) return;
    setIsSavingAttendanceAdmin(true);

    try {
      const res = await fetch(`/api/tenants/${slug}/attendances/${editingAttendanceAdmin.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionDate: editingAttendanceAdmin.sessionDate,
          notes: editingAttendanceAdmin.notes,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao atualizar presença.");

      setFeedback("✓ Presença atualizada com sucesso!");
      setIsEditAttendanceAdminOpen(false);
      setEditingAttendanceAdmin(null);
      loadData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsSavingAttendanceAdmin(false);
    }
  };

  const handleDeleteAttendanceAdmin = async (attId: string) => {
    if (!confirm("Deseja realmente remover esta presença da chamada?")) return;

    try {
      const res = await fetch(`/api/tenants/${slug}/attendances/${attId}`, {
        method: "DELETE",
      });

      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao excluir presença.");

      setFeedback("✓ Presença removida.");
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Formulário Novo Comunicado
  const [announcementForm, setAnnouncementForm] = useState({
    title: "",
    content: "",
    targetType: "all" as "all" | "modality" | "class",
  });

  // Formulário Novo Aluno
  const [studentForm, setStudentForm] = useState({
    fullName: "",
    email: "",
    cpf: "",
    phone: "",
    birthDate: "",
    gender: "Masculino",
    isMinor: false,
    emergencyContact: "",
    emergencyPhone: "",
    medicalNotes: "",
    initialModalityId: "",
    initialRankId: "",
    initialStripes: 0,
    photoUrl: "",
    guardian: {
      fullName: "",
      email: "",
      cpf: "",
      phone: "",
      relationshipType: "Pai/Mãe",
      financialResponsible: true,
    },
  });

  // Identificação se a academia oferece Jiu-Jitsu (para exibir normas CBJJ/IBJJF)
  const hasJiuJitsu = useMemo(() => {
    return (data?.tenant?.modalities || []).some((m: any) => {
      const name = (m.name || "").toLowerCase();
      return name.includes("jiu") || name.includes("bjj") || name.includes("arte suave");
    });
  }, [data?.tenant?.modalities]);

  // Identificação se a modalidade selecionada no formulário de matrícula é Jiu-Jitsu
  const isCurrentModBJJ = useMemo(() => {
    const mod = data?.tenant?.modalities?.find((m: any) => m.id === studentForm.initialModalityId);
    const name = (mod?.name || "").toLowerCase();
    return name.includes("jiu") || name.includes("bjj") || name.includes("arte suave");
  }, [data?.tenant?.modalities, studentForm.initialModalityId]);

  // Formulário Graduação
  const [graduationForm, setGraduationForm] = useState({
    modalityId: "",
    rankId: "",
    stripes: 0,
    generatePdf: true,
  });

  // Formulário Nova Turma
  const [classForm, setClassForm] = useState({
    name: "",
    modalityId: "",
    teacherId: "",
    ageGroup: "Adulto",
    skillLevel: "Todos os níveis",
    maxCapacity: 30,
    selectedDays: [1, 3, 5] as number[],
    startTime: "19:00",
    endTime: "20:30",
  });

  // Formulário Novo / Editar Professor
  const [teacherForm, setTeacherForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    cpf: "",
    biography: "",
    federationRegistry: "",
    password: "",
    isActive: true,
    sendWelcomeEmail: true,
  });

  // Chamada de Tatame
  const [selectedClassId, setSelectedClassId] = useState("");
  const [rollCallDate, setRollCallDate] = useState(new Date().toISOString().split("T")[0]);
  const [rollCallState, setRollCallState] = useState<Record<string, boolean>>({});
  const [rollCallNotes, setRollCallNotes] = useState<Record<string, string>>({});
  const [isSavingRollCall, setIsSavingRollCall] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Edição da Descrição Institucional (Landing Page)
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [descriptionDraft, setDescriptionDraft] = useState("");
  const [isSavingDescription, setIsSavingDescription] = useState(false);

  const primaryColor = data?.tenant?.visual_identity?.primaryColor || "#D9232E";
  const secondaryColor = data?.tenant?.visual_identity?.secondaryColor || "#FFFFFF";
  const textColorOnPrimary = getContrastTextColor(primaryColor);
  const textColorOnSecondary = getContrastTextColor(secondaryColor);
  const logoUrl = data?.tenant?.visual_identity?.logoUrl || "";

  const loadData = async () => {
    setIsLoading(true);
    try {
      const isTeacher = adminUser?.role === "teacher";

      const [
        statsRes,
        studentsRes,
        teachersRes,
        adminsRes,
        classesRes,
        invoicesRes,
        reportsRes,
        pixRes,
        leadsRes,
        techniquesRes,
        announcementsRes,
      ] = await Promise.all([
        fetch(`/api/tenants/${slug}/dashboard-stats`),
        fetch(`/api/tenants/${slug}/students`),
        fetch(`/api/tenants/${slug}/teachers`),
        isTeacher ? Promise.resolve(null) : fetch(`/api/tenants/${slug}/admins`),
        fetch(`/api/tenants/${slug}/classes`),
        isTeacher ? Promise.resolve(null) : fetch(`/api/tenants/${slug}/invoices`),
        isTeacher ? Promise.resolve(null) : fetch(`/api/tenants/${slug}/financial-reports`),
        isTeacher ? Promise.resolve(null) : fetch(`/api/tenants/${slug}/pix-config`),
        isTeacher ? Promise.resolve(null) : fetch(`/api/tenants/${slug}/leads`),
        fetch(`/api/tenants/${slug}/techniques`),
        fetch(`/api/tenants/${slug}/announcements`),
      ]);

      const [
        statsJson,
        studentsJson,
        teachersJson,
        adminsJson,
        classesJson,
        invoicesJson,
        reportsJson,
        pixJson,
        leadsJson,
        techniquesJson,
        announcementsJson,
      ] = await Promise.all([
        statsRes ? statsRes.json() : Promise.resolve({ success: false }),
        studentsRes ? studentsRes.json() : Promise.resolve({ success: false }),
        teachersRes ? teachersRes.json() : Promise.resolve({ success: false }),
        adminsRes ? adminsRes.json() : Promise.resolve({ success: false }),
        classesRes ? classesRes.json() : Promise.resolve({ success: false }),
        invoicesRes ? invoicesRes.json() : Promise.resolve({ success: false }),
        reportsRes ? reportsRes.json() : Promise.resolve({ success: false }),
        pixRes ? pixRes.json() : Promise.resolve({ success: false }),
        leadsRes ? leadsRes.json() : Promise.resolve({ success: false }),
        techniquesRes ? techniquesRes.json() : Promise.resolve({ success: false }),
        announcementsRes ? announcementsRes.json() : Promise.resolve({ success: false }),
      ]);

      if (statsJson.success) {
        setData(statsJson);
        if (statsJson.tenant?.description !== undefined) {
          setDescriptionDraft(statsJson.tenant.description || "");
        }
        if (statsJson.tenant) {
          const t = statsJson.tenant;
          const c = t.contact_info || {};
          const a = c.address || {};
          const v = t.visual_identity || {};
          setAcademySettingsForm({
            tradeName: t.trade_name || "",
            legalName: t.legal_name || "",
            slogan: t.slogan || "",
            description: t.description || "",
            phone: c.phone || "",
            whatsapp: c.whatsapp || "",
            email: c.email || "",
            street: a.street || "",
            number: a.number || "",
            neighborhood: a.neighborhood || "",
            city: a.city || "",
            state: a.state || "",
            zip: a.zip || "",
            primaryColor: v.primaryColor || "#C62828",
            secondaryColor: v.secondaryColor || "#111111",
            logoUrl: v.logoUrl || "",
          });
        }
        if (statsJson.tenant?.modalities?.length > 0 && !techniqueForm.modalityId) {
          setTechniqueForm((prev) => ({ ...prev, modalityId: statsJson.tenant.modalities[0].id }));
        }
      }
      if (studentsJson.success) {
        setStudents(studentsJson.students || []);
        if (studentsJson.students?.length > 0 && !invoiceForm.studentId) {
          setInvoiceForm((prev) => ({ ...prev, studentId: studentsJson.students[0].id }));
        }
      }
      if (teachersJson.success) setTeachers(teachersJson.teachers || []);
      if (adminsJson.success) setAdmins(adminsJson.admins || []);
      if (classesJson.success) {
        setClasses(classesJson.classes || []);
        if (classesJson.classes?.length > 0 && !selectedClassId) {
          setSelectedClassId(classesJson.classes[0].id);
        }
      }
      if (invoicesJson.success) setInvoices(invoicesJson.invoices || []);
      if (reportsJson.success) setFinancialReport(reportsJson.report);
      if (leadsJson.success) setLeads(leadsJson.leads || []);
      if (techniquesJson.success) setTechniques(techniquesJson.techniques || []);
      if (announcementsJson.success) setAnnouncements(announcementsJson.announcements || []);

      if (pixJson.success && pixJson.settings) {
        setPixSettings(pixJson.settings);
      } else if (statsJson.tenant?.trade_name) {
        setPixSettings((prev) => ({
          ...prev,
          receiverName: statsJson.tenant.trade_name,
        }));
      }
    } catch (err) {
      console.error("Erro ao carregar dados do painel:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const checkAdminAuth = async () => {
    setIsCheckingAuth(true);
    try {
      const res = await fetch(`/api/tenants/${slug}/admin-auth`);
      const json = await res.json();
      if (json.authenticated && json.admin) {
        setAdminUser(json.admin);
        if (json.admin.role === "teacher") {
          setActiveTab("attendance");
        }
        loadData();
      } else {
        setAdminUser(null);
      }
    } catch {
      setAdminUser(null);
    } finally {
      setIsCheckingAuth(false);
    }
  };

  useEffect(() => {
    checkAdminAuth();
  }, [slug]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setLoginError("");

    try {
      const res = await fetch(`/api/tenants/${slug}/admin-auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: loginIdentifier,
          password: loginPassword,
        }),
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.error || "Erro ao autenticar administrador.");
      }

      setAdminUser(json.admin);
      if (json.admin.role === "teacher") {
        setActiveTab("attendance");
      }
      loadData();
    } catch (err: any) {
      setLoginError(err.message);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleForgotPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setForgotLoading(true);
    setTimeout(() => {
      setForgotLoading(false);
      setForgotSuccess(true);
    }, 600);
  };

  const handleAdminLogout = async () => {
    try {
      await fetch(`/api/tenants/${slug}/admin-auth`, { method: "DELETE" });
      setAdminUser(null);
    } catch (err) {
      console.error(err);
      setAdminUser(null);
    }
  };

  const handleQrCodeFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setQrCodeUploadError("Selecione um arquivo de imagem válido (PNG, JPG ou WEBP).");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setQrCodeUploadError("O arquivo do QR Code deve ter no máximo 3MB.");
      return;
    }
    setQrCodeUploadError("");
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      setPixSettings((prev) => ({ ...prev, qrCodeCustomImageUrl: dataUrl }));
      setFeedback("Imagem do QR Code carregada com sucesso! Clique em 'Salvar Configurações de PIX' para confirmar.");
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateCustomPix = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsGeneratingCustomPix(true);
    try {
      const res = await fetch(`/api/tenants/${slug}/pix-custom`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: customPixAmount,
          reference: customPixRef,
          customKey: pixSettings.pixKey,
          customReceiver: pixSettings.receiverName,
          customCity: pixSettings.city,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao gerar PIX com valor customizado.");
      setGeneratedCustomPix(json);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsGeneratingCustomPix(false);
    }
  };

  // Salvar Chave PIX
  const handleSavePix = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingPix(true);
    try {
      const res = await fetch(`/api/tenants/${slug}/pix-config`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pixSettings),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao salvar PIX.");

      setFeedback("Configurações de Chave PIX salvas com sucesso!");
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsSavingPix(false);
    }
  };

  // Salvar Descrição Institucional (Landing Page da Academia)
  const handleSaveInstitutionalDescription = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingDescription(true);
    try {
      const res = await fetch(`/api/tenants/${slug}/institutional`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: descriptionDraft }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao salvar descrição institucional.");

      setFeedback("Descrição Institucional atualizada com sucesso na landing page!");
      setIsEditingDescription(false);
      setData((prev: any) => ({
        ...prev,
        tenant: {
          ...prev?.tenant,
          description: descriptionDraft,
        },
      }));
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsSavingDescription(false);
    }
  };

  // Criar Cobrança
  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const parsedAmount = typeof invoiceForm.amount === "string" && invoiceForm.amount.includes("R$")
        ? unmaskCurrency(invoiceForm.amount)
        : Number(String(invoiceForm.amount).replace(",", "."));
      const res = await fetch(`/api/tenants/${slug}/invoices`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...invoiceForm,
          amount: parsedAmount,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao gerar fatura.");

      setFeedback("Cobrança gerada com sucesso!");
      setIsInvoiceModalOpen(false);
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleCancelInvoice = async (invoiceId: string) => {
    if (!confirm("Deseja cancelar esta cobrança pendente? O registro será preservado no histórico como cancelado.")) return;
    try {
      const res = await fetch(`/api/tenants/${slug}/invoices/${invoiceId}/pay`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao cancelar cobrança.");
      setFeedback("Cobrança cancelada mantendo o histórico.");
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Baixa Manual
  const handleMarkAsPaid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;

    try {
      const res = await fetch(`/api/tenants/${slug}/invoices/${selectedInvoice.id}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payForm),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao registrar pagamento.");

      setFeedback("Pagamento registrado e fatura baixada com sucesso!");
      setIsPayInvoiceModalOpen(false);
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Cadastrar Técnica
  const handleCreateTechnique = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/tenants/${slug}/techniques`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...techniqueForm,
          modalityId: techniqueForm.modalityId || data?.tenant?.modalities?.[0]?.id,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao salvar técnica.");

      setFeedback("Técnica adicionada à biblioteca com sucesso!");
      setIsTechniqueModalOpen(false);
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Abrir Modal Novo / Editar / Visualizar Comunicado
  const handleOpenNewAnnouncement = () => {
    setEditingAnnouncement(null);
    setAnnouncementForm({ title: "", content: "", targetType: "all" });
    setIsAnnouncementModalOpen(true);
  };

  const handleOpenEditAnnouncement = (ann: any) => {
    setEditingAnnouncement(ann);
    setAnnouncementForm({
      title: ann.title || "",
      content: ann.content || "",
      targetType: (ann.target_type || "all") as "all" | "modality" | "class",
    });
    setIsAnnouncementModalOpen(true);
  };

  // Publicar ou Editar Comunicado
  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const isEditing = !!editingAnnouncement;
      const res = await fetch(`/api/tenants/${slug}/announcements`, {
        method: isEditing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isEditing ? { ...announcementForm, id: editingAnnouncement.id } : announcementForm
        ),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao salvar comunicado.");

      setFeedback(isEditing ? "Comunicado atualizado com sucesso!" : "Comunicado publicado no mural com sucesso!");
      setIsAnnouncementModalOpen(false);
      setEditingAnnouncement(null);
      setAnnouncementForm({ title: "", content: "", targetType: "all" });
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeleteAnnouncement = async (ann: any) => {
    if (!confirm(`Deseja excluir o aviso "${ann.title}"?`)) return;
    try {
      const res = await fetch(`/api/tenants/${slug}/announcements?id=${ann.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao excluir aviso.");
      setFeedback("Comunicado excluído com sucesso!");
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Alterar Status de Lead
  const handleUpdateLeadStatus = async (leadId: string, status: string) => {
    try {
      const res = await fetch(`/api/tenants/${slug}/leads/${leadId}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao atualizar lead.");

      setFeedback("Status do lead atualizado com sucesso!");
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Download do Lote de Diplomas em ZIP
  const handleDownloadBatchZip = async () => {
    setIsDownloadingZip(true);
    try {
      const res = await fetch(`/api/tenants/${slug}/graduations/batch-zip`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });

      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.error || "Erro ao gerar arquivo ZIP.");
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `diplomas_${slug}.zip`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      setFeedback("Lote de diplomas em ZIP baixado com sucesso!");
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsDownloadingZip(false);
    }
  };

  const handleOpenPixModal = async (invoice: any) => {
    setSelectedInvoice(invoice);
    try {
      const res = await fetch(`/api/tenants/${slug}/invoices/${invoice.id}/pix`);
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao gerar dados PIX.");

      setCurrentPixData(json.pix);
      setIsPixModalOpen(true);
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Inteligência Normativa CBJJ / IBJJF para Cadastro de Alunos (Ativada exclusivamente para Jiu-Jitsu)
  const analyzeStudentBirthDate = (birthDate: string, rankName?: string, modalityId?: string) => {
    if (!birthDate) {
      setStudentCbjjAnalysis(null);
      return;
    }
    const birthYear = new Date(birthDate).getFullYear();
    const age = new Date().getFullYear() - birthYear;
    const isKids = age < 16;
    const isMinor = isMinorChronological(birthDate) || age < 18;

    setStudentForm((prev) => ({ ...prev, isMinor }));

    // Validação estrita: Normas e faixas da CBJJ/IBJJF somente quando marcado Jiu-Jitsu
    const targetModId = modalityId || studentForm.initialModalityId;
    const targetMod = data?.tenant?.modalities?.find((m: any) => m.id === targetModId);
    const modName = (targetMod?.name || "").toLowerCase();
    const isBJJ = modName.includes("jiu") || modName.includes("bjj") || modName.includes("arte suave");

    if (!isBJJ) {
      setStudentCbjjAnalysis(null);
      return;
    }

    let division = "Adulto";
    let allowedBelts: string[] = [];
    let beltRulesSummary = "";

    if (age < 4) {
      division = "Baby (Menos de 4 anos)";
      allowedBelts = ["Branca"];
      beltRulesSummary = "A idade mínima para ingresso no sistema de graduação CBJJ é de 4 anos no ano civil.";
    } else if (age >= 4 && age <= 6) {
      division = "Pré-Mirim (4 a 6 anos) - Kids";
      allowedBelts = ["Branca", "Cinza e Branca", "Cinza", "Cinza e Preta"];
      beltRulesSummary = "Apenas Faixa Branca e Grupo Cinza. Proibido faixas Amarela, Laranja, Verde e faixas adultas.";
    } else if (age >= 7 && age <= 9) {
      division = "Mirim (7 a 9 anos) - Kids";
      allowedBelts = ["Branca", "Cinza e Branca", "Cinza", "Cinza e Preta", "Amarela e Branca", "Amarela", "Amarela e Preta"];
      beltRulesSummary = "Permitidas Branca, Grupo Cinza e Grupo Amarelo (mínimo 7 anos).";
    } else if (age >= 10 && age <= 12) {
      division = "Infantil (10 a 12 anos) - Kids";
      allowedBelts = ["Branca", "Cinza e Branca", "Cinza", "Cinza e Preta", "Amarela e Branca", "Amarela", "Amarela e Preta", "Laranja e Branca", "Laranja", "Laranja e Preta"];
      beltRulesSummary = "Permitidas Branca, Cinza, Amarela e Grupo Laranja (mínimo 10 anos).";
    } else if (age >= 13 && age <= 15) {
      division = "Infanto-Juvenil (13 a 15 anos) - Kids";
      allowedBelts = ["Branca", "Cinza e Branca", "Cinza", "Cinza e Preta", "Amarela e Branca", "Amarela", "Amarela e Preta", "Laranja e Branca", "Laranja", "Laranja e Preta", "Verde e Branca", "Verde", "Verde e Preta"];
      beltRulesSummary = "Permitidas Branca, Cinza, Amarela, Laranja e Grupo Verde (mínimo 13 anos). Proibido Azul até 16 anos.";
    } else if (age >= 16 && age <= 17) {
      division = "Juvenil (16 e 17 anos)";
      allowedBelts = ["Branca", "Azul", "Roxa"];
      beltRulesSummary = "Transição adulta. Permitidas Branca, Azul e Roxa. Proibido Marrom e Preta.";
    } else if (age >= 18 && age <= 29) {
      division = "Adulto (18 a 29 anos)";
      allowedBelts = ["Branca", "Azul", "Roxa", "Marrom", "Preta"];
      beltRulesSummary = "Adulto: Branca a Preta (Marrom aos 18a, Preta aos 19a).";
    } else if (age >= 30 && age <= 35) {
      division = "Master 1 (30 a 35 anos)";
      allowedBelts = ["Branca", "Azul", "Roxa", "Marrom", "Preta"];
      beltRulesSummary = "Categoria Master 1 oficial.";
    } else if (age >= 36 && age <= 40) {
      division = "Master 2 (36 a 40 anos)";
      allowedBelts = ["Branca", "Azul", "Roxa", "Marrom", "Preta"];
      beltRulesSummary = "Categoria Master 2 oficial.";
    } else {
      division = `Master (${age} anos)`;
      allowedBelts = ["Branca", "Azul", "Roxa", "Marrom", "Preta"];
      beltRulesSummary = `Categoria Master oficial (${age} anos).`;
    }

    let error: string | null = null;
    if (rankName) {
      const rLower = rankName.toLowerCase();
      if (age < 16 && (rLower.includes("azul") || rLower.includes("roxa") || rLower.includes("marrom") || rLower.includes("preta"))) {
        error = `Violação CBJJ: Menores de 16 anos (${age} anos no ano civil) NÃO podem usar faixas adultas (${rankName}). Use faixas do sistema infantil (Branca, Cinza, Amarela, Laranja ou Verde).`;
      } else if (age < 7 && rLower.includes("amarel")) {
        error = `Idade mínima para Faixa Amarela na CBJJ é 7 anos no ano civil (atleta possui ${age} anos).`;
      } else if (age < 10 && rLower.includes("laranja")) {
        error = `Idade mínima para Faixa Laranja na CBJJ é 10 anos no ano civil (atleta possui ${age} anos).`;
      } else if (age < 13 && rLower.includes("verde")) {
        error = `Idade mínima para Faixa Verde na CBJJ é 13 anos no ano civil (atleta possui ${age} anos).`;
      } else if (age >= 16 && age < 18 && (rLower.includes("marrom") || rLower.includes("preta"))) {
        error = `Idade mínima para Marrom é 18 anos e Preta é 19 anos. Atleta juvenil (${age} anos) só pode graduar até Faixa Roxa.`;
      } else if (age >= 18 && (rLower.includes("cinza") || rLower.includes("amarel") || rLower.includes("laranja") || rLower.includes("verde"))) {
        error = `Atletas com 18+ anos no ano civil não utilizam faixas infantis. Devem ingressar na Faixa Branca ou graduação adulta.`;
      }
    }

    setStudentCbjjAnalysis({
      age,
      division,
      isKids,
      isMinor,
      allowedBelts,
      beltRulesSummary,
      error,
    });

    if (isMinor) {
      setStudentForm((prev) => ({ ...prev, isMinor: true }));
    }
  };

  const handleGenerateStudentLLMAdvice = async () => {
    if (!studentForm.birthDate || !studentForm.fullName) {
      alert("Preencha o Nome e a Data de Nascimento para consultar o parecer de IA.");
      return;
    }
    setIsLoadingStudentLLM(true);
    try {
      const selectedMod = data?.tenant?.modalities?.find((m: any) => m.id === studentForm.initialModalityId);
      const selectedRank = selectedMod?.ranks_config?.find((r: any) => r.id === studentForm.initialRankId);

      const res = await fetch("/api/ai/cbjj-graduation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "student-llm-onboarding",
          fullName: studentForm.fullName,
          birthDate: studentForm.birthDate,
          gender: studentForm.gender,
          isMinor: studentForm.isMinor,
          modalityName: selectedMod?.name || "Jiu-Jitsu",
          rankName: selectedRank?.rank_name || "Branca",
          stripes: studentForm.initialStripes,
          medicalNotes: studentForm.medicalNotes,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Falha ao gerar parecer.");

      setStudentLLMAdvice(json.data.advice);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsLoadingStudentLLM(false);
    }
  };

  const handleStudentPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Por favor, selecione um arquivo de imagem válido (PNG, JPG, WEBP).");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;
        const maxDim = 400;

        if (width > height) {
          if (width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          }
        } else {
          if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.85);
          setStudentForm((prev) => ({ ...prev, photoUrl: compressedDataUrl }));
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/tenants/${slug}/students`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(studentForm),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao cadastrar aluno.");

      setFeedback("Aluno matriculado com sucesso! E-mail com credenciais e senha padrão (Tatame@123) enviado ao atleta.");
      setIsStudentModalOpen(false);
      setStudentCbjjAnalysis(null);
      setStudentLLMAdvice(null);
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleOpenNewTeacher = () => {
    setEditingTeacher(null);
    setTeacherPhotoUrl("");
    setPendingTeacherPhotoFile(null);
    setTeacherModalError("");
    setTeacherForm({
      fullName: "",
      email: "",
      phone: "",
      cpf: "",
      biography: "",
      federationRegistry: "",
      password: "",
      isActive: true,
      sendWelcomeEmail: true,
    });
    setIsTeacherModalOpen(true);
  };

  const handleOpenEditTeacher = (t: any) => {
    setEditingTeacher(t);
    setTeacherPhotoUrl(t.photo_url || t.app_users?.avatar_url || "");
    setPendingTeacherPhotoFile(null);
    setTeacherModalError("");
    setTeacherForm({
      fullName: t.app_users?.full_name || "",
      email: t.app_users?.email || "",
      phone: t.app_users?.phone ? maskPhone(t.app_users.phone) : "",
      cpf: t.app_users?.cpf ? maskCpf(t.app_users.cpf) : "",
      biography: t.biography || "",
      federationRegistry: t.federation_registry || "",
      password: "",
      isActive: t.is_active !== false,
      sendWelcomeEmail: false,
    });
    setIsTeacherModalOpen(true);
  };

  const handleUploadTeacherPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp", "image/svg+xml"].includes(file.type)) {
      setTeacherModalError("Formato inválido. Utilize PNG, JPG, WebP ou SVG.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setTeacherModalError("A foto deve ter no máximo 2MB.");
      return;
    }
    setTeacherModalError("");

    if (!editingTeacher) {
      setPendingTeacherPhotoFile(file);
      setTeacherPhotoUrl(URL.createObjectURL(file));
      return;
    }

    setIsUploadingTeacherPhoto(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("ownerType", "teacher_photo");
      fd.append("ownerId", editingTeacher.id);
      const res = await fetch(`/api/tenants/${slug}/upload`, { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Falha no upload da foto.");
      setTeacherPhotoUrl(json.url);
      setFeedback("Foto do professor atualizada com sucesso!");
      loadData();
    } catch (err: any) {
      setTeacherModalError(err.message);
    } finally {
      setIsUploadingTeacherPhoto(false);
      e.target.value = "";
    }
  };

  const handleRemoveTeacherPhoto = async () => {
    if (!editingTeacher) {
      setPendingTeacherPhotoFile(null);
      setTeacherPhotoUrl("");
      return;
    }
    setIsUploadingTeacherPhoto(true);
    try {
      const res = await fetch(`/api/tenants/${slug}/upload?ownerType=teacher_photo&ownerId=${editingTeacher.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao remover foto.");
      setTeacherPhotoUrl("");
      setFeedback("Foto do professor removida.");
      loadData();
    } catch (err: any) {
      setTeacherModalError(err.message);
    } finally {
      setIsUploadingTeacherPhoto(false);
    }
  };

  const handleCreateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setTeacherModalError("");
    setIsTeacherSaving(true);
    try {
      const isEditing = !!editingTeacher;
      const url = isEditing
        ? `/api/tenants/${slug}/teachers/${editingTeacher.id}`
        : `/api/tenants/${slug}/teachers`;
      const method = isEditing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(teacherForm),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao salvar professor.");

      if (!isEditing && pendingTeacherPhotoFile && json.teacher?.id) {
        const fd = new FormData();
        fd.append("file", pendingTeacherPhotoFile);
        fd.append("ownerType", "teacher_photo");
        fd.append("ownerId", json.teacher.id);
        await fetch(`/api/tenants/${slug}/upload`, { method: "POST", body: fd });
      }

      setFeedback(
        isEditing
          ? "Dados do professor atualizados com sucesso!"
          : json.message || "Professor cadastrado com sucesso com perfil de tatame!"
      );
      setIsTeacherModalOpen(false);
      setEditingTeacher(null);
      setPendingTeacherPhotoFile(null);
      setTeacherPhotoUrl("");
      setTeacherForm({
        fullName: "",
        email: "",
        phone: "",
        cpf: "",
        biography: "",
        federationRegistry: "",
        password: "",
        isActive: true,
        sendWelcomeEmail: true,
      });
      loadData();
    } catch (err: any) {
      setTeacherModalError(err.message);
    } finally {
      setIsTeacherSaving(false);
    }
  };

  const handleDeleteTeacher = async (t: any) => {
    const teacherName = t.app_users?.full_name || "este professor";
    if (!confirm(`Deseja excluir o professor "${teacherName}"? As turmas associadas ficarão sem docente vinculado até nova atribuição.`)) {
      return;
    }
    try {
      const res = await fetch(`/api/tenants/${slug}/teachers/${t.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao excluir professor.");
      setFeedback("Professor excluído com sucesso!");
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleOpenNewAdmin = () => {
    setAdminEditing(null);
    setAdminPhotoUrl("");
    setPendingAdminPhotoFile(null);
    setAdminForm({
      fullName: "",
      email: "",
      phone: "",
      cpf: "",
      status: "active",
      password: "",
      passwordConfirm: "",
      sendWelcomeEmail: true,
    });
    setAdminFormError("");
    setIsAdminModalOpen(true);
  };

  const handleOpenEditAdmin = (admin: any) => {
    setAdminEditing(admin);
    setAdminPhotoUrl(admin.avatarUrl || "");
    setPendingAdminPhotoFile(null);
    setAdminForm({
      fullName: admin.fullName || "",
      email: admin.email || "",
      phone: admin.phone ? maskPhone(admin.phone) : "",
      cpf: admin.cpf ? maskCpf(admin.cpf) : "",
      status: admin.status || "active",
      password: "",
      passwordConfirm: "",
      sendWelcomeEmail: false,
    });
    setAdminFormError("");
    setIsAdminModalOpen(true);
  };

  const handleUploadAdminPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp", "image/svg+xml"].includes(file.type)) {
      setAdminFormError("Formato inválido. Utilize PNG, JPG, WebP ou SVG.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setAdminFormError("A foto deve ter no máximo 2MB.");
      return;
    }
    setAdminFormError("");

    if (!adminEditing) {
      setPendingAdminPhotoFile(file);
      setAdminPhotoUrl(URL.createObjectURL(file));
      return;
    }

    setIsUploadingAdminPhoto(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("ownerType", "user_avatar");
      fd.append("ownerId", adminEditing.id);
      const res = await fetch(`/api/tenants/${slug}/upload`, { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Falha no upload da foto.");
      setAdminPhotoUrl(json.url);
      setFeedback("Foto do administrador atualizada com sucesso!");
      loadData();
    } catch (err: any) {
      setAdminFormError(err.message);
    } finally {
      setIsUploadingAdminPhoto(false);
      e.target.value = "";
    }
  };

  const handleRemoveAdminPhoto = async () => {
    if (!adminEditing) {
      setPendingAdminPhotoFile(null);
      setAdminPhotoUrl("");
      return;
    }
    setIsUploadingAdminPhoto(true);
    try {
      const res = await fetch(`/api/tenants/${slug}/upload?ownerType=user_avatar&ownerId=${adminEditing.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao remover foto.");
      setAdminPhotoUrl("");
      setFeedback("Foto do administrador removida.");
      loadData();
    } catch (err: any) {
      setAdminFormError(err.message);
    } finally {
      setIsUploadingAdminPhoto(false);
    }
  };

  const handleSaveAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminFormError("");

    // Se senha for informada, valida confirmação e tamanho
    if (adminForm.password) {
      if (adminForm.password.length < 6) {
        setAdminFormError("A senha deve ter no mínimo 6 caracteres.");
        return;
      }
      if (adminForm.password !== adminForm.passwordConfirm) {
        setAdminFormError("As senhas informadas não coincidem.");
        return;
      }
    }

    setIsAdminSaving(true);
    try {
      const isEditing = !!adminEditing;
      const url = isEditing
        ? `/api/tenants/${slug}/admins/${adminEditing.id}`
        : `/api/tenants/${slug}/admins`;

      const method = isEditing ? "PATCH" : "POST";
      const payload: Record<string, any> = {
        fullName: adminForm.fullName,
        email: adminForm.email,
        phone: adminForm.phone,
        cpf: adminForm.cpf,
        status: adminForm.status,
      };

      if (adminForm.password) {
        payload.password = adminForm.password;
      } else if (!isEditing) {
        // Se novo e senha não preenchida, usa a senha padrão fácil do tatame
        payload.password = "Tatame@123";
      }

      if (!isEditing) {
        payload.sendWelcomeEmail = adminForm.sendWelcomeEmail;
      }

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao salvar administrador.");

      if (!isEditing && pendingAdminPhotoFile && json.admin?.id) {
        const fd = new FormData();
        fd.append("file", pendingAdminPhotoFile);
        fd.append("ownerType", "user_avatar");
        fd.append("ownerId", json.admin.id);
        await fetch(`/api/tenants/${slug}/upload`, { method: "POST", body: fd });
      }

      setFeedback(isEditing ? "Administrador atualizado com sucesso!" : (json.message || "Novo administrador cadastrado com sucesso!"));
      setIsAdminModalOpen(false);
      setAdminEditing(null);
      setPendingAdminPhotoFile(null);
      setAdminPhotoUrl("");
      loadData();
    } catch (err: any) {
      setAdminFormError(err.message);
    } finally {
      setIsAdminSaving(false);
    }
  };

  const handleToggleAdminStatus = async (admin: any) => {
    if (!confirm(`Deseja alterar o status do administrador ${admin.fullName}?`)) return;

    try {
      const newStatus = admin.status === "active" ? "inactive" : "active";
      const res = await fetch(`/api/tenants/${slug}/admins/${admin.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao atualizar status.");

      setFeedback(`Administrador ${newStatus === "active" ? "ativado" : "inativado"} com sucesso!`);
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const schedules = classForm.selectedDays.map((day) => ({
        dayOfWeek: day,
        startTime: classForm.startTime,
        endTime: classForm.endTime,
      }));

      const res = await fetch(`/api/tenants/${slug}/classes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: classForm.name,
          modalityId: classForm.modalityId || data?.tenant?.modalities?.[0]?.id,
          teacherId: classForm.teacherId || null,
          ageGroup: classForm.ageGroup,
          skillLevel: classForm.skillLevel,
          maxCapacity: classForm.maxCapacity,
          schedules,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao criar turma.");

      setFeedback("Turma criada com sucesso!");
      setIsClassModalOpen(false);
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleGraduateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentForGraduation) return;

    try {
      const res = await fetch(`/api/tenants/${slug}/graduations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: selectedStudentForGraduation.id,
          modalityId: graduationForm.modalityId,
          rankId: graduationForm.rankId,
          stripes: Number(graduationForm.stripes),
          generatePdf: graduationForm.generatePdf,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao graduar aluno.");

      if (json.pdfBase64) {
        const link = document.createElement("a");
        link.href = json.pdfBase64;
        link.download = `diploma_${selectedStudentForGraduation.app_users?.full_name?.replace(/\s+/g, "_")}.pdf`;
        link.click();
      }

      setFeedback("Graduação registrada e diploma gerado com sucesso!");
      setIsGraduationModalOpen(false);
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleSaveRollCall = async () => {
    if (!selectedClassId) return;
    setIsSavingRollCall(true);

    try {
      const rollCall = students.map((s) => ({
        studentId: s.id,
        isPresent: !!rollCallState[s.id],
        notes: rollCallNotes[s.id] || undefined,
      }));

      const res = await fetch(`/api/tenants/${slug}/attendances`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          classId: selectedClassId,
          rollCall,
          sessionDate: rollCallDate,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao salvar chamada.");

      setFeedback("Chamada de presença em tatame salva com sucesso!");
      loadData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsSavingRollCall(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert("Código PIX Copia e Cola copiado com sucesso!");
  };

  const daysOfWeek = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

  // Handlers do Consultor CBJJ / IBJJF
  const handleQueryCbjj = async (e?: React.FormEvent, customQuery?: string) => {
    if (e) e.preventDefault();
    const queryToSend = customQuery || cbjjQuery;
    if (!queryToSend.trim()) return;

    setIsCbjjLoading(true);
    setCbjjAnswer(null);

    try {
      const res = await fetch("/api/ai/cbjj-graduation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: queryToSend }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao consultar regulamento CBJJ.");
      setCbjjAnswer(json.data.answer);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsCbjjLoading(false);
    }
  };

  const handleValidateStudentCbjj = async (e: React.FormEvent) => {
    e.preventDefault();
    const student = students.find((s) => s.id === cbjjStudentId);
    if (!student) {
      alert("Selecione um aluno para validar.");
      return;
    }

    setIsValidatingCbjj(true);
    setCbjjValidationResult(null);

    try {
      const res = await fetch("/api/ai/cbjj-graduation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          birthDate: student.birth_date,
          currentBelt: student.student_graduations?.[0]?.ranks_config?.rank_name || "Branca",
          currentStripes: student.student_graduations?.[0]?.stripes || 0,
          monthsInCurrentBelt: 12,
          targetBelt: cbjjTargetBelt,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao validar elegibilidade.");
      setCbjjValidationResult(json.data);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsValidatingCbjj(false);
    }
  };

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-[#18191C] text-zinc-100 flex items-center justify-center p-4">
        <div className="flex flex-col items-center space-y-4">
          <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin" />
          <p className="text-sm text-zinc-400 font-semibold">Validando permissões de administrador...</p>
        </div>
      </div>
    );
  }

  if (!adminUser) {
    return (
      <div className="min-h-screen bg-[#18191C] text-zinc-100 flex flex-col justify-center items-center p-4">
        <div className="w-full max-w-md bg-[#25272D] border border-[#3C4049] rounded-3xl p-8 shadow-2xl relative overflow-hidden">
          <div
            className="absolute top-0 right-0 w-48 h-48 opacity-10 rounded-full blur-3xl pointer-events-none"
            style={{ backgroundColor: primaryColor }}
          />

          <div className="text-center mb-6">
            {logoUrl ? (
              <div className="w-20 h-20 rounded-2xl mx-auto p-1 border border-[#3C4049] shadow-xl bg-[#1F2126] flex items-center justify-center mb-3">
                <img
                  src={logoUrl}
                  alt="Logo"
                  className="w-full h-full rounded-xl object-contain"
                />
              </div>
            ) : (
              <div
                style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center font-black text-xl shadow-lg mb-3"
              >
                <Lock className="w-7 h-7" />
              </div>
            )}
            <span
              style={{ color: primaryColor, borderColor: `${primaryColor}60`, backgroundColor: `${primaryColor}20` }}
              className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border"
            >
              Acesso Restrito &bull; Gestão &bull; Administrador & Professores
            </span>
            <h2 className="text-2xl font-black text-white mt-2">Área Administrativa & Docente</h2>
            <p className="text-xs text-[#C4C6CC] mt-1">
              {data?.tenant?.trade_name || slug.toUpperCase()} &bull; Gestão do Tatame & Chamadas
            </p>
          </div>

          {loginError && (
            <div className="p-3 mb-4 rounded-xl bg-red-950/50 border border-red-500/50 text-red-200 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">E-mail ou CPF do Administrador ou Professor</label>
              <input
                type="text"
                required
                placeholder="email@academia.com ou CPF"
                className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#D9232E] transition-colors"
                value={loginIdentifier}
                onChange={(e) => setLoginIdentifier(e.target.value)}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-[#C4C6CC]">Senha de Acesso</label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotIdentifier(loginIdentifier || "");
                    setForgotSuccess(false);
                    setIsForgotPasswordOpen(true);
                  }}
                  className="text-xs text-[#FF4D58] hover:text-[#B51A24] font-semibold transition-colors cursor-pointer"
                >
                  Esqueceu sua senha?
                </button>
              </div>
      <PasswordInput
                required
                placeholder="••••••••"
                className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-3 text-sm text-[#F4F4F1] placeholder:text-[#979BA6] focus:outline-none focus:border-[#D9232E] transition-colors"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
              className="w-full py-3.5 rounded-xl font-bold text-sm shadow-xl hover:scale-[1.02] transition-all flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>{isLoggingIn ? "Autenticando..." : "Entrar no Painel do Tatame"}</span>
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-[#3C4049] text-center">
            <Link
              href={`/academia/${slug}`}
              className="text-xs text-[#C4C6CC] hover:text-white transition-colors"
            >
              &larr; Voltar para a Landing Page Pública
            </Link>
          </div>

          {/* Modal Recuperação de Senha */}
          {isForgotPasswordOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
              <div className="bg-[#25272D] border border-[#3C4049] w-full max-w-md rounded-2xl p-6 shadow-2xl relative">
                <button
                  onClick={() => setIsForgotPasswordOpen(false)}
                  className="absolute top-4 right-4 text-[#C4C6CC] hover:text-white p-1 rounded-lg hover:bg-[#2F3239] transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>

                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-[#1F2126] border border-[#3C4049] flex items-center justify-center text-[#FF4D58]">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">Recuperar Acesso ao Tatame</h3>
                    <p className="text-xs text-[#C4C6CC]">Administradores e Professores do Dojô</p>
                  </div>
                </div>

                {forgotSuccess ? (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs flex items-start space-x-3">
                      <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400 mt-0.5" />
                      <div>
                        <p className="font-semibold mb-1 text-emerald-200">Solicitação Registrada com Sucesso!</p>
                        <p className="text-[#F4F4F1] leading-relaxed">
                          Se o e-mail ou CPF informado estiver vinculado como administrador ou professor deste dojô, as instruções de redefinição e desbloqueio foram despachadas.
                        </p>
                      </div>
                    </div>

                    <div className="p-3 bg-[#1F2126] border border-[#3C4049] rounded-xl text-xs space-y-2">
                      <div className="flex items-center space-x-2 text-[#C4C6CC]">
                        <ShieldCheck className="w-4 h-4 text-[#FF4D58] shrink-0" />
                        <span className="font-semibold text-white">Acesso Rápido para Gestão da Academia:</span>
                      </div>
                      <p className="text-[#C4C6CC] text-[11px] leading-relaxed">
                        Caso necessite de redefinição imediata de credenciais ou suporte urgente no dojô, contate o administrador mestre da academia ou o suporte da plataforma TATAMER.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsForgotPasswordOpen(false)}
                      className="w-full py-2.5 rounded-xl bg-[#2F3239] hover:bg-[#3C4049] text-white font-semibold text-xs transition-colors cursor-pointer"
                    >
                      Voltar ao Login
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleForgotPassword} className="space-y-4">
                    <p className="text-xs text-[#C4C6CC] leading-relaxed">
                      Informe o e-mail cadastrado ou o CPF do administrador/professor da academia para receber as instruções de recuperação.
                    </p>

                    <div>
                      <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">
                        E-mail ou CPF cadastrado
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-[#C4C6CC] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          value={forgotIdentifier}
                          onChange={(e) => setForgotIdentifier(e.target.value)}
                          placeholder="seu-email@academia.com ou CPF"
                          className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-[#979BA6] focus:outline-none focus:border-[#D9232E] transition-colors"
                        />
                      </div>
                    </div>

                    <div className="flex space-x-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setIsForgotPasswordOpen(false)}
                        className="flex-1 py-2.5 rounded-xl border border-[#3C4049] bg-zinc-900/60 hover:bg-zinc-800 text-zinc-300 font-semibold text-xs transition-colors cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        disabled={forgotLoading}
                        style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                        className="flex-1 py-2.5 rounded-xl font-bold text-xs shadow-lg hover:brightness-110 transition-all flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer"
                      >
                        {forgotLoading ? (
                          <span>Enviando...</span>
                        ) : (
                          <>
                            <KeyRound className="w-3.5 h-3.5" />
                            <span>Enviar Instruções</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Organização dos Módulos para a Sidebar SaaS TATAMER
  const pendingCount = students.filter((s) => s.status === "pending").length;
  const newLeadsCount = leads.filter((l) => l.status === "new").length;

  const sidebarCategories: NavCategory[] = adminUser?.role === "teacher"
    ? [
        {
          title: "Tatame & Ensino",
          items: [
            { id: "attendance", label: "Chamada em Tatame", icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" /> },
            { id: "classes", label: `Turmas (${classes.length})`, icon: <Calendar className="w-4 h-4" /> },
            { id: "techniques", label: `Técnicas (${techniques.length})`, icon: <BookOpen className="w-4 h-4 text-cyan-400" /> },
            ...(hasJiuJitsu ? [{ id: "cbjj", label: "Consultor CBJJ", icon: <Award className="w-4 h-4 text-[#FF4D58]" /> }] : []),
          ],
        },
        {
          title: "Comunidade",
          items: [
            { id: "students", label: `Alunos (${students.length})`, icon: <Users className="w-4 h-4" />, badge: pendingCount > 0 ? pendingCount : undefined },
            { id: "announcements", label: `Mural (${announcements.length})`, icon: <Bell className="w-4 h-4 text-amber-400" /> },
          ],
        },
      ]
    : [
        {
          title: "Visão Geral",
          items: [
            { id: "dashboard", label: "Dashboard Executivo", icon: <Sparkles className="w-4 h-4" /> },
          ],
        },
        {
          title: "Tatame & Aulas",
          items: [
            { id: "attendance", label: "Chamada em Tatame", icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" /> },
            { id: "classes", label: `Turmas (${classes.length})`, icon: <Calendar className="w-4 h-4" /> },
            { id: "techniques", label: `Técnicas (${techniques.length})`, icon: <BookOpen className="w-4 h-4 text-cyan-400" /> },
            ...(hasJiuJitsu ? [{ id: "cbjj", label: "Consultor CBJJ", icon: <Award className="w-4 h-4 text-[#FF4D58]" /> }] : []),
          ],
        },
        {
          title: "Pessoas & Atletas",
          items: [
            { id: "people", label: "Cadastro de Pessoas", icon: <Users className="w-4 h-4 text-[#FF4D58]" /> },
            { id: "students", label: `Alunos (${students.length})`, icon: <Users className="w-4 h-4" />, badge: pendingCount > 0 ? pendingCount : undefined },
            { id: "teachers", label: `Professores (${teachers.length})`, icon: <Shield className="w-4 h-4 text-blue-400" /> },
            { id: "admins", label: `Administradores (${admins.length})`, icon: <ShieldCheck className="w-4 h-4 text-purple-400" /> },
            { id: "crm", label: `CRM & Leads (${leads.length})`, icon: <MessageSquare className="w-4 h-4 text-pink-400" />, badge: newLeadsCount > 0 ? newLeadsCount : undefined },
          ],
        },
        {
          title: "Finanças & Comunicação",
          items: [
            { id: "financial", label: "Financeiro & PIX", icon: <CreditCard className="w-4 h-4 text-emerald-400" /> },
            { id: "announcements", label: `Mural de Avisos (${announcements.length})`, icon: <Bell className="w-4 h-4 text-amber-400" /> },
          ],
        },
        {
          title: "Configurações",
          items: [
            { id: "settings", label: "Dados da Academia", icon: <Building2 className="w-4 h-4 text-cyan-400" /> },
          ],
        },
      ];

  return (
    <div className="min-h-screen bg-[#18191C] text-[#F4F4F1] flex flex-col lg:flex-row selection:bg-[#D9232E] selection:text-[#F4F4F1]">
      <InactivityGuard
        enabled={Boolean(adminUser)}
        scopeKey={`tenant_admin_${slug}`}
        onLogout={handleAdminLogout}
        userLabel={adminUser?.fullName || adminUser?.email}
      />
      {/* Sidebar Lateral SaaS Fixa */}
      <AppSidebar
        activeId={activeTab}
        categories={sidebarCategories}
        onSelect={(id) => setActiveTab(id as any)}
        academyName={data?.tenant?.trade_name || "Painel da Academia"}
        academyLogoUrl={logoUrl}
        academyInitials={data?.tenant?.trade_name?.substring(0, 2).toUpperCase() || "TT"}
        primaryColor={primaryColor}
        user={adminUser ? {
          name: adminUser.fullName || "Admin",
          roleLabel: adminUser.role === "super_admin" || adminUser.isSuperAdmin
            ? "Super Admin Global"
            : adminUser.role === "teacher"
            ? "Área do Professor"
            : "Gestão do Tatame",
          email: adminUser.email,
        } : undefined}
        onLogout={handleAdminLogout}
        backToHref={`/academia/${slug}`}
        backToLabel="Página Pública"
      />

      {/* Container de Conteúdo à Direita */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen bg-[#18191C]">
        {/* Top Header Discreto */}
        <header className="h-16 px-4 sm:px-8 border-b border-[#3C4049] bg-[#1F2126]/90 backdrop-blur-md sticky top-0 z-20 flex items-center justify-between">
          <div className="flex items-center space-x-2.5 min-w-0">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#C4C6CC] truncate">
              {adminUser?.role === "teacher" ? "Módulo Docente" : "Administração SaaS"}
            </span>
            <span className="text-xs text-[#3C4049]">&bull;</span>
            <span className="text-xs sm:text-sm font-black text-white truncate">
              {sidebarCategories.flatMap(c => c.items).find(i => i.id === activeTab)?.label.split(" (")[0] || "Módulo"}
            </span>
            <span className={`hidden sm:inline-block px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border ${
              adminUser?.role === "super_admin" || adminUser?.isSuperAdmin
                ? "bg-purple-950/60 text-purple-300 border-purple-700"
                : adminUser?.role === "teacher"
                ? "bg-blue-950/60 text-blue-300 border-blue-800"
                : "bg-[#25272D] text-[#FF4D58] border-[#D9232E]/40"
            }`}>
              {adminUser?.role === "super_admin" || adminUser?.isSuperAdmin
                ? "Super Admin"
                : adminUser?.role === "teacher"
                ? "Docente"
                : "Ativo"}
            </span>
          </div>

          <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
            {/* Notificações Push PWA */}
            {adminUser?.userId && (
              <div className="hidden sm:block">
                <PushNotificationToggle
                  slug={slug}
                  userId={adminUser.userId}
                  variant="compact"
                  primaryColor={primaryColor}
                />
              </div>
            )}

            {/* Atalho Especial para Super Admin */}
            {(adminUser?.role === "super_admin" || adminUser?.isSuperAdmin) && (
              <Link
                href="/super-admin"
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-[#25272D] hover:bg-[#2F3239] border border-[#D9232E]/40 text-[#FF4D58] text-xs font-bold transition-all shadow-sm group"
                title="Voltar ao Painel Geral TATAMER Super Admin"
              >
                <Shield className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
                <span className="hidden sm:inline">Super Admin</span>
              </Link>
            )}

            {/* Sincronização */}
            <button
              onClick={loadData}
              className="p-2 rounded-xl bg-[#25272D] border border-[#3C4049] hover:border-[#D9232E] text-[#C4C6CC] hover:text-white transition-colors cursor-pointer"
              title="Atualizar dados"
            >
              <RefreshCw className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isLoading ? "animate-spin text-[#FF4D58]" : ""}`} />
            </button>
          </div>
        </header>

        {/* Conteúdo Principal com Espaçamento Harmonizado */}
        <main className="max-w-7xl mx-auto px-4 sm:px-8 py-8 flex-1 w-full">
        {feedback && (
          <div className="mb-6 p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/50 text-emerald-200 text-xs flex items-center justify-between">
            <span>{feedback}</span>
            <button onClick={() => setFeedback(null)} className="text-zinc-400 hover:text-white">✕</button>
          </div>
        )}

        {/* TRAVA E MENSAGEM PARA PERFIL DOCENTE (LIMITADO AO TATAME) */}
        {adminUser?.role === "teacher" && ["dashboard", "people", "financial", "crm", "teachers", "admins", "settings"].includes(activeTab) && (
          <div className="p-8 sm:p-12 text-center text-zinc-400 bg-[#25272D] rounded-3xl border border-[#3C4049] max-w-lg mx-auto space-y-4 shadow-2xl my-8">
            <div className="w-16 h-16 rounded-2xl bg-[#2F3239] border border-[#3C4049] text-[#FF4D58] flex items-center justify-center mx-auto shadow-lg">
              <Shield className="w-8 h-8" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold tracking-widest px-3 py-1 rounded-full bg-[#1F2126] text-[#FF4D58] border border-[#3C4049]">
                Perfil de Acesso Docente
              </span>
              <h3 className="text-xl font-black text-white mt-3">Acesso Exclusivo à Rotina de Tatame</h3>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Como <strong>Professor do Dojô</strong>, seu perfil possui foco total na parte pedagógica: chamada em tatame, turmas, currículo de técnicas e histórico de graduações. Dados financeiros e gestão empresarial são restritos à administração da academia.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setActiveTab("attendance")}
                style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                className="px-6 py-2.5 rounded-xl font-bold text-xs cursor-pointer shadow-lg inline-flex items-center space-x-2 hover:opacity-90 transition-all"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Ir para Chamada em Tatame</span>
              </button>
            </div>
          </div>
        )}

        {/* ABA: DASHBOARD */}
        {activeTab === "dashboard" && adminUser?.role !== "teacher" && (
          <div className="space-y-6">
            <AppHeader
              icon={<Sparkles className="w-6 h-6 text-[#FF4D58]" />}
              title="Dashboard Executivo"
              description="Visão consolidada da operação do tatame, atletas matriculados, receitas e alertas operacionais."
              actions={
                <div className="flex items-center space-x-2.5">
                  <Link
                    href={`/academia/${slug}`}
                    target="_blank"
                    className="px-3.5 py-2 rounded-xl bg-[#25272D] hover:bg-[#2F3239] border border-[#3C4049] text-xs font-bold text-white flex items-center space-x-1.5 transition-all shadow-sm"
                  >
                    <Globe className="w-3.5 h-3.5 text-[#FF4D58]" />
                    <span>Ver Landing Page</span>
                  </Link>
                  <button
                    onClick={() => setActiveTab("attendance")}
                    className="px-4 py-2 rounded-xl bg-[#D9232E] hover:bg-[#B51A24] text-[#F4F4F1] text-xs font-black flex items-center space-x-1.5 transition-all shadow-md shadow-[#D9232E]/20 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Chamada ao Vivo</span>
                  </button>
                </div>
              }
            />
            {/* Alerta de Novos Alunos Aguardando Aprovação */}
            {students.filter((s) => s.status === "pending").length > 0 && (
              <div className="p-4 sm:p-5 rounded-3xl bg-amber-950/40 border border-amber-500/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl animate-in fade-in">
                <div className="flex items-center space-x-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
                    <Clock className="w-6 h-6 animate-pulse" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                        Ação Necessária
                      </span>
                      <span className="text-xs text-amber-200/80 font-semibold">
                        {students.filter((s) => s.status === "pending").length}{" "}
                        {students.filter((s) => s.status === "pending").length === 1 ? "solicitação de matrícula" : "solicitações de matrícula"}
                      </span>
                    </div>
                    <h4 className="text-sm sm:text-base font-bold text-white mt-1">
                      {students.filter((s) => s.status === "pending").length === 1
                        ? "1 Novo Atleta Aguardando Aprovação no Tatame"
                        : `${students.filter((s) => s.status === "pending").length} Novos Atletas Aguardando Aprovação no Tatame`}
                    </h4>
                    <p className="text-xs text-zinc-300 mt-0.5">
                      Alunos realizaram auto-cadastro pelo portal e aguardam liberação da administração para acessar o tatame.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setActiveTab("students");
                    setStudentStatusFilter("pending");
                  }}
                  className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center justify-center space-x-2 transition-all shadow-lg shadow-amber-900/30 cursor-pointer shrink-0"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Revisar e Aprovar</span>
                </button>
              </div>
            )}

            {/* Banner de Acesso Rápido à Landing Page Pública */}
            <div className="p-4 sm:p-5 rounded-3xl bg-[#1F2126] border border-[#3C4049] flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
              <div className="flex items-center space-x-3.5">
                <div className="w-11 h-11 rounded-2xl bg-cyan-950/60 border border-cyan-800/60 flex items-center justify-center text-cyan-400 shrink-0">
                  <Globe className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm sm:text-base font-bold text-white flex items-center space-x-2">
                    <span>Landing Page Oficial da Academia</span>
                    <span className="text-[10px] text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-2 py-0.5 rounded-full font-semibold">Online</span>
                  </h4>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Endereço público do seu dojô: <span className="text-cyan-400 font-mono font-semibold">/academia/{slug}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2 shrink-0">
                <Link
                  href={`/academia/${slug}`}
                  className="px-4 py-2.5 rounded-xl bg-[#2F3239] hover:bg-[#3C4049] border border-[#3C4049] hover:border-cyan-500/50 text-white text-xs font-bold flex items-center space-x-2 transition-all shadow-sm"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Acessar Landing Page</span>
                </Link>
                <button
                  onClick={() => {
                    if (typeof window !== "undefined") {
                      navigator.clipboard.writeText(`${window.location.origin}/academia/${slug}`);
                      setFeedback("Link da landing page copiado para a área de transferência!");
                    }
                  }}
                  className="p-2.5 rounded-xl bg-[#25272D] hover:bg-[#2F3239] border border-[#3C4049] text-zinc-300 hover:text-white transition-colors cursor-pointer"
                  title="Copiar link da landing page"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Card Destaque: Descrição Institucional da Academia (Exibida na Landing Page) */}
            <div className="p-6 rounded-3xl bg-[#25272D] border border-[#3C4049] shadow-xl relative overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#3C4049]">
                <div className="flex items-center space-x-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-amber-950/60 border border-amber-800/60 flex items-center justify-center text-amber-400 shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h4 className="text-sm sm:text-base font-bold text-white">
                        Descrição Institucional do Dojô
                      </h4>
                      <span className="text-[10px] text-cyan-400 bg-cyan-950/60 border border-cyan-800/60 px-2 py-0.5 rounded-full font-semibold">
                        Apresentada na Landing Page
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Conteúdo oficial exibido na seção &ldquo;Sobre o Dojô&rdquo; da sua landing page pública.
                    </p>
                  </div>
                </div>

                {!isEditingDescription && (
                  <button
                    onClick={() => {
                      setDescriptionDraft(data?.tenant?.description || "");
                      setIsEditingDescription(true);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#2F3239] hover:bg-[#3C4049] border border-[#3C4049] hover:border-amber-500/50 text-white text-xs font-bold flex items-center space-x-1.5 transition-all cursor-pointer self-start sm:self-auto shrink-0"
                  >
                    <Edit2 className="w-3.5 h-3.5 text-amber-400" />
                    <span>Editar Descrição</span>
                  </button>
                )}
              </div>

              {isEditingDescription ? (
                <form onSubmit={handleSaveInstitutionalDescription} className="mt-4 space-y-3">
                  <textarea
                    rows={5}
                    value={descriptionDraft}
                    onChange={(e) => setDescriptionDraft(e.target.value)}
                    placeholder="Conte a história, os valores marciais, a metodologia e a missão da sua academia..."
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-2xl p-4 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-400 leading-relaxed font-normal resize-y"
                    required
                  />
                  <div className="flex items-center justify-end space-x-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsEditingDescription(false)}
                      className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#25272D] hover:bg-[#2F3239] text-zinc-400 hover:text-white border border-[#3C4049] cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingDescription}
                      style={{ backgroundColor: primaryColor }}
                      className="px-5 py-2 rounded-xl text-xs font-bold text-white shadow-lg hover:brightness-110 active:scale-95 transition-all flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isSavingDescription ? "Salvando..." : "Salvar e Atualizar Landing Page"}</span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="mt-4 p-4 rounded-2xl bg-[#1F2126] border border-[#3C4049]">
                  <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed italic whitespace-pre-line">
                    &ldquo;{data?.tenant?.description || "Nenhuma descrição institucional cadastrada ainda. Clique em Editar para apresentar a história da sua academia na Landing Page."}&rdquo;
                  </p>
                </div>
              )}

              {/* Endereço & Localização do Dojô na Landing Page */}
              {(() => {
                const addr = data?.tenant?.contact_info?.address;
                const addrFormatted = addr ? [
                  addr.street ? `${addr.street}${addr.number ? `, ${addr.number}` : ""}` : "",
                  addr.neighborhood ? `${addr.neighborhood}, ${addr.city || ""} - ${addr.state || ""}` : `${addr.city || ""} - ${addr.state || ""}`,
                  addr.zip ? `CEP: ${addr.zip}` : "",
                ].filter(Boolean).join(" • ") : null;

                return (
                  <div className="mt-4 pt-4 border-t border-[#3C4049] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-zinc-400">
                    <div className="flex items-center space-x-2 min-w-0">
                      <MapPin className="w-4 h-4 text-cyan-400 shrink-0" />
                      <span className="truncate">
                        Localização no Mapa: <strong className="text-zinc-200">{addrFormatted || "Endereço oficial do Dojô"}</strong>
                      </span>
                    </div>
                    <Link
                      href={`/academia/${slug}#localizacao`}
                      target="_blank"
                      className="text-cyan-400 hover:text-cyan-300 font-semibold flex items-center space-x-1 shrink-0"
                    >
                      <span>Ver Mapa na Landing Page</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                );
              })()}
            </div>

            {/* Card Destaque: Plano Contratado & Assinatura SaaS */}
            <div className="p-6 rounded-3xl bg-[#25272D] border border-[#3C4049] flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xl relative overflow-hidden">
              <div className="flex items-start space-x-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-950 border border-emerald-800/80 flex items-center justify-center shrink-0 text-emerald-400">
                  <Shield className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center space-x-2 flex-wrap gap-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800/60">
                      Plano Contratado
                    </span>
                    <span className="text-xs text-zinc-400 font-mono">
                      Assinatura SaaS Ativa
                    </span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-black text-white mt-1 flex items-center space-x-2 flex-wrap">
                    <span>{data?.subscriptionPlan?.name || "Plano Pro"}</span>
                    <span className="text-emerald-400 text-lg font-bold">
                      • {formatCurrency(data?.subscriptionPlan?.monthly_price || 279)}/mês
                    </span>
                  </h3>
                  <p className="text-xs text-zinc-400 mt-1">
                    Capacidade: <strong className="text-slate-200">{data?.stats?.activeStudents || 0}</strong> de{" "}
                    <strong className="text-white">
                      {data?.subscriptionPlan?.max_students ? `${data.subscriptionPlan.max_students} alunos` : "Alunos Ilimitados"}
                    </strong>{" "}
                    &bull; <strong className="text-slate-200">{data?.stats?.teachersCount || 0}</strong> de{" "}
                    <strong className="text-white">
                      {data?.subscriptionPlan?.max_teachers ? `${data.subscriptionPlan.max_teachers} professores` : "Professores Ilimitados"}
                    </strong>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="px-3.5 py-2 rounded-xl bg-[#1F2126] border border-[#3C4049] text-xs">
                  <span className="text-[10px] text-slate-500 block uppercase font-bold">Status do Tenant</span>
                  <span className="font-semibold text-emerald-400 flex items-center space-x-1 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Regular & Ativo</span>
                  </span>
                </div>
                <div className="px-3.5 py-2 rounded-xl bg-[#1F2126] border border-[#3C4049] text-xs">
                  <span className="text-[10px] text-slate-500 block uppercase font-bold">Cobrança</span>
                  <span className="font-semibold text-white mt-0.5 block">Recorrência Mensal</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <MetricCard
                title="Alunos Ativos"
                value={data?.stats?.activeStudents || 0}
                subtitle={`Total: ${data?.stats?.totalStudents || 0} matriculados (${data?.stats?.minorStudents || 0} Kids)`}
                icon={<Users className="w-5 h-5 text-[#FF4D58]" />}
                highlight
                onClick={() => setActiveTab("students")}
              />

              <MetricCard
                title="Professores"
                value={data?.stats?.teachersCount || 0}
                subtitle="Corpo docente habilitado"
                icon={<Shield className="w-5 h-5 text-[#FF4D58]" />}
                onClick={() => setActiveTab("teachers")}
              />

              <MetricCard
                title="Turmas Ativas"
                value={data?.stats?.classesCount || 0}
                subtitle="Horários na grade semanal"
                icon={<Calendar className="w-5 h-5 text-[#FF4D58]" />}
                onClick={() => setActiveTab("classes")}
              />

              <MetricCard
                title="Recebido no Mês"
                value={formatCurrency(financialReport?.totalPaid || 0)}
                subtitle="Faturamento liquidado"
                icon={<DollarSign className="w-5 h-5 text-[#22C55E]" />}
                onClick={() => setActiveTab("financial")}
              />
            </div>

            {/* Aniversariantes do Mês */}
            <div className="p-6 rounded-3xl bg-[#25272D] border border-[#3C4049]">
              <div className="flex items-center space-x-2 text-cyan-400 mb-4">
                <Sparkles className="w-5 h-5" />
                <h3 className="font-bold text-white text-base">Aniversariantes Deste Mês</h3>
              </div>

              {(data?.stats?.birthdaysThisMonth || []).length === 0 ? (
                <p className="text-xs text-zinc-400">Nenhum aniversariante cadastrado para este mês.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {data.stats.birthdaysThisMonth.map((b: any) => (
                    <div key={b.id} className="p-4 rounded-2xl bg-[#1F2126] border border-[#3C4049] flex items-center justify-between">
                      <div>
                        <p className="font-bold text-sm text-white">{b.fullName}</p>
                        <p className="text-xs text-zinc-400">
                          Data: {new Date(b.birthDate).toLocaleDateString("pt-BR", { day: "2-digit", month: "long" })}
                        </p>
                      </div>
                      <span className="text-xs px-2.5 py-1 rounded-full bg-blue-950 text-cyan-400 border border-blue-900 font-bold">
                        Parabéns!
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ABA: CADASTRO CENTRALIZADO DE PESSOAS */}
        {activeTab === "people" && adminUser?.role !== "teacher" && (
          <PeopleManagementSection
            slug={slug}
            canManageAdminsAndStaff={adminUser?.role !== "teacher"}
            onChanged={loadData}
          />
        )}

        {/* ABA: ALUNOS & LOTE DE DIPLOMAS */}
        {activeTab === "students" && (
          <div className="space-y-6">
            <AppHeader
              icon={<Users className="w-6 h-6 text-[#FF4D58]" />}
              title="Atletas & Matrículas"
              description="Gestão completa de alunos adultos e categorias infantis (Kids), prontuário médico e graduações."
              actions={
                <div className="flex items-center space-x-2.5">
                  <button
                    onClick={handleDownloadBatchZip}
                    disabled={isDownloadingZip}
                    className="px-4 py-2.5 rounded-xl font-bold text-xs bg-[#25272D] hover:bg-[#2F3239] text-white border border-[#3C4049] flex items-center space-x-2 transition-all disabled:opacity-50 cursor-pointer shadow-sm"
                    title="Gera um pacote ZIP com os diplomas em PDF de todos os alunos graduados"
                  >
                    <Download className="w-4 h-4 text-[#FF4D58]" />
                    <span>{isDownloadingZip ? "Compactando..." : "Diplomas em ZIP"}</span>
                  </button>

                  <button
                    onClick={() => setIsStudentModalOpen(true)}
                    className="px-4 py-2.5 rounded-xl font-black text-xs bg-[#D9232E] hover:bg-[#B51A24] text-[#F4F4F1] shadow-md shadow-[#D9232E]/20 flex items-center space-x-2 hover:scale-[1.02] transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Matricular Novo Aluno</span>
                  </button>
                </div>
              }
            />

            {/* Busca e Ordenação Alfabética pt-BR */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2 relative">
                <Search className="w-4 h-4 text-[#979BA6] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={studentSearch}
                  onChange={(e) => {
                    setStudentSearch(e.target.value);
                    setStudentPage(1);
                  }}
                  placeholder="Pesquisar aluno por nome completo, e-mail ou CPF..."
                  className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl pl-10 pr-4 py-2.5 text-xs text-[#F4F4F1] placeholder:text-[#979BA6] focus:outline-none focus:border-[#D9232E]"
                />
              </div>

              <select
                value={studentSortBy}
                onChange={(e) => {
                  setStudentSortBy(e.target.value as any);
                  setStudentPage(1);
                }}
                aria-label="Ordenar alunos"
                className="bg-[#1F2126] border border-[#3C4049] rounded-xl px-3.5 py-2.5 text-xs text-[#F4F4F1] focus:outline-none focus:border-[#D9232E]"
              >
                <option value="name_asc">Ordem Alfabética (A → Z)</option>
                <option value="name_desc">Ordem Alfabética (Z → A)</option>
                <option value="newest">Matrículas Mais Recentes</option>
                <option value="oldest">Matrículas Mais Antigas</option>
              </select>
            </div>

            {/* Filtros de Status (Todos, Ativos, Inativos, Aguardando Aprovação, Recusados) */}
            <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-[#1F2126] border border-[#3C4049]">
              <button
                onClick={() => { setStudentStatusFilter("all"); setStudentPage(1); }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  studentStatusFilter === "all"
                    ? "bg-zinc-700 text-white shadow"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                Todos ({students.length})
              </button>

              <button
                onClick={() => setStudentStatusFilter("active")}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  studentStatusFilter === "active"
                    ? "bg-emerald-600 text-white shadow"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                Ativos ({students.filter((s) => s.status === "active").length})
              </button>

              <button
                onClick={() => setStudentStatusFilter("inactive")}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  studentStatusFilter === "inactive"
                    ? "bg-amber-600 text-white shadow"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                Inativos ({students.filter((s) => s.status === "inactive").length})
              </button>

              <button
                onClick={() => setStudentStatusFilter("pending")}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 cursor-pointer ${
                  studentStatusFilter === "pending"
                    ? "bg-amber-500 text-[#1F2126] font-black shadow"
                    : "text-amber-400 hover:text-amber-300"
                }`}
              >
                <span>Aguardando Aprovação ({students.filter((s) => s.status === "pending").length})</span>
                {students.filter((s) => s.status === "pending").length > 0 && (
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                )}
              </button>

              {students.filter((s) => s.status === "rejected").length > 0 && (
                <button
                  onClick={() => setStudentStatusFilter("rejected")}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    studentStatusFilter === "rejected"
                      ? "bg-rose-900/60 text-rose-200 border border-rose-700 shadow"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Recusados ({students.filter((s) => s.status === "rejected").length})
                </button>
              )}
            </div>

            {/* Listagem de Alunos */}
            <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl overflow-hidden">
              {(() => {
                const ptBrCollator = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });
                const currentYear = new Date().getFullYear();
                const searchLower = studentSearch.trim().toLowerCase();
                const searchDigits = studentSearch.replace(/\D/g, "");

                const filtered = students
                  .filter((st) => {
                    if (studentStatusFilter !== "all" && st.status !== studentStatusFilter) return false;
                    if (!searchLower) return true;
                    return (
                      st.app_users?.full_name?.toLowerCase().includes(searchLower) ||
                      st.app_users?.email?.toLowerCase().includes(searchLower) ||
                      (searchDigits && st.app_users?.cpf?.includes(searchDigits))
                    );
                  })
                  .sort((a, b) => {
                    const nameA = (a.app_users?.full_name || "").trim();
                    const nameB = (b.app_users?.full_name || "").trim();
                    if (studentSortBy === "name_desc") return ptBrCollator.compare(nameB, nameA);
                    if (studentSortBy === "newest") return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
                    if (studentSortBy === "oldest") return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
                    return ptBrCollator.compare(nameA, nameB);
                  });

                const totalPages = Math.max(1, Math.ceil(filtered.length / STUDENTS_PER_PAGE));
                const safePage = Math.min(studentPage, totalPages);
                const paginated = filtered.slice((safePage - 1) * STUDENTS_PER_PAGE, safePage * STUDENTS_PER_PAGE);

                if (filtered.length === 0) {
                  return (
                    <div className="p-16 text-center text-[#979BA6]">
                      <p className="text-sm">
                        {studentStatusFilter === "pending"
                          ? "Nenhuma matrícula aguardando aprovação no momento."
                          : studentStatusFilter === "inactive"
                          ? "Nenhum aluno inativo no momento."
                          : studentStatusFilter === "rejected"
                          ? "Nenhum cadastro recusado."
                          : "Nenhum aluno encontrado para este filtro."}
                      </p>
                    </div>
                  );
                }

                return (
                  <>
                  <div className="divide-y divide-[#3C4049] overflow-x-auto">
                    {paginated.map((st) => {
                      const currentGraduation = st.student_graduations?.[0];
                      const isPending = st.status === "pending";
                      const isRejected = st.status === "rejected";
                      const isInactive = st.status === "inactive";

                      return (
                        <div
                          key={st.id}
                          className={`p-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 transition-colors ${
                            isPending
                              ? "bg-amber-950/15 border-l-4 border-amber-500 hover:bg-amber-950/25"
                              : isRejected
                              ? "bg-rose-950/10 border-l-4 border-rose-700 hover:bg-rose-950/20 opacity-80"
                              : isInactive
                              ? "bg-zinc-900/40 border-l-4 border-amber-600/70 hover:bg-zinc-900/60 opacity-85"
                              : "hover:bg-[#2F3239]/40"
                          }`}
                        >
                          <div className="flex items-start space-x-4">
                            {st.photo_url ? (
                              <div className="w-12 h-12 rounded-2xl overflow-hidden border border-[#3C4049] bg-black shrink-0">
                                <img
                                  src={st.photo_url}
                                  alt={st.app_users?.full_name || "Foto Aluno"}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            ) : (
                              <div className="w-12 h-12 rounded-2xl bg-slate-800 flex items-center justify-center font-bold text-white shrink-0">
                                {st.app_users?.full_name?.substring(0, 2).toUpperCase() || "AL"}
                              </div>
                            )}

                            <div>
                              <div className="flex items-center space-x-2 flex-wrap gap-1">
                                <h4 className="font-bold text-base text-white">{st.app_users?.full_name}</h4>

                                {isPending ? (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-950 text-amber-300 border border-amber-700 flex items-center space-x-1 animate-pulse">
                                    <Clock className="w-3 h-3" />
                                    <span>Aguardando Aprovação</span>
                                  </span>
                                ) : isRejected ? (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-950 text-rose-400 border border-rose-800">
                                    Recusado
                                  </span>
                                ) : isInactive ? (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-950/70 text-amber-300 border border-amber-700/70">
                                    Inativo / Trancado
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950 text-emerald-400 border border-emerald-800">
                                    Ativo
                                  </span>
                                )}

                                {st.is_minor ? (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-pink-950 text-pink-300 border border-pink-900 flex items-center space-x-1">
                                    <Baby className="w-3 h-3" />
                                    <span>Kids {st.birth_date ? `(${currentYear - parseInt(st.birth_date.split("-")[0], 10)} anos)` : ""}</span>
                                  </span>
                                ) : (
                                  st.birth_date && (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-950 text-blue-300 border border-blue-900">
                                      {currentYear - parseInt(st.birth_date.split("-")[0], 10) >= 30 ? "Master" : "Adulto"} ({currentYear - parseInt(st.birth_date.split("-")[0], 10)} anos)
                                    </span>
                                  )
                                )}
                              </div>

                              <p className="text-xs text-zinc-400 mt-0.5">
                                {st.app_users?.email} &bull; {st.app_users?.phone || "Sem telefone"} {st.app_users?.cpf ? `• CPF: ${st.app_users.cpf}` : ""}
                              </p>

                              <div className="flex flex-wrap items-center gap-2 mt-2">
                                {currentGraduation ? (
                                  <span
                                    style={{
                                      backgroundColor: currentGraduation.ranks_config?.belt_color || "#333",
                                      color: currentGraduation.ranks_config?.belt_color === "#FFFFFF" ? "#000" : "#FFF",
                                    }}
                                    className="px-2.5 py-0.5 rounded text-[10px] font-bold border border-[#3C4049]"
                                  >
                                    {currentGraduation.ranks_config?.rank_name} {currentGraduation.stripes > 0 ? `(${currentGraduation.stripes}º Grau)` : ""}
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-slate-500">
                                    {isPending ? "Faixa a ser definida na aprovação" : "Sem graduação registrada"}
                                  </span>
                                )}

                                {st.is_minor && st.student_guardians?.[0]?.guardians?.app_users && (
                                  <span className="text-[10px] text-zinc-300 bg-[#1F2126] px-2 py-0.5 rounded border border-[#3C4049]">
                                    Resp.: <strong className="text-white">{st.student_guardians[0].guardians.app_users.full_name}</strong> ({st.student_guardians[0].guardians.app_users.phone || "s/ tel"})
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                            {/* Ações Administrativas de Aluno */}
                            <div className="flex flex-wrap items-center gap-1.5 self-end lg:self-center">
                              {/* Visualizar Aluno */}
                              <button
                                onClick={() => setSelectedStudentForView(st)}
                                className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors cursor-pointer"
                                title="Visualizar ficha completa do atleta"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              {/* Editar Aluno */}
                              <button
                                onClick={() => handleOpenEditStudent(st)}
                                className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-cyan-400 transition-colors cursor-pointer"
                                title="Editar dados cadastrais do aluno"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>

                              {/* Resetar Senha */}
                              <button
                                onClick={() => handleOpenResetPassword(st)}
                                className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-amber-400 transition-colors cursor-pointer"
                                title="Redefinir / Resetar senha de acesso"
                              >
                                <KeyRound className="w-3.5 h-3.5" />
                              </button>

                              {/* Ativar / Inativar Matrícula do Aluno */}
                              {!isPending && !isRejected && (
                                <button
                                  onClick={() => handleToggleStudentStatus(st)}
                                  className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                                    isInactive
                                      ? "bg-amber-950/50 hover:bg-amber-900 border-amber-700/70 text-amber-300"
                                      : "bg-zinc-800 hover:bg-zinc-700 border-[#3C4049] text-emerald-400 hover:text-emerald-300"
                                  }`}
                                  title={isInactive ? "Reativar matrícula do aluno" : "Inativar matrícula do aluno"}
                                >
                                  <Power className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Excluir Aluno */}
                              <button
                                onClick={() => handleDeleteStudent(st.id, st.app_users?.full_name || "Aluno")}
                                className="p-2 rounded-xl bg-rose-950/40 hover:bg-rose-900 border border-rose-800/60 text-rose-300 transition-colors cursor-pointer"
                                title="Excluir cadastro do aluno"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>

                              {isPending ? (
                                <>
                                  <button
                                    onClick={() => handleOpenApproveModal(st)}
                                    className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center space-x-1.5 shadow-lg shadow-emerald-600/20 transition-all cursor-pointer"
                                    title="Aprovar matrícula do atleta e liberar acesso ao tatame"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Aprovar</span>
                                  </button>
                                  <button
                                    onClick={() => handleRejectStudent(st.id, st.app_users?.full_name || "Aluno")}
                                    className="px-3 py-2 rounded-xl text-xs font-semibold bg-rose-950/60 hover:bg-rose-900 border border-rose-800 text-rose-300 flex items-center space-x-1 transition-all cursor-pointer"
                                    title="Recusar solicitação de cadastro"
                                  >
                                    <XCircle className="w-3.5 h-3.5" />
                                    <span>Recusar</span>
                                  </button>
                                </>
                              ) : isRejected ? (
                                <button
                                  onClick={() => handleOpenApproveModal(st)}
                                  className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-white flex items-center space-x-1.5 transition-all cursor-pointer"
                                  title="Reavaliar e aprovar aluno"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                                  <span>Reativar</span>
                                </button>
                              ) : (
                                <button
                                  onClick={() => {
                                    setSelectedStudentForGraduation(st);
                                    setIsGraduationModalOpen(true);
                                  }}
                                  className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-white flex items-center space-x-1.5 transition-all cursor-pointer"
                                  title="Graduar e emitir certificado oficial"
                                >
                                  <Award className="w-3.5 h-3.5 text-amber-400" />
                                  <span>Graduar</span>
                                </button>
                              )}
                            </div>
                        </div>
                      );
                    })}
                  </div>
                  {totalPages > 1 && (
                    <div className="px-5 py-4 border-t border-[#3C4049] bg-[#1F2126] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#C4C6CC]">
                      <span>
                        Exibindo {(safePage - 1) * STUDENTS_PER_PAGE + 1}–{Math.min(safePage * STUDENTS_PER_PAGE, filtered.length)} de {filtered.length} atletas
                      </span>
                      <div className="flex items-center space-x-2">
                        <button
                          type="button"
                          disabled={safePage <= 1}
                          onClick={() => setStudentPage((p) => Math.max(1, p - 1))}
                          className="px-3 py-1.5 rounded-lg bg-[#25272D] border border-[#3C4049] disabled:opacity-40 hover:border-[#D9232E] cursor-pointer"
                        >
                          Anterior
                        </button>
                        <span className="font-mono font-bold text-[#F4F4F1]">
                          Página {safePage} de {totalPages}
                        </span>
                        <button
                          type="button"
                          disabled={safePage >= totalPages}
                          onClick={() => setStudentPage((p) => Math.min(totalPages, p + 1))}
                          className="px-3 py-1.5 rounded-lg bg-[#25272D] border border-[#3C4049] disabled:opacity-40 hover:border-[#D9232E] cursor-pointer"
                        >
                          Próxima
                        </button>
                      </div>
                    </div>
                  )}
                  </>
                );
              })()}
            </div>
          </div>
        )}

        {/* ABA: PROFESSORES */}
        {activeTab === "teachers" && adminUser?.role !== "teacher" && (
          <div className="space-y-6">
            <AppHeader
              icon={<Shield className="w-6 h-6 text-[#FF4D58]" />}
              title="Corpo Docente"
              description="Professores, mestres e instrutores credenciados para conduzir turmas e chamadas."
              actions={
                <button
                  onClick={handleOpenNewTeacher}
                  className="px-4 py-2.5 rounded-xl font-black text-xs bg-[#D9232E] hover:bg-[#B51A24] text-[#F4F4F1] shadow-md shadow-[#D9232E]/20 flex items-center space-x-2 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Novo Professor</span>
                </button>
              }
            />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {teachers.map((t) => {
                const photo = t.photo_url || t.app_users?.avatar_url;
                return (
                  <div key={t.id} className="p-6 rounded-2xl bg-[#25272D] border border-[#3C4049] flex flex-col justify-between shadow-lg">
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        {photo ? (
                          <img
                            src={photo}
                            alt={t.app_users?.full_name || "Professor"}
                            className="w-14 h-14 rounded-2xl object-cover border border-[#3C4049] bg-[#18191C]"
                          />
                        ) : (
                          <div className="w-14 h-14 rounded-2xl bg-blue-950 border border-blue-800 flex items-center justify-center font-bold text-white text-base">
                            {t.app_users?.full_name?.substring(0, 2).toUpperCase() || "PR"}
                          </div>
                        )}
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            t.is_active !== false
                              ? "bg-emerald-950/80 text-emerald-400 border border-emerald-800/80"
                              : "bg-zinc-800 text-zinc-400 border border-zinc-700"
                          }`}
                        >
                          {t.is_active !== false ? "Ativo" : "Inativo"}
                        </span>
                      </div>

                      <h4 className="font-bold text-lg text-white">{t.app_users?.full_name}</h4>
                      <p className="text-xs text-zinc-400">{t.app_users?.email}</p>
                      {t.app_users?.phone && (
                        <p className="text-xs text-zinc-300 mt-1 flex items-center space-x-1.5">
                          <Phone className="w-3 h-3 text-[#979BA6]" />
                          <span>{maskPhone(t.app_users.phone)}</span>
                        </p>
                      )}
                      {t.federation_registry && (
                        <p className="text-xs text-cyan-400 mt-2">Reg. Federação: {t.federation_registry}</p>
                      )}
                      {t.biography && (
                        <p className="text-xs text-zinc-400 mt-3 line-clamp-2">{t.biography}</p>
                      )}
                    </div>

                    <div className="mt-5 pt-4 border-t border-[#3C4049] flex items-center justify-end space-x-2">
                      <button
                        type="button"
                        onClick={() => setViewingTeacher(t)}
                        className="px-3 py-2 rounded-xl bg-[#1F2126] hover:bg-[#2F3239] text-zinc-200 text-xs font-semibold flex items-center space-x-1.5 border border-[#3C4049] cursor-pointer"
                        title="Visualizar ficha do professor"
                      >
                        <Eye className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Visualizar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenEditTeacher(t)}
                        className="px-3 py-2 rounded-xl bg-[#2F3239] hover:bg-zinc-700 text-zinc-100 text-xs font-semibold flex items-center space-x-1.5 border border-[#3C4049] cursor-pointer"
                        title="Editar dados e foto do professor"
                      >
                        <Edit2 className="w-3.5 h-3.5 text-blue-400" />
                        <span>Editar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTeacher(t)}
                        className="p-2 rounded-xl bg-red-950/40 hover:bg-red-900/60 border border-red-800/40 text-red-400 cursor-pointer"
                        title="Excluir professor"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ABA: ADMINISTRADORES DA ACADEMIA */}
        {activeTab === "admins" && adminUser?.role !== "teacher" && (
          <div className="space-y-6">
            <AppHeader
              icon={<ShieldCheck className="w-6 h-6 text-[#FF4D58]" />}
              title="Administradores da Academia"
              description="Gestores com acesso ao painel administrativo, matrículas, faturas e controle operacional."
              actions={
                <button
                  onClick={handleOpenNewAdmin}
                  className="px-4 py-2.5 rounded-xl font-black text-xs bg-[#D9232E] hover:bg-[#B51A24] text-[#F4F4F1] shadow-md shadow-[#D9232E]/20 flex items-center space-x-2 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Novo Administrador</span>
                </button>
              }
            />

            {admins.length === 0 ? (
              <div className="p-12 text-center text-zinc-400 bg-[#25272D] rounded-2xl border border-[#3C4049]">
                <ShieldCheck className="w-10 h-10 text-purple-400 mx-auto mb-3" />
                <h3 className="text-base font-bold text-white">Nenhum administrador listado</h3>
                <p className="text-xs text-zinc-400 mt-1 max-w-sm mx-auto">
                  Cadastre os gestores e recepcionistas que possuem acesso administrativo ao sistema.
                </p>
                <button
                  onClick={handleOpenNewAdmin}
                  style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                  className="mt-4 px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center space-x-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Cadastrar Administrador</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {admins.map((adm) => (
                  <div
                    key={adm.id}
                    className="p-6 rounded-2xl bg-[#25272D] border border-[#3C4049] flex flex-col justify-between hover:border-[#3C4049] transition-all shadow-lg"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        {adm.avatarUrl ? (
                          <img
                            src={adm.avatarUrl}
                            alt={adm.fullName || "Administrador"}
                            className="w-14 h-14 rounded-2xl object-cover border border-[#3C4049] bg-[#18191C]"
                          />
                        ) : (
                          <div className="w-14 h-14 rounded-2xl bg-purple-950/80 border border-purple-800 flex items-center justify-center font-bold text-purple-300">
                            {adm.fullName?.substring(0, 2).toUpperCase() || "AD"}
                          </div>
                        )}
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            adm.status === "active"
                              ? "bg-emerald-950/80 text-emerald-400 border border-emerald-800/80"
                              : "bg-zinc-800 text-zinc-400 border border-zinc-700"
                          }`}
                        >
                          {adm.status === "active" ? "Ativo" : "Inativo"}
                        </span>
                      </div>

                      <h4 className="font-bold text-lg text-white">{adm.fullName}</h4>
                      <p className="text-xs text-zinc-400 mt-0.5">{adm.email}</p>

                      <div className="mt-4 pt-4 border-t border-[#3C4049] space-y-1.5 text-xs text-zinc-400">
                        {adm.phone && (
                          <p className="flex items-center space-x-2">
                            <Phone className="w-3.5 h-3.5 text-[#979BA6]" />
                            <span>{maskPhone(adm.phone)}</span>
                          </p>
                        )}
                        {adm.cpf && (
                          <p className="flex items-center space-x-2 font-mono">
                            <span className="text-[#979BA6] text-[10px]">CPF:</span>
                            <span>{maskCpf(adm.cpf)}</span>
                          </p>
                        )}
                        <p className="text-[11px] text-[#979BA6] pt-1">
                          Perfil: <strong>Administrador do Dojô</strong>
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 pt-4 border-t border-[#3C4049] flex items-center justify-end space-x-2">
                      <button
                        onClick={() => handleOpenEditAdmin(adm)}
                        className="px-3.5 py-2 rounded-xl bg-[#2F3239] hover:bg-[#2F3239] text-zinc-200 text-xs font-semibold flex items-center space-x-1.5 transition-colors border border-[#3C4049] cursor-pointer"
                        title="Editar dados cadastrais e senha"
                      >
                        <Edit2 className="w-3.5 h-3.5 text-blue-400" />
                        <span>Editar</span>
                      </button>

                      <button
                        onClick={() => handleToggleAdminStatus(adm)}
                        className={`p-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                          adm.status === "active"
                            ? "bg-amber-950/40 border-amber-800/40 text-amber-400 hover:bg-amber-900/60"
                            : "bg-emerald-950/40 border-emerald-800/40 text-emerald-400 hover:bg-emerald-900/60"
                        }`}
                        title={adm.status === "active" ? "Inativar administrador" : "Reativar administrador"}
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ABA: TURMAS & GRADE COM HORÁRIOS E PROFESSORES */}
        {activeTab === "classes" && (
          <div className="space-y-6">
            <AppHeader
              icon={<Calendar className="w-6 h-6 text-[#FF4D58]" />}
              title="Grade de Turmas & Horários"
              description="Gerenciamento de turmas, modalidades, horários semanais e professores responsáveis."
              actions={
                <button
                  onClick={() => setIsClassModalOpen(true)}
                  className="px-4 py-2.5 rounded-xl font-black text-xs bg-[#D9232E] hover:bg-[#B51A24] text-[#F4F4F1] shadow-md shadow-[#D9232E]/20 flex items-center space-x-2 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Criar Nova Turma</span>
                </button>
              }
            />

            <div className="space-y-4">
              {classes.map((c) => (
                <div key={c.id} className="p-6 rounded-2xl bg-[#25272D] border border-[#3C4049] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded bg-blue-950 text-cyan-400 border border-blue-900">
                      {c.modalities?.name} &bull; {c.age_group}
                    </span>
                    <h4 className="text-lg font-bold text-white mt-2">{c.name}</h4>
                    <p className="text-xs text-zinc-400">
                      Professor Responsável: <strong className="text-slate-200">{c.teachers?.app_users?.full_name || "A definir"}</strong> &bull; Lotação: {c.max_capacity} atletas
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {(c.class_schedules || []).map((s: any) => (
                      <span key={s.id} className="px-3 py-1 rounded-xl text-xs font-semibold bg-[#1F2126] border border-[#3C4049] text-slate-200">
                        {daysOfWeek[s.day_of_week]}: {s.start_time.substring(0, 5)} - {s.end_time.substring(0, 5)}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ABA: CHAMADA DE TATAME */}
        {activeTab === "attendance" && (
          <div className="space-y-6">
            <AppHeader
              icon={<CheckCircle2 className="w-6 h-6 text-[#22C55E]" />}
              title="Chamada & Frequência em Tatame"
              description="Acompanhe os check-ins realizados pelos atletas ou lance presenças da turma em tempo real."
            />

            <div className="p-4 rounded-2xl bg-[#1F2126] border border-[#3C4049] flex items-center space-x-3 text-xs text-zinc-300">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>
                <strong>Chamada Autônoma:</strong> Os check-ins nas aulas são realizados diretamente pelos próprios alunos através dos seus respectivos <strong>Painéis do Aluno</strong> (com janela de 24h antes a 3h após a aula). O painel abaixo permite visualizar as presenças confirmadas pelos atletas e realizar ajustes manuais caso necessário.
              </span>
            </div>

            <div className="p-6 rounded-2xl bg-[#25272D] border border-[#3C4049] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-white">Controle de Presença da Turma</h3>
                <p className="text-xs text-[#C4C6CC]">Selecione a turma e a data para gerenciar as presenças no tatame.</p>
              </div>

              <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                <select
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>{c.name} ({c.modalities?.name})</option>
                  ))}
                </select>

                <input
                  type="date"
                  value={rollCallDate}
                  onChange={(e) => setRollCallDate(e.target.value)}
                  className="bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2 text-xs text-white focus:outline-none"
                />

                <button
                  onClick={handleSaveRollCall}
                  disabled={isSavingRollCall}
                  style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                  className="px-6 py-2.5 rounded-xl font-bold text-xs shadow-lg hover:scale-105 transition-all disabled:opacity-50"
                >
                  {isSavingRollCall ? "Salvando..." : "Confirmar Chamada"}
                </button>
              </div>
            </div>

            <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl p-6">
              {students.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-10">Nenhum aluno cadastrado para esta turma.</p>
              ) : (
                <div className="space-y-3">
                  {students.map((st) => {
                    const isPresent = !!rollCallState[st.id];
                    return (
                      <div
                        key={st.id}
                        className={`p-4 rounded-2xl border transition-all flex items-center justify-between ${
                          isPresent
                            ? "bg-blue-950/40 border-cyan-500/50"
                            : "bg-[#1F2126] border-[#3C4049]"
                        }`}
                      >
                        <div>
                          <p className="font-bold text-sm text-white">{st.app_users?.full_name}</p>
                          <p className="text-xs text-zinc-400">{st.is_minor ? "Categoria Kids" : "Adulto"}</p>
                        </div>

                        <div className="flex items-center space-x-3">
                          <button
                            type="button"
                            onClick={() =>
                              setRollCallState((prev) => ({ ...prev, [st.id]: !prev[st.id] }))
                            }
                            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 ${
                              isPresent
                                ? "bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/30"
                                : "bg-slate-800 text-zinc-400 hover:text-white"
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{isPresent ? "Presente" : "Marcar Presença"}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ABA: FINANCEIRO & PIX */}
        {activeTab === "financial" && adminUser?.role !== "teacher" && (
          <div className="space-y-6">
            <AppHeader
              icon={<CreditCard className="w-6 h-6 text-[#22C55E]" />}
              title="Financeiro & Recebimentos PIX"
              description="Controle de faturas, geração de payload BR Code Bacen sem taxas e baixa manual de pagamentos."
              actions={
                <button
                  onClick={() => setIsInvoiceModalOpen(true)}
                  className="px-4 py-2.5 rounded-xl font-black text-xs bg-[#D9232E] hover:bg-[#B51A24] text-[#F4F4F1] shadow-md shadow-[#D9232E]/20 flex items-center space-x-2 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Emitir Nova Cobrança</span>
                </button>
              }
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <MetricCard
                title="Recebido no Mês"
                value={formatCurrency(financialReport?.totalPaid || 0)}
                subtitle={`${financialReport?.counts?.paid || 0} faturas liquidadas`}
                icon={<CheckCircle2 className="w-5 h-5 text-[#22C55E]" />}
              />

              <MetricCard
                title="A Receber (No Prazo)"
                value={formatCurrency(financialReport?.totalPending || 0)}
                subtitle={`${financialReport?.counts?.pending || 0} faturas pendentes`}
                icon={<Clock className="w-5 h-5 text-[#FF4D58]" />}
              />

              <MetricCard
                title="Vencido (Em Atraso)"
                value={formatCurrency(financialReport?.totalOverdue || 0)}
                subtitle={`${financialReport?.counts?.overdue || 0} faturas vencidas`}
                icon={<AlertCircle className="w-5 h-5 text-[#EF4444]" />}
              />

              <MetricCard
                title="Inadimplência"
                value={`${financialReport?.defaultRate || 0}%`}
                subtitle="Sobre total emitido"
                icon={<DollarSign className="w-5 h-5 text-[#3B82F6]" />}
              />
            </div>

            {/* Configuração PIX da Academia */}
            <div className="p-6 rounded-3xl bg-[#25272D] border border-[#3C4049] shadow-xl">
              <div className="flex items-center space-x-2 text-cyan-400 mb-2">
                <QrCode className="w-5 h-5 text-cyan-400" />
                <h3 className="font-bold text-white text-base">Configuração da Chave PIX da Academia</h3>
              </div>
              <p className="text-xs text-zinc-400 mb-6 leading-relaxed">
                Configure a chave e o valor da academia. O QR Code oficial do Banco Central (BR Code EMV) é gerado automaticamente em tempo real para recebimento direto de mensalidades e matrículas.
              </p>

              <form onSubmit={handleSavePix} className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Tipo de Chave */}
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Tipo de Chave *</label>
                    <select
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500 transition-colors"
                      value={pixSettings.keyType}
                      onChange={(e) => {
                        const newType = e.target.value as any;
                        setPixSettings({
                          ...pixSettings,
                          keyType: newType,
                          pixKey: maskPixKey(pixSettings.pixKey, newType),
                        });
                      }}
                    >
                      <option value="cpf">CPF</option>
                      <option value="cnpj">CNPJ</option>
                      <option value="email">E-mail</option>
                      <option value="phone">Telefone</option>
                      <option value="random">Chave Aleatória (EVP)</option>
                    </select>
                  </div>

                  {/* Chave PIX */}
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Chave PIX *</label>
                    <input
                      type="text"
                      required
                      placeholder={
                        pixSettings.keyType === "cpf" ? "000.000.000-00" :
                        pixSettings.keyType === "cnpj" ? "00.000.000/0000-00" :
                        pixSettings.keyType === "phone" ? "(11) 99999-9999" :
                        pixSettings.keyType === "email" ? "contato@academia.com.br" : "Chave EVP ou Token"
                      }
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500 transition-colors"
                      value={pixSettings.pixKey}
                      onChange={(e) => setPixSettings({ ...pixSettings, pixKey: maskPixKey(e.target.value, pixSettings.keyType) })}
                    />
                  </div>

                  {/* Valor do Pagamento */}
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Valor (R$)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Ex: 150.00 (ou em branco p/ livre)"
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500 transition-colors"
                      value={pixSettings.amount || ""}
                      onChange={(e) => setPixSettings({ ...pixSettings, amount: e.target.value })}
                    />
                  </div>
                </div>

                {/* Favorecido / Titular da Conta */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Favorecido / Titular da Conta *</label>
                    <input
                      type="text"
                      required
                      placeholder="Nome oficial da academia ou titular"
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500 transition-colors"
                      value={pixSettings.receiverName}
                      onChange={(e) => setPixSettings({ ...pixSettings, receiverName: e.target.value })}
                    />
                    <span className="text-[10px] text-[#979BA6] mt-1 block">
                      Nome que os alunos verão no comprovante bancário (máx 25 caracteres pelo BACEN).
                    </span>
                  </div>

                  {/* Upload de QR Code Próprio (Opcional) */}
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                      Upload de QR Code Próprio (Opcional)
                    </label>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <label className="cursor-pointer px-4 py-2.5 bg-[#25272D] hover:bg-[#2F3239] border border-[#3C4049] rounded-xl text-xs font-semibold text-zinc-200 flex items-center space-x-2 transition-all shadow-sm">
                          <Upload className="w-3.5 h-3.5 text-cyan-400" />
                          <span>Selecionar Imagem do QR Code</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleQrCodeFileUpload}
                          />
                        </label>
                        <span className="text-[10px] text-[#979BA6]">ou informe a URL</span>
                      </div>
                      <input
                        type="url"
                        placeholder="https://.../meu-qrcode.png"
                        className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 transition-colors"
                        value={pixSettings.qrCodeCustomImageUrl}
                        onChange={(e) => setPixSettings({ ...pixSettings, qrCodeCustomImageUrl: e.target.value })}
                      />
                      {qrCodeUploadError && (
                        <p className="text-[11px] text-red-400">{qrCodeUploadError}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* VISUALIZAÇÃO DO QR CODE GERADO AUTOMATICAMENTE OU PRÓPRIO */}
                <div className="pt-2">
                  {autoGeneratedPix ? (
                    <div className="p-6 rounded-2xl bg-[#1F2126] border border-emerald-500/30 flex flex-col md:flex-row items-center gap-6 shadow-inner">
                      <div className="shrink-0 bg-white p-2 rounded-2xl shadow-lg">
                        {pixSettings.qrCodeCustomImageUrl ? (
                          <img
                            src={pixSettings.qrCodeCustomImageUrl}
                            alt="QR Code Próprio"
                            className="w-44 h-44 object-contain"
                          />
                        ) : (
                          <QRCodeDisplay
                            value={autoGeneratedPix.payload}
                            size={176}
                            showCopyButton={false}
                          />
                        )}
                      </div>

                      <div className="flex-1 space-y-3 text-center md:text-left">
                        <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-950/80 px-2.5 py-0.5 rounded-full border border-emerald-800">
                            {pixSettings.qrCodeCustomImageUrl ? "✓ QR Code Próprio (Imagem)" : "✓ QR Code Dinâmico Oficial BACEN"}
                          </span>
                          <span className="text-[10px] font-bold uppercase text-cyan-400 bg-cyan-950/60 px-2.5 py-0.5 rounded-full border border-cyan-800/60">
                            Pronto para Uso
                          </span>
                        </div>

                        <div>
                          <h5 className="text-2xl font-black text-white">
                            {autoGeneratedPix.amount ? formatCurrency(autoGeneratedPix.amount) : "Valor Livre no Pagamento"}
                          </h5>
                          <p className="text-xs text-zinc-400 mt-1">
                            Favorecido: <strong className="text-white">{pixSettings.receiverName || data?.tenant?.trade_name || "Academia"}</strong> &bull; Chave: <strong className="text-cyan-400">{pixSettings.pixKey}</strong>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => copyToClipboard(autoGeneratedPix.payload)}
                            className="px-4 py-2 rounded-xl text-xs font-bold bg-[#25272D] hover:bg-[#2F3239] text-white border border-[#3C4049] flex items-center space-x-1.5 transition-all shadow-sm cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5 text-cyan-400" />
                            <span>Copiar Código Copia e Cola</span>
                          </button>

                          {pixSettings.qrCodeCustomImageUrl && (
                            <button
                              type="button"
                              onClick={() => setPixSettings({ ...pixSettings, qrCodeCustomImageUrl: "" })}
                              className="px-3 py-2 rounded-xl text-xs font-semibold bg-red-950/40 hover:bg-red-900/40 text-red-300 border border-red-800/50 flex items-center space-x-1 transition-all cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remover Imagem e Usar QR Dinâmico</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-6 rounded-2xl bg-[#1F2126]/60 border border-dashed border-[#3C4049] text-center text-[#979BA6]">
                      <p className="text-xs">
                        Preencha a chave PIX acima para gerar o QR Code oficial automaticamente.
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={isSavingPix || !pixSettings.pixKey}
                    style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                    className="px-6 py-2.5 rounded-xl font-bold text-xs shadow-lg disabled:opacity-50 hover:brightness-110 transition-all cursor-pointer"
                  >
                    {isSavingPix ? "Salvando..." : "Salvar Configurações de PIX"}
                  </button>
                </div>
              </form>
            </div>

            {/* Histórico Financeiro por Competência */}
            {financialReport?.monthlyHistory?.length > 0 && (
              <div className="p-6 rounded-3xl bg-[#25272D] border border-[#3C4049] space-y-4">
                <h3 className="font-bold text-base text-[#F4F4F1]">Histórico Financeiro por Competência</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {financialReport.monthlyHistory.slice(0, 8).map((mh: any) => {
                    const [yr, mo] = String(mh.month).split("-");
                    const label = new Date(Number(yr), Number(mo) - 1, 1).toLocaleString("pt-BR", { month: "short", year: "numeric" });
                    return (
                      <div key={mh.month} className="p-4 rounded-2xl bg-[#1F2126] border border-[#3C4049] space-y-1.5">
                        <p className="text-xs font-black uppercase text-[#F4F4F1]">{label}</p>
                        <p className="text-xs text-emerald-300">Recebido: <strong>{formatCurrency(mh.paid)}</strong></p>
                        <p className="text-xs text-[#C4C6CC]">Pendente: {formatCurrency(mh.pending)}</p>
                        {mh.overdue > 0 && <p className="text-xs text-red-300">Vencido: {formatCurrency(mh.overdue)}</p>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Faturas */}
            <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl overflow-hidden">
              <div className="p-6 border-b border-[#3C4049]">
                <h3 className="font-bold text-base text-white">Faturas Emitidas</h3>
              </div>

              {invoices.length === 0 ? (
                <div className="p-16 text-center text-slate-500">
                  <p className="text-sm">Nenhuma cobrança emitida ainda.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-800 overflow-x-auto">
                  {invoices.map((inv) => (
                    <div key={inv.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#2F3239]/40">
                      <div className="flex items-start space-x-4">
                        <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center font-bold text-white shrink-0">
                          <DollarSign className="w-5 h-5 text-emerald-400" />
                        </div>
                        <div>
                          <div className="flex items-center space-x-2">
                            <h4 className="font-bold text-sm text-white">{inv.students?.app_users?.full_name || "Atleta"}</h4>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                inv.status === "paid"
                                  ? "bg-emerald-950 text-emerald-300 border border-emerald-700"
                                  : inv.status === "overdue"
                                  ? "bg-red-950 text-red-300 border border-red-700"
                                  : inv.status === "cancelled"
                                  ? "bg-zinc-800 text-[#C4C6CC] border border-zinc-600"
                                  : "bg-amber-950 text-amber-300 border border-amber-700"
                              }`}
                            >
                              {inv.status === "paid" ? "Pago" : inv.status === "overdue" ? "Vencido" : inv.status === "cancelled" ? "Cancelada" : "Pendente"}
                            </span>
                          </div>
                          <p className="text-xs text-[#C4C6CC] mt-1">
                            Vencimento: {new Date(inv.due_date + "T12:00:00").toLocaleDateString("pt-BR")} {inv.notes && `• ${inv.notes}`}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3 self-end sm:self-center">
                        <span className="text-base font-black text-white">{formatCurrency(Number(inv.amount))}</span>
                        {inv.status !== "paid" && inv.status !== "cancelled" && (
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => handleOpenPixModal(inv)}
                              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-950 text-cyan-300 border border-blue-800 hover:bg-blue-900 flex items-center space-x-1.5 cursor-pointer"
                            >
                              <QrCode className="w-3.5 h-3.5" />
                              <span>PIX</span>
                            </button>
                            <button
                              onClick={() => {
                                setSelectedInvoice(inv);
                                setIsPayInvoiceModalOpen(true);
                              }}
                              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center space-x-1.5 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Baixa</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCancelInvoice(inv.id)}
                              className="p-2 rounded-xl text-xs font-bold bg-red-950/60 hover:bg-red-900/70 text-red-300 border border-red-700/50 cursor-pointer"
                              title="Cancelar cobrança"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ABA: CRM & LEADS DE AULA EXPERIMENTAL */}
        {activeTab === "crm" && adminUser?.role !== "teacher" && (
          <div className="space-y-6">
            <AppHeader
              icon={<MessageSquare className="w-6 h-6 text-[#FF4D58]" />}
              title="Funil de Captação & Leads"
              description="Contatos interessados captados pela landing page pública da academia para conversão no WhatsApp."
            />

            <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl overflow-hidden">
              {leads.length === 0 ? (
                <div className="p-16 text-center text-slate-500">
                  <p className="text-sm">Nenhum lead de aula experimental recebido ainda.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-800 overflow-x-auto">
                  {leads.map((ld) => {
                    const cleanPhone = ld.whatsapp.replace(/\D/g, "");
                    const waLink = `https://wa.me/55${cleanPhone}?text=${encodeURIComponent(
                      `Olá ${ld.name}, vimos que você solicitou uma aula experimental de ${ld.requested_modality} na ${data?.tenant?.trade_name}. Gostaria de agendar seu horário?`
                    )}`;

                    return (
                      <div key={ld.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#2F3239]/40">
                        <div>
                          <div className="flex items-center space-x-2">
                            <h4 className="font-bold text-base text-white">{ld.name}</h4>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                ld.status === "converted"
                                  ? "bg-emerald-950 text-emerald-400 border border-emerald-800"
                                  : ld.status === "scheduled"
                                  ? "bg-blue-950 text-blue-400 border border-blue-800"
                                  : "bg-pink-950 text-pink-400 border border-pink-800"
                              }`}
                            >
                              {ld.status === "converted" ? "Matriculado" : ld.status === "scheduled" ? "Agendado" : "Novo Lead"}
                            </span>
                          </div>

                          <p className="text-xs text-zinc-400 mt-1">
                            Modalidade Desejada: <strong className="text-cyan-400">{ld.requested_modality}</strong> &bull; Turno: {ld.preferred_schedule || "Geral"}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Recebido em: {new Date(ld.created_at).toLocaleDateString("pt-BR")} &bull; WhatsApp: {ld.whatsapp}
                          </p>
                        </div>

                        <div className="flex items-center space-x-3 self-end sm:self-center">
                          <a
                            href={waLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center space-x-1.5 shadow-lg shadow-emerald-600/20"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>

                          <select
                            value={ld.status}
                            onChange={(e) => handleUpdateLeadStatus(ld.id, e.target.value)}
                            className="bg-[#1F2126] border border-[#3C4049] rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                          >
                            <option value="new">Novo Lead</option>
                            <option value="scheduled">Agendado</option>
                            <option value="attended">Compareceu</option>
                            <option value="converted">Convertido / Matriculado</option>
                            <option value="lost">Perdido</option>
                          </select>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ABA: BIBLIOTECA DE TÉCNICAS */}
        {activeTab === "techniques" && (
          <TechniquesLibrarySection
            slug={slug}
            techniques={techniques}
            modalities={data?.tenant?.modalities || []}
            onRefresh={loadData}
          />
        )}

        {/* ABA: MURAL DE COMUNICADOS */}
        {activeTab === "announcements" && (
          <div className="space-y-6">
            <AppHeader
              icon={<Bell className="w-6 h-6 text-[#FF4D58]" />}
              title="Mural de Comunicados"
              description="Avisos oficiais, eventos e comunicados transmitidos aos alunos e responsáveis."
              actions={
                <button
                  onClick={handleOpenNewAnnouncement}
                  className="px-4 py-2.5 rounded-xl font-black text-xs bg-[#D9232E] hover:bg-[#B51A24] text-[#F4F4F1] shadow-md shadow-[#D9232E]/20 flex items-center space-x-2 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Publicar Aviso</span>
                </button>
              }
            />

            <div className="space-y-4">
              {announcements.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-12">Nenhum comunicado publicado no mural.</p>
              ) : (
                announcements.map((ann) => (
                  <div key={ann.id} className="p-6 rounded-2xl bg-[#25272D] border border-[#3C4049] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center space-x-2">
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-950 text-amber-400 border border-amber-900">
                          {ann.target_type === "modality"
                            ? "Por Modalidade"
                            : ann.target_type === "class"
                            ? "Por Turma"
                            : "Comunicado Geral"}
                        </span>
                        <span className="text-xs text-zinc-400">
                          {new Date(ann.created_at).toLocaleDateString("pt-BR")}
                        </span>
                      </div>

                      <div className="flex items-center space-x-2">
                        <button
                          type="button"
                          onClick={() => setViewingAnnouncement(ann)}
                          className="px-3 py-1.5 rounded-lg bg-[#1F2126] hover:bg-[#2F3239] border border-[#3C4049] text-zinc-200 text-xs font-semibold flex items-center space-x-1 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-cyan-400" />
                          <span>Visualizar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEditAnnouncement(ann)}
                          className="px-3 py-1.5 rounded-lg bg-[#2F3239] hover:bg-zinc-700 border border-[#3C4049] text-zinc-100 text-xs font-semibold flex items-center space-x-1 cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-blue-400" />
                          <span>Editar</span>
                        </button>
                        {adminUser?.role !== "teacher" && (
                          <button
                            type="button"
                            onClick={() => handleDeleteAnnouncement(ann)}
                            className="p-1.5 rounded-lg bg-red-950/40 hover:bg-red-900/60 border border-red-800/40 text-red-400 cursor-pointer"
                            title="Excluir aviso"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <h3 className="font-bold text-lg text-white">{ann.title}</h3>
                    <p className="text-xs text-zinc-300 leading-relaxed whitespace-pre-line line-clamp-3">{ann.content}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ABA: CENTRAL OFICIAL CBJJ / IBJJF */}
        {activeTab === "cbjj" && hasJiuJitsu && (
          <div className="space-y-6">
            <AppHeader
              icon={<Award className="w-6 h-6 text-[#FF4D58]" />}
              title="Central Normativa CBJJ / IBJJF"
              description="Auditor inteligente de graduações, regras oficiais, tempos de carência e normas de uniformes."
            />
            {/* Header da Central Normativa */}
            <div className="p-6 rounded-3xl bg-[#25272D] border border-amber-500/30 shadow-xl">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="flex items-center space-x-4">
                  <div className="w-14 h-14 rounded-2xl bg-amber-500 flex items-center justify-center text-slate-950 font-black shadow-md shrink-0">
                    <Award className="w-8 h-8" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h2 className="text-xl font-black text-white">Central Normativa CBJJ / IBJJF</h2>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-500/20 border border-amber-500/40 text-amber-300">
                        IA & Regulamentos Oficiais
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 mt-1">
                      Base integrada de Regras de Combate, Vistoria de Uniformes e Sistema de Graduação Oficial.
                    </p>
                  </div>
                </div>

                {/* 3 Links Oficiais Integrados */}
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href="https://cbjj.com.br/graduation-system"
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-2 rounded-xl bg-[#1F2126]/80 hover:bg-[#25272D] border border-[#3C4049] hover:border-amber-500/40 text-xs font-semibold text-zinc-300 hover:text-white transition-all flex items-center space-x-1.5"
                  >
                    <span>Graduações</span>
                    <ExternalLink className="w-3 h-3 text-amber-400" />
                  </a>
                  <a
                    href="https://cbjj.com.br/uniform"
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-2 rounded-xl bg-[#1F2126]/80 hover:bg-[#25272D] border border-[#3C4049] hover:border-cyan-500/40 text-xs font-semibold text-zinc-300 hover:text-white transition-all flex items-center space-x-1.5"
                  >
                    <span>Uniformes</span>
                    <ExternalLink className="w-3 h-3 text-cyan-400" />
                  </a>
                  <a
                    href="https://cbjj.com.br/books-videos"
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-2 rounded-xl bg-[#1F2126]/80 hover:bg-[#25272D] border border-[#3C4049] hover:border-[#D9232E]/40 text-xs font-semibold text-zinc-300 hover:text-white transition-all flex items-center space-x-1.5"
                  >
                    <span>Livro de Regras & Vídeos</span>
                    <ExternalLink className="w-3 h-3 text-[#FF4D58]" />
                  </a>
                </div>
              </div>
            </div>

            {/* Grid Principal: Chat Normativo + Validador de Atletas */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Coluna 1: Consultor Inteligente (Chat LLM com 3 áreas temáticas) */}
              <div className="p-6 rounded-3xl bg-[#25272D] border border-[#3C4049] shadow-xl flex flex-col justify-between">
                <div>
                  <div className="flex items-center space-x-2 text-[#FF4D58] mb-2">
                    <Sparkles className="w-5 h-5" />
                    <h3 className="font-bold text-white text-base">Consultor Inteligente CBJJ / IBJJF</h3>
                  </div>
                  <p className="text-xs text-zinc-400 mb-4">
                    Pergunte qualquer dúvida sobre regras de luta, golpes ilegais, fiscalização de kimono ou carências de faixa.
                  </p>

                  {/* Sugestões rápidas categorizadas */}
                  <div className="space-y-2 mb-5">
                    <div className="flex flex-wrap gap-1.5">
                      <span className="text-[10px] text-amber-400 font-bold uppercase self-center mr-1">Graduação:</span>
                      <button
                        type="button"
                        onClick={() => {
                          const q = "Com 15 anos pode pegar faixa azul na CBJJ?";
                          setCbjjQuery(q);
                          handleQueryCbjj(undefined, q);
                        }}
                        className="px-2 py-0.5 rounded-md bg-[#1F2126] border border-[#3C4049] hover:border-amber-500/50 text-[11px] text-zinc-400 hover:text-amber-300 transition-all"
                      >
                        Idade Faixa Azul?
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const q = "Qual a carência mínima da faixa roxa para a marrom?";
                          setCbjjQuery(q);
                          handleQueryCbjj(undefined, q);
                        }}
                        className="px-2 py-0.5 rounded-md bg-[#1F2126] border border-[#3C4049] hover:border-amber-500/50 text-[11px] text-zinc-400 hover:text-amber-300 transition-all"
                      >
                        Carência Roxa ➔ Marrom?
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <span className="text-[10px] text-[#FF4D58] font-bold uppercase self-center mr-1">Uniformes:</span>
                      <button
                        type="button"
                        onClick={() => {
                          const q = "Quais cores de kimono são permitidas em campeonatos da CBJJ?";
                          setCbjjQuery(q);
                          handleQueryCbjj(undefined, q);
                        }}
                        className="px-2 py-0.5 rounded-md bg-[#1F2126] border border-[#3C4049] hover:border-[#D9232E]/50 text-[11px] text-zinc-400 hover:text-[#FF4D58] transition-all"
                      >
                        Cores Permitidas de Kimono?
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const q = "Quais as regras de rashguard e bermuda para competições No-Gi?";
                          setCbjjQuery(q);
                          handleQueryCbjj(undefined, q);
                        }}
                        className="px-2 py-0.5 rounded-md bg-[#1F2126] border border-[#3C4049] hover:border-[#D9232E]/50 text-[11px] text-zinc-400 hover:text-[#FF4D58] transition-all"
                      >
                        Regulamento No-Gi?
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <span className="text-[10px] text-[#FF4D58] font-bold uppercase self-center mr-1">Combate:</span>
                      <button
                        type="button"
                        onClick={() => {
                          const q = "Quais golpes dão desclassificação imediata no Jiu-Jitsu segundo a CBJJ?";
                          setCbjjQuery(q);
                          handleQueryCbjj(undefined, q);
                        }}
                        className="px-2 py-0.5 rounded-md bg-[#1F2126] border border-[#3C4049] hover:border-[#D9232E]/50 text-[11px] text-zinc-400 hover:text-[#FF4D58] transition-all"
                      >
                        Faltas Gravíssimas (DQ)?
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const q = "Qual a pontuação de montada, costas, passagem de guarda e queda?";
                          setCbjjQuery(q);
                          handleQueryCbjj(undefined, q);
                        }}
                        className="px-2 py-0.5 rounded-md bg-[#1F2126] border border-[#3C4049] hover:border-[#D9232E]/50 text-[11px] text-zinc-400 hover:text-[#FF4D58] transition-all"
                      >
                        Tabela de Pontos?
                      </button>
                    </div>
                  </div>

                  {/* Formulário de Pergunta */}
                  <form onSubmit={handleQueryCbjj} className="flex gap-2 mb-6">
                    <input
                      type="text"
                      placeholder="Ex: Pode dar chave de calcanhar na faixa preta com kimono?"
                      className="flex-1 bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#D9232E]"
                      value={cbjjQuery}
                      onChange={(e) => setCbjjQuery(e.target.value)}
                    />
                    <button
                      type="submit"
                      disabled={isCbjjLoading || !cbjjQuery.trim()}
                      className="px-4 py-2.5 rounded-xl bg-[#D9232E] hover:bg-[#B51A24] active:bg-[#94141C] text-[#F4F4F1] font-black text-xs font-bold transition-all disabled:opacity-50 flex items-center space-x-1.5 shadow-sm"
                    >
                      {isCbjjLoading ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      <span>Perguntar</span>
                    </button>
                  </form>

                  {/* Resposta da IA */}
                  {cbjjAnswer && (
                    <div className="p-4 rounded-2xl bg-[#1F2126] border border-blue-900/50 text-xs text-slate-200 leading-relaxed space-y-3">
                      <div className="flex items-center justify-between text-[11px] text-cyan-400 font-bold border-b border-[#3C4049]/80 pb-2">
                        <span>Parecer Técnico Oficial CBJJ / IBJJF</span>
                        <span className="text-slate-500 font-normal">Fontes: cbjj.com.br</span>
                      </div>
                      <div className="whitespace-pre-line text-zinc-300">
                        {cbjjAnswer}
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-6 pt-4 border-t border-[#3C4049]/80 text-[11px] text-slate-500 flex items-center justify-between">
                  <span>Validação CBJJ / IBJJF 2026</span>
                  <span className="text-emerald-400 font-semibold">Regras, Uniformes & Graduação</span>
                </div>
              </div>

              {/* Coluna 2: Simulador e Validador de Elegibilidade de Alunos */}
              <div className="p-6 rounded-3xl bg-[#25272D] border border-[#3C4049] shadow-xl flex flex-col justify-between">
                <div>
                  <div className="flex items-center space-x-2 text-amber-400 mb-2">
                    <Shield className="w-5 h-5" />
                    <h3 className="font-bold text-white text-base">Validador de Elegibilidade do Aluno</h3>
                  </div>
                  <p className="text-xs text-zinc-400 mb-4">
                    Verifique se o atleta cumpre a idade mínima oficial por ano civil e a carência temporal da CBJJ antes de graduar.
                  </p>

                  <form onSubmit={handleValidateStudentCbjj} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Selecione o Aluno</label>
                      <select
                        className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                        value={cbjjStudentId}
                        onChange={(e) => setCbjjStudentId(e.target.value)}
                      >
                        <option value="">Selecione um aluno cadastrado...</option>
                        {students.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.app_users?.full_name} ({st.student_graduations?.[0]?.ranks_config?.rank_name || "Branca"} - {st.birth_date})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-zinc-300 mb-1">Faixa Pretendida</label>
                        <select
                          className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                          value={cbjjTargetBelt}
                          onChange={(e) => setCbjjTargetBelt(e.target.value)}
                        >
                          <option>Cinza (Kids)</option>
                          <option>Amarela (Kids)</option>
                          <option>Laranja (Kids)</option>
                          <option>Verde (Kids)</option>
                          <option>Azul</option>
                          <option>Roxa</option>
                          <option>Marrom</option>
                          <option>Preta</option>
                        </select>
                      </div>

                      <div className="flex items-end">
                        <button
                          type="submit"
                          disabled={isValidatingCbjj || !cbjjStudentId}
                          className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/20 transition-all disabled:opacity-50 flex items-center justify-center space-x-1.5"
                        >
                          {isValidatingCbjj ? (
                            <RefreshCw className="w-4 h-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4" />
                          )}
                          <span>Validar Elegibilidade</span>
                        </button>
                      </div>
                    </div>
                  </form>

                  {/* Resultado da Validação */}
                  {cbjjValidationResult && (
                    <div className="mt-6 p-4 rounded-2xl bg-[#1F2126] border border-[#3C4049] space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white">
                          Idade Oficial do Atleta: <span className="text-cyan-400">{cbjjValidationResult.athleteAge} anos</span>
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            cbjjValidationResult.eligible
                              ? "bg-emerald-950 text-emerald-400 border border-emerald-800"
                              : "bg-red-950 text-red-400 border border-red-800"
                          }`}
                        >
                          {cbjjValidationResult.eligible ? "✓ Apto para Promoção" : "✕ Inapto perante CBJJ"}
                        </span>
                      </div>

                      <div className="space-y-1.5 text-xs">
                        {cbjjValidationResult.reasons.map((r: string, idx: number) => (
                          <p
                            key={idx}
                            className={`flex items-start space-x-2 ${
                              cbjjValidationResult.eligible ? "text-emerald-300" : "text-red-300"
                            }`}
                          >
                            <span>•</span>
                            <span>{r}</span>
                          </p>
                        ))}
                      </div>

                      {cbjjValidationResult.warnings?.length > 0 && (
                        <div className="pt-2 border-t border-[#3C4049]/80 text-[11px] text-amber-300/90 space-y-1">
                          <p className="font-bold text-amber-400 uppercase">Avisos Federativos Importantes:</p>
                          {cbjjValidationResult.warnings.map((w: string, idx: number) => (
                            <p key={idx}>⚠️ {w}</p>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-6 pt-4 border-t border-[#3C4049]/80 text-[11px] text-slate-500">
                  Idade calculada por ano civil: Ano Atual - Ano de Nascimento (Regra Oficial CBJJ)
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ABA: CONFIGURAÇÕES DA ACADEMIA */}
        {activeTab === "settings" && adminUser?.role !== "teacher" && (
          <div className="space-y-6">
            <AppHeader
              icon={<Building2 className="w-6 h-6 text-cyan-400" />}
              title="Dados & Configurações da Academia"
              description="Gerencie as informações institucionais, canais de atendimento, endereço físico e identidade visual do tatame."
            />

            {academySettingsFeedback && (
              <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/50 text-emerald-300 text-xs font-semibold flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{academySettingsFeedback}</span>
              </div>
            )}

            <form onSubmit={handleSaveAcademySettings} className="space-y-6">
              {/* Bloco 1: Informações Institucionais */}
              <div className="p-6 rounded-3xl bg-[#25272D] border border-[#3C4049] space-y-4">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center space-x-2 border-b border-[#3C4049] pb-3">
                  <Building2 className="w-4 h-4 text-cyan-400" />
                  <span>Informações Institucionais</span>
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Nome Fantasia (Exibição) *</label>
                    <input
                      type="text"
                      required
                      value={academySettingsForm.tradeName}
                      onChange={(e) => setAcademySettingsForm({ ...academySettingsForm, tradeName: e.target.value })}
                      placeholder="Ex: Dojô Tigre de Ouro BJJ"
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Razão Social</label>
                    <input
                      type="text"
                      value={academySettingsForm.legalName}
                      onChange={(e) => setAcademySettingsForm({ ...academySettingsForm, legalName: e.target.value })}
                      placeholder="Ex: Tigre de Ouro Centro de Artes Marciais LTDA"
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Slogan / Frase de Destaque</label>
                  <input
                    type="text"
                    value={academySettingsForm.slogan}
                    onChange={(e) => setAcademySettingsForm({ ...academySettingsForm, slogan: e.target.value })}
                    placeholder="Ex: Forjando campeões no tatame e na vida."
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Descrição Institucional / História do Dojô</label>
                  <textarea
                    rows={3}
                    value={academySettingsForm.description}
                    onChange={(e) => setAcademySettingsForm({ ...academySettingsForm, description: e.target.value })}
                    placeholder="Conte sobre a linhagem, história da academia, propósito e diferenciais..."
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              {/* Bloco 2: Contatos & Atendimento */}
              <div className="p-6 rounded-3xl bg-[#25272D] border border-[#3C4049] space-y-4">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center space-x-2 border-b border-[#3C4049] pb-3">
                  <Phone className="w-4 h-4 text-emerald-400" />
                  <span>Canais de Atendimento & WhatsApp</span>
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                      WhatsApp Oficial (com DDD) *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={15}
                      value={academySettingsForm.whatsapp}
                      onChange={(e) => setAcademySettingsForm({ ...academySettingsForm, whatsapp: maskPhone(e.target.value) })}
                      placeholder="Ex: (61) 99999-8888"
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] placeholder:text-[#979BA6] focus:outline-none focus:border-emerald-500"
                    />
                    <p className="text-[10px] text-[#C4C6CC] mt-1">Este número será acionado pelos botões de contato da Landing Page.</p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#C4C6CC] mb-1.5">Telefone Fixo / Alternativo</label>
                    <input
                      type="text"
                      maxLength={15}
                      value={academySettingsForm.phone}
                      onChange={(e) => setAcademySettingsForm({ ...academySettingsForm, phone: maskPhone(e.target.value) })}
                      placeholder="Ex: (61) 3333-2222"
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] placeholder:text-[#979BA6] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#C4C6CC] mb-1.5">E-mail Oficial</label>
                    <input
                      type="email"
                      value={academySettingsForm.email}
                      onChange={(e) => setAcademySettingsForm({ ...academySettingsForm, email: maskEmail(e.target.value) })}
                      placeholder="Ex: contato@tatame.com.br"
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] placeholder:text-[#979BA6] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Bloco 3: Endereço do Tatame */}
              <div className="p-6 rounded-3xl bg-[#25272D] border border-[#3C4049] space-y-4">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center space-x-2 border-b border-[#3C4049] pb-3">
                  <MapPin className="w-4 h-4 text-amber-400" />
                  <span>Localização Física do Dojô</span>
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="md:col-span-3">
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Logradouro / Rua</label>
                    <input
                      type="text"
                      value={academySettingsForm.street}
                      onChange={(e) => setAcademySettingsForm({ ...academySettingsForm, street: e.target.value })}
                      placeholder="Ex: Av. Central do Tatame"
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Número / Lote</label>
                    <input
                      type="text"
                      value={academySettingsForm.number}
                      onChange={(e) => setAcademySettingsForm({ ...academySettingsForm, number: e.target.value })}
                      placeholder="Ex: 100 Bloco B"
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Bairro</label>
                    <input
                      type="text"
                      value={academySettingsForm.neighborhood}
                      onChange={(e) => setAcademySettingsForm({ ...academySettingsForm, neighborhood: e.target.value })}
                      placeholder="Ex: Asa Sul"
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Cidade</label>
                    <input
                      type="text"
                      value={academySettingsForm.city}
                      onChange={(e) => setAcademySettingsForm({ ...academySettingsForm, city: e.target.value })}
                      placeholder="Ex: Brasília"
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Estado / UF</label>
                    <input
                      type="text"
                      maxLength={2}
                      value={academySettingsForm.state}
                      onChange={(e) => setAcademySettingsForm({ ...academySettingsForm, state: e.target.value.toUpperCase() })}
                      placeholder="Ex: DF"
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none uppercase"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#C4C6CC] mb-1.5">CEP</label>
                    <input
                      type="text"
                      maxLength={9}
                      value={academySettingsForm.zip}
                      onChange={(e) => setAcademySettingsForm({ ...academySettingsForm, zip: maskCep(e.target.value) })}
                      placeholder="Ex: 70000-000"
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] placeholder:text-[#979BA6] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Bloco 4: Upload de Logotipo & Identidade Visual */}
              <VisualIdentityManager
                uploadSlug={slug}
                initialPrimaryColor={academySettingsForm.primaryColor}
                initialSecondaryColor={academySettingsForm.secondaryColor}
                initialLogoUrl={academySettingsForm.logoUrl}
                onChange={(identity) =>
                  setAcademySettingsForm((prev) => ({
                    ...prev,
                    primaryColor: identity.primaryColor,
                    secondaryColor: identity.secondaryColor,
                    logoUrl: identity.logoUrl,
                  }))
                }
              />

              {/* Botão de Salvar Alterações */}
              <div className="flex justify-end pt-4">
                <button
                  type="submit"
                  disabled={isSavingAcademySettings}
                  style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                  className="px-8 py-3 rounded-2xl font-black text-xs uppercase tracking-wider shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center space-x-2 disabled:opacity-50 cursor-pointer"
                >
                  {isSavingAcademySettings ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Salvando Dados...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4 stroke-[3]" />
                      <span>Salvar Configurações da Academia</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* MODAL: NOVO / EDITAR COMUNICADO */}
        {isAnnouncementModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl max-w-lg w-full p-5 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-black text-white">
                  {editingAnnouncement ? "Editar Comunicado" : "Publicar Comunicado no Mural"}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setIsAnnouncementModalOpen(false);
                    setEditingAnnouncement(null);
                  }}
                  className="text-zinc-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateAnnouncement} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Título do Comunicado *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Horários Especiais de Feriado"
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                    value={announcementForm.title}
                    onChange={(e) => setAnnouncementForm({ ...announcementForm, title: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Mensagem *</label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Escreva a mensagem para os alunos e responsáveis..."
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                    value={announcementForm.content}
                    onChange={(e) => setAnnouncementForm({ ...announcementForm, content: e.target.value })}
                  />
                </div>

                <div className="flex justify-end space-x-3 pt-6 border-t border-[#3C4049]">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAnnouncementModalOpen(false);
                      setEditingAnnouncement(null);
                    }}
                    className="px-5 py-2.5 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                    className="px-6 py-2.5 rounded-xl font-bold text-xs shadow-lg flex items-center space-x-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{editingAnnouncement ? "Salvar Alterações" : "Publicar Agora"}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: VISUALIZAR COMUNICADO */}
        {viewingAnnouncement && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-4">
              <div className="flex items-start justify-between border-b border-[#3C4049] pb-4">
                <div>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-950 text-amber-400 border border-amber-900">
                    Comunicado Oficial
                  </span>
                  <h3 className="text-xl font-black text-white mt-2">{viewingAnnouncement.title}</h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Publicado em {new Date(viewingAnnouncement.created_at).toLocaleString("pt-BR")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingAnnouncement(null)}
                  className="text-zinc-400 hover:text-white p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-4 rounded-2xl bg-[#1F2126] border border-[#3C4049] text-sm text-zinc-200 whitespace-pre-line leading-relaxed max-h-80 overflow-y-auto">
                {viewingAnnouncement.content}
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = viewingAnnouncement;
                    setViewingAnnouncement(null);
                    handleOpenEditAnnouncement(target);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#2F3239] hover:bg-zinc-700 text-xs font-semibold text-white border border-[#3C4049] cursor-pointer"
                >
                  Editar Aviso
                </button>
                <button
                  type="button"
                  onClick={() => setViewingAnnouncement(null)}
                  className="px-4 py-2 rounded-xl bg-zinc-800 text-xs font-semibold text-zinc-200 cursor-pointer"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        )}{/* MODAL: EMITIR COBRANÇA */}
        {isInvoiceModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl max-w-md w-full p-5 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
              <h3 className="text-xl font-black text-white mb-1">Emitir Nova Cobrança</h3>
              <p className="text-xs text-zinc-400 mb-6">Gere uma fatura avulsa para um aluno matriculado.</p>

              <form onSubmit={handleCreateInvoice} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Selecione o Aluno *</label>
                  <select
                    required
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                    value={invoiceForm.studentId}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, studentId: e.target.value })}
                  >
                    {students.map((st) => (
                      <option key={st.id} value={st.id}>{st.app_users?.full_name} ({st.app_users?.email})</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">Valor (R$) *</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      placeholder="R$ 150,00"
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] font-mono focus:outline-none focus:border-[#D9232E]"
                      value={typeof invoiceForm.amount === "string" && invoiceForm.amount.includes("R$") ? invoiceForm.amount : maskCurrency(Number(invoiceForm.amount || 0))}
                      onChange={(e) => setInvoiceForm({ ...invoiceForm, amount: maskCurrency(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">Data de Vencimento *</label>
                    <input
                      type="date"
                      required
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                      value={invoiceForm.dueDate}
                      onChange={(e) => setInvoiceForm({ ...invoiceForm, dueDate: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Descrição / Referência</label>
                  <input
                    type="text"
                    placeholder="Ex: Mensalidade Jiu-Jitsu Novembro"
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                    value={invoiceForm.notes}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, notes: e.target.value })}
                  />
                </div>

                <div className="flex justify-end space-x-3 pt-6 border-t border-[#3C4049]">
                  <button
                    type="button"
                    onClick={() => setIsInvoiceModalOpen(false)}
                    className="px-5 py-2.5 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                    className="px-6 py-2.5 rounded-xl font-bold text-xs shadow-lg"
                  >
                    Emitir Cobrança
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}{/* MODAL: PIX & QR CODE DA FATURA */}
        {isPixModalOpen && currentPixData && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl max-w-md w-full p-5 sm:p-8 shadow-2xl text-center max-h-[90vh] overflow-y-auto">
              <QrCode className="w-10 h-10 text-cyan-400 mx-auto mb-2" />
              <h3 className="text-xl font-black text-white">Pagamento via PIX</h3>
              <p className="text-xs text-zinc-400 mb-4">
                Valor: <strong className="text-white text-sm">{formatCurrency(currentPixData.amount)}</strong>
              </p>

              <div className="inline-block mx-auto mb-4">
                {currentPixData.customQrCodeUrl ? (
                  <div className="bg-white p-4 rounded-2xl shadow-xl">
                    <img
                      src={currentPixData.customQrCodeUrl}
                      alt="QR Code PIX"
                      className="w-48 h-48 object-contain"
                    />
                  </div>
                ) : (
                  <QRCodeDisplay
                    value={currentPixData.pixCopyAndPaste}
                    size={200}
                    showCopyButton={false}
                  />
                )}
              </div>

              <div className="text-left bg-[#1F2126] p-4 rounded-xl border border-[#3C4049] text-xs text-zinc-300 space-y-1 mb-4">
                <p>Titular: <strong className="text-white">{currentPixData.receiverName}</strong></p>
                <p>Chave PIX: <strong className="text-cyan-400">{currentPixData.pixKey}</strong></p>
              </div>

              <button
                type="button"
                onClick={() => copyToClipboard(currentPixData.pixCopyAndPaste)}
                className="w-full py-3 rounded-xl font-black text-xs bg-[#D9232E] hover:bg-[#B51A24] active:bg-[#94141C] text-[#F4F4F1] shadow-sm flex items-center justify-center space-x-2 transition-all active:scale-[0.98]"
              >
                <Copy className="w-4 h-4" />
                <span>Copiar Código PIX Copia e Cola</span>
              </button>

              <button
                type="button"
                onClick={() => setIsPixModalOpen(false)}
                className="mt-4 px-6 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white"
              >
                Fechar
              </button>
            </div>
          </div>
        )}

        {/* MODAL: DAR BAIXA MANUAL */}
        {isPayInvoiceModalOpen && selectedInvoice && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl max-w-md w-full p-5 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
              <h3 className="text-xl font-black text-white mb-1">Dar Baixa Manual</h3>
              <p className="text-xs text-zinc-400 mb-6">
                Confirmar recebimento de <strong className="text-white">{formatCurrency(Number(selectedInvoice.amount))}</strong> do atleta <strong className="text-white">{selectedInvoice.students?.app_users?.full_name}</strong>.
              </p>

              <form onSubmit={handleMarkAsPaid} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Forma de Pagamento</label>
                  <select
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                    value={payForm.method}
                    onChange={(e) => setPayForm({ ...payForm, method: e.target.value as any })}
                  >
                    <option value="pix_direct">PIX Direto na Conta da Academia</option>
                    <option value="cash">Dinheiro em Espécie (Balcão)</option>
                    <option value="card_manual">Maquininha de Cartão Própria</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Observações da Baixa</label>
                  <input
                    type="text"
                    placeholder="Ex: Comprovante verificado no app do banco"
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                    value={payForm.notes}
                    onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })}
                  />
                </div>

                <div className="flex justify-end space-x-3 pt-6 border-t border-[#3C4049]">
                  <button
                    type="button"
                    onClick={() => setIsPayInvoiceModalOpen(false)}
                    className="px-5 py-2.5 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl font-bold text-xs bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg"
                  >
                    Confirmar Baixa
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}{/* MODAL: MATRICULAR ALUNO INTEGRADO COM CBJJ / LLM */}
        {isStudentModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl max-w-3xl w-full p-5 sm:p-8 max-h-[90vh] overflow-y-auto shadow-2xl space-y-6">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <h3 className="text-xl font-black text-white">Matricular Novo Atleta</h3>
                    {isCurrentModBJJ ? (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-950 text-blue-400 border border-blue-800 flex items-center space-x-1">
                        <Sparkles className="w-3 h-3 text-cyan-400" />
                        <span>CBJJ / LLM Integrado</span>
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-zinc-800 text-zinc-300 border border-zinc-700 flex items-center space-x-1">
                        <Sparkles className="w-3 h-3 text-zinc-400" />
                        <span>Tatame TATAMER</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-400 mt-1">
                    Cadastro de atletas Kids ou Adultos com classificação etária automática e validação normativa oficial.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsStudentModalOpen(false);
                    setStudentCbjjAnalysis(null);
                    setStudentLLMAdvice(null);
                  }}
                  className="text-zinc-400 hover:text-white text-lg font-bold p-1"
                >
                  &times;
                </button>
              </div>

              <form onSubmit={handleCreateStudent} className="space-y-5">
                {/* UPLOAD DA FOTO DO ALUNO */}
                <div className="p-4 rounded-2xl bg-[#1F2126] border border-[#3C4049] flex flex-col sm:flex-row items-center gap-4">
                  <div className="relative group shrink-0">
                    {studentForm.photoUrl ? (
                      <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-red-500 shadow-md bg-black">
                        <img
                          src={studentForm.photoUrl}
                          alt="Foto do Aluno"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="w-16 h-16 rounded-2xl bg-[#25272D] border-2 border-dashed border-[#3C4049] flex flex-col items-center justify-center text-[#979BA6]">
                        <Camera className="w-6 h-6 text-[#979BA6] mb-0.5" />
                        <span className="text-[9px]">Sem foto</span>
                      </div>
                    )}
                    {studentForm.photoUrl && (
                      <button
                        type="button"
                        onClick={() => setStudentForm((prev) => ({ ...prev, photoUrl: "" }))}
                        title="Remover foto"
                        className="absolute -top-1.5 -right-1.5 p-1 rounded-full bg-red-600 hover:bg-red-500 text-white shadow-md cursor-pointer transition-transform hover:scale-110"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  <div className="flex-1 text-center sm:text-left space-y-1">
                    <label className="block text-xs font-bold text-white">Foto do Atleta</label>
                    <p className="text-[11px] text-zinc-400">
                      Foto para identificação em chamadas de tatame e carteirinha digital do aluno.
                    </p>
                    <div className="pt-1 flex items-center justify-center sm:justify-start gap-2">
                      <label className="px-3 py-1.5 rounded-xl bg-[#1A1A24] hover:bg-[#252533] border border-[#2E2E3E] text-white text-xs font-bold cursor-pointer transition-colors flex items-center space-x-1.5">
                        <Upload className="w-3.5 h-3.5 text-red-400" />
                        <span>{studentForm.photoUrl ? "Alterar Foto" : "Fazer Upload"}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleStudentPhotoUpload}
                        />
                      </label>
                      {studentForm.photoUrl && (
                        <button
                          type="button"
                          onClick={() => setStudentForm((prev) => ({ ...prev, photoUrl: "" }))}
                          className="px-2.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-red-400 text-xs font-medium transition-colors"
                        >
                          Remover
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* DADOS PESSOAIS */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">Nome Completo do Atleta *</label>
                    <input
                      type="text"
                      required
                      placeholder="Nome completo do praticante"
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] placeholder:text-[#979BA6] focus:outline-none focus:border-[#D9232E]"
                      value={studentForm.fullName}
                      onChange={(e) => setStudentForm({ ...studentForm, fullName: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">CPF do Atleta</label>
                    <input
                      type="text"
                      maxLength={14}
                      placeholder="000.000.000-00"
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] placeholder:text-[#979BA6] font-mono focus:outline-none focus:border-[#D9232E]"
                      value={studentForm.cpf}
                      onChange={(e) => setStudentForm({ ...studentForm, cpf: maskCpf(e.target.value) })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">E-mail *</label>
                    <input
                      type="email"
                      required
                      placeholder="email@atleta.com"
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                      value={studentForm.email}
                      onChange={(e) => setStudentForm({ ...studentForm, email: maskEmail(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">Telefone / WhatsApp</label>
                    <input
                      type="tel"
                      placeholder="(11) 99999-9999"
                      maxLength={15}
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                      value={studentForm.phone}
                      onChange={(e) => setStudentForm({ ...studentForm, phone: maskPhone(e.target.value) })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">
                      Data de Nascimento * <span className="text-[10px] text-cyan-400 font-normal">{isCurrentModBJJ ? "(Classificação CBJJ por Ano Civil)" : "(Ano Civil)"}</span>
                    </label>
                    <input
                      type="date"
                      required
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                      value={studentForm.birthDate}
                      onChange={(e) => {
                        const val = e.target.value;
                        setStudentForm((prev) => ({ ...prev, birthDate: val }));
                        const selectedMod = data?.tenant?.modalities?.find((m: any) => m.id === studentForm.initialModalityId);
                        const selectedRank = selectedMod?.ranks_config?.find((r: any) => r.id === studentForm.initialRankId);
                        analyzeStudentBirthDate(val, selectedRank?.rank_name, studentForm.initialModalityId);
                      }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">Gênero</label>
                    <select
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                      value={studentForm.gender}
                      onChange={(e) => setStudentForm({ ...studentForm, gender: e.target.value })}
                    >
                      <option>Masculino</option>
                      <option>Feminino</option>
                      <option>Outro</option>
                    </select>
                  </div>
                </div>

                {/* MODALIDADE & GRADUAÇÃO INICIAL */}
                <div className="p-4 rounded-2xl bg-[#1F2126]/80 border border-[#3C4049] space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-1.5">
                      <Award className="w-3.5 h-3.5 text-yellow-400" />
                      <span>Modalidade & Faixa Inicial</span>
                    </h4>
                    <span className="text-[10px] text-zinc-400">Sistema federativo configurável</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-300 mb-1">Modalidade</label>
                      <select
                        className="w-full bg-[#25272D] border border-[#3C4049] rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                        value={studentForm.initialModalityId}
                        onChange={(e) => {
                          const modId = e.target.value;
                          const mod = data?.tenant?.modalities?.find((m: any) => m.id === modId);
                          const firstRank = mod?.ranks_config?.[0];
                          setStudentForm((prev) => ({
                            ...prev,
                            initialModalityId: modId,
                            initialRankId: firstRank?.id || "",
                          }));
                          if (studentForm.birthDate) {
                            analyzeStudentBirthDate(studentForm.birthDate, firstRank?.rank_name, modId);
                          }
                        }}
                      >
                        <option value="">Selecione...</option>
                        {(data?.tenant?.modalities || []).map((m: any) => (
                          <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-300 mb-1">Faixa Atual</label>
                      <select
                        className="w-full bg-[#25272D] border border-[#3C4049] rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                        value={studentForm.initialRankId}
                        onChange={(e) => {
                          const rankId = e.target.value;
                          setStudentForm((prev) => ({ ...prev, initialRankId: rankId }));
                          const selectedMod = data?.tenant?.modalities?.find((m: any) => m.id === studentForm.initialModalityId);
                          const selectedRank = selectedMod?.ranks_config?.find((r: any) => r.id === rankId);
                          if (studentForm.birthDate) {
                            analyzeStudentBirthDate(studentForm.birthDate, selectedRank?.rank_name, studentForm.initialModalityId);
                          }
                        }}
                      >
                        <option value="">Selecione a faixa...</option>
                        {data?.tenant?.modalities
                          ?.find((m: any) => m.id === studentForm.initialModalityId)
                          ?.ranks_config?.map((r: any) => (
                            <option key={r.id} value={r.id}>{r.rank_name}</option>
                          ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-300 mb-1">Graus (Stripes)</label>
                      <select
                        className="w-full bg-[#25272D] border border-[#3C4049] rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                        value={studentForm.initialStripes}
                        onChange={(e) => setStudentForm({ ...studentForm, initialStripes: parseInt(e.target.value, 10) })}
                      >
                        <option value={0}>0 Graus (Lisa)</option>
                        <option value={1}>1º Grau</option>
                        <option value={2}>2º Grau</option>
                        <option value={3}>3º Grau</option>
                        <option value={4}>4º Grau</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* PAINEL DE INTELIGÊNCIA NORMATIVA CBJJ / IBJJF */}
                {studentCbjjAnalysis && (
                  <div className="p-4 rounded-2xl bg-[#1F2126] border border-blue-900/60 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center space-x-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse"></span>
                        <span className="text-xs font-black text-white uppercase tracking-wider">
                          Classificação Oficial CBJJ / IBJJF
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          studentCbjjAnalysis.isKids
                            ? "bg-pink-950/80 text-pink-300 border-pink-800"
                            : "bg-emerald-950/80 text-emerald-300 border-emerald-800"
                        }`}>
                          {studentCbjjAnalysis.division}
                        </span>
                        <span className="text-[10px] text-zinc-400 font-mono">
                          {studentCbjjAnalysis.age} anos no ano civil
                        </span>
                      </div>
                    </div>

                    {/* Alerta de violação de regra CBJJ */}
                    {studentCbjjAnalysis.error && (
                      <div className="p-3 rounded-xl bg-red-950/80 border border-red-800/80 text-red-200 text-xs flex items-start space-x-2">
                        <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                        <div>
                          <strong className="font-bold">Incompatibilidade Normativa CBJJ:</strong>
                          <p className="mt-0.5 text-[11px] leading-relaxed">{studentCbjjAnalysis.error}</p>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px] pt-1">
                      <div className="p-3 rounded-xl bg-[#25272D]/80 border border-[#3C4049]">
                        <p className="font-bold text-zinc-300 mb-1 flex items-center space-x-1">
                          <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
                          <span>Faixas Elegíveis para a Idade:</span>
                        </p>
                        <p className="text-zinc-400 text-[10px] leading-relaxed">
                          {studentCbjjAnalysis.allowedBelts.join(", ")}
                        </p>
                      </div>

                      <div className="p-3 rounded-xl bg-[#25272D]/80 border border-[#3C4049]">
                        <p className="font-bold text-zinc-300 mb-1 flex items-center space-x-1">
                          <Shield className="w-3.5 h-3.5 text-yellow-400" />
                          <span>Regulamento de Uniformes:</span>
                        </p>
                        <p className="text-zinc-400 text-[10px] leading-relaxed">
                          Gi: Branco, Azul Royal ou Preto (monocromático). No-Gi: Rashguard com 10% da faixa e bermuda sem bolsos/zíperes.
                        </p>
                      </div>
                    </div>

                    {/* BOTÃO PARA PARECER ASSISTIDO POR IA (LLM CBJJ) */}
                    <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-[#3C4049]/80">
                      <p className="text-[11px] text-zinc-400">
                        Deseja gerar um parecer pedagógico e termo de boas-vindas fundamentado na LLM?
                      </p>
                      <button
                        type="button"
                        onClick={handleGenerateStudentLLMAdvice}
                        disabled={isLoadingStudentLLM}
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-white flex items-center space-x-1.5 transition-all shadow-md shrink-0 disabled:opacity-50"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{isLoadingStudentLLM ? "Consultando IA..." : "Gerar Parecer IA Tatame"}</span>
                      </button>
                    </div>

                    {/* PARECER GERADO PELA LLM */}
                    {studentLLMAdvice && (
                      <div className="p-4 rounded-xl bg-[#1F2126] border border-cyan-800/60 text-xs text-slate-200 space-y-2 mt-3 animate-in fade-in duration-300">
                        <div className="flex items-center justify-between text-cyan-400 font-bold text-[11px] uppercase tracking-wider">
                          <span className="flex items-center space-x-1.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Parecer Normativo & Boas-Vindas da IA</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setStudentLLMAdvice(null)}
                            className="text-zinc-400 hover:text-white"
                          >
                            &times;
                          </button>
                        </div>
                        <div className="text-[11px] leading-relaxed text-zinc-300 whitespace-pre-wrap max-h-48 overflow-y-auto pr-1">
                          {studentLLMAdvice}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* OBSERVAÇÕES MÉDICAS / RESTRIÇÕES */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Observações Médicas ou Restrições Físicas
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Ex: Asma, histórico de lesão de joelho, alergias a materiais de tatame, etc."
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2 text-xs text-white focus:outline-none"
                    value={studentForm.medicalNotes}
                    onChange={(e) => setStudentForm({ ...studentForm, medicalNotes: e.target.value })}
                  />
                </div>

                {/* RESPONSÁVEL LEGAL (SE FOR MENOR / KIDS) */}
                <div className="p-4 rounded-2xl bg-[#1F2126] border border-[#3C4049] space-y-3">
                  <label className="flex items-center space-x-3 cursor-pointer">
                    <input
                      type="checkbox"
                      className="rounded border-[#3C4049] bg-[#25272D] text-blue-600 focus:ring-0"
                      checked={studentForm.isMinor}
                      onChange={(e) => setStudentForm({ ...studentForm, isMinor: e.target.checked })}
                    />
                    <span className="text-xs font-bold text-white flex items-center space-x-1.5">
                      <Baby className="w-3.5 h-3.5 text-pink-400" />
                      <span>Este atleta é menor de idade (Kids / Juvenil)</span>
                    </span>
                  </label>

                  {studentForm.isMinor && (
                    <div className="pt-3 border-t border-[#3C4049] space-y-3 animate-in fade-in">
                      <div className="flex items-center justify-between">
                        <p className="text-[11px] text-pink-400 font-bold uppercase tracking-wider">
                          Dados Obrigatórios do Responsável Legal
                        </p>
                        <span className="text-[10px] text-zinc-400">Exigido pela CBJJ e legislação civil</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          placeholder="Nome do Responsável *"
                          required={studentForm.isMinor}
                          className="bg-[#25272D] border border-[#3C4049] rounded-xl px-3 py-2 text-xs text-white"
                          value={studentForm.guardian.fullName}
                          onChange={(e) =>
                            setStudentForm({
                              ...studentForm,
                              guardian: { ...studentForm.guardian, fullName: e.target.value },
                            })
                          }
                        />
                        <input
                          type="text"
                          placeholder="CPF do Responsável *"
                          maxLength={14}
                          required={studentForm.isMinor}
                          className="bg-[#25272D] border border-[#3C4049] rounded-xl px-3 py-2 text-xs text-white"
                          value={studentForm.guardian.cpf}
                          onChange={(e) =>
                            setStudentForm({
                              ...studentForm,
                              guardian: { ...studentForm.guardian, cpf: maskCpf(e.target.value) },
                            })
                          }
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="email"
                          placeholder="E-mail do Responsável *"
                          required={studentForm.isMinor}
                          className="bg-[#25272D] border border-[#3C4049] rounded-xl px-3 py-2 text-xs text-white"
                          value={studentForm.guardian.email}
                          onChange={(e) =>
                            setStudentForm({
                              ...studentForm,
                              guardian: { ...studentForm.guardian, email: maskEmail(e.target.value) },
                            })
                          }
                        />
                        <input
                          type="tel"
                          placeholder="WhatsApp do Responsável *"
                          maxLength={15}
                          required={studentForm.isMinor}
                          className="bg-[#25272D] border border-[#3C4049] rounded-xl px-3 py-2 text-xs text-white"
                          value={studentForm.guardian.phone}
                          onChange={(e) =>
                            setStudentForm({
                              ...studentForm,
                              guardian: { ...studentForm.guardian, phone: maskPhone(e.target.value) },
                            })
                          }
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-3.5 bg-[#1F2126] border border-[#3C4049] rounded-2xl text-xs flex items-start space-x-2.5 text-zinc-300">
                  <Mail className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    Ao matricular, o atleta receberá automaticamente um <strong>e-mail de boas-vindas</strong> com seu login (e-mail ou CPF) e a senha provisória padrão (<code>Tatame@123</code>). No primeiro acesso ao portal, o sistema solicitará obrigatoriamente que ele crie sua própria senha pessoal.
                  </p>
                </div>

                <div className="flex justify-end space-x-3 pt-4 border-t border-[#3C4049]">
                  <button
                    type="button"
                    onClick={() => {
                      setIsStudentModalOpen(false);
                      setStudentCbjjAnalysis(null);
                      setStudentLLMAdvice(null);
                    }}
                    className="px-5 py-2.5 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={studentCbjjAnalysis?.error ? true : false}
                    style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                    className="px-6 py-2.5 rounded-xl font-bold text-xs shadow-lg disabled:opacity-50 hover:opacity-90 transition-all flex items-center space-x-2"
                  >
                    <Check className="w-4 h-4" />
                    <span>Salvar Matrícula</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}{/* MODAL: GRADUAR ALUNO & DIPLOMA */}
        {isGraduationModalOpen && selectedStudentForGraduation && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl max-w-lg w-full p-5 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
              <h3 className="text-xl font-black text-white mb-1">Graduar Atleta</h3>
              <p className="text-xs text-zinc-400 mb-6">
                Promovendo <strong className="text-white">{selectedStudentForGraduation.app_users?.full_name}</strong>
              </p>

              <form onSubmit={handleGraduateStudent} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Modalidade</label>
                  <select
                    required
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                    value={graduationForm.modalityId}
                    onChange={(e) => {
                      const modId = e.target.value;
                      const mod = data?.tenant?.modalities?.find((m: any) => m.id === modId);
                      setGraduationForm({
                        ...graduationForm,
                        modalityId: modId,
                        rankId: mod?.ranks_config?.[0]?.id || "",
                      });
                    }}
                  >
                    <option value="">Selecione a modalidade...</option>
                    {(data?.tenant?.modalities || []).map((m: any) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Nova Faixa / Graduação</label>
                  <select
                    required
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                    value={graduationForm.rankId}
                    onChange={(e) => setGraduationForm({ ...graduationForm, rankId: e.target.value })}
                  >
                    <option value="">Selecione a faixa...</option>
                    {data?.tenant?.modalities
                      ?.find((m: any) => m.id === graduationForm.modalityId)
                      ?.ranks_config?.map((r: any) => (
                        <option key={r.id} value={r.id}>{r.rank_name}</option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Graus (Stripes)</label>
                  <input
                    type="number"
                    min="0"
                    max="6"
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                    value={graduationForm.stripes}
                    onChange={(e) => setGraduationForm({ ...graduationForm, stripes: parseInt(e.target.value) || 0 })}
                  />
                </div>

                <label className="flex items-center space-x-3 cursor-pointer pt-2">
                  <input
                    type="checkbox"
                    className="rounded border-[#3C4049] bg-[#25272D] text-blue-600 focus:ring-0"
                    checked={graduationForm.generatePdf}
                    onChange={(e) => setGraduationForm({ ...graduationForm, generatePdf: e.target.checked })}
                  />
                  <span className="text-xs text-zinc-300">
                    Gerar e baixar <strong>Certificado Oficial em PDF</strong> imediatamente
                  </span>
                </label>

                <div className="flex justify-end space-x-3 pt-6 border-t border-[#3C4049]">
                  <button
                    type="button"
                    onClick={() => setIsGraduationModalOpen(false)}
                    className="px-5 py-2.5 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                    className="px-6 py-2.5 rounded-xl font-bold text-xs shadow-lg flex items-center space-x-2"
                  >
                    <Award className="w-4 h-4" />
                    <span>Confirmar Graduação</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}{/* MODAL: NOVA TURMA */}
        {isClassModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl max-w-lg w-full p-5 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
              <h3 className="text-xl font-black text-white mb-2">Criar Nova Turma</h3>

              <form onSubmit={handleCreateClass} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Nome da Turma *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Jiu-Jitsu Noturno Adulto"
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                    value={classForm.name}
                    onChange={(e) => setClassForm({ ...classForm, name: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">Modalidade</label>
                    <select
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                      value={classForm.modalityId}
                      onChange={(e) => setClassForm({ ...classForm, modalityId: e.target.value })}
                    >
                      {(data?.tenant?.modalities || []).map((m: any) => (
                        <option key={m.id} value={m.id}>{m.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">Professor Responsável</label>
                    <select
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                      value={classForm.teacherId}
                      onChange={(e) => setClassForm({ ...classForm, teacherId: e.target.value })}
                    >
                      <option value="">Selecione o professor...</option>
                      {teachers.map((t) => (
                        <option key={t.id} value={t.id}>{t.app_users?.full_name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">Público / Idade</label>
                    <select
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                      value={classForm.ageGroup}
                      onChange={(e) => setClassForm({ ...classForm, ageGroup: e.target.value })}
                    >
                      <option>Adulto</option>
                      <option>Kids (4 a 8 anos)</option>
                      <option>Infanto-Juvenil (9 a 14 anos)</option>
                      <option>Master (30+)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">Capacidade do Tatame</label>
                    <input
                      type="number"
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                      value={classForm.maxCapacity}
                      onChange={(e) => setClassForm({ ...classForm, maxCapacity: parseInt(e.target.value) || 30 })}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-2">Dias da Semana *</label>
                  <div className="grid grid-cols-7 gap-1.5">
                    {[
                      { day: 1, label: "Seg" },
                      { day: 2, label: "Ter" },
                      { day: 3, label: "Qua" },
                      { day: 4, label: "Qui" },
                      { day: 5, label: "Sex" },
                      { day: 6, label: "Sáb" },
                      { day: 0, label: "Dom" },
                    ].map((d) => {
                      const isSelected = classForm.selectedDays.includes(d.day);
                      return (
                        <button
                          key={d.day}
                          type="button"
                          onClick={() => {
                            setClassForm((prev) => ({
                              ...prev,
                              selectedDays: isSelected
                                ? prev.selectedDays.filter((x) => x !== d.day)
                                : [...prev.selectedDays, d.day],
                            }));
                          }}
                          className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                            isSelected
                              ? "bg-cyan-500 text-slate-950 border-cyan-400 shadow-md"
                              : "bg-[#1F2126] text-zinc-400 border-[#3C4049] hover:border-[#3C4049]"
                          }`}
                        >
                          {d.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">Horário de Início *</label>
                    <input
                      type="time"
                      required
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                      value={classForm.startTime}
                      onChange={(e) => setClassForm({ ...classForm, startTime: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">Horário de Término *</label>
                    <input
                      type="time"
                      required
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                      value={classForm.endTime}
                      onChange={(e) => setClassForm({ ...classForm, endTime: e.target.value })}
                    />
                  </div>
                </div>

                <div className="flex justify-end space-x-3 pt-6 border-t border-[#3C4049]">
                  <button
                    type="button"
                    onClick={() => setIsClassModalOpen(false)}
                    className="px-5 py-2.5 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                    className="px-6 py-2.5 rounded-xl font-bold text-xs shadow-lg"
                  >
                    Salvar Turma
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}{/* MODAL: VISUALIZAR PROFESSOR */}
        {viewingTeacher && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-5">
              <div className="flex items-start justify-between border-b border-[#3C4049] pb-4">
                <div className="flex items-center space-x-4">
                  {viewingTeacher.photo_url || viewingTeacher.app_users?.avatar_url ? (
                    <img
                      src={viewingTeacher.photo_url || viewingTeacher.app_users?.avatar_url}
                      alt={viewingTeacher.app_users?.full_name || "Professor"}
                      className="w-16 h-16 rounded-2xl object-cover border border-[#3C4049]"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-blue-950 border border-blue-800 flex items-center justify-center font-black text-white text-lg">
                      {viewingTeacher.app_users?.full_name?.substring(0, 2).toUpperCase() || "PR"}
                    </div>
                  )}
                  <div>
                    <h3 className="text-xl font-black text-white">{viewingTeacher.app_users?.full_name}</h3>
                    <p className="text-xs text-zinc-400">{viewingTeacher.app_users?.email}</p>
                    <span
                      className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        viewingTeacher.is_active !== false
                          ? "bg-emerald-950/80 text-emerald-400 border border-emerald-800/80"
                          : "bg-zinc-800 text-zinc-400 border border-zinc-700"
                      }`}
                    >
                      {viewingTeacher.is_active !== false ? "Docente Ativo" : "Inativo"}
                    </span>
                  </div>
                </div>
                <button type="button" onClick={() => setViewingTeacher(null)} className="text-zinc-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="bg-[#1F2126] border border-[#3C4049] rounded-2xl p-4 space-y-2 text-xs text-zinc-300">
                <p><strong>Telefone / WhatsApp:</strong> {viewingTeacher.app_users?.phone ? maskPhone(viewingTeacher.app_users.phone) : "Não informado"}</p>
                <p><strong>CPF:</strong> {viewingTeacher.app_users?.cpf ? maskCpf(viewingTeacher.app_users.cpf) : "Não informado"}</p>
                <p><strong>Registro Federação:</strong> {viewingTeacher.federation_registry || "Não informado"}</p>
                {viewingTeacher.biography && (
                  <p className="pt-2 border-t border-[#3C4049] leading-relaxed">
                    <strong>Biografia:</strong> {viewingTeacher.biography}
                  </p>
                )}
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = viewingTeacher;
                    setViewingTeacher(null);
                    handleOpenEditTeacher(target);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#D9232E] hover:bg-[#B51A24] text-white text-xs font-bold cursor-pointer"
                >
                  Editar Professor
                </button>
                <button
                  type="button"
                  onClick={() => setViewingTeacher(null)}
                  className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-200 text-xs font-semibold cursor-pointer"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL: NOVO / EDITAR PROFESSOR */}
        {isTeacherModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl max-w-lg w-full p-5 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#3C4049]">
                <div>
                  <h3 className="text-xl font-black text-white">
                    {editingTeacher ? "Editar Professor" : "Cadastrar Professor"}
                  </h3>
                  <p className="text-xs text-zinc-400">Dados cadastrais, foto de perfil e acesso ao tatame</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsTeacherModalOpen(false);
                    setEditingTeacher(null);
                  }}
                  className="text-zinc-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {teacherModalError && (
                <div className="mb-4 p-3 rounded-xl bg-red-950/50 border border-red-500/50 text-red-200 text-xs flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                  <span>{teacherModalError}</span>
                </div>
              )}

              <form onSubmit={handleCreateTeacher} className="space-y-4">
                {/* Foto do Professor */}
                <div className="flex items-center space-x-4 p-3.5 rounded-2xl bg-[#1F2126] border border-[#3C4049]">
                  {teacherPhotoUrl ? (
                    <img
                      src={teacherPhotoUrl}
                      alt={teacherForm.fullName || "Professor"}
                      className="w-16 h-16 rounded-2xl object-cover border border-[#3C4049] shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-[#25272D] border border-[#3C4049] flex items-center justify-center font-black text-zinc-300 shrink-0">
                      {teacherForm.fullName?.substring(0, 2).toUpperCase() || "PR"}
                    </div>
                  )}
                  <div className="flex-1 space-y-1.5">
                    <div className="flex flex-wrap gap-2">
                      <label className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-[#25272D] hover:bg-[#2F3239] border border-[#3C4049] text-xs font-semibold text-white cursor-pointer">
                        <Upload className="w-3.5 h-3.5 text-[#FF4D58]" />
                        <span>
                          {isUploadingTeacherPhoto ? "Enviando..." : teacherPhotoUrl ? "Alterar Foto" : "Enviar Foto"}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          className="hidden"
                          disabled={isUploadingTeacherPhoto}
                          onChange={handleUploadTeacherPhoto}
                        />
                      </label>
                      {teacherPhotoUrl && (
                        <button
                          type="button"
                          disabled={isUploadingTeacherPhoto}
                          onClick={handleRemoveTeacherPhoto}
                          className="px-3 py-1.5 rounded-xl bg-red-950/50 hover:bg-red-900/60 border border-red-600/40 text-xs font-semibold text-red-200 cursor-pointer"
                        >
                          Remover Foto
                        </button>
                      )}
                    </div>
                    <p className="text-[10px] text-[#979BA6]">PNG, JPG, WebP ou SVG até 2MB.</p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Nome Completo *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Mestre Rodrigo Alencar"
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                    value={teacherForm.fullName}
                    onChange={(e) => setTeacherForm({ ...teacherForm, fullName: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">E-mail de Acesso *</label>
                  <input
                    type="email"
                    required
                    placeholder="professor@academia.com.br"
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                    value={teacherForm.email}
                    onChange={(e) => setTeacherForm({ ...teacherForm, email: maskEmail(e.target.value) })}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">Telefone/WhatsApp</label>
                    <input
                      type="tel"
                      placeholder="(11) 99999-9999"
                      maxLength={15}
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                      value={teacherForm.phone}
                      onChange={(e) => setTeacherForm({ ...teacherForm, phone: maskPhone(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">CPF (Opcional p/ Login)</label>
                    <input
                      type="text"
                      placeholder="000.000.000-00"
                      maxLength={14}
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none font-mono"
                      value={teacherForm.cpf}
                      onChange={(e) => setTeacherForm({ ...teacherForm, cpf: maskCpf(e.target.value) })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">Registro na Federação</label>
                    <input
                      type="text"
                      placeholder="Ex: CBJJ #12458"
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                      value={teacherForm.federationRegistry}
                      onChange={(e) => setTeacherForm({ ...teacherForm, federationRegistry: e.target.value })}
                    />
                  </div>
                  {editingTeacher && (
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">Status</label>
                      <select
                        value={teacherForm.isActive ? "active" : "inactive"}
                        onChange={(e) => setTeacherForm({ ...teacherForm, isActive: e.target.value === "active" })}
                        className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                      >
                        <option value="active">Ativo</option>
                        <option value="inactive">Inativo</option>
                      </select>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Biografia e Conquistas</label>
                  <textarea
                    rows={2}
                    placeholder="Resumo da trajetória nas artes marciais..."
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                    value={teacherForm.biography}
                    onChange={(e) => setTeacherForm({ ...teacherForm, biography: e.target.value })}
                  />
                </div>

                {/* Senha e Acesso Docente Limitado */}
                <div className="pt-3 border-t border-[#3C4049] space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <label className="text-xs font-semibold text-zinc-300">
                      {editingTeacher ? "Alterar Senha de Acesso (Opcional)" : "Senha de Acesso ao Tatame"}
                    </label>
                    {!editingTeacher && (
                      <button
                        type="button"
                        onClick={() => setTeacherForm({ ...teacherForm, password: "Tatame@123" })}
                        className="text-[11px] text-blue-400 hover:text-blue-300 font-semibold cursor-pointer underline flex items-center space-x-1"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>Usar Senha Padrão (Tatame@123)</span>
                      </button>
                    )}
                  </div>
                  <PasswordInput
                    placeholder={
                      editingTeacher
                        ? "Deixe em branco para manter a senha atual"
                        : "Senha (deixe em branco para senha provisória Tatame@123)"
                    }
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] placeholder:text-[#979BA6] focus:outline-none font-mono"
                    value={teacherForm.password}
                    onChange={(e) => setTeacherForm({ ...teacherForm, password: e.target.value })}
                  />

                  {!editingTeacher && (
                    <div className="p-3 rounded-xl bg-blue-950/30 border border-blue-900/50 space-y-2">
                      <p className="text-[11px] text-blue-300 leading-relaxed">
                        🥋 <strong>Perfil Docente Limitado:</strong> O professor terá permissões operacionais do tatame (chamadas em lote, turmas, técnicas e histórico de alunos), sem acesso a dados financeiros ou cadastrais da empresa.
                      </p>
                      <label className="flex items-center space-x-2.5 cursor-pointer text-xs text-zinc-300">
                        <input
                          type="checkbox"
                          checked={teacherForm.sendWelcomeEmail}
                          onChange={(e) => setTeacherForm({ ...teacherForm, sendWelcomeEmail: e.target.checked })}
                          className="w-4 h-4 rounded border-zinc-700 bg-[#1F2126] text-blue-600 focus:ring-blue-500 accent-blue-600"
                        />
                        <span>Enviar e-mail automático com credenciais de acesso</span>
                      </label>
                    </div>
                  )}
                </div>

                <div className="flex justify-end space-x-3 pt-6 border-t border-[#3C4049]">
                  <button
                    type="button"
                    onClick={() => {
                      setIsTeacherModalOpen(false);
                      setEditingTeacher(null);
                    }}
                    className="px-5 py-2.5 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isTeacherSaving}
                    style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                    className="px-6 py-2.5 rounded-xl font-bold text-xs shadow-lg disabled:opacity-50"
                  >
                    {isTeacherSaving ? "Salvando..." : editingTeacher ? "Salvar Alterações" : "Salvar Professor"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: CADASTRAR OU EDITAR ADMINISTRADOR DA ACADEMIA */}
        {isAdminModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl max-w-lg w-full p-5 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#3C4049]">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-950/60 border border-purple-500/50 flex items-center justify-center text-purple-400">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-white">
                      {adminEditing ? "Editar Administrador" : "Cadastrar Administrador"}
                    </h3>
                    <p className="text-xs text-zinc-400">Gestão de acesso administrativo do dojô</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsAdminModalOpen(false);
                    setAdminEditing(null);
                  }}
                  className="text-zinc-400 hover:text-white"
                >
                  ✕
                </button>
              </div>

              {adminFormError && (
                <div className="mb-4 p-3 rounded-xl bg-red-950/50 border border-red-500/50 text-red-200 text-xs flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                  <span>{adminFormError}</span>
                </div>
              )}

              <form onSubmit={handleSaveAdmin} className="space-y-4">
                {/* Foto do Administrador */}
                <div className="flex items-center space-x-4 p-3.5 rounded-2xl bg-[#1F2126] border border-[#3C4049]">
                  {adminPhotoUrl ? (
                    <img
                      src={adminPhotoUrl}
                      alt={adminForm.fullName || "Administrador"}
                      className="w-16 h-16 rounded-2xl object-cover border border-[#3C4049] shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-purple-950/60 border border-purple-700/60 flex items-center justify-center font-black text-purple-200 shrink-0">
                      {adminForm.fullName?.substring(0, 2).toUpperCase() || "AD"}
                    </div>
                  )}
                  <div className="flex-1 space-y-1.5">
                    <div className="flex flex-wrap gap-2">
                      <label className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-[#25272D] hover:bg-[#2F3239] border border-[#3C4049] text-xs font-semibold text-white cursor-pointer">
                        <Upload className="w-3.5 h-3.5 text-[#FF4D58]" />
                        <span>
                          {isUploadingAdminPhoto ? "Enviando..." : adminPhotoUrl ? "Alterar Foto" : "Enviar Foto"}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          className="hidden"
                          disabled={isUploadingAdminPhoto}
                          onChange={handleUploadAdminPhoto}
                        />
                      </label>
                      {adminPhotoUrl && (
                        <button
                          type="button"
                          disabled={isUploadingAdminPhoto}
                          onClick={handleRemoveAdminPhoto}
                          className="px-3 py-1.5 rounded-xl bg-red-950/50 hover:bg-red-900/60 border border-red-600/40 text-xs font-semibold text-red-200 cursor-pointer"
                        >
                          Remover Foto
                        </button>
                      )}
                    </div>
                    <p className="text-[10px] text-[#979BA6]">Foto de perfil do administrador (PNG, JPG, WebP ou SVG até 2MB).</p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Nome Completo *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Carlos Gracie Filho"
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-purple-500"
                    value={adminForm.fullName}
                    onChange={(e) => setAdminForm({ ...adminForm, fullName: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">E-mail de Acesso *</label>
                  <input
                    type="email"
                    required
                    placeholder="admin@tatame.com.br"
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-3 text-sm text-[#F4F4F1] placeholder:text-[#979BA6] focus:outline-none focus:border-[#D9232E]"
                    value={adminForm.email}
                    onChange={(e) => setAdminForm({ ...adminForm, email: maskEmail(e.target.value) })}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">WhatsApp / Telefone</label>
                    <input
                      type="tel"
                      maxLength={15}
                      placeholder="(11) 99999-9999"
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-3 text-sm text-[#F4F4F1] placeholder:text-[#979BA6] focus:outline-none focus:border-[#D9232E]"
                      value={adminForm.phone}
                      onChange={(e) => setAdminForm({ ...adminForm, phone: maskPhone(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">CPF</label>
                    <input
                      type="text"
                      maxLength={14}
                      placeholder="000.000.000-00"
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-3 text-sm text-[#F4F4F1] placeholder:text-[#979BA6] focus:outline-none focus:border-[#D9232E] font-mono"
                      value={adminForm.cpf}
                      onChange={(e) => setAdminForm({ ...adminForm, cpf: maskCpf(e.target.value) })}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Status da Conta</label>
                  <select
                    value={adminForm.status}
                    onChange={(e) => setAdminForm({ ...adminForm, status: e.target.value })}
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-purple-500"
                  >
                    <option value="active">Ativo (Acesso Liberado)</option>
                    <option value="inactive">Inativo (Acesso Suspenso)</option>
                  </select>
                </div>

                <div className="pt-3 border-t border-[#3C4049] space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <label className="text-xs font-semibold text-zinc-300">
                      {adminEditing ? "Alterar Senha de Acesso (Opcional)" : "Senha de Acesso"}
                    </label>
                    {!adminEditing ? (
                      <button
                        type="button"
                        onClick={() =>
                          setAdminForm({
                            ...adminForm,
                            password: "Tatame@123",
                            passwordConfirm: "Tatame@123",
                          })
                        }
                        className="text-[11px] text-purple-400 hover:text-purple-300 font-semibold cursor-pointer underline flex items-center space-x-1"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>Usar Senha Padrão (Tatame@123)</span>
                      </button>
                    ) : (
                      <span className="text-[10px] text-[#979BA6]">Deixe em branco para manter a atual</span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <PasswordInput
                        placeholder={adminEditing ? "Nova senha" : "Senha (padrão Tatame@123)"}
                        className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-3 text-sm text-[#F4F4F1] placeholder:text-[#979BA6] focus:outline-none focus:border-[#D9232E] font-mono"
                        value={adminForm.password}
                        onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
                      />
                    </div>
                    <div>
                      <PasswordInput
                        placeholder="Confirmar senha"
                        className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-3 text-sm text-[#F4F4F1] placeholder:text-[#979BA6] focus:outline-none focus:border-[#D9232E] font-mono"
                        value={adminForm.passwordConfirm}
                        onChange={(e) => setAdminForm({ ...adminForm, passwordConfirm: e.target.value })}
                      />
                    </div>
                  </div>

                  {!adminEditing && (
                    <div className="p-3 rounded-xl bg-purple-950/30 border border-purple-900/50 space-y-2">
                      <p className="text-[11px] text-purple-300 leading-relaxed">
                        🥋 <strong>Primeiro Acesso:</strong> Se os campos de senha forem deixados em branco, o sistema definirá automaticamente a senha provisória padrão <code>Tatame@123</code>.
                      </p>
                      <label className="flex items-center space-x-2.5 cursor-pointer text-xs text-zinc-300 pt-1">
                        <input
                          type="checkbox"
                          checked={adminForm.sendWelcomeEmail}
                          onChange={(e) => setAdminForm({ ...adminForm, sendWelcomeEmail: e.target.checked })}
                          className="w-4 h-4 rounded border-zinc-700 bg-[#1F2126] text-purple-600 focus:ring-purple-500 accent-purple-600"
                        />
                        <span>Enviar e-mail automático com credenciais de login</span>
                      </label>
                    </div>
                  )}
                </div>

                <div className="flex justify-end space-x-3 pt-6 border-t border-[#3C4049]">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAdminModalOpen(false);
                      setAdminEditing(null);
                    }}
                    className="px-5 py-2.5 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isAdminSaving}
                    style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                    className="px-6 py-2.5 rounded-xl font-bold text-xs shadow-lg disabled:opacity-50 flex items-center space-x-2"
                  >
                    {isAdminSaving && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                    <span>{adminEditing ? "Salvar Alterações" : "Salvar Administrador"}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal de Aprovação de Matrícula (Auto-cadastro pelo Portal) */}
        {isApprovingModalOpen && studentToApprove && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in">
            <div className="bg-[#25272D] border border-[#3C4049] w-full max-w-lg rounded-3xl p-6 sm:p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto">
              <button
                onClick={() => {
                  setIsApprovingModalOpen(false);
                  setStudentToApprove(null);
                }}
                className="absolute top-5 right-5 text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center space-x-3 mb-6">
                <div className="w-12 h-12 rounded-2xl bg-emerald-950/60 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Aprovar Matrícula de Aluno</h3>
                  <p className="text-xs text-zinc-400">Autorizar e liberar o acesso do atleta ao tatame</p>
                </div>
              </div>

              {/* Ficha Resumida do Atleta */}
              <div className="p-4 rounded-2xl bg-[#1F2126] border border-[#3C4049] space-y-3 mb-6 text-xs">
                <div className="flex items-center justify-between border-b border-[#1E1E26] pb-2">
                  <span className="text-zinc-400">Atleta:</span>
                  <span className="font-bold text-white text-sm">{studentToApprove.app_users?.full_name}</span>
                </div>
                <div className="flex items-center justify-between border-b border-[#1E1E26] pb-2">
                  <span className="text-zinc-400">E-mail de Acesso:</span>
                  <span className="font-mono text-zinc-200">{studentToApprove.app_users?.email}</span>
                </div>
                <div className="flex items-center justify-between border-b border-[#1E1E26] pb-2">
                  <span className="text-zinc-400">WhatsApp / Telefone:</span>
                  <span className="text-zinc-200">{studentToApprove.app_users?.phone || "Não informado"}</span>
                </div>
                <div className="flex items-center justify-between border-b border-[#1E1E26] pb-2">
                  <span className="text-zinc-400">CPF:</span>
                  <span className="font-mono text-zinc-200">{studentToApprove.app_users?.cpf || "Não informado"}</span>
                </div>
                <div className="flex items-center justify-between border-b border-[#1E1E26] pb-2">
                  <span className="text-zinc-400">Data de Nascimento:</span>
                  <span className="text-zinc-200">
                    {studentToApprove.birth_date ? new Date(studentToApprove.birth_date).toLocaleDateString("pt-BR") : "Não informada"}{" "}
                    {studentToApprove.birth_date && `(${2026 - parseInt(studentToApprove.birth_date.split("-")[0], 10)} anos)`}
                  </span>
                </div>

                {studentToApprove.is_minor && studentToApprove.student_guardians?.[0]?.guardians?.app_users && (
                  <div className="pt-1 text-amber-300 bg-amber-950/20 p-2.5 rounded-xl border border-amber-900/40">
                    <span className="font-bold block text-[11px] mb-0.5">Responsável Legal Vinculado:</span>
                    <span>{studentToApprove.student_guardians[0].guardians.app_users.full_name}</span>
                    <span className="text-zinc-400 block text-[10px]">
                      Tel: {studentToApprove.student_guardians[0].guardians.app_users.phone || "s/ tel"}
                    </span>
                  </div>
                )}
              </div>

              {/* Configuração Opcional de Modalidade & Faixa Inicial */}
              <form onSubmit={handleConfirmApproval} className="space-y-4">
                <div className="p-4 rounded-2xl bg-[#1F2126]/60 border border-[#3C4049] space-y-3">
                  <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center space-x-1.5">
                    <Award className="w-3.5 h-3.5 text-amber-400" />
                    <span>Graduação Inicial do Atleta (Opcional)</span>
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Modalidade</label>
                      <select
                        className="w-full bg-[#25272D] border border-[#3C4049] rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                        value={approvalForm.initialModalityId}
                        onChange={(e) => {
                          const mId = e.target.value;
                          const mod = data?.tenant?.modalities?.find((m: any) => m.id === mId);
                          const firstR = mod?.ranks_config?.[0]?.id || "";
                          setApprovalForm({
                            ...approvalForm,
                            initialModalityId: mId,
                            initialRankId: firstR,
                          });
                        }}
                      >
                        <option value="">Selecione...</option>
                        {(data?.tenant?.modalities || []).map((m: any) => (
                          <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Faixa Inicial</label>
                      <select
                        className="w-full bg-[#25272D] border border-[#3C4049] rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                        value={approvalForm.initialRankId}
                        onChange={(e) => setApprovalForm({ ...approvalForm, initialRankId: e.target.value })}
                      >
                        <option value="">Selecione a faixa...</option>
                        {data?.tenant?.modalities
                          ?.find((m: any) => m.id === approvalForm.initialModalityId)
                          ?.ranks_config?.map((r: any) => (
                            <option key={r.id} value={r.id}>{r.rank_name}</option>
                          ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Graus Iniciais</label>
                    <input
                      type="number"
                      min={0}
                      max={6}
                      value={approvalForm.initialStripes}
                      onChange={(e) => setApprovalForm({ ...approvalForm, initialStripes: Number(e.target.value) })}
                      className="w-24 bg-[#25272D] border border-[#3C4049] rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex justify-end space-x-3 pt-4 border-t border-[#3C4049]">
                  <button
                    type="button"
                    onClick={() => {
                      setIsApprovingModalOpen(false);
                      setStudentToApprove(null);
                    }}
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isProcessingApproval}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/30 flex items-center space-x-2 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isProcessingApproval ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    )}
                    <span>Aprovar & Liberar Acesso</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}


        {/* MODAL: VISUALIZAR ATLETA */}
        {selectedStudentForView && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-start justify-between pb-4 border-b border-[#3C4049]">
                <div className="flex items-center space-x-4">
                  <div className="w-14 h-14 rounded-2xl bg-zinc-800 border border-[#3C4049] flex items-center justify-center text-white font-black text-lg">
                    {selectedStudentForView.app_users?.full_name?.substring(0, 2).toUpperCase() || "AT"}
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-white">{selectedStudentForView.app_users?.full_name}</h3>
                    <p className="text-xs text-zinc-400">
                      {selectedStudentForView.is_minor ? "Categoria Kids (Menor de Idade)" : "Categoria Adulto"} • Status:{" "}
                      <span className={selectedStudentForView.status === "active" ? "text-emerald-400 font-bold" : "text-amber-400 font-bold"}>
                        {selectedStudentForView.status === "active" ? "Matrícula Ativa" : selectedStudentForView.status}
                      </span>
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedStudentForView(null)}
                  className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Informações Pessoais & Contato */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-6 text-xs">
                <div className="p-4 rounded-2xl bg-[#1F2126] border border-[#3C4049] space-y-2">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Identificação & Acesso</span>
                  <p className="text-zinc-300">
                    <strong className="text-white">CPF:</strong> {maskCpf(selectedStudentForView.app_users?.cpf || "") || "Não informado"}
                  </p>
                  <p className="text-zinc-300">
                    <strong className="text-white">E-mail:</strong> {selectedStudentForView.app_users?.email || "Não informado"}
                  </p>
                  <p className="text-zinc-300">
                    <strong className="text-white">Telefone:</strong> {selectedStudentForView.app_users?.phone || "Não informado"}
                  </p>
                  <p className="text-zinc-300">
                    <strong className="text-white">Nascimento:</strong> {selectedStudentForView.birth_date ? new Date(selectedStudentForView.birth_date).toLocaleDateString('pt-BR') : "Não informado"}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#1F2126] border border-[#3C4049] space-y-2">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Emergência & Saúde</span>
                  <p className="text-zinc-300">
                    <strong className="text-white">Contato de Emergência:</strong>{" "}
                    <span className={!selectedStudentForView.emergency_contact_name && selectedStudentForView.is_minor ? "text-red-400 font-bold" : "text-zinc-300"}>
                      {selectedStudentForView.emergency_contact_name || (selectedStudentForView.is_minor ? "⚠️ OBRIGATÓRIO PENDENTE" : "Não informado")}
                    </span>
                  </p>
                  <p className="text-zinc-300">
                    <strong className="text-white">Tel. Emergência:</strong> {selectedStudentForView.emergency_contact_phone || "Não informado"}
                  </p>
                  <p className="text-zinc-300">
                    <strong className="text-white">Tipo Sanguíneo:</strong> {selectedStudentForView.blood_type || "Não informado"}
                  </p>
                  <p className="text-zinc-300">
                    <strong className="text-white">Observações Médicas:</strong> {selectedStudentForView.medical_notes || "Nenhuma restrição registrada"}
                  </p>
                </div>
              </div>

              {/* Histórico e Graduação */}
              <div className="p-4 rounded-2xl bg-[#1F2126] border border-[#3C4049] space-y-3 mb-6">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Jornada no Tatame</span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-center">
                  <div className="p-3 rounded-xl bg-zinc-800/60 border border-[#3C4049]/60">
                    <span className="text-[10px] text-zinc-400 block mb-0.5">Total de Presenças</span>
                    <span className="text-lg font-black text-cyan-400">{selectedStudentForView.attendances_count || 0}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-zinc-800/60 border border-[#3C4049]/60">
                    <span className="text-[10px] text-zinc-400 block mb-0.5">Faixa Atual</span>
                    <span className="text-sm font-black text-white">{selectedStudentForView.current_rank_name || "Iniciante"}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-zinc-800/60 border border-[#3C4049]/60 col-span-2 sm:col-span-1">
                    <span className="text-[10px] text-zinc-400 block mb-0.5">Graus</span>
                    <span className="text-sm font-black text-amber-400">{selectedStudentForView.current_stripes || 0}º Grau</span>
                  </div>
                </div>
              </div>

              {/* Botões do Rodapé */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#3C4049]">
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => {
                      const st = selectedStudentForView;
                      setSelectedStudentForView(null);
                      handleOpenEditStudent(st);
                    }}
                    className="px-4 py-2 rounded-xl bg-[#2F3239] hover:bg-[#3C4049] text-[#F4F4F1] border border-[#3C4049] text-xs font-bold flex items-center space-x-1.5 transition-colors cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5 text-[#FF4D58]" />
                    <span>Editar Dados</span>
                  </button>
                  <button
                    onClick={() => {
                      const st = selectedStudentForView;
                      handleToggleStudentStatus(st);
                    }}
                    className={`px-4 py-2 rounded-xl text-white text-xs font-bold flex items-center space-x-1.5 transition-colors cursor-pointer ${
                      selectedStudentForView.status === "active"
                        ? "bg-amber-600 hover:bg-amber-500"
                        : "bg-emerald-600 hover:bg-emerald-500"
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>{selectedStudentForView.status === "active" ? "Inativar Aluno" : "Reativar Aluno"}</span>
                  </button>
                  <button
                    onClick={() => {
                      const st = selectedStudentForView;
                      setSelectedStudentForView(null);
                      handleOpenResetPassword(st);
                    }}
                    className="px-4 py-2 rounded-xl bg-zinc-700 hover:bg-zinc-600 text-white text-xs font-bold flex items-center space-x-1.5 transition-colors cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Resetar Senha</span>
                  </button>
                </div>

                <button
                  onClick={() => setSelectedStudentForView(null)}
                  className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold transition-colors cursor-pointer"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL: EDITAR ALUNO */}
        {isEditStudentModalOpen && selectedStudentForEdit && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-4 border-b border-[#3C4049] mb-6">
                <div>
                  <h3 className="text-xl font-black text-white">Editar Dados do Aluno</h3>
                  <p className="text-xs text-zinc-400">Atualize as informações cadastrais e de contato do atleta.</p>
                </div>
                <button
                  onClick={() => {
                    setIsEditStudentModalOpen(false);
                    setSelectedStudentForEdit(null);
                  }}
                  className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {editStudentError && (
                <div className="mb-4 p-4 rounded-2xl bg-red-950/40 border border-red-500/50 text-red-300 text-xs flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                  <span>{editStudentError}</span>
                </div>
              )}

              <form onSubmit={handleSaveStudentEdit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Nome Completo *</label>
                  <input
                    type="text"
                    required
                    value={editStudentForm.fullName}
                    onChange={(e) => setEditStudentForm({ ...editStudentForm, fullName: e.target.value })}
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-[#D9232E]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">CPF (11 dígitos)</label>
                    <input
                      type="text"
                      maxLength={14}
                      value={editStudentForm.cpf}
                      onChange={(e) => setEditStudentForm({ ...editStudentForm, cpf: maskCpf(e.target.value) })}
                      placeholder="000.000.000-00"
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] font-mono focus:outline-none focus:border-[#D9232E]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">Data de Nascimento</label>
                    <input
                      type="date"
                      value={editStudentForm.birthDate}
                      onChange={(e) => setEditStudentForm({ ...editStudentForm, birthDate: e.target.value })}
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] focus:outline-none focus:border-[#D9232E]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">Telefone / WhatsApp</label>
                    <input
                      type="text"
                      maxLength={15}
                      value={editStudentForm.phone}
                      onChange={(e) => setEditStudentForm({ ...editStudentForm, phone: maskPhone(e.target.value) })}
                      placeholder="(00) 00000-0000"
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] focus:outline-none focus:border-[#D9232E]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#C4C6CC] mb-1">E-mail</label>
                    <input
                      type="email"
                      value={editStudentForm.email}
                      onChange={(e) => setEditStudentForm({ ...editStudentForm, email: maskEmail(e.target.value) })}
                      placeholder="aluno@email.com"
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] focus:outline-none focus:border-[#D9232E]"
                    />
                  </div>
                </div>

                {/* Bloco de Emergência / Responsável Obrigatório para Menor */}
                {(() => {
                  const isEditMinor = isMinorChronological(editStudentForm.birthDate);
                  return (
                    <div
                      className={`p-4 rounded-2xl border space-y-3 ${
                        isEditMinor
                          ? "bg-amber-950/25 border-amber-500/50"
                          : "bg-[#1F2126] border-[#3C4049]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-200 uppercase tracking-wider flex items-center space-x-1.5">
                          <Shield className="w-3.5 h-3.5 text-amber-400" />
                          <span>{isEditMinor ? "Responsável Legal (Menor de Idade)" : "Contato de Emergência"}</span>
                        </span>
                        <span className="text-[10px] text-amber-300 font-semibold">
                          {isEditMinor ? "Preenchimento obrigatório" : "Obrigatório para menores de 18 anos"}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                            Nome do Responsável / Contato {isEditMinor ? "*" : ""}
                          </label>
                          <input
                            type="text"
                            required={isEditMinor}
                            value={editStudentForm.emergencyContact}
                            onChange={(e) => setEditStudentForm({ ...editStudentForm, emergencyContact: e.target.value })}
                            placeholder="Ex: Maria dos Anjos (Mãe)"
                            className="w-full bg-[#25272D] border border-[#3C4049] rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-[#C4C6CC] mb-1">
                            Telefone de Contato {isEditMinor ? "*" : ""}
                          </label>
                          <input
                            type="text"
                            required={isEditMinor}
                            maxLength={15}
                            value={editStudentForm.emergencyPhone}
                            onChange={(e) => setEditStudentForm({ ...editStudentForm, emergencyPhone: maskPhone(e.target.value) })}
                            placeholder="(00) 00000-0000"
                            className="w-full bg-[#25272D] border border-[#3C4049] rounded-xl px-3 py-2 text-xs text-[#F4F4F1] focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })()}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">Tipo Sanguíneo</label>
                    <select
                      value={editStudentForm.bloodType}
                      onChange={(e) => setEditStudentForm({ ...editStudentForm, bloodType: e.target.value })}
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                    >
                      <option value="">Não informado</option>
                      <option value="A+">A+</option>
                      <option value="A-">A-</option>
                      <option value="B+">B+</option>
                      <option value="B-">B-</option>
                      <option value="AB+">AB+</option>
                      <option value="AB-">AB-</option>
                      <option value="O+">O+</option>
                      <option value="O-">O-</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">Status da Matrícula</label>
                    <select
                      value={editStudentForm.status}
                      onChange={(e) => setEditStudentForm({ ...editStudentForm, status: e.target.value })}
                      className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                    >
                      <option value="active">Ativo</option>
                      <option value="inactive">Inativo / Trancado</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Observações Médicas / Restrições</label>
                  <textarea
                    rows={2}
                    value={editStudentForm.medicalNotes}
                    onChange={(e) => setEditStudentForm({ ...editStudentForm, medicalNotes: e.target.value })}
                    placeholder="Ex: Asma, lesão no joelho esquerdo, alergia a medicamentos..."
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2 text-xs text-white focus:outline-none"
                  />
                </div>

                <div className="flex justify-end space-x-3 pt-4 border-t border-[#3C4049]">
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditStudentModalOpen(false);
                      setSelectedStudentForEdit(null);
                    }}
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingStudentEdit}
                    className="px-5 py-2.5 rounded-xl bg-[#D9232E] hover:bg-[#B51A24] active:bg-[#94141C] text-[#F4F4F1] font-black text-xs shadow-sm flex items-center space-x-2 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isSavingStudentEdit ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    )}
                    <span>Salvar Alterações</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: RESETAR SENHA DO ALUNO */}
        {isResetPasswordModalOpen && resetPasswordStudent && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl">
              <div className="flex items-center justify-between pb-4 border-b border-[#3C4049] mb-6">
                <div>
                  <h3 className="text-xl font-black text-white">Resetar Senha de Acesso</h3>
                  <p className="text-xs text-zinc-400">
                    Atleta: <strong className="text-white">{resetPasswordStudent.app_users?.full_name}</strong>
                  </p>
                </div>
                <button
                  onClick={() => {
                    setIsResetPasswordModalOpen(false);
                    setResetPasswordStudent(null);
                    setResetPasswordResult(null);
                  }}
                  className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {!resetPasswordResult ? (
                <div className="space-y-4">
                  <p className="text-xs text-zinc-300">
                    Defina uma nova senha provisória para o atleta ou utilize a senha sugerida abaixo:
                  </p>

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-zinc-300">Nova Senha Provisória</label>
                    <div className="flex space-x-2">
                      <PasswordInput
                        value={newPasswordInput}
                        onChange={(e) => setNewPasswordInput(e.target.value)}
                        className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-[#F4F4F1] font-mono focus:outline-none focus:border-[#D9232E]"
                      />
                      <button
                        type="button"
                        onClick={() => setNewPasswordInput(`Tatame@${Math.floor(1000 + Math.random() * 9000)}`)}
                        className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-xs font-semibold transition-colors"
                        title="Gerar nova sugestão"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-end space-x-3 pt-4 border-t border-[#3C4049]">
                    <button
                      type="button"
                      onClick={() => {
                        setIsResetPasswordModalOpen(false);
                        setResetPasswordStudent(null);
                      }}
                      className="px-4 py-2.5 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmResetPassword}
                      disabled={isResettingPassword || !newPasswordInput}
                      className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/30 flex items-center space-x-2 transition-all cursor-pointer disabled:opacity-50"
                    >
                      {isResettingPassword ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <KeyRound className="w-3.5 h-3.5" />
                      )}
                      <span>Confirmar Reset</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/50 text-emerald-300 text-xs font-semibold flex items-center space-x-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    <span>Senha redefinida com sucesso! Compartilhe a credencial com o atleta:</span>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#1F2126] border border-[#3C4049] flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-zinc-400 block">Nova Senha Provisória</span>
                      <span className="text-base font-black text-white font-mono">{resetPasswordResult}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(resetPasswordResult);
                        alert("Senha copiada para a área de transferência!");
                      }}
                      className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold flex items-center space-x-1.5 transition-colors cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Copiar</span>
                    </button>
                  </div>

                  {resetPasswordStudent.app_users?.phone && (
                    <a
                      href={`https://wa.me/55${resetPasswordStudent.app_users.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Olá ${resetPasswordStudent.app_users.full_name}, sua senha de acesso ao portal do aluno no TATAMER foi redefinida para: ${resetPasswordResult}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center space-x-2 transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Enviar no WhatsApp do Aluno</span>
                    </a>
                  )}

                  <div className="flex justify-end pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setIsResetPasswordModalOpen(false);
                        setResetPasswordStudent(null);
                        setResetPasswordResult(null);
                      }}
                      className="px-5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      Concluir
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* MODAL: EDITAR PRESENÇA / REGISTRO DE TREINO */}
        {isEditAttendanceAdminOpen && editingAttendanceAdmin && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl">
              <div className="flex items-center justify-between pb-4 border-b border-[#3C4049] mb-6">
                <div>
                  <h3 className="text-xl font-black text-white">Editar Registro de Presença</h3>
                  <p className="text-xs text-zinc-400">Ajuste os dados ou observações desta presença.</p>
                </div>
                <button
                  onClick={() => {
                    setIsEditAttendanceAdminOpen(false);
                    setEditingAttendanceAdmin(null);
                  }}
                  className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveEditAttendanceAdmin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Data da Aula / Presença</label>
                  <input
                    type="date"
                    required
                    value={editingAttendanceAdmin.sessionDate ? new Date(editingAttendanceAdmin.sessionDate).toISOString().split('T')[0] : ''}
                    onChange={(e) => setEditingAttendanceAdmin({ ...editingAttendanceAdmin, sessionDate: e.target.value })}
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Observações do Instrutor / Detalhes</label>
                  <textarea
                    rows={3}
                    value={editingAttendanceAdmin.notes}
                    onChange={(e) => setEditingAttendanceAdmin({ ...editingAttendanceAdmin, notes: e.target.value })}
                    placeholder="Ex: Treino técnico com sparring intenso..."
                    className="w-full bg-[#1F2126] border border-[#3C4049] rounded-xl px-4 py-2 text-xs text-white focus:outline-none"
                  />
                </div>

                <div className="flex justify-end space-x-3 pt-4 border-t border-[#3C4049]">
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditAttendanceAdminOpen(false);
                      setEditingAttendanceAdmin(null);
                    }}
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingAttendanceAdmin}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/30 flex items-center space-x-2 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isSavingAttendanceAdmin ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    )}
                    <span>Salvar Presença</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </main>
      </div>
    </div>
  );
}
