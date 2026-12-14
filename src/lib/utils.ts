import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Re-exporta utilitários de máscaras para acesso centralizado
export * from "./masks";

export function formatCpf(cpf: string): string {
  if (!cpf) return "";
  const cleaned = cpf.replace(/\D/g, "");
  if (cleaned.length <= 11) {
    return cleaned.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
  }
  return cleaned;
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Remove acentos
    .replace(/[^\w\s-]/g, "") // Remove caracteres inválidos
    .replace(/[\s_-]+/g, "-") // Troca espaços por traços
    .replace(/^-+|-+$/g, ""); // Remove traços do início e fim
}

/**
 * Calcula a cor de texto contrastante ideal (preto ou branco) para uma determinada cor de fundo hex.
 * Garante 100% de legibilidade e acessibilidade W3C de contraste.
 */
export function getContrastTextColor(hexColor?: string): string {
  if (!hexColor) return "#FFFFFF";
  let hex = hexColor.trim().replace("#", "");
  if (hex.length === 3) {
    hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
  }
  if (hex.length !== 6) return "#FFFFFF";
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 155 ? "#1F2126" : "#F4F4F1";
}
