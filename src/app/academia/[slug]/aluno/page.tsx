"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { usePersistedTab } from "@/lib/usePersistedTab";
import { 
  Award, 
  Calendar, 
  CreditCard, 
  QrCode, 
  ArrowLeft, 
  CheckCircle2, 
  Clock, 
  Flame, 
  Copy,
  AlertCircle,
  BookOpen,
  Bell,
  Video,
  Plus,
  Compass,
  UserCheck,
  ShieldAlert,
  ExternalLink,
  Activity,
  Scale,
  HeartPulse,
  Baby,
  ShieldCheck,
  Check,
  KeyRound,
  Mail,
  X,
  User,
  Edit2,
  RefreshCw,
  FileText,
  Camera,
  Upload,
  Trash2,
  Eye,
  EyeOff,
  Lock,
  Home
} from "lucide-react";
import { formatCurrency, maskCpf, maskPhone, getContrastTextColor } from "@/lib/utils";
import { QRCodeDisplay } from "@/components/ui/QRCodeDisplay";
import { CBJJService } from "@/core/services/cbjjService";
import { PushNotificationToggle } from "@/components/pwa/PushNotificationToggle";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { InactivityGuard } from "@/components/auth/InactivityGuard";
import { TouchSignatureModal } from "@/components/tatame/TouchSignatureModal";
import { GamificationBadgesWidget } from "@/components/tatame/GamificationBadgesWidget";

interface StudentPortalProps {
  params: Promise<{ slug: string }>;
}

