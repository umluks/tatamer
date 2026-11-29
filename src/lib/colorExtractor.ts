/**
 * Color Extraction & Harmony Engine
 * 
 * Analisa imagens de logomarcas (via HTML Canvas no cliente ou buffers RGB)
 * Identifica cores predominantes, calcula saturação/luminosidade,
 * descarta fundos neutros/ruídos e produz paletas harmonizadas e acessíveis (W3C).
 */

import { sanitizeHex, getAccessibleTextColor, generateHoverColor, ThemeTokens, DEFAULT_THEME_TOKENS } from "./themeTokens";

export interface ExtractedColorCandidate {
  hex: string;
  count: number;
  luminance: number;
  saturation: number;
  isNeutral: boolean;
}

export interface ExtractedBrandPalette {
  primaryColor: string;
  primaryHover: string;
  secondaryColor: string;
  surfaceAccent: string;
  contrastOnPrimary: string;
  contrastOnSecondary: string;
  confidence: number; // 0 a 100
  allCandidates: string[];
}

/**
 * Converte RGB para Hexadecimal
 */
function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => {
    const clamped = Math.max(0, Math.min(255, Math.round(n)));
    return clamped.toString(16).padStart(2, "0");
  };
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

/**
 * Converte RGB para HSL (Hue, Saturation, Lightness)
 */
function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

/**
 * Quantiza cores para agrupar variações semelhantes (bucket de 16)
 */
function quantize(val: number, step: number = 24): number {
  return Math.min(255, Math.round(val / step) * step);
}

/**
 * Extrai a paleta de cores a partir de uma imagem carregada no navegador usando HTMLCanvasElement.
 * Funciona com Data URLs (base64) e URLs públicas com CORS.
 */
export async function extractPaletteFromImage(
  imageSource: string | HTMLImageElement
): Promise<ExtractedBrandPalette> {
  return new Promise((resolve) => {
    const fallbackPalette: ExtractedBrandPalette = {
      primaryColor: DEFAULT_THEME_TOKENS.colorPrimary,
      primaryHover: DEFAULT_THEME_TOKENS.colorPrimaryHover,
      secondaryColor: DEFAULT_THEME_TOKENS.colorBackgroundSecondary,
      surfaceAccent: DEFAULT_THEME_TOKENS.colorSurfaceElevated,
      contrastOnPrimary: DEFAULT_THEME_TOKENS.colorTextOnPrimary,
      contrastOnSecondary: DEFAULT_THEME_TOKENS.colorTextOnSecondary,
      confidence: 50,
      allCandidates: [DEFAULT_THEME_TOKENS.colorPrimary, "#3B82F6", "#F59E0B"],
    };

    if (typeof window === "undefined") {
      resolve(fallbackPalette);
      return;
    }

    const processImageElement = (img: HTMLImageElement) => {
      try {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          resolve(fallbackPalette);
          return;
        }

        // Amostra redimensionada para performance ultra rápida (max 100x100 pixels)
        const scale = Math.min(1, 100 / Math.max(img.naturalWidth || img.width || 100, img.naturalHeight || img.height || 100));
        const w = Math.max(16, Math.floor((img.naturalWidth || img.width || 100) * scale));
        const h = Math.max(16, Math.floor((img.naturalHeight || img.height || 100) * scale));

        canvas.width = w;
        canvas.height = h;
        ctx.drawImage(img, 0, 0, w, h);

        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;
        const colorCounts: Record<string, { r: number; g: number; b: number; count: number }> = {};

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];

          // Descarta pixels transparentes
          if (a < 125) continue;

          // Agrupamento por bucket
          const qr = quantize(r);
          const qg = quantize(g);
          const qb = quantize(b);
          const key = `${qr},${qg},${qb}`;

          if (!colorCounts[key]) {
            colorCounts[key] = { r: qr, g: qg, b: qb, count: 0 };
          }
          colorCounts[key].count++;
        }

        const candidates: ExtractedColorCandidate[] = Object.values(colorCounts).map((item) => {
          const hsl = rgbToHsl(item.r, item.g, item.b);
          const hex = rgbToHex(item.r, item.g, item.b);
          // Neutro se saturação muito baixa ou luminosidade extrema (quase preto ou quase branco)
          const isNeutral = hsl.s < 14 || hsl.l < 10 || hsl.l > 92;

          return {
            hex,
            count: item.count,
            luminance: hsl.l,
            saturation: hsl.s,
            isNeutral,
          };
        });

        // Ordena por prioridade de interesse visual:
        // Prioriza cores com saturação vibrante (brand colors), count significativo e bom contraste
        const chromaticCandidates = candidates
          .filter((c) => !c.isNeutral && c.saturation >= 20 && c.luminance >= 20 && c.luminance <= 85)
          .sort((a, b) => {
            // Pontuação combinada: peso para saturação e frequência
            const scoreA = a.count * 1.5 + a.saturation * 2;
            const scoreB = b.count * 1.5 + b.saturation * 2;
            return scoreB - scoreA;
          });

        let chosenPrimary = DEFAULT_THEME_TOKENS.colorPrimary;
        let chosenSecondary = "#181A20";
        let confidence = 85;

        if (chromaticCandidates.length > 0) {
          chosenPrimary = chromaticCandidates[0].hex;

          if (chromaticCandidates.length > 1) {
            // Tenta encontrar uma segunda cor com matiz diferente para secundária
            chosenSecondary = chromaticCandidates[1].hex;
          } else {
            // Gera um tom harmônico de apoio
            chosenSecondary = generateHoverColor(chosenPrimary, -25);
          }
        } else {
          // Se a logo for monocromática (ex.: preto e branco ou cinza metálico)
          const sortedAll = candidates.sort((a, b) => b.count - a.count);
          if (sortedAll.length > 0) {
            const topCandidate = sortedAll.find(c => c.luminance > 40 && c.luminance < 90);
            if (topCandidate) {
              chosenPrimary = topCandidate.hex;
            }
          }
          confidence = 60;
        }

        const primaryHover = generateHoverColor(chosenPrimary, 15);
        const allCandidateHexes = Array.from(new Set([
          chosenPrimary,
          ...chromaticCandidates.map((c) => c.hex),
          ...candidates.filter(c => !c.isNeutral).map(c => c.hex)
        ])).slice(0, 6);

        resolve({
          primaryColor: chosenPrimary,
          primaryHover,
          secondaryColor: chosenSecondary,
          surfaceAccent: generateHoverColor(chosenSecondary, 10),
          contrastOnPrimary: getAccessibleTextColor(chosenPrimary),
          contrastOnSecondary: getAccessibleTextColor(chosenSecondary),
          confidence,
          allCandidates: allCandidateHexes.length ? allCandidateHexes : [chosenPrimary],
        });
      } catch (err) {
        console.warn("Falha na extração de paleta cromática:", err);
        resolve(fallbackPalette);
      }
    };

    if (typeof imageSource === "string") {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => processImageElement(img);
      img.onerror = () => resolve(fallbackPalette);
      img.src = imageSource;
    } else {
      if (imageSource.complete) {
        processImageElement(imageSource);
      } else {
        imageSource.onload = () => processImageElement(imageSource);
        imageSource.onerror = () => resolve(fallbackPalette);
      }
    }
  });
}
