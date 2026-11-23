"use client";

import { useState, useEffect } from "react";
import { Bell, BellOff, BellRing, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";

interface PushNotificationToggleProps {
  slug: string;
  userId: string;
  variant?: "card" | "compact" | "banner";
  primaryColor?: string;
}

// Converte a chave pública VAPID base64 em Uint8Array para o pushManager
function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/\-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function PushNotificationToggle({
  slug,
  userId,
  variant = "card",
  primaryColor = "#FF2E4D",
}: PushNotificationToggleProps) {
  const [isSupported, setIsSupported] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isTesting, setIsTesting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Inicialização e verificação do suporte a Web Push
  useEffect(() => {
    async function checkPushSupport() {
      if (typeof window === "undefined") return;

      const supported =
        "serviceWorker" in navigator &&
        "PushManager" in window &&
        "Notification" in window;

      setIsSupported(supported);

      if (!supported) {
        setIsLoading(false);
        return;
      }

      setPermission(Notification.permission);

      try {
        // Registra o Service Worker
        const registration = await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
        });

        // Verifica se já existe uma assinatura ativa
        const subscription = await registration.pushManager.getSubscription();
        if (subscription && Notification.permission === "granted") {
          setIsSubscribed(true);
        }
      } catch (err) {
        console.warn("[PWA Push] Erro ao registrar Service Worker:", err);
      } finally {
        setIsLoading(false);
      }
    }

    checkPushSupport();
  }, []);

  // Ativar Notificações Push
  async function handleSubscribe() {
    setIsLoading(true);
    setFeedback(null);

    try {
      if (!isSupported) {
        throw new Error("Seu dispositivo ou navegador não suporta notificações Push.");
      }

      // Solicita permissão ao usuário
      const permissionResult = await Notification.requestPermission();
      setPermission(permissionResult);

      if (permissionResult !== "granted") {
        throw new Error("Permissão de notificação não foi autorizada no dispositivo.");
      }

      // Busca a VAPID Public Key do servidor
      const keyRes = await fetch(`/api/tenants/${slug}/push/public-key`);
      const keyData = await keyRes.json();

      if (!keyData.success || !keyData.publicKey) {
        throw new Error("Não foi possível obter a chave do servidor Push.");
      }

      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();

      // Se ainda não tem inscrição, gera uma nova
      if (!subscription) {
        const applicationServerKey = urlBase64ToUint8Array(keyData.publicKey);
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey,
        });
      }

      const subJson = subscription.toJSON();

      // Envia a inscrição para a API do FightCore
      const saveRes = await fetch(`/api/tenants/${slug}/push/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: subJson.endpoint,
          keys: subJson.keys,
          userId,
          userAgent: navigator.userAgent,
        }),
      });

      const saveData = await saveRes.json();

      if (!saveData.success) {
        throw new Error(saveData.error || "Falha ao registrar notificação no servidor.");
      }

      setIsSubscribed(true);
      setFeedback({
        type: "success",
        text: "Notificações ativadas! Você receberá avisos de treinos, faturas e graduações.",
      });
    } catch (err: any) {
      console.error("[PWA Push] Falha ao ativar:", err);
      setFeedback({
        type: "error",
        text: err.message || "Não foi possível ativar as notificações push.",
      });
    } finally {
      setIsLoading(false);
    }
  }

  // Desativar Notificações Push
  async function handleUnsubscribe() {
    setIsLoading(true);
    setFeedback(null);

    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();

      if (subscription) {
        await fetch(`/api/tenants/${slug}/push/unsubscribe`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        });

        await subscription.unsubscribe();
      }

      setIsSubscribed(false);
      setFeedback({
        type: "success",
        text: "Notificações push desativadas neste aparelho.",
      });
    } catch (err: any) {
      console.error("[PWA Push] Falha ao desativar:", err);
      setFeedback({
        type: "error",
        text: err.message || "Erro ao desativar notificações.",
      });
    } finally {
      setIsLoading(false);
    }
  }

  // Disparar Push de Teste
  async function handleSendTest() {
    setIsTesting(true);
    setFeedback(null);

    try {
      const res = await fetch(`/api/tenants/${slug}/push/test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          title: "FightCore • Teste de Tatame 🥋",
          message: "Seu aplicativo PWA está conectado e recebendo notificações em tempo real!",
        }),
      });

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || "Falha ao enviar notificação de teste.");
      }

      setFeedback({
        type: "success",
        text: "Notificação de teste enviada! Verifique a barra de notificações do seu aparelho.",
      });
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err.message || "Não foi possível disparar o teste.",
      });
    } finally {
      setIsTesting(false);
    }
  }

  if (!isSupported) {
    return (
      <div className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800 text-xs text-zinc-400 flex items-center space-x-2">
        <AlertCircle className="w-4 h-4 text-zinc-500 shrink-0" />
        <span>Seu navegador atual não suporta notificações push Web nativas. Para receber alertas no iOS, instale o PWA via Compartilhar &gt; &quot;Adicionar à Tela de Início&quot;.</span>
      </div>
    );
  }

  if (variant === "compact") {
    return (
      <div className="flex items-center space-x-2">
        <button
          type="button"
          onClick={isSubscribed ? handleUnsubscribe : handleSubscribe}
          disabled={isLoading}
          className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
            isSubscribed
              ? "bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-900/50"
              : "bg-[#14141A] border border-[#24242F] text-zinc-300 hover:text-white hover:border-zinc-700"
          }`}
          title={isSubscribed ? "Notificações Push ativadas (clique para pausar)" : "Ativar notificações no celular"}
        >
          {isLoading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-zinc-400" />
          ) : isSubscribed ? (
            <BellRing className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <Bell className="w-3.5 h-3.5 text-zinc-400" />
          )}
          <span>{isSubscribed ? "Notificações Ativas" : "Ativar Alertas"}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-[#14141A] border border-[#24242F] space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
              isSubscribed
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                : "bg-zinc-800/60 border-zinc-700/60 text-zinc-400"
            }`}
          >
            {isSubscribed ? <BellRing className="w-5 h-5 animate-bounce" /> : <Bell className="w-5 h-5" />}
          </div>
          <div>
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <span>Notificações Push no Celular</span>
              {isSubscribed && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-400" />
                  Ativo
                </span>
              )}
            </h4>
            <p className="text-xs text-zinc-400 mt-0.5">
              Receba avisos instantâneos de novas graduações, convocações de tatame e lembretes de aula diretamente no seu celular.
            </p>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl text-xs flex items-center space-x-2 ${
            feedback.type === "success"
              ? "bg-emerald-950/50 border border-emerald-500/30 text-emerald-200"
              : "bg-red-950/50 border border-red-500/30 text-red-200"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {permission === "denied" && (
        <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-600/40 text-amber-200 text-xs">
          ⚠️ As notificações foram bloqueadas nas configurações do seu navegador. Para ativá-las, acesse as permissões do site e redefina para &quot;Permitir notificações&quot;.
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        {isSubscribed ? (
          <>
            <button
              type="button"
              onClick={handleSendTest}
              disabled={isTesting || isLoading}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 border border-zinc-700 transition-all cursor-pointer"
            >
              {isTesting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-zinc-300" />
                  <span>Enviando Teste...</span>
                </>
              ) : (
                <>
                  <Bell className="w-3.5 h-3.5 text-zinc-300" />
                  <span>Testar Notificação Push</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleUnsubscribe}
              disabled={isLoading}
              className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-red-400 bg-transparent hover:bg-red-950/20 border border-transparent hover:border-red-900/40 transition-all cursor-pointer"
            >
              <BellOff className="w-3.5 h-3.5" />
              <span>Desativar neste aparelho</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={handleSubscribe}
            disabled={isLoading || permission === "denied"}
            style={{ backgroundColor: primaryColor }}
            className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white shadow-lg active:scale-95 transition-all cursor-pointer hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>Ativando...</span>
              </>
            ) : (
              <>
                <BellRing className="w-4 h-4 text-white" />
                <span>Ativar Notificações no Celular</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