export default function StudentPortalPage({ params }: StudentPortalProps) {
  const { slug } = use(params);

  // Estados de Sessão do Aluno
  const [loggedStudent, setLoggedStudent] = useState<any>(null);
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [registerForm, setRegisterForm] = useState({
    fullName: "",
    identifier: "",
    password: "",
    confirmPassword: "",
    birthDate: "1998-05-15",
    phone: "",
    guardianName: "",
    guardianPhone: "",
    guardianCpf: "",
    guardianRelationship: "Pai / Mãe",
  });
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [pendingApprovalData, setPendingApprovalData] = useState<{ name?: string; message: string } | null>(null);

  // Esqueci meus dados de acesso / Redefinição de Senha (Aluno)
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [forgotIdentifier, setForgotIdentifier] = useState("");
  const [forgotBirthDate, setForgotBirthDate] = useState("");
  const [forgotNewPassword, setForgotNewPassword] = useState("");
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState("");
  const [forgotOtpRequired, setForgotOtpRequired] = useState(false);
  const [forgotOtp, setForgotOtp] = useState("");
  const [forgotMaskedEmail, setForgotMaskedEmail] = useState("");
  const [showForgotNewPassword, setShowForgotNewPassword] = useState(false);
  const [forgotError, setForgotError] = useState("");
  const [forgotSuccess, setForgotSuccess] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);

  const handleResetStudentPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotLoading(true);
    setForgotError("");
    setForgotSuccess(false);

    try {
      if (!forgotIdentifier.trim()) {
        throw new Error("Informe seu e-mail ou CPF cadastrado.");
      }
      if (!forgotBirthDate) {
        throw new Error("Informe sua data de nascimento cadastrada.");
      }

      if (!forgotOtpRequired) {
        const res = await fetch(`/api/tenants/${slug}/student-portal/reset-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "request_otp",
            identifier: forgotIdentifier.trim(),
            birthDate: forgotBirthDate,
          }),
        });

        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json.error || "Erro ao solicitar código de verificação.");
        }

        if (json.otpRequired) {
          setForgotOtpRequired(true);
          setForgotMaskedEmail(json.maskedEmail || "seu e-mail cadastrado");
          return;
        }
      }

      if (!forgotOtp.trim()) {
        throw new Error("Informe o código de verificação enviado ao seu e-mail.");
      }
      if (!forgotNewPassword || forgotNewPassword.length < 6) {
        throw new Error("A nova senha deve ter no mínimo 6 caracteres.");
      }
      if (forgotNewPassword !== forgotConfirmPassword) {
        throw new Error("A confirmação de senha não confere com a nova senha digitada.");
      }

      const res = await fetch(`/api/tenants/${slug}/student-portal/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "confirm_otp",
          identifier: forgotIdentifier.trim(),
          birthDate: forgotBirthDate,
          otp: forgotOtp.trim(),
          newPassword: forgotNewPassword,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Erro ao redefinir sua senha.");
      }

      setForgotSuccess(true);
      setLoginIdentifier(forgotIdentifier.trim());
      setLoginPassword(forgotNewPassword);
    } catch (err: any) {
      setForgotError(err.message);
    } finally {
      setForgotLoading(false);
    }
  };

  // Primeiro Acesso Obrigatório: Redefinição de Senha Padrão
  const [isFirstAccessModalOpen, setIsFirstAccessModalOpen] = useState(false);
  const [firstAccessStudent, setFirstAccessStudent] = useState<any>(null);
  const [firstAccessNewPassword, setFirstAccessNewPassword] = useState("");
  const [firstAccessConfirmPassword, setFirstAccessConfirmPassword] = useState("");
  const [showFirstAccessPassword, setShowFirstAccessPassword] = useState(false);
  const [firstAccessError, setFirstAccessError] = useState("");
  const [firstAccessLoading, setFirstAccessLoading] = useState(false);

  const handleCompleteFirstAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstAccessStudent) return;
    setFirstAccessLoading(true);
    setFirstAccessError("");

    try {
      if (!firstAccessNewPassword || firstAccessNewPassword.length < 6) {
        throw new Error("A nova senha deve ter no mínimo 6 caracteres.");
      }
      if (firstAccessNewPassword !== firstAccessConfirmPassword) {
        throw new Error("As senhas digitadas não coincidem.");
      }

      const res = await fetch(`/api/tenants/${slug}/student-portal/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: firstAccessStudent.userId,
          identifier: firstAccessStudent.email || firstAccessStudent.cpf,
          newPassword: firstAccessNewPassword,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Erro ao atualizar senha no primeiro acesso.");
      }

      // Senha redefinida com sucesso! Libera a sessão do atleta no tatame
      setIsFirstAccessModalOpen(false);
      setLoggedStudent(firstAccessStudent);
      localStorage.setItem(`fc_student_${slug}`, JSON.stringify(firstAccessStudent));
      loadStudentData(firstAccessStudent.id);
      setActionFeedback("Senha pessoal cadastrada com sucesso! Bem-vindo ao seu tatame digital.");
    } catch (err: any) {
      setFirstAccessError(err.message);
    } finally {
      setFirstAccessLoading(false);
    }
  };

  // Estados dos Dados do Portal
  const [isLoading, setIsLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [techniques, setTechniques] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [activeTab, setActiveTab] = usePersistedTab<
    "dashboard" | "checkin" | "journey" | "anamnese" | "profile" | "attendance" | "financial" | "techniques" | "announcements"
  >("dashboard", ["dashboard", "checkin", "journey", "anamnese", "profile", "attendance", "financial", "techniques", "announcements"]);

  // Edição Completa dos Dados do Aluno (Perfil)
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    birthDate: "1998-05-15",
    gender: "male",
    cpf: "",
    emergencyContact: "",
    emergencyPhone: "",
    medicalNotes: "",
    photoUrl: "",
    newPassword: "",
  });
  const [showEditProfilePassword, setShowEditProfilePassword] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState("");

  // Estados de Anamnese & Peso CBJJ do Atleta
  const [studentWeight, setStudentWeight] = useState<number>(78.5);
  const [isEditingWeight, setIsEditingWeight] = useState(false);
  const [weightInputValue, setWeightInputValue] = useState("78.5");
  const [studentHeight, setStudentHeight] = useState<number>(178);
  const [bloodType, setBloodType] = useState<string>("O+");
  const [medicalConditions, setMedicalConditions] = useState<string>("Sem restrições motoras graves. Apto para treinos diários e sparring de alta intensidade.");
  const [isSavingAnamnese, setIsSavingAnamnese] = useState(false);

  // Modais
  const [isPixModalOpen, setIsPixModalOpen] = useState(false);
  const [currentPixData, setCurrentPixData] = useState<any>(null);
  const [isJourneyModalOpen, setIsJourneyModalOpen] = useState(false);
  const [isExternalModalOpen, setIsExternalModalOpen] = useState(false);
  const [checkinReceipt, setCheckinReceipt] = useState<any>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [isTouchSignatureModalOpen, setIsTouchSignatureModalOpen] = useState(false);

  // Estados para Edição / Exclusão de Treino
  const [editingAttendance, setEditingAttendance] = useState<any>(null);
  const [isEditAttendanceOpen, setIsEditAttendanceOpen] = useState(false);
  const [isUpdatingAttendance, setIsUpdatingAttendance] = useState(false);
  const [isDeletingAttendanceId, setIsDeletingAttendanceId] = useState<string | null>(null);

  // Formulário Nova Graduação (Jornada CBJJ / IBJJF)
  const [journeyForm, setJourneyForm] = useState({
    rankId: "",
    stripes: 0,
    graduationDate: new Date().toISOString().split("T")[0],
    certificateUrl: "",
    instructorName: "",
  });
  const [isSavingJourney, setIsSavingJourney] = useState(false);

  // Formulário Aula Avulsa / Treino Externo
  const [externalForm, setExternalForm] = useState({
    externalAcademyName: "",
    externalInstructor: "",
    externalLocation: "",
    sessionDate: new Date().toISOString().split("T")[0],
    notes: "",
  });
  const [isSavingExternal, setIsSavingExternal] = useState(false);

  // Check-in & Feedback PIX
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const [copiedPixKind, setCopiedPixKind] = useState<"key" | "payload" | null>(null);
  const [selectedInvoiceDetail, setSelectedInvoiceDetail] = useState<any | null>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const loadStudentData = async (studentId?: string) => {
    setIsLoading(true);
    try {
      const targetId = studentId || loggedStudent?.id;
      const url = targetId
        ? `/api/tenants/${slug}/student-portal?studentId=${targetId}`
        : `/api/tenants/${slug}/student-portal`;

      const [studentRes, techRes, annRes] = await Promise.all([
        fetch(url),
        fetch(`/api/tenants/${slug}/techniques`),
        fetch(`/api/tenants/${slug}/announcements`),
      ]);

      const [studentJson, techJson, annJson] = await Promise.all([
        studentRes.json(),
        techRes.json(),
        annRes.json(),
      ]);

      if (studentJson.success) {
        setData(studentJson);
        if (!loggedStudent && studentJson.student) {
          setLoggedStudent(studentJson.student);
        }
        if (studentJson.availableRanks?.length > 0 && !journeyForm.rankId) {
          setJourneyForm((prev) => ({ ...prev, rankId: studentJson.availableRanks[0].id }));
        }
      }
      if (techJson.success) setTechniques(techJson.techniques || []);
      if (annJson.success) setAnnouncements(annJson.announcements || []);
    } catch (err) {
      console.error("Erro ao carregar dados do aluno:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      // Valida sessão real no servidor antes de carregar dados protegidos
      try {
        const authRes = await fetch(`/api/tenants/${slug}/student-portal/auth`);
        if (authRes.ok) {
          const authJson = await authRes.json();
          if (active && authJson.authenticated && authJson.student) {
            const saved = localStorage.getItem(`fc_student_${slug}`);
            const parsedSaved = saved ? JSON.parse(saved) : {};
            const merged = { ...parsedSaved, ...authJson.student };
            setLoggedStudent(merged);
            localStorage.setItem(`fc_student_${slug}`, JSON.stringify(merged));
            loadStudentData(merged.id);
            return;
          }
        } else {
          // Sessão invalidada no servidor (ex: logout ou expiração)
          localStorage.removeItem(`fc_student_${slug}`);
          if (active) setLoggedStudent(null);
        }
      } catch {
        // fallback gracioso se offline
      }

      const savedAnamnese = localStorage.getItem(`fc_anamnese_${slug}`);
      if (savedAnamnese) {
        try {
          const parsedAn = JSON.parse(savedAnamnese);
          if (parsedAn.weight) {
            setStudentWeight(parsedAn.weight);
            setWeightInputValue(String(parsedAn.weight));
          }
          if (parsedAn.height) setStudentHeight(parsedAn.height);
          if (parsedAn.bloodType) setBloodType(parsedAn.bloodType);
          if (parsedAn.conditions) setMedicalConditions(parsedAn.conditions);
        } catch {}
      }
      if (active) setIsLoading(false);
    }
    restoreSession();
    return () => { active = false; };
  }, [slug]);

  const handleSaveAnamnese = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingAnamnese(true);
    const parsedWeight = parseFloat(weightInputValue) || studentWeight;
    setStudentWeight(parsedWeight);
    localStorage.setItem(
      `fc_anamnese_${slug}`,
      JSON.stringify({
        weight: parsedWeight,
        height: studentHeight,
        bloodType,
        conditions: medicalConditions,
      })
    );
    setIsEditingWeight(false);
    setIsSavingAnamnese(false);
    setActionFeedback("Anamnese e peso oficial atualizados com sucesso!");
    setTimeout(() => setActionFeedback(null), 4000);
  };

  const handleOpenEditProfile = () => {
    const u = data?.student?.app_users || {};
    const s = data?.student || {};
    setProfileForm({
      fullName: u.full_name || loggedStudent?.fullName || "",
      email: u.email || loggedStudent?.email || "",
      phone: u.phone || loggedStudent?.phone || "",
      birthDate: s.birth_date || loggedStudent?.birthDate || "1998-05-15",
      gender: s.gender || "male",
      cpf: u.cpf || loggedStudent?.cpf || "",
      emergencyContact: s.emergency_contact || "",
      emergencyPhone: s.emergency_phone || "",
      medicalNotes: s.medical_notes || "",
      photoUrl: s.photo_url || u.avatar_url || loggedStudent?.photoUrl || "",
      newPassword: "",
    });
    setShowEditProfilePassword(false);
    setProfileError("");
    setIsEditProfileOpen(true);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/png", "image/jpeg", "image/webp", "image/svg+xml"].includes(file.type)) {
      setProfileError("Selecione uma imagem válida (PNG, JPG, WebP ou SVG).");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setProfileError("A foto de perfil deve ter no máximo 2MB.");
      return;
    }

    const targetId = loggedStudent?.id || data?.student?.id;
    if (!targetId) return;

    setIsUploadingAvatar(true);
    setProfileError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("ownerType", "student_photo");
      fd.append("ownerId", targetId);

      const res = await fetch(`/api/tenants/${slug}/upload`, { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Erro ao enviar foto.");
      }

      setProfileForm((prev) => ({ ...prev, photoUrl: json.url }));
      setLoggedStudent((prev: any) => {
        if (!prev) return prev;
        const next = { ...prev, photoUrl: json.url };
        localStorage.setItem(`fc_student_${slug}`, JSON.stringify(next));
        return next;
      });
      setData((prev: any) => prev ? ({
        ...prev,
        student: prev.student ? { ...prev.student, photo_url: json.url } : prev.student,
      }) : prev);
    } catch (err: any) {
      setProfileError(err.message);
    } finally {
      setIsUploadingAvatar(false);
      e.target.value = "";
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    setProfileError("");

    // Menor de idade é obrigado a ter contato de emergência
    const calculatedAge = profileForm.birthDate ? CBJJService.calculateCBJJAge(profileForm.birthDate) : 20;
    if (calculatedAge < 18) {
      if (!profileForm.emergencyContact?.trim() || !profileForm.emergencyPhone?.trim()) {
        setProfileError("Para atletas menores de 18 anos, é obrigatório preencher o Nome e o Telefone do Contato de Emergência.");
        setIsSavingProfile(false);
        return;
      }
    }

    const targetId = loggedStudent?.id || data?.student?.id;
    try {
      const res = await fetch(`/api/tenants/${slug}/student-portal`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: targetId,
          fullName: profileForm.fullName,
          email: profileForm.email,
          phone: profileForm.phone,
          birthDate: profileForm.birthDate,
          gender: profileForm.gender,
          cpf: profileForm.cpf,
          emergencyContact: profileForm.emergencyContact,
          emergencyPhone: profileForm.emergencyPhone,
          medicalNotes: profileForm.medicalNotes,
          photoUrl: profileForm.photoUrl,
          newPassword: profileForm.newPassword?.trim() ? profileForm.newPassword.trim() : undefined,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Erro ao salvar seus dados cadastrais.");
      }

      if (json.student) {
        setData((prev: any) => ({
          ...prev,
          student: json.student,
        }));

        const updatedLogged = {
          ...loggedStudent,
          fullName: json.student.app_users?.full_name || profileForm.fullName,
          email: json.student.app_users?.email || profileForm.email,
          phone: json.student.app_users?.phone || profileForm.phone,
          cpf: json.student.app_users?.cpf || profileForm.cpf,
          birthDate: json.student.birth_date || profileForm.birthDate,
          photoUrl: json.student.photo_url || profileForm.photoUrl,
        };
        setLoggedStudent(updatedLogged);
        localStorage.setItem(`fc_student_${slug}`, JSON.stringify(updatedLogged));
      }

      setIsEditProfileOpen(false);
      setActionFeedback("✓ Seus dados e foto de perfil foram atualizados com sucesso!");
      setTimeout(() => setActionFeedback(null), 4000);
    } catch (err: any) {
      setProfileError(err.message);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleStudentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setLoginError("");

    try {
      // Validação de Senha e de Menor de Idade
      if (isRegistering) {
        if (!registerForm.password || registerForm.password.length < 6) {
          throw new Error("A senha de acesso deve ter no mínimo 6 caracteres.");
        }
        if (registerForm.password !== registerForm.confirmPassword) {
          throw new Error("A confirmação de senha não confere com a senha informada.");
        }

        const regAge = registerForm.birthDate ? CBJJService.calculateCBJJAge(registerForm.birthDate) : 20;
        if (regAge < 18) {
          if (!registerForm.guardianName?.trim() || !registerForm.guardianPhone?.trim() || !registerForm.guardianCpf?.trim()) {
            throw new Error("Atletas menores de 18 anos (Kids/Juvenil) exigem o preenchimento obrigatório dos dados do responsável legal.");
          }
        }
      } else {
        if (!loginPassword || !loginPassword.trim()) {
          throw new Error("Informe sua senha para entrar no portal.");
        }
      }

      const res = await fetch(`/api/tenants/${slug}/student-portal/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: isRegistering ? registerForm.identifier : loginIdentifier,
          password: isRegistering ? registerForm.password : loginPassword,
          isRegister: isRegistering,
          fullName: registerForm.fullName,
          birthDate: registerForm.birthDate,
          phone: registerForm.phone,
          guardianName: registerForm.guardianName,
          guardianPhone: registerForm.guardianPhone,
          guardianCpf: registerForm.guardianCpf,
          guardianRelationship: registerForm.guardianRelationship,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        if (json.pendingApproval) {
          setPendingApprovalData({
            name: registerForm.fullName || loginIdentifier,
            message: json.error || json.message,
          });
          return;
        }
        throw new Error(json.error || "Erro ao entrar no portal.");
      }

      if (json.pendingApproval) {
        setPendingApprovalData({
          name: json.student?.fullName || registerForm.fullName,
          message: json.message,
        });
        setIsRegistering(false);
        setRegisterForm({
          fullName: "",
          identifier: "",
          password: "",
          confirmPassword: "",
          birthDate: "1998-05-15",
          phone: "",
          guardianName: "",
          guardianPhone: "",
          guardianCpf: "",
          guardianRelationship: "Pai / Mãe",
        });
        return;
      }

      // Se for Primeiro Acesso Obrigatório (redefinição de senha provisória padrão)
      if (json.mustChangePassword) {
        setFirstAccessStudent(json.student);
        setFirstAccessNewPassword("");
        setFirstAccessConfirmPassword("");
        setFirstAccessError("");
        setIsFirstAccessModalOpen(true);
        setIsRegistering(false);
        return;
      }

      setLoggedStudent(json.student);
      localStorage.setItem(`fc_student_${slug}`, JSON.stringify(json.student));
      loadStudentData(json.student.id);
      setIsRegistering(false);
    } catch (err: any) {
      setLoginError(err.message);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleStudentLogout = async () => {
    try {
      await fetch(`/api/tenants/${slug}/student-portal/auth`, { method: "DELETE" });
    } catch {
      // ignore
    }
    localStorage.removeItem(`fc_student_${slug}`);
    setLoggedStudent(null);
    setData(null);
  };

  // Salvar Graduação na Jornada (CBJJ / IBJJF)
  const handleSaveJourney = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loggedStudent?.id) return;
    setIsSavingJourney(true);

    try {
      const res = await fetch(`/api/tenants/${slug}/student-portal/journey`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: loggedStudent.id,
          rankId: journeyForm.rankId,
          stripes: Number(journeyForm.stripes),
          graduationDate: journeyForm.graduationDate,
          instructorName: journeyForm.instructorName,
          certificateUrl: journeyForm.certificateUrl,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao salvar graduação.");

      setActionFeedback("Graduação registrada com sucesso na sua jornada!");
      setIsJourneyModalOpen(false);
      loadStudentData(loggedStudent.id);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsSavingJourney(false);
    }
  };

  const handleDeleteGraduation = async (graduationId: string) => {
    if (!loggedStudent?.id) return;
    if (!confirm("Deseja remover este registro de graduação da sua jornada?")) return;
    try {
      const res = await fetch(
        `/api/tenants/${slug}/student-portal/journey?id=${graduationId}&studentId=${loggedStudent.id}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao remover graduação.");
      setActionFeedback("Registro de graduação removido.");
      loadStudentData(loggedStudent.id);
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Registrar Aula Avulsa em Outra Academia (Open Mat / Intercâmbio)
  const handleSaveExternalTraining = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loggedStudent?.id) return;
    setIsSavingExternal(true);

    try {
      const res = await fetch(`/api/tenants/${slug}/student-portal/external-training`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: loggedStudent.id,
          externalAcademyName: externalForm.externalAcademyName,
          externalInstructor: externalForm.externalInstructor,
          externalLocation: externalForm.externalLocation,
          sessionDate: externalForm.sessionDate,
          notes: externalForm.notes,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao registrar treino externo.");

      setActionFeedback("Treino externo registrado com sucesso! Parabéns pela dedicação ao tatame!");
      setIsExternalModalOpen(false);
      setExternalForm({
        externalAcademyName: "",
        externalInstructor: "",
        externalLocation: "",
        sessionDate: new Date().toISOString().split("T")[0],
        notes: "",
      });
      loadStudentData(loggedStudent.id);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsSavingExternal(false);
    }
  };

  // Realizar Check-in na Turma pelo Próprio Aluno (Janela 24h antes até 3h depois)
  const handlePerformCheckin = async (classId: string) => {
    const studentIdToUse = loggedStudent?.id || data?.student?.id;
    if (!studentIdToUse) {
      alert("Identificação do atleta não encontrada. Faça login novamente.");
      return;
    }

    setIsCheckingIn(true);
    setActionFeedback(null);

    try {
      const res = await fetch(`/api/tenants/${slug}/student-portal/checkin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: studentIdToUse,
          classId,
          sessionDate: new Date().toISOString().split("T")[0],
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao registrar check-in.");

      setActionFeedback("✓ Check-in confirmado com sucesso! Sua presença foi registrada no tatame.");
      if (json.attendance) {
        setCheckinReceipt(json.attendance);
      }
      loadStudentData(studentIdToUse);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsCheckingIn(false);
    }
  };

  // Funções de Gestão (Edição e Exclusão) de Registro de Treino / Aula Avulsa
  const handleOpenEditAttendance = (att: any) => {
    setEditingAttendance({
      id: att.id,
      sessionDate: att.session_date,
      isExternal: !!att.is_external,
      externalAcademyName: att.external_academy_name || "",
      externalInstructor: att.external_instructor || "",
      externalLocation: att.external_location || "",
      notes: att.teacher_notes || "",
    });
    setIsEditAttendanceOpen(true);
  };

  const handleSaveEditAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAttendance?.id) return;
    setIsUpdatingAttendance(true);

    try {
      const res = await fetch(`/api/tenants/${slug}/attendances/${editingAttendance.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionDate: editingAttendance.sessionDate,
          notes: editingAttendance.notes,
          externalAcademyName: editingAttendance.externalAcademyName,
          externalInstructor: editingAttendance.externalInstructor,
          externalLocation: editingAttendance.externalLocation,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao atualizar registro de treino.");

      setActionFeedback("Registro de treino atualizado com sucesso!");
      setIsEditAttendanceOpen(false);
      setEditingAttendance(null);
      loadStudentData(loggedStudent?.id);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsUpdatingAttendance(false);
    }
  };

  const handleDeleteAttendance = async (attId: string) => {
    if (!confirm("Tem certeza que deseja excluir este registro de treino do tatame? Esta ação não poderá ser desfeita.")) {
      return;
    }

    setIsDeletingAttendanceId(attId);
    try {
      const res = await fetch(`/api/tenants/${slug}/attendances/${attId}`, {
        method: "DELETE",
      });

      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao excluir treino.");

      setActionFeedback("Registro de treino excluído com sucesso.");
      loadStudentData(loggedStudent?.id);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsDeletingAttendanceId(null);
    }
  };

  // Cálculo da Janela de Check-in (24h antes até 3h após o término da aula)
  const getCheckinWindowStatus = (schedules: any[]) => {
    if (!schedules || schedules.length === 0) {
      return {
        status: "available",
        label: "Check-in Liberado",
        canCheckin: true,
        badgeClass: "bg-emerald-950 text-emerald-300 border-emerald-800",
      };
    }

    const now = new Date();
    const currentDay = now.getDay();
    const schedule = schedules.find((s: any) => s.day_of_week === currentDay) || schedules[0];
    const [startHour, startMin] = (schedule.start_time || "19:00:00").split(":").map(Number);
    const [endHour, endMin] = (schedule.end_time || "20:30:00").split(":").map(Number);

    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), startHour, startMin, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), endHour, endMin, 0);

    const minTime = new Date(start.getTime() - 24 * 60 * 60 * 1000); // 24h antes
    const maxTime = new Date(end.getTime() + 3 * 60 * 60 * 1000);   // 3h após

    if (now < minTime) {
      const diffHours = Math.ceil((minTime.getTime() - now.getTime()) / (1000 * 60 * 60));
      return {
        status: "upcoming",
        label: `Abre em ${diffHours}h (24h antes da aula)`,
        canCheckin: false,
        badgeClass: "bg-amber-950 text-amber-300 border-amber-800",
      };
    }

    if (now > maxTime) {
      return {
        status: "expired",
        label: "Prazo Encerrado (+3h após término)",
        canCheckin: false,
        badgeClass: "bg-slate-800 text-zinc-400 border-[#2E2E3C]",
      };
    }

    return {
      status: "available",
      label: "Check-in Liberado Agora",
      canCheckin: true,
      badgeClass: "bg-emerald-950 text-emerald-300 border-emerald-700",
    };
  };

  const handleOpenPixModal = async (invoiceId: string) => {
    try {
      const res = await fetch(`/api/tenants/${slug}/invoices/${invoiceId}/pix`);
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Erro ao gerar PIX.");

      setCurrentPixData(json.pix);
      setIsPixModalOpen(true);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const copyToClipboard = (text: string, kind: "key" | "payload" = "payload") => {
    navigator.clipboard.writeText(text);
    setCopiedPixKind(kind);
    setTimeout(() => setCopiedPixKind(null), 3000);
  };

  const primaryColor = data?.tenant?.visual_identity?.primaryColor || "#FF334B";
  const secondaryColor = data?.tenant?.visual_identity?.secondaryColor || "#FFFFFF";
  const textColorOnPrimary = getContrastTextColor(primaryColor);
  const textColorOnSecondary = getContrastTextColor(secondaryColor);
  const logoUrl = data?.tenant?.visual_identity?.logoUrl || "";
  const currentGraduation = data?.graduations?.[0];
  const daysOfWeek = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

  // Validação: Exibe regras e normas CBJJ / IBJJF somente quando a modalidade for Jiu-Jitsu
  const isJiuJitsuModality = (
    currentGraduation?.modalities?.name ||
    data?.tenant?.modalities?.[0]?.name ||
    ""
  ).toLowerCase().includes("jiu") ||
  (
    currentGraduation?.modalities?.name ||
    data?.tenant?.modalities?.[0]?.name ||
    ""
  ).toLowerCase().includes("bjj") ||
  (
    currentGraduation?.modalities?.name ||
    data?.tenant?.modalities?.[0]?.name ||
    ""
  ).toLowerCase().includes("arte suave");

  const studentBirthDate = data?.student?.birth_date || loggedStudent?.birthDate || "1998-05-15";
  const studentAge = CBJJService.calculateCBJJAge(studentBirthDate);
  const cbjjCategory = CBJJService.getCBJJWeightCategory({
    weightKg: studentWeight,
    birthDate: studentBirthDate,
    gender: data?.student?.gender || "Masculino",
  });
  const isMinorAthlete = data?.student?.is_minor || studentAge < 18;
  const studentPhotoUrl = data?.student?.photo_url || data?.student?.app_users?.avatar_url || loggedStudent?.photoUrl || "";

  const beltHistory = (() => {
    const list = data?.graduations || [];
    if (list.length === 0) return [];

    return list.map((g: any, idx: number) => {
      const startDate = new Date(g.graduation_date);
      const endDate = idx === 0 ? new Date() : new Date(list[idx - 1].graduation_date);

      const diffTime = Math.max(0, endDate.getTime() - startDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      const totalMonths = Math.max(1, Math.round(diffDays / 30.44));

      const years = Math.floor(totalMonths / 12);
      const remainingMonths = totalMonths % 12;
      let durationLabel = "";
      if (years > 0 && remainingMonths > 0) {
        durationLabel = `${years} ano${years > 1 ? "s" : ""} e ${remainingMonths} m${remainingMonths > 1 ? "eses" : "ês"}`;
      } else if (years > 0) {
        durationLabel = `${years} ano${years > 1 ? "s" : ""}`;
      } else {
        durationLabel = `${totalMonths} m${totalMonths > 1 ? "eses" : "ês"}`;
      }

      const beltLower = (g.ranks_config?.rank_name || "").toLowerCase();
      let requiredMonths = 0;
      if (beltLower.includes("azul")) requiredMonths = 24;
      else if (beltLower.includes("roxa")) requiredMonths = 18;
      else if (beltLower.includes("marrom")) requiredMonths = 12;
      else if (beltLower.includes("branca")) requiredMonths = 12;
      else if (beltLower.includes("preta")) requiredMonths = 36;

      const metCarencia = requiredMonths > 0 ? totalMonths >= requiredMonths : true;

      return {
        ...g,
        durationLabel,
        totalMonths,
        requiredMonths,
        metCarencia,
        isCurrent: idx === 0,
      };
    });
  })();

  // Tela de Login do Aluno caso não esteja logado
  if (!loggedStudent) {
    return (
      <div className="min-h-screen bg-[#1F2126] text-zinc-100 flex flex-col justify-center items-center p-4">
        <div className="w-full max-w-md bg-[#25272D] border border-[#3C4049] rounded-3xl p-8 shadow-2xl relative overflow-hidden">
          <div
            className="absolute top-0 right-0 w-48 h-48 opacity-10 rounded-full blur-3xl pointer-events-none"
            style={{ backgroundColor: primaryColor }}
          />

          <div className="text-center mb-6">
            {logoUrl ? (
              <div className="w-20 h-20 rounded-full mx-auto p-0.5 border-2 border-red-500 shadow-xl bg-black flex items-center justify-center mb-3">
                <img
                  src={logoUrl}
                  alt="Logo"
                  className="w-full h-full rounded-full object-contain"
                />
              </div>
            ) : (
              <div
                style={{ backgroundColor: primaryColor }}
                className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center font-black text-white text-xl shadow-lg mb-3"
              >
                <Flame className="w-7 h-7 text-white" />
              </div>
            )}
            <span
              style={{ borderColor: `${primaryColor}80`, backgroundColor: `${primaryColor}30` }}
              className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border text-white"
            >
              Portal do Atleta &bull; PWA Oficial
            </span>
            <h2 className="text-2xl font-black text-white mt-2">
              {isRegistering
                ? `Criar Cadastro ${data?.tenant?.trade_name ? `em ${data.tenant.trade_name}` : ""}`.trim()
                : "Identificação do Aluno"}
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              {data?.tenant?.trade_name || slug.toUpperCase()} &bull; Acesse sua jornada de Jiu-Jitsu
            </p>
          </div>

          {loginError && (
            <div className="p-3 mb-4 rounded-xl bg-red-950/50 border border-red-500/50 text-red-200 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleStudentLogin} className="space-y-4">
            {isRegistering && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Nome Completo *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Carlos Eduardo Gracie"
                    className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#D9232E]"
                    value={registerForm.fullName}
                    onChange={(e) => setRegisterForm({ ...registerForm, fullName: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">Nascimento *</label>
                    <input
                      type="date"
                      required
                      className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#D9232E]"
                      value={registerForm.birthDate}
                      onChange={(e) => setRegisterForm({ ...registerForm, birthDate: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">WhatsApp</label>
                    <input
                      type="tel"
                      maxLength={15}
                      placeholder="(11) 99999-9999"
                      className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-4 py-3 text-sm text-[#F4F4F1] placeholder:text-[#979BA6] focus:outline-none focus:border-[#D9232E]"
                      value={registerForm.phone}
                      onChange={(e) => setRegisterForm({ ...registerForm, phone: maskPhone(e.target.value) })}
                    />
                  </div>
                </div>

                {/* Bloco Obrigatório de Responsável Legal para Menores de 18 Anos */}
                {(() => {
                  if (!registerForm.birthDate) return null;
                  const birth = new Date(`${registerForm.birthDate}T12:00:00`);
                  if (Number.isNaN(birth.getTime())) return null;
                  const now = new Date();
                  let exactAge = now.getFullYear() - birth.getFullYear();
                  if (
                    now.getMonth() < birth.getMonth() ||
                    (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate())
                  ) {
                    exactAge -= 1;
                  }
                  if (exactAge >= 18) return null;
                  return (
                  <div className="p-4 rounded-2xl bg-amber-950/40 border border-amber-600/50 space-y-3">
                    <div className="flex items-center space-x-2 text-amber-400">
                      <Baby className="w-4 h-4 shrink-0" />
                      <span className="text-xs font-bold text-amber-300">
                        Atleta Menor de Idade ({exactAge} anos) &bull; Responsável Obrigatório
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-200">
                      Para atletas menores de 18 anos, informe obrigatoriamente o nome e o telefone de contato do responsável legal.
                    </p>

                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-200 mb-1">
                        Nome Completo do Responsável *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ex: Maria Aparecida Gracie"
                        className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                        value={registerForm.guardianName}
                        onChange={(e) => setRegisterForm({ ...registerForm, guardianName: e.target.value })}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-200 mb-1">
                          Telefone de Contato do Responsável *
                        </label>
                        <input
                          type="tel"
                          maxLength={15}
                          required
                          placeholder="(11) 98765-4321"
                          className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-3.5 py-2 text-xs text-[#F4F4F1] focus:outline-none focus:border-amber-500"
                          value={registerForm.guardianPhone}
                          onChange={(e) => setRegisterForm({ ...registerForm, guardianPhone: maskPhone(e.target.value) })}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                          CPF do Responsável (opcional)
                        </label>
                        <input
                          type="text"
                          maxLength={14}
                          placeholder="000.000.000-00"
                          className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-3.5 py-2 text-xs text-[#F4F4F1] font-mono focus:outline-none focus:border-amber-500"
                          value={registerForm.guardianCpf}
                          onChange={(e) => setRegisterForm({ ...registerForm, guardianCpf: maskCpf(e.target.value) })}
                        />
                      </div>
                    </div>
                  </div>
                  );
                })()}
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                {isRegistering ? "CPF do Aluno (Login Oficial e Único) *" : "CPF do Aluno (Login Oficial) *"}
              </label>
              <input
                type="text"
                required
                maxLength={14}
                placeholder="000.000.000-00"
                className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-4 py-3 text-sm font-mono text-white focus:outline-none focus:border-[#D9232E] placeholder-zinc-500"
                value={isRegistering ? registerForm.identifier : loginIdentifier}
                onChange={(e) => {
                  const formatted = maskCpf(e.target.value);
                  if (isRegistering) {
                    setRegisterForm({ ...registerForm, identifier: formatted });
                  } else {
                    setLoginIdentifier(formatted);
                  }
                }}
              />
              <span className="text-[10px] text-zinc-400 mt-1 block">
                O acesso à sua jornada no tatame é realizado exclusivamente através do seu CPF.
              </span>
            </div>

            {/* Senha no Cadastro de Novo Aluno */}
            {isRegistering ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">
                      Criar Senha de Acesso *
                    </label>
                    <div className="relative">
                      <input
                        type={showRegisterPassword ? "text" : "password"}
                        required
                        minLength={6}
                        placeholder="Mínimo 6 caracteres"
                        className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl pl-4 pr-10 py-3 text-sm text-white focus:outline-none focus:border-[#D9232E] placeholder-zinc-500"
                        value={registerForm.password}
                        onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                        title={showRegisterPassword ? "Ocultar senha" : "Exibir senha"}
                      >
                        {showRegisterPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">
                      Confirmar Senha *
                    </label>
                    <input
                      type={showRegisterPassword ? "text" : "password"}
                      required
                      minLength={6}
                      placeholder="Repita a senha"
                      className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#D9232E] placeholder-zinc-500"
                      value={registerForm.confirmPassword}
                      onChange={(e) => setRegisterForm({ ...registerForm, confirmPassword: e.target.value })}
                    />
                  </div>
                </div>
                {registerForm.password && registerForm.confirmPassword && registerForm.password !== registerForm.confirmPassword && (
                  <p className="text-[11px] text-rose-400 font-medium">As senhas informadas não coincidem.</p>
                )}
              </>
            ) : (
              /* Senha no Login Normal */
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-zinc-300">
                    Senha de Acesso *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotIdentifier(loginIdentifier || "");
                      setForgotBirthDate("");
                      setForgotNewPassword("");
                      setForgotConfirmPassword("");
                      setForgotOtpRequired(false);
                      setForgotOtp("");
                      setForgotMaskedEmail("");
                      setForgotError("");
                      setForgotSuccess(false);
                      setIsForgotModalOpen(true);
                    }}
                    className="text-xs text-white hover:text-zinc-200 underline underline-offset-2 font-semibold transition-colors cursor-pointer"
                  >
                    Esqueceu sua senha?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showLoginPassword ? "text" : "password"}
                    required
                    placeholder="Digite sua senha cadastrada"
                    className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl pl-4 pr-10 py-3 text-sm text-white focus:outline-none focus:border-[#D9232E] placeholder-zinc-500"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                    title={showLoginPassword ? "Ocultar senha" : "Exibir senha"}
                  >
                    {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoggingIn}
              style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
              className="w-full py-3.5 rounded-xl font-bold text-sm shadow-xl hover:scale-[1.02] transition-all flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer"
            >
              <UserCheck className="w-4 h-4" />
              <span>
                {isLoggingIn
                  ? "Acessando..."
                  : isRegistering
                  ? "Finalizar Cadastro & Entrar"
                  : "Acessar Meu Tatame"}
              </span>
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-[#3C4049] flex items-center justify-between text-xs text-zinc-400">
            <button
              type="button"
              onClick={() => {
                setIsRegistering(!isRegistering);
                setLoginError("");
              }}
              className="hover:text-white underline cursor-pointer"
            >
              {isRegistering ? "Já sou aluno? Fazer login" : "Primeiro acesso? Cadastre-se aqui"}
            </button>

            <Link href={`/academia/${slug}`} className="hover:text-white">
              Voltar &rarr;
            </Link>
          </div>

          {/* Modal Completo de Redefinição de Senha do Aluno */}
          {isForgotModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in">
              <div className="bg-[#25272D] border border-[#3C4049] w-full max-w-md rounded-2xl p-6 shadow-2xl relative">
                <button
                  onClick={() => setIsForgotModalOpen(false)}
                  className="absolute top-4 right-4 text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>

                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-[#1F2126] border border-[#3C4049] flex items-center justify-center text-[#FF4D58]">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">Redefinir Senha do Aluno</h3>
                    <p className="text-xs text-zinc-400">Portal do Atleta &bull; {data?.tenant?.trade_name || slug.toUpperCase()}</p>
                  </div>
                </div>

                {forgotError && (
                  <div className="p-3 mb-4 rounded-xl bg-red-950/50 border border-red-500/50 text-red-200 text-xs flex items-center space-x-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                    <span>{forgotError}</span>
                  </div>
                )}

                {forgotSuccess ? (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs flex items-start space-x-3">
                      <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400 mt-0.5" />
                      <div>
                        <p className="font-semibold mb-1 text-emerald-200">Senha Redefinida com Sucesso!</p>
                        <p className="text-zinc-300 leading-relaxed">
                          Sua nova senha de acesso foi atualizada e criptografada com segurança. Você já pode fazer login no tatame.
                        </p>
                      </div>
                    </div>

                    <div className="p-3 bg-[#18191C] border border-[#3C4049] rounded-xl text-xs space-y-2">
                      <div className="flex items-center space-x-2 text-zinc-300">
                        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span className="font-semibold text-white">Segurança TATAMER Ativa</span>
                      </div>
                      <p className="text-zinc-400 text-[11px] leading-relaxed">
                        Sua senha foi protegida com salt individual e scrypt criptográfico para garantir que apenas você acesse seus treinos e graduações.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsForgotModalOpen(false)}
                      style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                      className="w-full py-3 rounded-xl font-bold text-xs shadow-lg hover:brightness-110 transition-all cursor-pointer flex items-center justify-center space-x-2"
                    >
                      <UserCheck className="w-4 h-4" />
                      <span>Fazer Login com a Nova Senha</span>
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleResetStudentPassword} className="space-y-3.5">
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      Informe seu e-mail ou CPF e sua data de nascimento cadastrada para confirmar sua identidade e definir uma nova senha.
                    </p>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">
                        E-mail ou CPF Cadastrado *
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-[#979BA6] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          value={forgotIdentifier}
                          onChange={(e) => setForgotIdentifier(e.target.value)}
                          placeholder="aluno@email.com ou 000.000.000-00"
                          className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#D9232E]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">
                        Data de Nascimento do Atleta *
                      </label>
                      <div className="relative">
                        <Calendar className="w-4 h-4 text-[#979BA6] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="date"
                          required
                          value={forgotBirthDate}
                          onChange={(e) => setForgotBirthDate(e.target.value)}
                          className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#D9232E]"
                        />
                      </div>
                    </div>

                    <div className="space-y-3">
                      <p className="text-xs text-zinc-300 leading-relaxed">
                        {forgotOtpRequired
                          ? `Enviamos um código de 6 dígitos para ${forgotMaskedEmail}. Informe o código e defina sua nova senha.`
                          : "Informe seu e-mail ou CPF e sua data de nascimento cadastrada para receber um código de verificação no e-mail."}
                      </p>

                      {forgotOtpRequired && (
                        <>
                          <div>
                            <label className="block text-xs font-semibold text-zinc-300 mb-1">
                              Código de Verificação (OTP) *
                            </label>
                            <input
                              type="text"
                              required
                              maxLength={6}
                              value={forgotOtp}
                              onChange={(e) => setForgotOtp(e.target.value)}
                              placeholder="000000"
                              className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-3.5 py-2.5 text-xs text-white font-mono tracking-widest placeholder-zinc-500 focus:outline-none focus:border-[#D9232E]"
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                            <div>
                              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                                Nova Senha *
                              </label>
                              <div className="relative">
                                <input
                                  type={showForgotNewPassword ? "text" : "password"}
                                  required
                                  minLength={6}
                                  value={forgotNewPassword}
                                  onChange={(e) => setForgotNewPassword(e.target.value)}
                                  placeholder="Mín. 6 dígitos"
                                  className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl pl-3.5 pr-8 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#D9232E]"
                                />
                                <button
                                  type="button"
                                  onClick={() => setShowForgotNewPassword(!showForgotNewPassword)}
                                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                                >
                                  {showForgotNewPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                </button>
                              </div>
                            </div>

                            <div>
                              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                                Confirmar Senha *
                              </label>
                              <input
                                type={showForgotNewPassword ? "text" : "password"}
                                required
                                minLength={6}
                                value={forgotConfirmPassword}
                                onChange={(e) => setForgotConfirmPassword(e.target.value)}
                                placeholder="Repita a senha"
                                className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#D9232E]"
                              />
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="flex space-x-3 pt-3">
                      <button
                        type="button"
                        onClick={() => setIsForgotModalOpen(false)}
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
                          <span>Salvando...</span>
                        ) : (
                          <>
                            <KeyRound className="w-3.5 h-3.5" />
                            <span>Redefinir Senha</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}

          {/* Modal de Cadastro Aguardando Aprovação do Administrador */}
          {pendingApprovalData && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in">
              <div className="bg-[#25272D] border border-amber-500/40 w-full max-w-md rounded-3xl p-6 sm:p-8 shadow-2xl relative">
                <div className="w-16 h-16 rounded-2xl bg-amber-950/60 border border-amber-500/40 flex items-center justify-center text-amber-400 mx-auto mb-4 shadow-lg shadow-amber-950/40">
                  <Clock className="w-8 h-8 animate-pulse" />
                </div>

                <div className="text-center mb-6">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-400">
                    Aguardando Aprovação do Tatame
                  </span>
                  <h3 className="text-xl font-black text-white mt-3">
                    {pendingApprovalData.name ? `Olá, ${pendingApprovalData.name}!` : "Cadastro em Análise!"}
                  </h3>
                  <p className="text-xs text-zinc-300 mt-2 leading-relaxed">
                    {pendingApprovalData.message || "Seu cadastro foi realizado com sucesso e está na fila de aprovação da administração da academia."}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#18191C] border border-[#3C4049] space-y-2.5 mb-6 text-xs">
                  <div className="flex items-center space-x-2 text-zinc-200 font-bold">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Próximos Passos no Tatame:</span>
                  </div>
                  <ul className="text-zinc-400 text-[11px] space-y-1.5 pl-5 list-disc leading-relaxed">
                    <li>O professor ou coordenador do tatame revisará seus dados de matrícula.</li>
                    <li>Assim que liberado, seu acesso ao tatame e check-in estará ativo.</li>
                    <li>Você poderá acessar com o e-mail/CPF e a senha que cadastrou.</li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => setPendingApprovalData(null)}
                  style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                  className="w-full py-3.5 rounded-xl font-bold text-xs shadow-xl hover:brightness-110 transition-all flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Compreendi, Voltar ao Início</span>
                </button>
              </div>
            </div>
          )}

          {/* Modal Bloqueante de Primeiro Acesso: Redefinição Obrigatória de Senha */}
          {isFirstAccessModalOpen && firstAccessStudent && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in">
              <div className="bg-[#25272D] border-2 border-rose-500/60 w-full max-w-md rounded-3xl p-6 sm:p-8 shadow-2xl relative text-left">
                <div className="w-14 h-14 rounded-2xl bg-rose-950/60 border border-rose-500/40 flex items-center justify-center text-rose-400 mx-auto mb-4 shadow-lg shadow-rose-950/40">
                  <KeyRound className="w-7 h-7" />
                </div>

                <div className="text-center mb-5">
                  <span
                    style={{ backgroundColor: `${primaryColor}20`, color: primaryColor, borderColor: `${primaryColor}50` }}
                    className="text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full border inline-block"
                  >
                    Primeiro Acesso ao Tatame
                  </span>
                  <h3 className="text-xl font-black text-white mt-2">
                    Crie sua Nova Senha Pessoal
                  </h3>
                  <p className="text-xs text-zinc-300 mt-1.5 leading-relaxed">
                    Olá, <strong>{firstAccessStudent.fullName}</strong>! Você realizou login com a senha provisória padrão. Por motivos de segurança, você deve cadastrar sua nova senha pessoal antes de acessar o tatame.
                  </p>
                </div>

                {firstAccessError && (
                  <div className="mb-4 p-3 rounded-xl bg-red-950/60 border border-red-500/50 text-red-200 text-xs flex items-center space-x-2">
                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                    <span>{firstAccessError}</span>
                  </div>
                )}

                <form onSubmit={handleCompleteFirstAccess} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">
                      Nova Senha Pessoal *
                    </label>
                    <div className="relative">
                      <input
                        type={showFirstAccessPassword ? "text" : "password"}
                        required
                        minLength={6}
                        placeholder="Mínimo 6 caracteres"
                        value={firstAccessNewPassword}
                        onChange={(e) => setFirstAccessNewPassword(e.target.value)}
                        className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl pl-4 pr-10 py-3 text-sm text-white focus:outline-none focus:border-[#D9232E] placeholder-zinc-500"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => setShowFirstAccessPassword(!showFirstAccessPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                        title={showFirstAccessPassword ? "Ocultar senha" : "Exibir senha"}
                      >
                        {showFirstAccessPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">
                      Confirmar Nova Senha *
                    </label>
                    <input
                      type={showFirstAccessPassword ? "text" : "password"}
                      required
                      minLength={6}
                      placeholder="Repita sua nova senha"
                      value={firstAccessConfirmPassword}
                      onChange={(e) => setFirstAccessConfirmPassword(e.target.value)}
                      className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-[#D9232E] placeholder-zinc-500"
                    />
                  </div>

                  {firstAccessNewPassword && firstAccessConfirmPassword && firstAccessNewPassword !== firstAccessConfirmPassword && (
                    <p className="text-[11px] text-rose-400 font-medium">As senhas informadas não coincidem.</p>
                  )}

                  <div className="p-3 bg-[#18191C] rounded-xl border border-[#3C4049] text-[11px] text-zinc-400 space-y-1">
                    <p className="flex items-center space-x-1.5 text-zinc-300 font-bold">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Proteção do Atleta:</span>
                    </p>
                    <p>Sua nova senha será criptografada e servirá para todos os seus logins futuros.</p>
                  </div>

                  <button
                    type="submit"
                    disabled={firstAccessLoading}
                    style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                    className="w-full py-3.5 rounded-xl font-bold text-xs shadow-xl hover:brightness-110 transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
                  >
                    {firstAccessLoading ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Check className="w-4 h-4" />
                    )}
                    <span>Salvar Nova Senha & Acessar o Tatame</span>
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const studentSidebarCategories = [
    {
      title: "Tatame & Treinos",
      items: [
        { id: "dashboard", label: "Visão Geral", icon: <Home className="w-4 h-4 text-[#FF4D58]" /> },
        { id: "checkin", label: "Check-in Tatame", icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" /> },
        { id: "attendance", label: `Frequência (${data?.attendances?.length || 0})`, icon: <Calendar className="w-4 h-4 text-[#C4C6CC]" /> },
        { id: "techniques", label: `Técnicas (${techniques.length})`, icon: <BookOpen className="w-4 h-4 text-cyan-400" /> },
      ],
    },
    {
      title: "Evolução & Saúde",
      items: [
        { id: "journey", label: "Minha Jornada", icon: <Award className="w-4 h-4 text-[#FF4D58]" /> },
        { id: "anamnese", label: "Anamnese & Peso", icon: <Scale className="w-4 h-4 text-emerald-400" /> },
      ],
    },
    {
      title: "Financeiro & Comunicação",
      items: [
        { id: "financial", label: "Faturas & PIX", icon: <CreditCard className="w-4 h-4 text-emerald-400" /> },
        { id: "announcements", label: `Mural de Avisos (${announcements.length})`, icon: <Bell className="w-4 h-4 text-[#FF4D58]" /> },
      ],
    },
    {
      title: "Conta & Atleta",
      items: [
        { id: "profile", label: "Meus Dados", icon: <UserCheck className="w-4 h-4 text-[#C4C6CC]" /> },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-[#18191C] text-[#F4F4F1] flex flex-col lg:flex-row selection:bg-[#D9232E] selection:text-[#F4F4F1]">
      <InactivityGuard
        enabled={Boolean(loggedStudent)}
        scopeKey={`student_${slug}`}
        onLogout={handleStudentLogout}
        userLabel={data?.student?.app_users?.full_name || loggedStudent?.fullName}
      />
      {/* Sidebar Lateral SaaS Fixa */}
      <AppSidebar
        activeId={activeTab}
        categories={studentSidebarCategories}
        onSelect={(id: string) => setActiveTab(id as any)}
        academyName={data?.tenant?.trade_name || "Portal do Atleta"}
        academyLogoUrl={logoUrl}
        academyInitials={data?.tenant?.trade_name?.substring(0, 2).toUpperCase() || "AL"}
        primaryColor={primaryColor}
        user={{
          name: data?.student?.app_users?.full_name || loggedStudent?.fullName || "Aluno",
          roleLabel: currentGraduation?.ranks_config?.rank_name || "Atleta Oficial",
          email: loggedStudent?.email || data?.student?.app_users?.email,
          avatarUrl: studentPhotoUrl,
        }}
        onLogout={handleStudentLogout}
        backToHref={`/academia/${slug}`}
        backToLabel="Página Pública"
      />

      {/* Container de Conteúdo à Direita */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen bg-[#18191C]">
        {/* Top Header Discreto */}
        <header className="h-16 px-4 sm:px-8 border-b border-[#3C4049] bg-[#1F2126]/90 backdrop-blur-md sticky top-0 z-20 flex items-center justify-between">
          <div className="flex items-center space-x-2.5 min-w-0">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#C4C6CC] truncate">
              Tatame Digital
            </span>
            <span className="text-xs text-[#3C4049]">&bull;</span>
            <span className="text-xs sm:text-sm font-black text-white truncate">
              {studentSidebarCategories.flatMap(c => c.items).find(i => i.id === activeTab)?.label.split(" (")[0] || "Visão Geral"}
            </span>
          </div>

          <div className="flex items-center space-x-2 sm:space-x-3">
            {(loggedStudent?.userId || data?.student?.user_id) && (
              <div className="hidden sm:block">
                <PushNotificationToggle
                  slug={slug}
                  userId={loggedStudent?.userId || data?.student?.user_id}
                  variant="compact"
                  primaryColor={primaryColor}
                />
              </div>
            )}

            <button
              type="button"
              onClick={handleOpenEditProfile}
              title="Clique para ver ou editar seus dados e foto"
              className="flex items-center space-x-2 p-1.5 pr-3 rounded-xl bg-[#25272D] hover:bg-[#2F3239] border border-[#3C4049] transition-all cursor-pointer group shadow-sm"
            >
              <div className="w-7 h-7 rounded-full bg-[#D9232E] text-[#F4F4F1] flex items-center justify-center font-black text-xs shrink-0 overflow-hidden">
                {studentPhotoUrl ? (
                  <img src={studentPhotoUrl} alt="Foto" className="w-full h-full object-cover" />
                ) : (
                  (data?.student?.app_users?.full_name || loggedStudent?.fullName || "AL").substring(0, 2).toUpperCase()
                )}
              </div>
              <span className="text-xs font-bold text-white group-hover:text-[#FF4D58] transition-colors truncate max-w-[120px] hidden sm:inline">
                {data?.student?.app_users?.full_name || loggedStudent?.fullName || "Meu Perfil"}
              </span>
            </button>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 py-6 sm:py-8 flex-1 w-full space-y-6 min-w-0 pb-28 md:pb-12">
          {actionFeedback && (
            <div className="p-4 rounded-2xl bg-emerald-950/60 border border-emerald-500/50 text-emerald-200 text-xs flex items-center justify-between shadow-lg">
              <span>{actionFeedback}</span>
              <button onClick={() => setActionFeedback(null)} className="text-zinc-400 hover:text-white font-bold ml-2">
                ✕
              </button>
            </div>
          )}

          {/* Barra de Sub-Navegação Mobile (Pills Rápidas para Seções Complementares) */}
        <div className="md:hidden flex items-center space-x-2 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1">
          {[
            { id: "dashboard", label: "Visão Geral", icon: <Home className="w-3.5 h-3.5" /> },
            { id: "checkin", label: "Check-in", icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> },
            { id: "attendance", label: `Frequência (${data?.attendances?.length || 0})`, icon: <Calendar className="w-3.5 h-3.5" /> },
            { id: "journey", label: "Jornada", icon: <Award className="w-3.5 h-3.5 text-amber-400" /> },
            { id: "anamnese", label: "Peso", icon: <Scale className="w-3.5 h-3.5 text-cyan-400" /> },
            { id: "techniques", label: `Técnicas (${techniques.length})`, icon: <BookOpen className="w-3.5 h-3.5 text-cyan-400" /> },
            { id: "financial", label: "Faturas", icon: <CreditCard className="w-3.5 h-3.5 text-emerald-400" /> },
            { id: "announcements", label: `Mural (${announcements.length})`, icon: <Bell className="w-3.5 h-3.5 text-amber-400" /> },
            { id: "profile", label: "Perfil", icon: <UserCheck className="w-3.5 h-3.5 text-rose-400" /> },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                style={
                  isActive
                    ? {
                        backgroundColor: primaryColor,
                        color: textColorOnPrimary,
                      }
                    : undefined
                }
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer border ${
                  isActive
                    ? "border-transparent shadow-md shadow-[#D9232E]/25"
                    : "bg-[#25272D] text-zinc-400 hover:text-white border-[#3C4049]"
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* ============================================================== */}
        {/* ABA: DASHBOARD INICIAL DO ALUNO (HOME DO TATAME)                */}
        {/* ============================================================== */}
        {activeTab === "dashboard" && (
          <div className="space-y-6">
            {/* Card Principal: Perfil do Atleta & Graduação Atual */}
            <div className="p-6 sm:p-8 rounded-3xl bg-[#25272D] border border-[#3C4049] relative overflow-hidden shadow-xl">
              <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-6 text-center sm:text-left">
                <div className="relative group shrink-0">
                  {studentPhotoUrl ? (
                    <div
                      style={{ borderColor: currentGraduation?.ranks_config?.belt_color || primaryColor }}
                      className="w-20 h-20 rounded-3xl overflow-hidden border-2 shadow-xl bg-[#18191C] relative"
                    >
                      <img
                        src={studentPhotoUrl}
                        alt={data?.student?.app_users?.full_name || "Foto do Aluno"}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div
                      style={{
                        backgroundColor: currentGraduation?.ranks_config?.belt_color || "#FFFFFF",
                        color: currentGraduation?.ranks_config?.belt_color === "#FFFFFF" ? "#000" : "#FFF",
                      }}
                      className="w-20 h-20 rounded-3xl flex items-center justify-center font-black text-2xl shadow-xl border-2 border-[#2E2E3C]"
                    >
                      {(data?.student?.app_users?.full_name || loggedStudent?.fullName || "AL").substring(0, 2).toUpperCase()}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={handleOpenEditProfile}
                    title="Alterar Foto de Perfil"
                    className="absolute -bottom-1 -right-1 p-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white shadow-lg border border-[#1F2126] cursor-pointer transition-transform group-hover:scale-110"
                  >
                    <Camera className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex-1">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <span
                      style={{ color: primaryColor, borderColor: `${primaryColor}60`, backgroundColor: `${primaryColor}15` }}
                      className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full border"
                    >
                      Atleta Oficial &bull; {data?.tenant?.trade_name || "TATAMER"}
                    </span>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-950/80 text-emerald-400 border border-emerald-800/80">
                      ● Matrícula Ativa
                    </span>
                  </div>

                  <h1 className="text-2xl sm:text-3xl font-black text-white mt-1.5">
                    {data?.student?.app_users?.full_name || loggedStudent?.fullName}
                  </h1>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {data?.student?.app_users?.email || loggedStudent?.email}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    {currentGraduation ? (
                      <div
                        style={{
                          backgroundColor: currentGraduation.ranks_config?.belt_color || "#333",
                          color: currentGraduation.ranks_config?.belt_color === "#FFFFFF" ? "#000" : "#FFF",
                        }}
                        className="px-4 py-1.5 rounded-xl font-bold text-xs border border-[#2E2E3C] shadow-md flex items-center space-x-2"
                      >
                        <Award className="w-4 h-4" />
                        <span>
                          {currentGraduation.ranks_config?.rank_name}{" "}
                          {currentGraduation.stripes > 0 && `(${currentGraduation.stripes}º Grau)`}
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-500 bg-[#25272D] px-3 py-1.5 rounded-xl border border-[#3C4049]">
                        Graduação em avaliação
                      </span>
                    )}

                    <span className="text-xs text-cyan-300 bg-cyan-950/70 px-3 py-1.5 rounded-xl border border-cyan-800/80 flex items-center space-x-1.5 font-bold">
                      <Scale className="w-3.5 h-3.5 text-cyan-400" />
                      <span>{cbjjCategory.weightCategory} &bull; {studentWeight} kg</span>
                    </span>

                    <span className="text-xs text-zinc-300 bg-[#25272D] px-3 py-1.5 rounded-xl border border-[#3C4049]">
                      <strong>{studentAge}</strong> anos ({cbjjCategory.division})
                    </span>

                    {isMinorAthlete && (
                      <span className="text-xs text-pink-300 bg-pink-950/80 px-3 py-1.5 rounded-xl border border-pink-800/80 flex items-center space-x-1.5 font-bold">
                        <Baby className="w-3.5 h-3.5 text-pink-400" />
                        <span>Menor de Idade</span>
                      </span>
                    )}

                    <span className="text-xs text-zinc-300 bg-[#25272D] px-3 py-1.5 rounded-xl border border-[#3C4049] flex items-center space-x-1">
                      <Flame className="w-3.5 h-3.5 text-rose-500" />
                      <span><strong>{data?.attendances?.length || 0}</strong> treinos</span>
                    </span>

                    <button
                      onClick={handleOpenEditProfile}
                      className="px-4 py-1.5 rounded-xl text-xs font-bold border border-rose-500/50 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 transition-all flex items-center space-x-1.5 cursor-pointer shadow-md hover:scale-105"
                    >
                      <Edit2 className="w-3.5 h-3.5 text-rose-400" />
                      <span>Editar Meus Dados</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Banner de Ação Rápida de Presença / Check-in */}
            {(() => {
              const todayStr = new Date().toISOString().split("T")[0];
              const todayAtt = (data?.attendances || []).find((att: any) => att.session_date === todayStr);

              return (
                <div
                  style={{ borderColor: `${primaryColor}80` }}
                  className="p-6 rounded-3xl bg-[#25272D] border-2 shadow-2xl relative overflow-hidden"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                          className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider shadow-sm"
                        >
                          Tatame Oficial &bull; Registro de Frequência
                        </span>
                        {todayAtt ? (
                          <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/80 px-2.5 py-0.5 rounded-full border border-emerald-800 flex items-center space-x-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Presença Confirmada Hoje</span>
                          </span>
                        ) : (
                          <span
                            style={{ color: secondaryColor }}
                            className="text-[11px] font-semibold opacity-90"
                          >
                            Janela: 24h antes até 3h após o término da aula
                          </span>
                        )}
                      </div>
                      <h2 className="text-xl sm:text-2xl font-black text-white">
                        {todayAtt ? "Check-in do Dia Confirmado!" : "Pronto para o Treino de Hoje?"}
                      </h2>
                      <p className="text-xs text-zinc-300 max-w-xl">
                        {todayAtt
                          ? `Sua presença na aula "${todayAtt.classes?.name || "Treino Oficial"}" foi devidamente computada para o histórico de graduação.`
                          : "Confirme sua presença no tatame com um clique para registrar frequência oficial na sua graduação."}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 w-full sm:w-auto">
                      {todayAtt ? (
                        <button
                          onClick={() => setCheckinReceipt(todayAtt)}
                          className="w-full sm:w-auto px-5 py-3 rounded-2xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white border border-[#2E2E3C] transition-all flex items-center justify-center space-x-2 cursor-pointer shadow-lg"
                        >
                          <FileText className="w-4 h-4 text-emerald-400" />
                          <span>Ver Comprovante</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => setActiveTab("checkin")}
                          style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                          className="w-full sm:w-auto px-6 py-3 rounded-2xl text-xs font-black shadow-xl hover:scale-105 transition-all flex items-center justify-center space-x-2 cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Fazer Check-in Agora</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Grid de 4 Cards de Métricas e Atalhos do Aluno */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Card 1: Frequência & Assiduidade */}
              <div
                onClick={() => setActiveTab("attendance")}
                className="p-5 rounded-2xl bg-[#25272D] border border-[#3C4049] hover:border-zinc-700 transition-all cursor-pointer group shadow-lg flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Presenças</span>
                    <div className="w-8 h-8 rounded-xl bg-[#2F3239] border border-[#3C4049] text-[#FF4D58] flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Calendar className="w-4 h-4" />
                    </div>
                  </div>
                  <h4 className="text-2xl font-black text-white">{data?.attendances?.length || 0}</h4>
                  <p className="text-[11px] text-zinc-400 mt-1">Treinos confirmados no tatame</p>
                </div>
                <div className="pt-4 border-t border-[#3C4049]/60 flex items-center justify-between text-xs font-semibold text-[#FF4D58] group-hover:translate-x-1 transition-transform">
                  <span>Ver Frequência</span>
                  <ArrowLeft className="w-3.5 h-3.5 rotate-180" />
                </div>
              </div>

              {/* Card 2: Situação Financeira / Faturas */}
              {(() => {
                const pendingInvoices = (data?.invoices || []).filter((inv: any) => inv.status !== "paid");
                const totalPending = pendingInvoices.reduce((acc: number, inv: any) => acc + (Number(inv.amount) || 0), 0);

                return (
                  <div
                    onClick={() => setActiveTab("financial")}
                    className="p-5 rounded-2xl bg-[#25272D] border border-[#3C4049] hover:border-zinc-700 transition-all cursor-pointer group shadow-lg flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Financeiro</span>
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform ${
                          pendingInvoices.length > 0
                            ? "bg-amber-950/60 border border-amber-800/50 text-amber-400"
                            : "bg-emerald-950/60 border border-emerald-800/50 text-emerald-400"
                        }`}>
                          <CreditCard className="w-4 h-4" />
                        </div>
                      </div>
                      <h4 className="text-xl font-black text-white truncate">
                        {pendingInvoices.length > 0 ? formatCurrency(totalPending) : "Em Dia"}
                      </h4>
                      <p className={`text-[11px] mt-1 ${pendingInvoices.length > 0 ? "text-amber-400 font-semibold" : "text-emerald-400"}`}>
                        {pendingInvoices.length > 0 ? `${pendingInvoices.length} fatura(s) pendente(s)` : "Mensalidade regularizada"}
                      </p>
                    </div>
                    <div className="pt-4 border-t border-[#3C4049]/60 flex items-center justify-between text-xs font-semibold text-emerald-400 group-hover:translate-x-1 transition-transform">
                      <span>{pendingInvoices.length > 0 ? "Pagar com PIX" : "Ver Faturas"}</span>
                      <ArrowLeft className="w-3.5 h-3.5 rotate-180" />
                    </div>
                  </div>
                );
              })()}

              {/* Card 3: Minha Graduação */}
              <div
                onClick={() => setActiveTab("journey")}
                className="p-5 rounded-2xl bg-[#25272D] border border-[#3C4049] hover:border-zinc-700 transition-all cursor-pointer group shadow-lg flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Graduação</span>
                    <div className="w-8 h-8 rounded-xl bg-amber-950/60 border border-amber-800/50 text-amber-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Award className="w-4 h-4" />
                    </div>
                  </div>
                  <h4 className="text-base font-black text-[#F4F4F1] truncate">
                    {currentGraduation?.ranks_config?.rank_name || "Sem graduação cadastrada"}
                  </h4>
                  <p className="text-[11px] text-[#C4C6CC] mt-1">
                    {!currentGraduation
                      ? "Nenhuma faixa atribuída pela academia"
                      : currentGraduation.stripes > 0
                      ? `${currentGraduation.ranks_config?.rank_name} • ${currentGraduation.stripes}º Grau`
                      : `${currentGraduation.ranks_config?.rank_name} (sem graus)`}
                  </p>
                </div>
                <div className="pt-4 border-t border-[#3C4049]/60 flex items-center justify-between text-xs font-semibold text-amber-400 group-hover:translate-x-1 transition-transform">
                  <span>Minha Jornada</span>
                  <ArrowLeft className="w-3.5 h-3.5 rotate-180" />
                </div>
              </div>

              {/* Card 4: Anamnese & Peso */}
              <div
                onClick={() => setActiveTab("anamnese")}
                className="p-5 rounded-2xl bg-[#25272D] border border-[#3C4049] hover:border-zinc-700 transition-all cursor-pointer group shadow-lg flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Biometria</span>
                    <div className="w-8 h-8 rounded-xl bg-rose-950/60 border border-rose-800/50 text-rose-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Scale className="w-4 h-4" />
                    </div>
                  </div>
                  <h4 className="text-xl font-black text-white">{studentWeight} kg</h4>
                  <p className="text-[11px] text-zinc-400 mt-1 truncate">{cbjjCategory.weightCategory}</p>
                </div>
                <div className="pt-4 border-t border-[#3C4049]/60 flex items-center justify-between text-xs font-semibold text-rose-400 group-hover:translate-x-1 transition-transform">
                  <span>Anamnese & Peso</span>
                  <ArrowLeft className="w-3.5 h-3.5 rotate-180" />
                </div>
              </div>
            </div>

            {/* SEÇÃO: GRADE DE TURMAS DISPONÍVEIS HOJE (CHECK-IN RÁPIDO) */}
            <div className="p-6 rounded-3xl bg-[#25272D] border border-[#3C4049] space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 text-emerald-400">
                  <Clock className="w-5 h-5" />
                  <h3 className="font-bold text-white text-base">Grade de Aulas & Check-in Direto</h3>
                </div>
                <button
                  onClick={() => setActiveTab("checkin")}
                  className="text-xs font-bold text-cyan-400 hover:underline flex items-center space-x-1 cursor-pointer"
                >
                  <span>Ver Todas as Turmas</span>
                  <ArrowLeft className="w-3 h-3 rotate-180" />
                </button>
              </div>

              {(data?.classes || []).length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">Nenhuma turma cadastrada no momento.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(data?.classes || []).slice(0, 4).map((cls: any) => {
                    const todayStr = new Date().toISOString().split("T")[0];
                    const matchingAtt = (data?.attendances || []).find(
                      (att: any) => (att.classes?.name === cls.name || att.class_id === cls.id) && att.session_date === todayStr
                    );
                    const alreadyCheckedIn = !!matchingAtt;
                    const windowInfo = getCheckinWindowStatus(cls.class_schedules);

                    return (
                      <div
                        key={cls.id}
                        className="p-4 rounded-2xl bg-[#18191C] border border-[#3C4049] flex flex-col justify-between gap-3 hover:border-[#2E2E3C] transition-all"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#1F2126] text-[#FF4D58] border border-[#3C4049]">
                              {cls.age_group} &bull; {cls.skill_level}
                            </span>
                            {alreadyCheckedIn ? (
                              <span className="text-[9px] font-bold text-emerald-300 bg-emerald-950/90 px-2 py-0.5 rounded border border-emerald-700">
                                ✓ Presença Confirmada
                              </span>
                            ) : (
                              <span className={`text-[9px] font-bold px-2 py-0.5 rounded border ${windowInfo.badgeClass}`}>
                                {windowInfo.label}
                              </span>
                            )}
                          </div>
                          <h4 className="text-sm font-bold text-white mt-2">{cls.name}</h4>
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {(cls.class_schedules || []).slice(0, 2).map((sch: any, sIdx: number) => (
                              <span
                                key={sIdx}
                                className="text-[10px] text-zinc-400 bg-[#25272D] px-2 py-0.5 rounded border border-[#3C4049]"
                              >
                                {daysOfWeek[sch.day_of_week]}: {sch.start_time.substring(0, 5)} - {sch.end_time.substring(0, 5)}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div>
                          {alreadyCheckedIn ? (
                            <button
                              disabled
                              className="w-full py-2 rounded-xl text-xs font-bold bg-emerald-950/60 text-emerald-400 border border-emerald-800 cursor-default flex items-center justify-center space-x-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Presença Registrada</span>
                            </button>
                          ) : (
                            <button
                              onClick={() => handlePerformCheckin(cls.id)}
                              disabled={isCheckingIn || !windowInfo.canCheckin}
                              style={{
                                backgroundColor: windowInfo.canCheckin ? primaryColor : undefined,
                                color: windowInfo.canCheckin ? textColorOnPrimary : undefined,
                              }}
                              className={`w-full py-2 rounded-xl text-xs font-bold shadow transition-all flex items-center justify-center space-x-1.5 ${
                                windowInfo.canCheckin
                                  ? "hover:brightness-110 cursor-pointer active:scale-95"
                                  : "bg-slate-800 text-slate-500 border border-[#2E2E3C] cursor-not-allowed opacity-60"
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{isCheckingIn ? "Confirmando..." : "Fazer Check-in"}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* SEÇÃO: MURAL DE COMUNICADOS & TÉCNICAS RECENTES */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Mural de Avisos da Academia */}
              <div className="p-6 rounded-3xl bg-[#25272D] border border-[#3C4049] space-y-3 shadow-xl flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2 text-amber-400">
                      <Bell className="w-4 h-4" />
                      <h3 className="font-bold text-white text-sm">Mural de Avisos do Dojô</h3>
                    </div>
                    <button
                      onClick={() => setActiveTab("announcements")}
                      className="text-[11px] font-bold text-amber-400 hover:underline cursor-pointer"
                    >
                      Ver Todos ({announcements.length})
                    </button>
                  </div>

                  {announcements.length === 0 ? (
                    <p className="text-xs text-[#979BA6] py-4 text-center">Nenhum comunicado ativo no momento.</p>
                  ) : (
                    <div className="space-y-3">
                      {announcements.slice(0, 2).map((item) => (
                        <div key={item.id} className="p-3.5 rounded-2xl bg-[#18191C] border border-[#3C4049]">
                          <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded bg-amber-950 text-amber-400 border border-amber-800">
                            {item.category || "Geral"}
                          </span>
                          <h4 className="text-xs font-bold text-white mt-1.5">{item.title}</h4>
                          <p className="text-[11px] text-zinc-400 line-clamp-2 mt-1">{item.content}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Técnicas de Estudo Cadastradas */}
              <div className="p-6 rounded-3xl bg-[#25272D] border border-[#3C4049] space-y-3 shadow-xl flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2 text-cyan-400">
                      <BookOpen className="w-4 h-4" />
                      <h3 className="font-bold text-white text-sm">Currículo de Técnicas</h3>
                    </div>
                    <button
                      onClick={() => setActiveTab("techniques")}
                      className="text-[11px] font-bold text-cyan-400 hover:underline cursor-pointer"
                    >
                      Ver Técnicas ({techniques.length})
                    </button>
                  </div>

                  {techniques.length === 0 ? (
                    <p className="text-xs text-[#979BA6] py-4 text-center">Nenhuma técnica catalogada ainda.</p>
                  ) : (
                    <div className="space-y-3">
                      {techniques.slice(0, 2).map((tech) => (
                        <div key={tech.id} className="p-3.5 rounded-2xl bg-[#18191C] border border-[#3C4049] flex items-center justify-between gap-3">
                          <div>
                            <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded bg-[#1F2126] text-[#FF4D58] border border-[#3C4049]">
                              {tech.difficulty || "Fundamental"}
                            </span>
                            <h4 className="text-xs font-bold text-white mt-1.5">{tech.title}</h4>
                            <p className="text-[11px] text-zinc-400 truncate max-w-[200px] mt-0.5">{tech.category}</p>
                          </div>
                          <button
                            onClick={() => setActiveTab("techniques")}
                            className="px-3 py-1.5 rounded-xl text-[10px] font-bold bg-[#25272D] text-zinc-300 border border-[#2E2E3C] hover:text-white transition-all shrink-0 cursor-pointer"
                          >
                            Estudar
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Card de Notificações Push PWA */}
            {(loggedStudent?.userId || data?.student?.user_id) && (
              <PushNotificationToggle
                slug={slug}
                userId={loggedStudent?.userId || data?.student?.user_id}
                variant="card"
                primaryColor={primaryColor}
              />
            )}
          </div>
        )}

        {/* ABA 1: MINHA JORNADA CBJJ / IBJJF */}
        {activeTab === "journey" && (
          <div className="space-y-6">
            {/* Conquistas & Foco de Tatame Automáticos do Sistema */}
            <GamificationBadgesWidget
              slug={slug}
              studentId={loggedStudent?.id || data?.student?.id}
              academyName={data?.tenant?.trade_name || "Tatame Oficial"}
            />

            <div className="p-6 rounded-3xl bg-[#25272D] border border-[#3C4049] space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-white text-base">Evolução Técnica & Graduações Oficiais</h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {isJiuJitsuModality
                      ? "Histórico regido pelas normas oficiais da Confederação Brasileira de Jiu-Jitsu (CBJJ / IBJJF)."
                      : "Histórico de evolução técnica e graduações no tatame do dojô."}
                  </p>
                </div>
                <button
                  onClick={() => setIsJourneyModalOpen(true)}
                  style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                  className="px-4 py-2 rounded-xl text-xs font-bold shadow-lg flex items-center space-x-1.5 self-start sm:self-center hover:scale-105 transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Atualizar Faixa / Graus</span>
                </button>
              </div>

              {beltHistory.length === 0 ? (
                <div className="p-8 text-center text-[#C4C6CC] bg-[#18191C] rounded-2xl border border-[#3C4049] space-y-2">
                  <Award className="w-8 h-8 text-[#979BA6] mx-auto mb-2" />
                  <p className="text-sm font-bold text-[#F4F4F1]">Nenhuma graduação cadastrada ainda.</p>
                  <p className="text-xs text-[#C4C6CC]">
                    Sua faixa e graus serão exibidos aqui assim que registrados oficialmente pela academia ou informados por você.
                  </p>
                  <button
                    onClick={() => setIsJourneyModalOpen(true)}
                    className="mt-2 inline-flex items-center space-x-1.5 text-xs text-[#FF4D58] font-bold hover:underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Registrar minha graduação atual</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Representação Visual da Faixa Atual (diferenciando Faixa Branca, com Graus e demais faixas) */}
                  {(() => {
                    const current = beltHistory[0];
                    const beltColor = current.ranks_config?.belt_color || "#FFFFFF";
                    const rankName = current.ranks_config?.rank_name || "Faixa";
                    const stripes = Number(current.stripes || 0);
                    const isBlackBelt = rankName.toLowerCase().includes("preta");
                    const isWhiteBelt = rankName.toLowerCase().includes("branca");
                    const tipColor = isBlackBelt ? "#D9232E" : "#111111";

                    return (
                      <div className="p-5 rounded-2xl bg-[#18191C] border border-[#3C4049] space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#FF4D58]">
                              Graduação Atual no Tatame
                            </span>
                            <h4 className="text-lg font-black text-[#F4F4F1] mt-0.5">
                              {rankName}{" "}
                              <span className="text-sm font-bold text-[#C4C6CC]">
                                {stripes > 0 ? `• ${stripes} ${stripes === 1 ? "Grau" : "Graus"}` : "• Sem graus"}
                              </span>
                            </h4>
                          </div>
                          <span className="text-xs text-[#C4C6CC]">
                            Desde {new Date(current.graduation_date + "T12:00:00").toLocaleDateString("pt-BR")} ({current.durationLabel})
                          </span>
                        </div>

                        {/* Faixa Visual Proporcional com Ponteira e Graus */}
                        <div
                          className="w-full h-11 rounded-xl border border-[#3C4049] shadow-inner flex items-center overflow-hidden relative"
                          style={{ backgroundColor: beltColor }}
                          aria-label={`Representação visual: ${rankName} com ${stripes} grau(s)`}
                        >
                          {/* Costura central sutil */}
                          <div className="flex-1 h-full flex items-center px-4">
                            <span
                              className="text-[11px] font-black uppercase tracking-widest"
                              style={{ color: isWhiteBelt || beltColor.toUpperCase() === "#FFFFFF" ? "#18191C" : "#F4F4F1" }}
                            >
                              {rankName}
                            </span>
                          </div>
                          {/* Ponteira (Preta ou Vermelha para Faixa Preta) com Graus */}
                          <div
                            className="h-full w-28 sm:w-36 flex items-center justify-evenly px-2.5 border-l-2 border-black/30"
                            style={{ backgroundColor: tipColor }}
                          >
                            {stripes === 0 ? (
                              <span className="text-[9px] font-mono uppercase tracking-wider text-[#C4C6CC]">
                                Sem grau
                              </span>
                            ) : (
                              Array.from({ length: stripes }).map((_, i) => (
                                <span
                                  key={i}
                                  className="w-2 h-8 bg-[#F4F4F1] rounded-xs shadow-sm"
                                  title={`${i + 1}º Grau`}
                                />
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Linha do Tempo Visual das Graduações */}
                  <div className="relative pl-6 border-l-2 border-[#D9232E]/40 space-y-6">
                  {beltHistory.map((g: any) => (
                    <div key={g.id} className="relative">
                      <div
                        style={{ backgroundColor: g.ranks_config?.belt_color || "#FFF" }}
                        className="absolute -left-[31px] top-1.5 w-4 h-4 rounded-full border-2 border-[#18191C] shadow-md"
                      />
                      <div className="p-5 rounded-2xl bg-[#18191C] border border-[#3C4049] space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-bold text-sm text-[#F4F4F1] flex items-center space-x-2">
                                <span>{g.ranks_config?.rank_name}</span>
                                <span className="text-[10px] bg-[#25272D] text-[#F4F4F1] px-2 py-0.5 rounded-full border border-[#3C4049]">
                                  {g.stripes > 0 ? `${g.stripes}º Grau` : "Sem graus"}
                                </span>
                              </h4>
                              {g.isCurrent ? (
                                <span className="text-[10px] uppercase font-black tracking-wider px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700">
                                  Faixa Atual
                                </span>
                              ) : (
                                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-[#25272D] text-[#C4C6CC] border border-[#3C4049]">
                                  Faixa Anterior
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#C4C6CC] mt-1">
                              Promoção: <strong className="text-[#F4F4F1]">{new Date(g.graduation_date + "T12:00:00").toLocaleDateString("pt-BR")}</strong>
                              <span className="mx-2 text-[#525763]">&bull;</span>
                              Tempo nesta faixa: <strong className="text-cyan-300">{g.durationLabel}</strong>
                              {g.instructor_name && (
                                <>
                                  <span className="mx-2 text-[#525763]">&bull;</span>
                                  Mestre/Prof.: <strong className="text-[#F4F4F1]">{g.instructor_name}</strong>
                                </>
                              )}
                            </p>
                          </div>

                          <div className="flex items-center space-x-2 shrink-0">
                            {g.certificate_url && (
                              <a
                                href={g.certificate_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-[#FF4D58] hover:underline flex items-center space-x-1 font-semibold"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>Ver Certificado</span>
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteGraduation(g.id)}
                              className="p-1.5 rounded-lg bg-[#25272D] hover:bg-red-950/60 text-[#979BA6] hover:text-red-300 border border-[#3C4049] cursor-pointer"
                              title="Remover registro"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Carência CBJJ para a faixa atual */}
                        {g.requiredMonths > 0 && (
                          <div className="pt-2 border-t border-[#25272D] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                            <div className="flex items-center space-x-2">
                              <span className="text-[11px] text-[#C4C6CC]">Tempo de Carência CBJJ:</span>
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                g.metCarencia 
                                  ? "bg-emerald-950 text-emerald-300 border border-emerald-700" 
                                  : "bg-amber-950 text-amber-300 border border-amber-800"
                              }`}>
                                {g.metCarencia 
                                  ? `✓ Tempo Mínimo Cumprido (${g.totalMonths}/${g.requiredMonths} meses)` 
                                  : `⏳ Em Carência (${g.totalMonths}/${g.requiredMonths} meses - faltam ${Math.max(0, g.requiredMonths - g.totalMonths)} meses)`}
                              </span>
                            </div>
                            <span className="text-[10px] text-[#979BA6]">
                              Exigência oficial para aspiração ao próximo exame
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  </div>
                </div>
              )}
            </div>

            {/* Guia Oficial CBJJ - Exclusivo para Jiu-Jitsu */}
            {isJiuJitsuModality && (
              <div className="p-6 rounded-3xl bg-[#25272D]/60 border border-[#3C4049] space-y-3 text-xs text-zinc-300">
                <div className="flex items-center space-x-2 text-amber-400 font-bold">
                  <Compass className="w-4 h-4" />
                  <span>Requisitos de Carência Oficial CBJJ / IBJJF</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-2">
                  <div className="p-3 bg-[#18191C] rounded-xl border border-[#3C4049]">
                    <p className="font-bold text-white">Faixa Azul</p>
                    <p className="text-[11px] text-zinc-400 mt-1">Idade mín: 16 anos &bull; Carência: 2 anos</p>
                  </div>
                  <div className="p-3 bg-[#18191C] rounded-xl border border-[#3C4049]">
                    <p className="font-bold text-white">Faixa Roxa</p>
                    <p className="text-[11px] text-zinc-400 mt-1">Idade mín: 17 anos &bull; Carência: 1 ano e meio</p>
                  </div>
                  <div className="p-3 bg-[#18191C] rounded-xl border border-[#3C4049]">
                    <p className="font-bold text-white">Faixa Marrom</p>
                    <p className="text-[11px] text-zinc-400 mt-1">Idade mín: 18 anos &bull; Carência: 1 ano</p>
                  </div>
                  <div className="p-3 bg-[#18191C] rounded-xl border border-[#3C4049]">
                    <p className="font-bold text-white">Faixa Preta</p>
                    <p className="text-[11px] text-zinc-400 mt-1">Idade mín: 19 anos &bull; Graus: 3 anos p/ grau</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ABA: ANAMNESE & PESO OFICIAL CBJJ / IBJJF */}
        {activeTab === "anamnese" && (
          <div className="space-y-6">
            {/* Header da Aba */}
            <div className="p-6 rounded-3xl bg-[#25272D] border border-[#3C4049] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center space-x-2 text-rose-400">
                  <Scale className="w-5 h-5" />
                  <h3 className="font-bold text-white text-base">
                    {isJiuJitsuModality ? "Anamnese & Categoria Oficial CBJJ" : "Anamnese & Biometria do Atleta"}
                  </h3>
                </div>
                <p className="text-xs text-zinc-400 mt-1">
                  {isJiuJitsuModality
                    ? "Mantenha seu peso atualizado para saber instantaneamente sua divisão de idade por ano civil e a categoria oficial de peso com Kimono."
                    : "Mantenha seu peso atualizado para acompanhar sua categoria de combate e histórico de saúde no tatame."}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditingWeight(!isEditingWeight)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-slate-800 hover:bg-slate-700 border border-[#2E2E3C] flex items-center space-x-1.5 transition-all"
                >
                  <Scale className="w-3.5 h-3.5 text-rose-400" />
                  <span>{isEditingWeight ? "Cancelar Edição" : "Atualizar Meu Peso"}</span>
                </button>
              </div>
            </div>

            {/* Painel de Biometria & Categoria Oficial CBJJ */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Card 1: Peso Atual & Edição */}
              <div className="p-6 rounded-3xl bg-[#25272D] border border-[#3C4049] flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Peso do Atleta (com Kimono)</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-950 text-rose-400 border border-rose-800 font-bold">
                      Em Tempo Real
                    </span>
                  </div>

                  {isEditingWeight ? (
                    <form onSubmit={handleSaveAnamnese} className="space-y-3">
                      <div>
                        <label className="text-[11px] text-zinc-400 font-medium block mb-1">
                          Peso Atual (em kg):
                        </label>
                        <div className="relative">
                          <input
                            type="number"
                            step="0.1"
                            min="20"
                            max="200"
                            value={weightInputValue}
                            onChange={(e) => setWeightInputValue(e.target.value)}
                            className="w-full bg-[#18191C] border border-rose-500 rounded-xl px-4 py-2.5 text-lg font-black text-white focus:outline-none"
                            autoFocus
                          />
                          <span className="absolute right-4 top-3 text-xs text-zinc-400 font-bold">KG</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="submit"
                          disabled={isSavingAnamnese}
                          style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                          className="py-2 rounded-xl text-xs font-bold shadow-md hover:opacity-90 flex items-center justify-center space-x-1"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Salvar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setWeightInputValue(String(studentWeight));
                            setIsEditingWeight(false);
                          }}
                          className="py-2 rounded-xl text-xs font-semibold text-zinc-400 bg-slate-800 hover:text-white"
                        >
                          Cancelar
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div>
                      <div className="flex items-baseline space-x-2">
                        <span className="text-4xl font-black text-white">{studentWeight}</span>
                        <span className="text-sm font-bold text-zinc-400">kg</span>
                      </div>
                      <p className="text-xs text-zinc-400 mt-2">
                        Altura estimada: <strong className="text-white">{studentHeight} cm</strong> &bull; IMC:{" "}
                        <strong className="text-slate-200">
                          {(studentWeight / Math.pow(studentHeight / 100, 2)).toFixed(1)}
                        </strong>
                      </p>
                    </div>
                  )}
                </div>

                <div className="pt-4 mt-4 border-t border-[#3C4049]/80 text-[11px] text-zinc-400">
                  {isJiuJitsuModality
                    ? "Regra CBJJ: A pesagem oficial ocorre com Kimono completo e faixa devidamente amarrada."
                    : "Pesagem de referência do atleta para acompanhamento e graduação no tatame."}
                </div>
              </div>

              {/* Card 2: Categoria Oficial CBJJ / IBJJF */}
              <div className="p-6 rounded-3xl bg-[#25272D] border border-[#3C4049] md:col-span-2 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                        {isJiuJitsuModality ? "Enquadramento Oficial CBJJ / IBJJF" : "Enquadramento por Categoria de Peso"}
                      </span>
                    </div>
                    <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 font-bold">
                      {cbjjCategory.division}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-[#18191C] border border-[#3C4049]">
                      <span className="text-[10px] uppercase font-bold text-slate-500">Categoria de Peso</span>
                      <h4 className="text-xl font-black text-emerald-400 mt-0.5">{cbjjCategory.weightCategory}</h4>
                      <p className="text-xs text-zinc-400 mt-1">
                        Limite máximo: <strong className="text-white">{cbjjCategory.maxWeightLimit ? `${cbjjCategory.maxWeightLimit} kg` : "Sem limite (Pesadíssimo)"}</strong>
                      </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#18191C] border border-[#3C4049]">
                      <span className="text-[10px] uppercase font-bold text-slate-500">Divisão de Idade</span>
                      <h4 className="text-xl font-black text-white mt-0.5">{cbjjCategory.division}</h4>
                      <p className="text-xs text-zinc-400 mt-1">
                        Idade civil oficial: <strong className="text-emerald-400">{studentAge} anos</strong> ({new Date(studentBirthDate).getFullYear()})
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 p-3.5 rounded-2xl bg-[#18191C]/60 border border-[#3C4049] flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Activity className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span className="text-xs text-zinc-300">
                        Margem para o teto da categoria:{" "}
                        <strong className="text-white">
                          {cbjjCategory.differenceToLimit !== null
                            ? `${cbjjCategory.differenceToLimit > 0 ? "+" : ""}${cbjjCategory.differenceToLimit.toFixed(1)} kg`
                            : "Sem restrição de peso"}
                        </strong>
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-emerald-400">
                      {cbjjCategory.differenceToLimit !== null && cbjjCategory.differenceToLimit <= 0 ? "No Limite" : "Apto para Luta"}
                    </span>
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-[#3C4049]/80 text-[11px] text-zinc-400">
                  {isJiuJitsuModality
                    ? "Cálculo realizado de acordo com o Livro de Regras da CBJJ / IBJJF por ano de nascimento do atleta."
                    : "Enquadramento etário por ano civil de nascimento do praticante."}
                </div>
              </div>
            </div>

            {/* Card de Responsável Legal (Para Menores de 18 Anos / Kids) */}
            {isMinorAthlete && (
              <div className="p-6 rounded-3xl bg-[#25272D] border-2 border-amber-500/30">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2 text-amber-400">
                    <Baby className="w-5 h-5" />
                    <h4 className="font-bold text-white text-base">Responsável Legal Cadastrado (Atleta Menor de Idade)</h4>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-950 text-amber-300 border border-amber-700">
                    Obrigatório no Tatame
                  </span>
                </div>

                <p className="text-xs text-zinc-300 mb-4">
                  Conforme a política da academia e as diretrizes do TATAMER, todo atleta com menos de 18 anos possui um responsável legal registrado e vinculado a todas as atividades no tatame.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-3.5 bg-[#18191C] rounded-2xl border border-[#3C4049]">
                    <span className="text-[10px] font-bold uppercase text-slate-500">Nome do Responsável</span>
                    <p className="text-sm font-bold text-white mt-1">
                      {data?.student?.student_guardians?.[0]?.guardians?.app_users?.full_name ||
                        data?.student?.emergency_contact ||
                        data?.student?.guardian_name ||
                        loggedStudent?.guardianName ||
                        "Não informado"}
                    </p>
                    <span className="text-[10px] text-amber-400 font-semibold">
                      {data?.student?.student_guardians?.[0]?.guardians?.relationship_type ||
                        data?.student?.guardian_relationship ||
                        loggedStudent?.guardianRelationship ||
                        "Responsável Legal"}
                    </span>
                  </div>

                  <div className="p-3.5 bg-[#18191C] rounded-2xl border border-[#3C4049]">
                    <span className="text-[10px] font-bold uppercase text-slate-500">Telefone de Emergência</span>
                    <p className="text-sm font-bold text-white mt-1">
                      {data?.student?.student_guardians?.[0]?.guardians?.app_users?.phone ||
                        data?.student?.emergency_phone ||
                        data?.student?.guardian_phone ||
                        loggedStudent?.guardianPhone ||
                        "Não informado"}
                    </p>
                    <span className="text-[10px] text-emerald-400 font-semibold">Contato Direto WhatsApp</span>
                  </div>

                  <div className="p-3.5 bg-[#18191C] rounded-2xl border border-[#3C4049]">
                    <span className="text-[10px] font-bold uppercase text-slate-500">Documento / CPF</span>
                    <p className="text-sm font-bold text-white mt-1">
                      {data?.student?.student_guardians?.[0]?.guardians?.app_users?.cpf ||
                        data?.student?.guardian_cpf ||
                        loggedStudent?.guardianCpf ||
                        "Não informado"}
                    </p>
                    <span className="text-[10px] text-zinc-400 font-semibold">Validado na Matrícula</span>
                  </div>
                </div>
              </div>
            )}

            {/* Ficha Médica e Restrições Físicas */}
            <div className="p-6 rounded-3xl bg-[#25272D] border border-[#3C4049] space-y-4">
              <div className="flex items-center space-x-2 text-rose-400">
                <HeartPulse className="w-5 h-5" />
                <h4 className="font-bold text-white text-base">Ficha Médica & Restrições Físicas</h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-semibold text-zinc-400 block mb-1">Tipo Sanguíneo</label>
                  <select
                    value={bloodType}
                    onChange={(e) => setBloodType(e.target.value)}
                    className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-[#D9232E] font-bold"
                  >
                    <option value="O+">O Positivo (O+)</option>
                    <option value="O-">O Negativo (O-)</option>
                    <option value="A+">A Positivo (A+)</option>
                    <option value="A-">A Negativo (A-)</option>
                    <option value="B+">B Positivo (B+)</option>
                    <option value="B-">B Negativo (B-)</option>
                    <option value="AB+">AB Positivo (AB+)</option>
                    <option value="AB-">AB Negativo (AB-)</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-zinc-400 block mb-1">
                    Histórico Clínico, Alergias ou Restrições Articulares
                  </label>
                  <input
                    type="text"
                    value={medicalConditions}
                    onChange={(e) => setMedicalConditions(e.target.value)}
                    placeholder="Ex: Cirurgia de menisco no joelho direito em 2023. Asma leve controlada."
                    className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-[#D9232E]"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={handleSaveAnamnese}
                  disabled={isSavingAnamnese}
                  style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                  className="px-6 py-2.5 rounded-xl font-bold text-xs shadow-lg hover:scale-[1.02] transition-all flex items-center space-x-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Salvar Dados de Anamnese</span>
                </button>
              </div>
            </div>

            {/* Termo de Responsabilidade & Anamnese Touch */}
            <div className="p-6 rounded-3xl bg-[#25272D] border border-[#3C4049] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl">
              <div className="space-y-1">
                <div className="flex items-center space-x-2 text-rose-400 font-bold text-sm">
                  <FileText className="w-4 h-4" />
                  <span className="text-white">Termo de Responsabilidade & Anamnese Touch</span>
                </div>
                <p className="text-xs text-zinc-400">
                  Assine digitalmente na tela do seu dispositivo o termo oficial de ciência de riscos e responsabilidade desportiva no tatame.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsTouchSignatureModalOpen(true)}
                className="px-5 py-2.5 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/25 flex items-center space-x-2 cursor-pointer transition-all shrink-0 hover:scale-105"
              >
                <Edit2 className="w-4 h-4" />
                <span>Assinar Termo Touch</span>
              </button>
            </div>
          </div>
        )}

        {/* ABA: CHECK-IN TATAME (Realizado pelo Próprio Aluno) */}
        {activeTab === "checkin" && (
          <div className="p-6 rounded-3xl bg-[#25272D] border border-[#3C4049] space-y-6">
            <div>
              <div className="flex items-center space-x-2 text-emerald-400">
                <CheckCircle2 className="w-5 h-5" />
                <h3 className="font-bold text-white text-base">Check-in de Presença em Tatame</h3>
              </div>
              <p className="text-xs text-zinc-400 mt-1">
                O registro de presença é feito <strong>exclusivamente por você atleta</strong> neste painel. Conforme o regulamento, a liberação ocorre de <strong>24 horas antes do início da aula</strong> até <strong>3 horas após o término</strong>.
              </p>
            </div>

            {(data?.classes || []).length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">Nenhuma turma ativa na grade hoje.</p>
            ) : (
              <div className="space-y-4">
                {data.classes.map((cls: any) => {
                  const matchingAtt = (data?.attendances || []).find(
                    (att: any) => (att.classes?.name === cls.name || att.class_id === cls.id) && att.session_date === new Date().toISOString().split("T")[0]
                  );
                  const alreadyCheckedIn = !!matchingAtt;
                  const windowInfo = getCheckinWindowStatus(cls.class_schedules);

                  return (
                    <div
                      key={cls.id}
                      className="p-5 rounded-2xl bg-[#18191C] border border-[#3C4049] flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#2E2E3C] transition-all"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#1F2126] text-[#FF4D58] border border-[#3C4049]">
                            {cls.age_group} &bull; {cls.skill_level}
                          </span>
                          {alreadyCheckedIn ? (
                            <span className="text-[10px] font-bold text-emerald-300 bg-emerald-950/90 px-2.5 py-0.5 rounded border border-emerald-700 flex items-center space-x-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Presença Confirmada Hoje</span>
                            </span>
                          ) : (
                            <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded border flex items-center space-x-1 ${windowInfo.badgeClass}`}>
                              <Clock className="w-3.5 h-3.5" />
                              <span>{windowInfo.label}</span>
                            </span>
                          )}
                        </div>
                        <h4 className="text-base font-bold text-white mt-1.5">{cls.name}</h4>
                        <div className="flex flex-wrap gap-2 mt-2">
                          {(cls.class_schedules || []).map((sch: any, sIdx: number) => (
                            <span
                              key={sIdx}
                              className="text-[11px] font-medium text-zinc-300 bg-[#25272D] px-2.5 py-1 rounded-lg border border-[#3C4049] flex items-center space-x-1"
                            >
                              <Calendar className="w-3 h-3 text-zinc-400" />
                              <span>{daysOfWeek[sch.day_of_week]}: {sch.start_time.substring(0, 5)} às {sch.end_time.substring(0, 5)}</span>
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto shrink-0">
                        {alreadyCheckedIn ? (
                          <>
                            <button
                              disabled
                              className="w-full sm:w-auto justify-center px-4 py-2.5 rounded-xl text-xs font-bold bg-emerald-950/60 text-emerald-400 border border-emerald-800 cursor-default flex items-center space-x-1"
                            >
                              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                              <span>Check-in Realizado</span>
                            </button>
                            <button
                              onClick={() => setCheckinReceipt(matchingAtt || { className: cls.name, checked_in_at: new Date().toISOString() })}
                              className="w-full sm:w-auto text-center px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-[#2E2E3C] transition-all cursor-pointer"
                            >
                              Comprovante
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => handlePerformCheckin(cls.id)}
                            disabled={isCheckingIn || !windowInfo.canCheckin}
                            style={{
                              backgroundColor: windowInfo.canCheckin ? primaryColor : undefined,
                              color: windowInfo.canCheckin ? textColorOnPrimary : undefined,
                            }}
                            className={`w-full sm:w-auto justify-center px-6 py-2.5 rounded-xl text-xs font-bold shadow-lg transition-all flex items-center space-x-1.5 ${
                              windowInfo.canCheckin
                                ? "hover:scale-105 cursor-pointer"
                                : "bg-slate-800 text-slate-500 border border-[#2E2E3C] cursor-not-allowed opacity-60"
                            }`}
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>{isCheckingIn ? "Confirmando..." : "Fazer Check-in"}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ABA: MEUS DADOS CADASTRAIS (PERFIL DO ALUNO) */}
        {activeTab === "profile" && (
          <div className="space-y-6">
            <div className="p-6 rounded-3xl bg-[#25272D] border border-[#3C4049] space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#3C4049] pb-6">
                <div className="flex items-center space-x-3">
                  {studentPhotoUrl ? (
                    <div
                      style={{ borderColor: currentGraduation?.ranks_config?.belt_color || primaryColor }}
                      className="w-14 h-14 rounded-2xl overflow-hidden border-2 shadow-lg bg-[#18191C] shrink-0"
                    >
                      <img
                        src={studentPhotoUrl}
                        alt="Foto do Aluno"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                      <User className="w-6 h-6" />
                    </div>
                  )}
                  <div>
                    <h3 className="font-bold text-white text-base">Ficha Cadastral do Atleta</h3>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Seus dados pessoais, foto oficial, contatos e informações médicas registradas no tatame.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleOpenEditProfile}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/25 flex items-center justify-center space-x-2 transition-all cursor-pointer"
                >
                  <Edit2 className="w-4 h-4" />
                  <span>Editar Meus Dados</span>
                </button>
              </div>

              {/* Informações Pessoais */}
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-zinc-400 mb-3 flex items-center space-x-2">
                  <UserCheck className="w-4 h-4 text-rose-400" />
                  <span>Dados Pessoais & Contato</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  <div className="p-4 rounded-2xl bg-[#18191C] border border-[#3C4049]">
                    <span className="text-[11px] text-[#979BA6] block mb-1">Nome Completo</span>
                    <strong className="text-sm text-white font-bold block truncate">
                      {data?.student?.app_users?.full_name || loggedStudent?.fullName || "Não informado"}
                    </strong>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#18191C] border border-[#3C4049]">
                    <span className="text-[11px] text-[#979BA6] block mb-1">E-mail Cadastrado</span>
                    <strong className="text-sm text-white font-bold block truncate">
                      {data?.student?.app_users?.email || loggedStudent?.email || "Não informado"}
                    </strong>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#18191C] border border-[#3C4049]">
                    <span className="text-[11px] text-[#979BA6] block mb-1">Telefone / WhatsApp</span>
                    <strong className="text-sm text-white font-bold block">
                      {maskPhone(data?.student?.app_users?.phone || loggedStudent?.phone || "") || "Não informado"}
                    </strong>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#18191C] border border-[#3C4049]">
                    <span className="text-[11px] text-[#979BA6] block mb-1">Data de Nascimento</span>
                    <strong className="text-sm text-white font-bold block">
                      {studentBirthDate ? new Date(`${studentBirthDate}T12:00:00Z`).toLocaleDateString("pt-BR") : "Não informada"}
                    </strong>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#18191C] border border-[#3C4049]">
                    <span className="text-[11px] text-[#979BA6] block mb-1">Idade Oficial & Divisão CBJJ</span>
                    <strong className="text-sm text-cyan-300 font-bold block">
                      {studentAge} anos ({cbjjCategory.division})
                    </strong>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#18191C] border border-[#3C4049]">
                    <span className="text-[11px] text-[#979BA6] block mb-1">CPF do Aluno</span>
                    <strong className="text-sm text-white font-mono block">
                      {maskCpf(data?.student?.app_users?.cpf || loggedStudent?.cpf || "") || "Não informado"}
                    </strong>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#18191C] border border-[#3C4049]">
                    <span className="text-[11px] text-[#979BA6] block mb-1">Gênero / Sexo</span>
                    <strong className="text-sm text-white font-bold block capitalize">
                      {data?.student?.gender === "female"
                        ? "Feminino"
                        : data?.student?.gender === "male"
                        ? "Masculino"
                        : data?.student?.gender || "Não informado"}
                    </strong>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#18191C] border border-[#3C4049]">
                    <span className="text-[11px] text-[#979BA6] block mb-1">Status da Matrícula</span>
                    <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-950 text-emerald-400 border border-emerald-800">
                      <Check className="w-3 h-3" />
                      <span>Ativo</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Contatos de Emergência & Saúde */}
              <div className="pt-4 border-t border-[#3C4049]">
                <h4 className="text-xs font-black uppercase tracking-wider text-zinc-400 mb-3 flex items-center space-x-2">
                  <ShieldAlert className="w-4 h-4 text-amber-400" />
                  <span>Segurança, Emergência & Ficha Médica</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-4 rounded-2xl bg-[#18191C] border border-[#3C4049]">
                    <span className="text-[11px] text-[#979BA6] block mb-1">Contato de Emergência</span>
                    <strong className="text-sm text-white font-bold block">
                      {data?.student?.emergency_contact || "Não informado"}
                    </strong>
                    <span className="text-xs text-zinc-400 mt-1 block">
                      Telefone: {maskPhone(data?.student?.emergency_phone || "") || "Não informado"}
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#18191C] border border-[#3C4049]">
                    <span className="text-[11px] text-[#979BA6] block mb-1">Observações Médicas / Restrições</span>
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      {data?.student?.medical_notes || "Nenhuma restrição médica cadastrada."}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ABA 3: HISTÓRICO DE FREQUÊNCIA & AULAS AVULSAS EXTERNAS */}
        {activeTab === "attendance" && (
          <div className="p-6 rounded-3xl bg-[#25272D] border border-[#3C4049] space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-white text-base">Histórico de Presenças & Aulas no Tatame</h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Treinos realizados na sua academia e treinos externos / aulas avulsas em academias parceiras.
                </p>
              </div>

              <button
                onClick={() => setIsExternalModalOpen(true)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white border border-[#2E2E3C] flex items-center space-x-1.5 transition-all self-start sm:self-center"
              >
                <Plus className="w-3.5 h-3.5 text-cyan-400" />
                <span>Registrar Aula em Outra Academia</span>
              </button>
            </div>

            {(data?.attendances || []).length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">Nenhuma presença registrada ainda.</p>
            ) : (
              <div className="space-y-2">
                {data.attendances.map((att: any) => (
                  <div
                    key={att.id}
                    className="p-3.5 rounded-xl bg-[#18191C] border border-[#3C4049] flex items-center justify-between"
                  >
                    <div className="flex items-center space-x-3">
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 ${att.is_external ? "text-cyan-400" : "text-emerald-400"}`}
                      />
                      <div>
                        <div className="flex items-center space-x-2">
                          <p className="text-xs font-bold text-white">
                            {att.is_external
                              ? `Treino Externo: ${att.external_academy_name}`
                              : att.classes?.name || "Treino Regular"}
                          </p>
                          {att.is_external && (
                            <span className="text-[10px] font-bold text-cyan-400 bg-cyan-950/80 px-2 py-0.2 rounded border border-cyan-800">
                              Aula Avulsa / Visitante
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-zinc-400">
                          {att.is_external
                            ? `Instrutor: ${att.external_instructor || "Professor Local"} &bull; ${att.external_location || ""}`
                            : att.classes?.modalities?.name || "Jiu-Jitsu"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2 shrink-0">
                      <span className="text-xs text-zinc-300 font-medium mr-1">
                        {new Date(att.session_date).toLocaleDateString("pt-BR")}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleOpenEditAttendance(att)}
                        title="Editar registro de treino"
                        className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAttendance(att.id)}
                        disabled={isDeletingAttendanceId === att.id}
                        title="Excluir treino"
                        className="p-1.5 rounded-lg bg-rose-950/40 hover:bg-rose-900 border border-rose-800/60 text-rose-300 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ABA 4: FATURAS & PIX */}
        {activeTab === "financial" && (() => {
          const allInvoices = data?.invoices || [];
          const nowYm = new Date().toISOString().slice(0, 7);
          const currentMonthInvoices = allInvoices.filter((inv: any) => String(inv.due_date || "").startsWith(nowYm));

          // Agrupa faturas por competência (YYYY-MM)
          const groupedByMonth = new Map<string, any[]>();
          allInvoices.forEach((inv: any) => {
            const ym = String(inv.due_date || "").slice(0, 7) || "sem-data";
            const list = groupedByMonth.get(ym) || [];
            list.push(inv);
            groupedByMonth.set(ym, list);
          });
          const sortedCompetences = Array.from(groupedByMonth.entries()).sort((a, b) => b[0].localeCompare(a[0]));

          const renderStatusBadge = (status: string) => {
            if (status === "paid") {
              return (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-950 text-emerald-300 border border-emerald-700 inline-flex items-center space-x-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Paga / Quitada</span>
                </span>
              );
            }
            if (status === "overdue") {
              return (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-950 text-rose-300 border border-rose-700 inline-flex items-center space-x-1">
                  <AlertCircle className="w-3 h-3" />
                  <span>Vencida</span>
                </span>
              );
            }
            if (status === "cancelled") {
              return (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-zinc-800 text-[#C4C6CC] border border-zinc-600 inline-flex items-center space-x-1">
                  <X className="w-3 h-3" />
                  <span>Cancelada</span>
                </span>
              );
            }
            return (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-950 text-amber-300 border border-amber-700 inline-flex items-center space-x-1">
                <Clock className="w-3 h-3" />
                <span>Pendente</span>
              </span>
            );
          };

          const formatCompetenceLabel = (ym: string) => {
            if (!ym.includes("-")) return ym;
            const [yr, mo] = ym.split("-");
            const label = new Date(Number(yr), Number(mo) - 1, 1).toLocaleString("pt-BR", { month: "long", year: "numeric" });
            return label.charAt(0).toUpperCase() + label.slice(1);
          };

          return (
            <div className="space-y-6">
              {/* Destaque automático da mensalidade do mês atual (quando houver cobrança cadastrada) */}
              {currentMonthInvoices.length > 0 && (
                <div className="p-6 rounded-3xl bg-[#25272D] border-2 border-[#D9232E]/60 space-y-4 shadow-xl">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#FF4D58]">
                        Competência Atual &bull; {formatCompetenceLabel(nowYm)}
                      </span>
                      <h3 className="font-black text-[#F4F4F1] text-base mt-0.5">Mensalidade do Mês</h3>
                    </div>
                    <CreditCard className="w-6 h-6 text-[#FF4D58]" />
                  </div>

                  <div className="space-y-3">
                    {currentMonthInvoices.map((inv: any) => (
                      <div key={inv.id} className="p-4 rounded-2xl bg-[#18191C] border border-[#3C4049] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-black text-lg text-[#F4F4F1]">{formatCurrency(Number(inv.amount))}</span>
                            {renderStatusBadge(inv.status)}
                          </div>
                          <p className="text-xs text-[#C4C6CC] mt-1">
                            Vencimento: <strong>{new Date(inv.due_date + "T12:00:00").toLocaleDateString("pt-BR")}</strong>
                            {inv.notes && ` • ${inv.notes}`}
                          </p>
                        </div>

                        <div className="flex items-center space-x-2 self-end sm:self-center">
                          <button
                            type="button"
                            onClick={() => setSelectedInvoiceDetail(inv)}
                            className="px-3 py-2 rounded-xl text-xs font-semibold bg-[#25272D] hover:bg-[#2F3239] text-[#F4F4F1] border border-[#3C4049] cursor-pointer"
                          >
                            Detalhes
                          </button>
                          {inv.status !== "cancelled" && (
                            <button
                              type="button"
                              onClick={() => handleOpenPixModal(inv.id)}
                              style={{
                                backgroundColor: inv.status === "paid" ? "#25272D" : primaryColor,
                                color: inv.status === "paid" ? "#F4F4F1" : textColorOnPrimary,
                              }}
                              className="px-4 py-2 rounded-xl text-xs font-bold shadow-lg flex items-center space-x-1.5 border border-[#3C4049] cursor-pointer"
                            >
                              <QrCode className="w-3.5 h-3.5" />
                              <span>{inv.status === "paid" ? "Ver PIX" : "Pagar via PIX"}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Histórico Completo Organizado por Competência */}
              <div className="p-6 rounded-3xl bg-[#25272D] border border-[#3C4049] space-y-5">
                <div>
                  <h3 className="font-bold text-[#F4F4F1] text-base">Minhas Faturas & Histórico por Competência</h3>
                  <p className="text-xs text-[#C4C6CC] mt-0.5">
                    Consulte todas as mensalidades organizadas por mês/ano, status e QR Code PIX oficial da academia.
                  </p>
                </div>

                {allInvoices.length === 0 ? (
                  <p className="text-xs text-[#C4C6CC] py-8 text-center">Nenhuma mensalidade registrada para você até o momento.</p>
                ) : (
                  <div className="space-y-5">
                    {sortedCompetences.map(([ym, list]) => (
                      <div key={ym} className="space-y-2.5">
                        <div className="flex items-center justify-between border-b border-[#3C4049] pb-1.5">
                          <h4 className="text-xs font-black uppercase tracking-wider text-[#C4C6CC]">
                            {formatCompetenceLabel(ym)}
                          </h4>
                          <span className="text-[11px] font-mono text-[#979BA6]">{list.length} cobrança(s)</span>
                        </div>

                        {list.map((inv: any) => (
                          <div
                            key={inv.id}
                            className="p-4 rounded-2xl bg-[#18191C] border border-[#3C4049] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold text-sm text-[#F4F4F1]">{formatCurrency(Number(inv.amount))}</span>
                                {renderStatusBadge(inv.status)}
                              </div>
                              <p className="text-xs text-[#C4C6CC] mt-1">
                                Vencimento: {new Date(inv.due_date + "T12:00:00").toLocaleDateString("pt-BR")}
                                {inv.paid_at && ` • Quitado em ${new Date(inv.paid_at).toLocaleDateString("pt-BR")}`}
                                {inv.notes && ` • ${inv.notes}`}
                              </p>
                            </div>

                            <div className="flex items-center space-x-2 self-end sm:self-center">
                              <button
                                type="button"
                                onClick={() => setSelectedInvoiceDetail(inv)}
                                className="px-3 py-2 rounded-xl text-xs font-semibold bg-[#25272D] hover:bg-[#2F3239] text-[#C4C6CC] hover:text-white border border-[#3C4049] cursor-pointer"
                              >
                                Detalhes
                              </button>
                              {inv.status !== "cancelled" && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenPixModal(inv.id)}
                                  style={{
                                    backgroundColor: inv.status === "paid" ? "#25272D" : primaryColor,
                                    color: inv.status === "paid" ? "#C4C6CC" : textColorOnPrimary,
                                  }}
                                  className="px-4 py-2 rounded-xl text-xs font-bold shadow-lg flex items-center space-x-1.5 hover:scale-105 transition-all border border-[#3C4049] cursor-pointer"
                                >
                                  <QrCode className="w-3.5 h-3.5" />
                                  <span>{inv.status === "paid" ? "Ver QR Code PIX" : "Pagar via PIX"}</span>
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* ABA 5: TÉCNICAS */}
        {activeTab === "techniques" && (
          <div className="p-6 rounded-3xl bg-[#25272D] border border-[#3C4049] space-y-4">
            <h3 className="font-bold text-white text-base">Biblioteca Técnica do Tatame</h3>
            {techniques.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">Nenhuma técnica cadastrada no currículo ainda.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {techniques.map((tech) => (
                  <div key={tech.id} className="p-4 rounded-2xl bg-[#18191C] border border-[#3C4049]">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#1F2126] text-[#FF4D58] border border-[#3C4049]">
                      {tech.category}
                    </span>
                    <h4 className="font-bold text-sm text-white mt-2">{tech.title}</h4>
                    {tech.description && <p className="text-xs text-zinc-400 mt-1">{tech.description}</p>}
                    {tech.video_url && (
                      <a
                        href={tech.video_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex items-center space-x-1.5 text-xs text-red-400 hover:text-red-300 font-semibold"
                      >
                        <Video className="w-3.5 h-3.5" />
                        <span>Assistir Aula em Vídeo</span>
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ABA 6: MURAL */}
        {activeTab === "announcements" && (
          <div className="p-6 rounded-3xl bg-[#25272D] border border-[#3C4049] space-y-4">
            <h3 className="font-bold text-white text-base">Mural de Avisos & Seminários</h3>
            {announcements.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">Nenhum aviso no momento.</p>
            ) : (
              <div className="space-y-3">
                {announcements.map((ann) => (
                  <div key={ann.id} className="p-4 rounded-2xl bg-[#18191C] border border-[#3C4049]">
                    <h4 className="font-bold text-sm text-white">{ann.title}</h4>
                    <p className="text-xs text-zinc-300 mt-1 whitespace-pre-line">{ann.content}</p>
                    <span className="text-[10px] text-slate-500 mt-2 block">
                      Publicado em {new Date(ann.created_at).toLocaleDateString("pt-BR")}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Barra de Navegação Inferior Nativa do PWA (Mobile Bottom Navigation) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0C0C0F]/95 backdrop-blur-xl border-t border-[#3C4049] px-2 py-1.5 shadow-2xl">
        <div className="grid grid-cols-5 items-center justify-around text-center">
          {[
            { id: "dashboard", label: "Início", icon: <Home className="w-5 h-5 mx-auto" /> },
            { id: "checkin", label: "Check-in", icon: <CheckCircle2 className="w-5 h-5 mx-auto" /> },
            { id: "journey", label: "Jornada", icon: <Award className="w-5 h-5 mx-auto" /> },
            { id: "financial", label: "Faturas", icon: <CreditCard className="w-5 h-5 mx-auto" /> },
            { id: "announcements", label: "Mural", icon: <Bell className="w-5 h-5 mx-auto" />, badge: announcements.length > 0 ? announcements.length : undefined },
          ].map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id as any)}
                className={`py-1 px-1 rounded-xl flex flex-col items-center justify-center transition-all cursor-pointer relative ${
                  isActive ? "text-[#FF4D58] font-black" : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <div className="relative">
                  {item.icon}
                  {item.badge && (
                    <span className="absolute -top-1 -right-2 px-1.5 py-0.2 rounded-full text-[9px] font-black bg-[#D9232E] text-white">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="text-[10px] mt-0.5 tracking-tight font-medium">{item.label}</span>
                {isActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#D9232E] mt-0.5"></span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* MODAL: CADASTRAR GRADUAÇÃO (JORNADA CBJJ) */}
      {isJourneyModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl max-w-md w-full p-5 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-black text-white mb-1">Cadastrar Minha Graduação</h3>
            <p className="text-xs text-zinc-400 mb-4">
              Informe sua faixa atual conforme as diretrizes oficiais da CBJJ / IBJJF.
            </p>

            <form onSubmit={handleSaveJourney} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Faixa Oficial *</label>
                <select
                  required
                  className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                  value={journeyForm.rankId}
                  onChange={(e) => setJourneyForm({ ...journeyForm, rankId: e.target.value })}
                >
                  {(data?.availableRanks || []).map((r: any) => (
                    <option key={r.id} value={r.id}>
                      {r.rank_name} (Ordem: {r.order_index})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Graus na Faixa (0 a 4)</label>
                <select
                  className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                  value={journeyForm.stripes}
                  onChange={(e) => setJourneyForm({ ...journeyForm, stripes: Number(e.target.value) })}
                >
                  <option value={0}>Sem Graus (Lisa)</option>
                  <option value={1}>1º Grau</option>
                  <option value={2}>2º Grau</option>
                  <option value={3}>3º Grau</option>
                  <option value={4}>4º Grau</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Data da Graduação</label>
                <input
                  type="date"
                  className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                  value={journeyForm.graduationDate}
                  onChange={(e) => setJourneyForm({ ...journeyForm, graduationDate: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Mestre / Professor Responsável</label>
                <input
                  type="text"
                  placeholder="Ex: Professor Responsável"
                  className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                  value={journeyForm.instructorName}
                  onChange={(e) => setJourneyForm({ ...journeyForm, instructorName: e.target.value })}
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsJourneyModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingJourney}
                  style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                  className="px-6 py-2 rounded-xl text-xs font-bold shadow-lg disabled:opacity-50"
                >
                  {isSavingJourney ? "Salvando..." : "Gravar Graduação"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: REGISTRAR TREINO EXTERNO / AULA AVULSA */}
      {isExternalModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl max-w-md w-full p-5 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-black text-white mb-1">Registrar Treino em Outra Academia</h3>
            <p className="text-xs text-zinc-400 mb-4">
              Contabilize aulas avulsas, Open Mats e intercâmbios em seu tempo de tatame.
            </p>

            <form onSubmit={handleSaveExternalTraining} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Nome da Academia Visitada *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Alliance BJJ, Gracie Barra, etc."
                  className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                  value={externalForm.externalAcademyName}
                  onChange={(e) => setExternalForm({ ...externalForm, externalAcademyName: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Professor Responsável</label>
                  <input
                    type="text"
                    placeholder="Faixa Preta do treino"
                    className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                    value={externalForm.externalInstructor}
                    onChange={(e) => setExternalForm({ ...externalForm, externalInstructor: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Cidade / Estado</label>
                  <input
                    type="text"
                    placeholder="Ex: Santos / SP"
                    className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                    value={externalForm.externalLocation}
                    onChange={(e) => setExternalForm({ ...externalForm, externalLocation: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Data do Treino</label>
                <input
                  type="date"
                  className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                  value={externalForm.sessionDate}
                  onChange={(e) => setExternalForm({ ...externalForm, sessionDate: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Anotações do Treino</label>
                <textarea
                  rows={2}
                  placeholder="Ex: Treino de passagens de guarda emborcando e 5 rounds de rola."
                  className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-4 py-2 text-xs text-white focus:outline-none"
                  value={externalForm.notes}
                  onChange={(e) => setExternalForm({ ...externalForm, notes: e.target.value })}
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsExternalModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingExternal}
                  style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                  className="px-6 py-2 rounded-xl text-xs font-bold shadow-lg disabled:opacity-50"
                >
                  {isSavingExternal ? "Registrando..." : "Registrar Treino"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: DETALHES DA COBRANÇA */}
      {selectedInvoiceDetail && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#3C4049]">
              <h3 className="text-lg font-black text-[#F4F4F1]">Detalhes da Cobrança</h3>
              <button onClick={() => setSelectedInvoiceDetail(null)} className="text-[#C4C6CC] hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-[#18191C] border border-[#3C4049] rounded-2xl p-4 space-y-2 text-xs text-[#C4C6CC]">
              <p><strong>Academia:</strong> {data?.tenant?.trade_name}</p>
              <p><strong>Valor:</strong> <span className="text-[#F4F4F1] font-bold">{formatCurrency(Number(selectedInvoiceDetail.amount))}</span></p>
              <p><strong>Competência:</strong> {String(selectedInvoiceDetail.due_date || "").slice(0, 7)}</p>
              <p><strong>Vencimento:</strong> {new Date(selectedInvoiceDetail.due_date + "T12:00:00").toLocaleDateString("pt-BR")}</p>
              <p><strong>Status:</strong> {selectedInvoiceDetail.status}</p>
              {selectedInvoiceDetail.paid_at && (
                <p><strong>Pago em:</strong> {new Date(selectedInvoiceDetail.paid_at).toLocaleDateString("pt-BR")}</p>
              )}
              {selectedInvoiceDetail.payment_method && (
                <p><strong>Método:</strong> {selectedInvoiceDetail.payment_method}</p>
              )}
              {selectedInvoiceDetail.notes && (
                <p><strong>Descrição:</strong> {selectedInvoiceDetail.notes}</p>
              )}
            </div>
            <div className="flex justify-end space-x-2">
              {selectedInvoiceDetail.status !== "cancelled" && (
                <button
                  type="button"
                  onClick={() => {
                    const id = selectedInvoiceDetail.id;
                    setSelectedInvoiceDetail(null);
                    handleOpenPixModal(id);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#D9232E] hover:bg-[#B51A24] text-[#F4F4F1] text-xs font-bold cursor-pointer"
                >
                  Abrir PIX
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedInvoiceDetail(null)}
                className="px-4 py-2 rounded-xl bg-[#1F2126] text-[#C4C6CC] hover:text-white border border-[#3C4049] text-xs font-semibold cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: PIX */}
      {isPixModalOpen && currentPixData && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl max-w-md w-full p-5 sm:p-8 shadow-2xl text-center max-h-[90vh] overflow-y-auto">
            <QrCode className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
            <h3 className="text-xl font-black text-[#F4F4F1]">Pagamento via PIX</h3>
            <p className="text-xs text-[#C4C6CC] mt-1 mb-4">
              {currentPixData.academyName || data?.tenant?.trade_name} &bull; Valor:{" "}
              <strong className="text-[#F4F4F1] text-sm">{formatCurrency(Number(currentPixData.amount || 0))}</strong>
            </p>

            {!currentPixData.hasPixConfigured ? (
              <div className="p-5 rounded-2xl bg-amber-950/40 border border-amber-600/50 text-amber-200 text-xs space-y-2 mb-4 text-left">
                <p className="font-bold flex items-center space-x-1.5">
                  <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Chave PIX não configurada pela academia</span>
                </p>
                <p className="leading-relaxed">
                  {currentPixData.message || "Esta academia ainda não cadastrou uma chave PIX para recebimento. Entre em contato com a recepção."}
                </p>
              </div>
            ) : (
              <>
                <div className="inline-block mx-auto mb-4">
                  {currentPixData.customQrCodeUrl ? (
                    <div className="bg-white p-4 rounded-2xl shadow-xl">
                      <img
                        src={currentPixData.customQrCodeUrl}
                        alt="QR Code PIX da Academia"
                        className="w-48 h-48 object-contain"
                      />
                    </div>
                  ) : currentPixData.pixCopyAndPaste ? (
                    <QRCodeDisplay
                      value={currentPixData.pixCopyAndPaste}
                      size={200}
                      showCopyButton={false}
                    />
                  ) : null}
                </div>

                <div className="text-left bg-[#18191C] p-4 rounded-xl border border-[#3C4049] text-xs text-[#C4C6CC] space-y-2 mb-4">
                  <p>Academia / Favorecido: <strong className="text-[#F4F4F1]">{currentPixData.receiverName}</strong></p>
                  {currentPixData.pixKey && (
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#3C4049]">
                      <div className="min-w-0">
                        <span className="text-[11px] text-[#979BA6] block">Chave PIX da Academia:</span>
                        <strong className="text-emerald-300 font-mono break-all">{currentPixData.pixKey}</strong>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(currentPixData.pixKey, "key")}
                        className="px-3 py-1.5 rounded-lg bg-[#25272D] hover:bg-[#2F3239] border border-[#3C4049] text-[#F4F4F1] text-[11px] font-bold shrink-0 flex items-center space-x-1 cursor-pointer"
                      >
                        {copiedPixKind === "key" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedPixKind === "key" ? "Copiada!" : "Copiar Chave"}</span>
                      </button>
                    </div>
                  )}
                </div>

                {currentPixData.pixCopyAndPaste && (
                  <button
                    type="button"
                    onClick={() => copyToClipboard(currentPixData.pixCopyAndPaste, "payload")}
                    style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                    className="w-full py-3 rounded-xl font-bold text-xs shadow-lg flex items-center justify-center space-x-2 hover:scale-[1.02] transition-all cursor-pointer"
                  >
                    {copiedPixKind === "payload" ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedPixKind === "payload" ? "Código PIX Copia e Cola copiado!" : "Copiar Código Copia e Cola"}</span>
                  </button>
                )}
              </>
            )}

            <button
              type="button"
              onClick={() => setIsPixModalOpen(false)}
              className="mt-4 px-6 py-2 rounded-xl text-xs font-semibold text-[#C4C6CC] hover:text-white cursor-pointer"
            >
              Fechar
            </button>
          </div>
        </div>
      )}

      {/* MODAL: COMPROVANTE DIGITAL DE CHECK-IN PELO ATLETA */}
      {checkinReceipt && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#25272D] border-2 border-emerald-500 rounded-3xl max-w-md w-full p-5 sm:p-8 shadow-2xl text-center relative overflow-hidden max-h-[90vh] overflow-y-auto">
            <div className="w-16 h-16 rounded-full bg-emerald-950 border-2 border-emerald-500 mx-auto flex items-center justify-center mb-4 text-emerald-400 shadow-lg">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800">
              Check-in Autônomo Confirmado
            </span>

            <h3 className="text-xl font-black text-white mt-3">Comprovante de Presença Digital</h3>
            <p className="text-xs text-zinc-400 mt-1">
              Registro oficial de tatame regido pelas normas CBJJ / IBJJF
            </p>

            <div className="my-6 p-4 rounded-2xl bg-[#18191C] border border-[#3C4049] text-left text-xs space-y-2">
              <div className="flex justify-between border-b border-slate-900 pb-1.5">
                <span className="text-zinc-400">Atleta:</span>
                <strong className="text-white">{data?.student?.app_users?.full_name || loggedStudent?.fullName}</strong>
              </div>
              <div className="flex justify-between border-b border-slate-900 pb-1.5">
                <span className="text-zinc-400">Academia:</span>
                <strong className="text-white">{data?.tenant?.trade_name || slug.toUpperCase()}</strong>
              </div>
              <div className="flex justify-between border-b border-slate-900 pb-1.5">
                <span className="text-zinc-400">Turma:</span>
                <strong className="text-emerald-400">{checkinReceipt.classes?.name || checkinReceipt.className || "Treino no Tatame"}</strong>
              </div>
              <div className="flex justify-between border-b border-slate-900 pb-1.5">
                <span className="text-zinc-400">Data e Hora:</span>
                <strong className="text-white">{new Date(checkinReceipt.checked_in_at || Date.now()).toLocaleString("pt-BR")}</strong>
              </div>
              <div className="flex justify-between border-b border-slate-900 pb-1.5">
                <span className="text-zinc-400">Método de Registro:</span>
                <span className="text-emerald-300 font-bold">Painel do Aluno (Autônomo)</span>
              </div>
              <div className="flex justify-between pt-1">
                <span className="text-zinc-400">Código de Validação:</span>
                <code className="text-[11px] font-mono text-cyan-400">{checkinReceipt.checkinCode || `FC-${Date.now().toString(36).toUpperCase()}`}</code>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCheckinReceipt(null)}
              style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
              className="w-full py-3.5 rounded-xl font-bold text-xs shadow-lg hover:scale-[1.02] transition-all cursor-pointer"
            >
              Confirmar & Voltar ao Painel
            </button>
          </div>
        </div>
      )}

      {/* MODAL: EDITAR MEUS DADOS CADASTRAIS (PERFIL DO ALUNO) */}
      {isEditProfileOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl relative my-6 text-left max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-[#3C4049] shrink-0">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">Editar Meus Dados Cadastrais</h3>
                  <p className="text-xs text-zinc-400">Atualize suas informações de contato, idade e saúde</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditProfileOpen(false)}
                className="text-zinc-400 hover:text-white p-2 rounded-xl hover:bg-[#1E1E26] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {profileError && (
              <div className="my-3 p-3 rounded-xl bg-red-950/50 border border-red-500/50 text-red-200 text-xs">
                {profileError}
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="overflow-y-auto pr-1 flex-1 py-4 space-y-4">
              {/* Foto de Perfil do Aluno com Upload */}
              <div className="p-4 rounded-2xl bg-[#18191C] border border-[#3C4049] flex flex-col sm:flex-row items-center gap-4">
                <div className="relative group shrink-0">
                  {profileForm.photoUrl ? (
                    <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-rose-500 shadow-md bg-black">
                      <img
                        src={profileForm.photoUrl}
                        alt="Foto do Aluno"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-20 h-20 rounded-2xl bg-[#25272D] border-2 border-dashed border-[#2E2E3C] flex flex-col items-center justify-center text-[#979BA6]">
                      <User className="w-8 h-8 text-[#979BA6] mb-0.5" />
                      <span className="text-[10px]">Sem foto</span>
                    </div>
                  )}
                  {profileForm.photoUrl && (
                    <button
                      type="button"
                      onClick={() => setProfileForm((prev) => ({ ...prev, photoUrl: "" }))}
                      title="Remover foto"
                      className="absolute -top-1.5 -right-1.5 p-1 rounded-full bg-red-600 hover:bg-red-500 text-white shadow-md cursor-pointer transition-transform hover:scale-110"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <div className="flex-1 text-center sm:text-left space-y-1.5">
                  <label className="block text-xs font-bold text-white">Foto Oficial do Atleta</label>
                  <p className="text-[11px] text-zinc-400">
                    Utilizada na sua carteirinha digital, chamadas de tatame e certificados CBJJ.
                  </p>
                  <div className="flex items-center justify-center sm:justify-start gap-2 pt-1">
                    <label className="px-3.5 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-300 text-xs font-bold cursor-pointer transition-colors flex items-center space-x-1.5">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{profileForm.photoUrl ? "Alterar Foto" : "Fazer Upload da Foto"}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handlePhotoUpload}
                      />
                    </label>

                    {profileForm.photoUrl && (
                      <button
                        type="button"
                        onClick={() => setProfileForm((prev) => ({ ...prev, photoUrl: "" }))}
                        className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-red-400 text-xs font-medium transition-colors cursor-pointer"
                      >
                        Remover
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Nome Completo *</label>
                <input
                  type="text"
                  required
                  className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#D9232E]"
                  value={profileForm.fullName}
                  onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                  placeholder="Seu nome completo"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">E-mail *</label>
                  <input
                    type="email"
                    required
                    className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#D9232E]"
                    value={profileForm.email}
                    onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                    placeholder="seuemail@exemplo.com"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Telefone / WhatsApp</label>
                  <input
                    type="text"
                    className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#D9232E]"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: maskPhone(e.target.value) })}
                    placeholder="(00) 00000-0000"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Data de Nascimento *</label>
                  <input
                    type="date"
                    required
                    className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#D9232E]"
                    value={profileForm.birthDate}
                    onChange={(e) => setProfileForm({ ...profileForm, birthDate: e.target.value })}
                  />
                  {profileForm.birthDate && (
                    <span className="text-[10px] text-cyan-400 mt-1 block">
                      Idade calculada: {CBJJService.calculateCBJJAge(profileForm.birthDate)} anos
                    </span>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">CPF</label>
                  <input
                    type="text"
                    className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#D9232E]"
                    value={profileForm.cpf}
                    onChange={(e) => setProfileForm({ ...profileForm, cpf: maskCpf(e.target.value) })}
                    placeholder="000.000.000-00"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Gênero / Sexo</label>
                  <select
                    className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#D9232E]"
                    value={profileForm.gender}
                    onChange={(e) => setProfileForm({ ...profileForm, gender: e.target.value })}
                  >
                    <option value="male">Masculino</option>
                    <option value="female">Feminino</option>
                    <option value="other">Outro</option>
                    <option value="prefer_not_to_say">Não informar</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 border-t border-[#3C4049] space-y-3">
                <h4 className="text-xs font-bold text-zinc-300 flex items-center space-x-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                  <span>Contato de Emergência</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1">Nome do Contato</label>
                    <input
                      type="text"
                      className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#D9232E]"
                      value={profileForm.emergencyContact}
                      onChange={(e) => setProfileForm({ ...profileForm, emergencyContact: e.target.value })}
                      placeholder="Ex: Mãe, Pai, Cônjuge"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1">Telefone de Emergência</label>
                    <input
                      type="text"
                      className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#D9232E]"
                      value={profileForm.emergencyPhone}
                      onChange={(e) => setProfileForm({ ...profileForm, emergencyPhone: maskPhone(e.target.value) })}
                      placeholder="(00) 00000-0000"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-[#3C4049] space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-zinc-300 flex items-center space-x-1.5">
                    <Lock className="w-3.5 h-3.5 text-rose-400" />
                    <span>Segurança & Senha de Acesso</span>
                  </h4>
                  <span className="text-[10px] text-zinc-400">Opcional</span>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1">
                    Nova Senha de Acesso (deixe em branco para manter a atual)
                  </label>
                  <div className="relative">
                    <input
                      type={showEditProfilePassword ? "text" : "password"}
                      minLength={6}
                      className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl pl-3.5 pr-10 py-2 text-xs text-white focus:outline-none focus:border-[#D9232E] placeholder-zinc-500"
                      value={profileForm.newPassword}
                      onChange={(e) => setProfileForm({ ...profileForm, newPassword: e.target.value })}
                      placeholder="Mínimo 6 caracteres para trocar sua senha"
                    />
                    <button
                      type="button"
                      onClick={() => setShowEditProfilePassword(!showEditProfilePassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                      title={showEditProfilePassword ? "Ocultar senha" : "Exibir senha"}
                    >
                      {showEditProfilePassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-[#3C4049]">
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Observações Médicas / Restrições ou Alergias
                </label>
                <textarea
                  rows={2}
                  className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#D9232E]"
                  value={profileForm.medicalNotes}
                  onChange={(e) => setProfileForm({ ...profileForm, medicalNotes: e.target.value })}
                  placeholder="Ex: Alergia a medicamentos, asma, cirurgia anterior no ombro..."
                />
              </div>

              <div className="pt-3 flex items-center justify-end space-x-3 border-t border-[#3C4049]">
                <button
                  type="button"
                  onClick={() => setIsEditProfileOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#2E2E3C] text-xs font-semibold text-zinc-300 hover:bg-[#1A1A22] transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingProfile}
                  style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold shadow-lg disabled:opacity-50 flex items-center space-x-1.5 transition-all cursor-pointer hover:brightness-110"
                >
                  {isSavingProfile ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  )}
                  <span>Salvar Meus Dados</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ASSINATURA TOUCH DO TERMO DE RESPONSABILIDADE */}
      <TouchSignatureModal
        isOpen={isTouchSignatureModalOpen}
        onClose={() => setIsTouchSignatureModalOpen(false)}
        slug={slug}
        studentId={loggedStudent?.id || data?.student?.id || "demo"}
        studentName={data?.student?.app_users?.full_name || loggedStudent?.fullName || "Atleta do Tatame"}
        academyName={data?.tenant?.trade_name || "Academia"}
        onSuccess={() => {
          setActionFeedback("Termo de responsabilidade assinado digitalmente com sucesso!");
          loadStudentData(loggedStudent?.id);
        }}
      />

      {/* MODAL: EDITAR REGISTRO DE TREINO / AULA */}
      {isEditAttendanceOpen && editingAttendance && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#25272D] border border-[#3C4049] rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#3C4049] mb-4">
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <Edit2 className="w-4 h-4 text-cyan-400" />
                <span>Editar Registro de Treino</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsEditAttendanceOpen(false)}
                className="text-zinc-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditAttendance} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Data da Aula *</label>
                <input
                  type="date"
                  required
                  value={editingAttendance.sessionDate}
                  onChange={(e) => setEditingAttendance({ ...editingAttendance, sessionDate: e.target.value })}
                  className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              {editingAttendance.isExternal && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">Academia Visitada *</label>
                    <input
                      type="text"
                      required
                      value={editingAttendance.externalAcademyName}
                      onChange={(e) => setEditingAttendance({ ...editingAttendance, externalAcademyName: e.target.value })}
                      className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">Professor Responsável</label>
                    <input
                      type="text"
                      value={editingAttendance.externalInstructor}
                      onChange={(e) => setEditingAttendance({ ...editingAttendance, externalInstructor: e.target.value })}
                      className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Anotações do Treino / Técnicas</label>
                <textarea
                  rows={3}
                  value={editingAttendance.notes}
                  onChange={(e) => setEditingAttendance({ ...editingAttendance, notes: e.target.value })}
                  className="w-full bg-[#18191C] border border-[#3C4049] rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                  placeholder="Ex: Treino de passagem de guarda e 4 rolas de 6 min."
                />
              </div>

              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditAttendanceOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-[#3C4049] bg-zinc-800 text-zinc-300 font-semibold text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingAttendance}
                  style={{ backgroundColor: primaryColor, color: textColorOnPrimary }}
                  className="flex-1 py-2.5 rounded-xl font-bold text-xs shadow-lg hover:brightness-110 disabled:opacity-50"
                >
                  {isUpdatingAttendance ? "Salvando..." : "Salvar Alterações"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
