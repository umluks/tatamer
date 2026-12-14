"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, LogOut, ShieldCheck } from "lucide-react";

interface InactivityGuardProps {
  /** Ativa o monitoramento apenas quando o usuário estiver autenticado */
  enabled: boolean;
  /** Escopo da sessão para sincronização multi-aba (ex: "superadmin", "admin_slug", "student_slug") */
  scopeKey: string;
  /** Tempo máximo de inatividade em minutos (padrão parametrizável via env ou 15 min) */
  timeoutMinutes?: number;
  /** Segundos de aviso antes do encerramento automático */
  warningSeconds?: number;
  /** Callback responsável por invalidar a sessão no backend e redirecionar para o login */
  onLogout: () => Promise<void> | void;
  /** Rótulo amigável do perfil conectado */
  userLabel?: string;
}

const DEFAULT_TIMEOUT_MINUTES = Number(process.env.NEXT_PUBLIC_INACTIVITY_TIMEOUT_MINUTES) || 15;

export function InactivityGuard({
  enabled,
  scopeKey,
  timeoutMinutes = DEFAULT_TIMEOUT_MINUTES,
  warningSeconds = 60,
  onLogout,
  userLabel,
}: InactivityGuardProps) {
  const [showWarning, setShowWarning] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(warningSeconds);

  const timeoutMs = Math.max(timeoutMinutes, 1) * 60 * 1000;
  const warningMs = Math.min(Math.max(warningSeconds, 10) * 1000, Math.floor(timeoutMs * 0.5));

  const lastActivityRef = useRef<number>(0);
  const isLoggingOutRef = useRef<boolean>(false);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const onLogoutRef = useRef(onLogout);

  useEffect(() => {
    onLogoutRef.current = onLogout;
  }, [onLogout]);

  const activityStorageKey = `tatamer_last_activity_${scopeKey}`;
  const logoutSignalKey = `tatamer_logout_signal_${scopeKey}`;

  const performLogout = useCallback(
    async (broadcast = true) => {
      if (isLoggingOutRef.current) return;
      isLoggingOutRef.current = true;
      setShowWarning(false);

      if (broadcast) {
        try {
          localStorage.setItem(logoutSignalKey, String(Date.now()));
          channelRef.current?.postMessage({ type: "LOGOUT", scopeKey, ts: Date.now() });
        } catch {
          // ignore storage errors
        }
      }

      try {
        await onLogoutRef.current();
      } finally {
        isLoggingOutRef.current = false;
      }
    },
    [logoutSignalKey, scopeKey]
  );

  const registerActivity = useCallback(
    (broadcast = true) => {
      if (!enabled || isLoggingOutRef.current) return;
      const now = Date.now();
      // Throttle de gravação a cada 1s
      if (now - lastActivityRef.current < 1000 && broadcast) return;

      lastActivityRef.current = now;
      setShowWarning(false);
      setRemainingSeconds(Math.ceil(warningMs / 1000));

      if (broadcast) {
        try {
          localStorage.setItem(activityStorageKey, String(now));
          channelRef.current?.postMessage({ type: "ACTIVITY", scopeKey, ts: now });
        } catch {
          // ignore storage errors
        }
      }
    },
    [activityStorageKey, enabled, scopeKey, warningMs]
  );

  useEffect(() => {
    if (!enabled) {
      setShowWarning(false);
      return;
    }

    isLoggingOutRef.current = false;
    const now = Date.now();
    lastActivityRef.current = now;
    try {
      localStorage.setItem(activityStorageKey, String(now));
    } catch {
      // ignore
    }

    // Sincronização multi-aba via BroadcastChannel + evento storage
    let bc: BroadcastChannel | null = null;
    if (typeof window !== "undefined" && "BroadcastChannel" in window) {
      bc = new BroadcastChannel("tatamer_inactivity_sync");
      channelRef.current = bc;
      bc.onmessage = (ev) => {
        if (!ev.data || ev.data.scopeKey !== scopeKey) return;
        if (ev.data.type === "ACTIVITY") {
          lastActivityRef.current = Math.max(lastActivityRef.current, Number(ev.data.ts) || Date.now());
          setShowWarning(false);
        } else if (ev.data.type === "LOGOUT") {
          performLogout(false);
        }
      };
    }

    const handleStorage = (e: StorageEvent) => {
      if (e.key === activityStorageKey && e.newValue) {
        const ts = Number(e.newValue);
        if (ts > lastActivityRef.current) {
          lastActivityRef.current = ts;
          setShowWarning(false);
        }
      } else if (e.key === logoutSignalKey && e.newValue) {
        performLogout(false);
      }
    };

    const handleUserEvent = () => registerActivity(true);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        try {
          const stored = Number(localStorage.getItem(activityStorageKey) || 0);
          if (stored > lastActivityRef.current) lastActivityRef.current = stored;
        } catch {
          // ignore
        }
        const elapsed = Date.now() - lastActivityRef.current;
        if (elapsed >= timeoutMs) {
          performLogout(true);
        }
      }
    };

    const events: (keyof WindowEventMap)[] = ["mousemove", "mousedown", "keydown", "scroll", "touchstart", "click"];
    events.forEach((evt) => window.addEventListener(evt, handleUserEvent, { passive: true }));
    window.addEventListener("storage", handleStorage);
    document.addEventListener("visibilitychange", handleVisibility);

    const interval = setInterval(() => {
      try {
        const stored = Number(localStorage.getItem(activityStorageKey) || 0);
        if (stored > lastActivityRef.current) {
          lastActivityRef.current = stored;
          setShowWarning(false);
        }
      } catch {
        // ignore
      }

      const elapsed = Date.now() - lastActivityRef.current;
      const remainingMs = timeoutMs - elapsed;

      if (remainingMs <= 0) {
        performLogout(true);
      } else if (remainingMs <= warningMs) {
        setShowWarning(true);
        setRemainingSeconds(Math.max(1, Math.ceil(remainingMs / 1000)));
      } else {
        setShowWarning(false);
      }
    }, 1000);

    return () => {
      clearInterval(interval);
      events.forEach((evt) => window.removeEventListener(evt, handleUserEvent));
      window.removeEventListener("storage", handleStorage);
      document.removeEventListener("visibilitychange", handleVisibility);
      if (bc) {
        bc.close();
        channelRef.current = null;
      }
    };
  }, [activityStorageKey, enabled, logoutSignalKey, performLogout, registerActivity, scopeKey, timeoutMs, warningMs]);

  if (!enabled || !showWarning) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="inactivity-modal-title"
      className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="max-w-md w-full rounded-2xl bg-[#202125] border border-[#D9232E]/60 shadow-2xl p-6 space-y-5">
        <div className="flex items-start space-x-3">
          <div className="w-11 h-11 rounded-xl bg-[#D9232E]/15 border border-[#D9232E]/40 text-[#FF5C66] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h2 id="inactivity-modal-title" className="text-base font-black text-[#F4F4F1]">
              Sessão prestes a expirar por inatividade
            </h2>
            <p className="text-xs text-[#C2C4CA] mt-1 leading-relaxed">
              {userLabel ? `Usuário: ${userLabel}. ` : ""}
              Por segurança, sua sessão será encerrada automaticamente em{" "}
              <strong className="text-[#FF5C66] font-mono text-sm">{remainingSeconds}s</strong>.
            </p>
          </div>
        </div>

        <div className="w-full h-1.5 rounded-full bg-[#2F3238] overflow-hidden">
          <div
            className="h-full bg-[#D9232E] transition-all duration-500"
            style={{ width: `${Math.min(100, (remainingSeconds / Math.ceil(warningMs / 1000)) * 100)}%` }}
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => registerActivity(true)}
            className="flex-1 py-2.5 px-4 rounded-xl bg-[#D9232E] hover:bg-[#B51A24] text-[#F4F4F1] text-xs font-black flex items-center justify-center space-x-2 transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Continuar conectado</span>
          </button>
          <button
            type="button"
            onClick={() => performLogout(true)}
            className="py-2.5 px-4 rounded-xl bg-[#2F3238] hover:bg-[#3D4047] text-[#F4F4F1] text-xs font-bold border border-[#3D4047] flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sair agora</span>
          </button>
        </div>
      </div>
    </div>
  );
}
