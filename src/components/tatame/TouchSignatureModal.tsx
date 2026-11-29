"use client";

import React, { useRef, useState, useEffect } from "react";
import { ShieldCheck, X, Check, RotateCcw, FileText, AlertCircle } from "lucide-react";

interface TouchSignatureModalProps {
  isOpen: boolean;
  onClose: () => void;
  slug: string;
  studentId: string;
  studentName: string;
  academyName: string;
  onSuccess?: () => void;
}

export function TouchSignatureModal({
  isOpen,
  onClose,
  slug,
  studentId,
  studentName,
  academyName,
  onSuccess,
}: TouchSignatureModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [medicalNotes, setMedicalNotes] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");
  const [emergencyPhone, setEmergencyPhone] = useState("");
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 2.5;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Touch & Mouse Drawing Handlers
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;

    ctx.beginPath();
    ctx.moveTo(clientX - rect.left, clientY - rect.top);
    setIsDrawing(true);
    setHasSignature(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;

    ctx.lineTo(clientX - rect.left, clientY - rect.top);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasSignature) {
      alert("Por favor, assine com o dedo ou caneta no espaço indicado.");
      return;
    }
    if (!agreedTerms) {
      alert("É necessário aceitar os termos de responsabilidade e risco de lesão.");
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const signatureBase64 = canvas.toDataURL("image/png");

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/tenants/${slug}/waiver`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId,
          signatureBase64,
          medicalNotes,
          emergencyContact,
          emergencyPhone,
        }),
      });

      const data = await res.json();
      if (data.success) {
        alert("Termo de Responsabilidade & Anamnese assinado digitalmente com sucesso!");
        if (onSuccess) onSuccess();
        onClose();
      } else {
        alert(data.error || "Erro ao registrar termo.");
      }
    } catch (err: any) {
      alert("Erro na conexão: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-lg w-full bg-[#14141A] border border-[#24242F] rounded-3xl p-6 sm:p-7 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">Termo de Responsabilidade & Anamnese</h3>
              <p className="text-xs text-zinc-400">Assinatura Digital sem papel no celular ou tablet.</p>
            </div>
          </div>
          <button onClick={onClose} className="text-zinc-500 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Texto do Termo */}
          <div className="p-3.5 rounded-2xl bg-[#0C0C0E] border border-[#24242F] text-[11px] text-zinc-400 leading-relaxed max-h-32 overflow-y-auto space-y-2">
            <p className="font-bold text-zinc-300">DECLARAÇÃO DE APTIDÃO FÍSICA E CIÊNCIA DE RISCO:</p>
            <p>
              Eu, <strong>{studentName}</strong>, declaro para os devidos fins legais estar em plenas condições de saúde
              física e mental para praticar artes marciais nas dependências da academia <strong>{academyName}</strong>.
            </p>
            <p>
              Estou ciente de que esportes de combate envolvem contato físico, quedas, alavancas articulares e riscos
              inerentes à atividade desportiva. Comprometo-me a seguir rigorosamente as regras de conduta, respeito aos
              colegas de treino e orientações dos mestres e instrutores credenciados.
            </p>
          </div>

          {/* Anamnese Rápida */}
          <div className="space-y-3">
            <div>
              <label className="text-[11px] font-bold text-zinc-300 block mb-1">
                Restrições Médicas, Alergias ou Cirurgias Prévias (opcional)
              </label>
              <input
                type="text"
                value={medicalNotes}
                onChange={(e) => setMedicalNotes(e.target.value)}
                placeholder="Ex: Cirurgia no joelho esquerdo em 2024, asmático..."
                className="w-full bg-[#0C0C0E] border border-[#24242F] rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-zinc-300 block mb-1">Contato de Emergência</label>
                <input
                  type="text"
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  placeholder="Nome do familiar"
                  className="w-full bg-[#0C0C0E] border border-[#24242F] rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-zinc-300 block mb-1">Telefone de Emergência</label>
                <input
                  type="text"
                  value={emergencyPhone}
                  onChange={(e) => setEmergencyPhone(e.target.value)}
                  placeholder="(00) 00000-0000"
                  className="w-full bg-[#0C0C0E] border border-[#24242F] rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Espaço de Assinatura Touch */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-white flex items-center space-x-1.5">
                <span>Assine aqui com o dedo ou caneta:</span>
                {hasSignature && <span className="text-[10px] text-emerald-400 font-bold">&bull; Assinatura capturada</span>}
              </label>
              <button
                type="button"
                onClick={clearCanvas}
                className="text-[11px] text-zinc-400 hover:text-white flex items-center space-x-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Limpar</span>
              </button>
            </div>

            <div className="rounded-2xl border-2 border-dashed border-[#343444] bg-[#0C0C0E] overflow-hidden p-1 shadow-inner relative">
              <canvas
                ref={canvasRef}
                width={440}
                height={130}
                className="w-full h-[130px] touch-none cursor-crosshair"
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={stopDrawing}
              />
              {!hasSignature && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-zinc-600 text-xs">
                  <span>Assine aqui</span>
                </div>
              )}
            </div>
          </div>

          {/* Checkbox de Aceite */}
          <label className="flex items-start space-x-2.5 text-xs text-zinc-300 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={agreedTerms}
              onChange={(e) => setAgreedTerms(e.target.checked)}
              className="rounded text-emerald-500 focus:ring-0 mt-0.5"
            />
            <span>
              Li e concordo com os termos de responsabilidade e práticas esportivas da academia <strong>{academyName}</strong>.
            </span>
          </label>

          <div className="flex items-center justify-end space-x-2 pt-3 border-t border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-400 text-xs font-bold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !hasSignature || !agreedTerms}
              className="flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs shadow-md transition cursor-pointer disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>{isSubmitting ? "Gravando..." : "Confirmar e Assinar"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
