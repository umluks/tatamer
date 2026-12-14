/**
 * TATAMER Design System Tokens & White-Label Theme Engine
 * 
 * Padrão Institucional TATAMER (WCAG 2.2 AA):
 * - Preto Carbono (#18191C) — Fundos e estrutura
 * - Branco Sal (#F4F4F1) — Textos primários e superfícies claras
 * - Vermelho Tech TATAMER (#D9232E) — Destaques, CTAs e indicadores ativos
 * - Menu lateral: Carbono (#1F2126)
 * - Cards: Carbono Elevado (#25272D)
 * - Elementos secundários: (#2F3239)
 * - Bordas: (#3C4049)
 * - Destaque hover: (#B51A24)
 * - Sucesso: Verde (#22C55E)
 * - Atenção: Âmbar (#F59E0B)
 * - Erro e alertas: (#EF4444)
 */

export interface ThemeTokens {
  // Cores de Superfície e Fundo (Preto Carbono)
  colorBackground: string;          // Preto Carbono (#18191C)
  colorBackgroundSecondary: string;// Sidebar Carbono (#1F2126)
  colorSurface: string;             // Cards (#25272D)
  colorSurfaceElevated: string;     // Elementos secundários (#2F3239)
  colorBorder: string;              // Bordas (#3C4049)
  colorBorderHover: string;         // Hover de bordas (#525763)

  // Cores de Identidade TATAMER (Vermelho Tech)
  colorPrimary: string;             // Vermelho TATAMER (#D9232E)
  colorPrimaryHover: string;        // Vermelho Hover (#B51A24)
  colorSecondary: string;           // Secundário (#2F3239)
  colorTextOnPrimary: string;       // Branco Sal sobre vermelho (#F4F4F1)
  colorTextOnSecondary: string;     // Branco Sal sobre cinza (#F4F4F1)

  // Tipografia e Conteúdo (Branco Sal - WCAG 2.2 AA)
  colorTextPrimary: string;         // Branco Sal (#F4F4F1)
  colorTextSecondary: string;       // Cinza Claro Legível (#C4C6CC)
  colorTextMuted: string;           // Muted Acessível (#979BA6)

  // Cores Semânticas Funcionais
  colorSuccess: string;             // Verde (#22C55E)
  colorWarning: string;             // Âmbar (#F59E0B)
  colorDanger: string;              // Vermelho (#EF4444)
  colorInfo: string;                // Azul (#3B82F6)
}

/**
 * Paleta Institucional Padrão do TATAMER
 */
export const DEFAULT_THEME_TOKENS: ThemeTokens = {
  colorBackground: "#18191C",
  colorBackgroundSecondary: "#1F2126",
  colorSurface: "#25272D",
  colorSurfaceElevated: "#2F3239",
  colorBorder: "#3C4049",
  colorBorderHover: "#525763",

  colorPrimary: "#D9232E",
  colorPrimaryHover: "#B51A24",
  colorSecondary: "#2F3239",
  colorTextOnPrimary: "#F4F4F1",
  colorTextOnSecondary: "#F4F4F1",

  colorTextPrimary: "#F4F4F1",
  colorTextSecondary: "#C4C6CC",
  colorTextMuted: "#979BA6",

  colorSuccess: "#22C55E",
  colorWarning: "#F59E0B",
  colorDanger: "#EF4444",
  colorInfo: "#3B82F6",
};

/**
 * Normaliza e valida um código hexadecimal
 */
export function sanitizeHex(hex?: string, fallback: string = "#D9232E"): string {
  if (!hex || typeof hex !== "string") return fallback;
  let clean = hex.trim();
  if (!clean.startsWith("#")) clean = `#${clean}`;
  if (/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(clean)) {
    if (clean.length === 4) {
      return `#${clean[1]}${clean[1]}${clean[2]}${clean[2]}${clean[3]}${clean[3]}`.toUpperCase();
    }
    return clean.toUpperCase();
  }
  return fallback;
}

/**
 * Calcula o contraste W3C (YIQ) retornando a cor de texto ideal (#222326 ou #F2F2F0)
 */
export function getAccessibleTextColor(hexColor?: string): string {
  const hex = sanitizeHex(hexColor, "#D9232E").replace("#", "");
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 150 ? "#18191C" : "#F4F4F1";
}

/**
 * Gera um tom levemente mais claro ou vibrante para o estado Hover
 */
export function generateHoverColor(hexColor: string, percent: number = 15): string {
  const hex = sanitizeHex(hexColor, "#D9232E").replace("#", "");
  let r = parseInt(hex.substring(0, 2), 16);
  let g = parseInt(hex.substring(2, 4), 16);
  let b = parseInt(hex.substring(4, 6), 16);

  // Aumenta a luminosidade
  r = Math.min(255, Math.floor(r + (255 - r) * (percent / 100)));
  g = Math.min(255, Math.floor(g + (255 - g) * (percent / 100)));
  b = Math.min(255, Math.floor(b + (255 - b) * (percent / 100)));

  const rr = r.toString(16).padStart(2, "0");
  const gg = g.toString(16).padStart(2, "0");
  const bb = b.toString(16).padStart(2, "0");

  return `#${rr}${gg}${bb}`.toUpperCase();
}

/**
 * Constrói o conjunto completo de tokens a partir da identidade visual da academia
 */
export function buildTenantThemeTokens(visualIdentity?: {
  primaryColor?: string;
  secondaryColor?: string;
  customPalette?: Partial<ThemeTokens>;
}): ThemeTokens {
  if (!visualIdentity) {
    return DEFAULT_THEME_TOKENS;
  }

  const primary = sanitizeHex(visualIdentity.primaryColor, DEFAULT_THEME_TOKENS.colorPrimary);
  const secondary = sanitizeHex(visualIdentity.secondaryColor, DEFAULT_THEME_TOKENS.colorBackgroundSecondary);
  const primaryHover = generateHoverColor(primary, 14);

  return {
    ...DEFAULT_THEME_TOKENS,
    colorPrimary: primary,
    colorPrimaryHover: primaryHover,
    colorSecondary: secondary,
    colorTextOnPrimary: getAccessibleTextColor(primary),
    colorTextOnSecondary: getAccessibleTextColor(secondary),
    ...(visualIdentity.customPalette || {}),
  };
}

/**
 * Gera as variáveis CSS em string para injeção via style ou <style> tag
 */
export function generateCssVariablesString(tokens: ThemeTokens): string {
  return `
    --color-background: ${tokens.colorBackground};
    --color-background-secondary: ${tokens.colorBackgroundSecondary};
    --color-surface: ${tokens.colorSurface};
    --color-surface-elevated: ${tokens.colorSurfaceElevated};
    --color-border: ${tokens.colorBorder};
    --color-border-hover: ${tokens.colorBorderHover};
    --color-primary: ${tokens.colorPrimary};
    --color-primary-hover: ${tokens.colorPrimaryHover};
    --color-secondary: ${tokens.colorSecondary};
    --color-text-on-primary: ${tokens.colorTextOnPrimary};
    --color-text-on-secondary: ${tokens.colorTextOnSecondary};
    --color-text-primary: ${tokens.colorTextPrimary};
    --color-text-secondary: ${tokens.colorTextSecondary};
    --color-text-muted: ${tokens.colorTextMuted};
    --color-success: ${tokens.colorSuccess};
    --color-warning: ${tokens.colorWarning};
    --color-danger: ${tokens.colorDanger};
    --color-info: ${tokens.colorInfo};
  `.trim();
}

/**
 * Retorna o objeto CSSProperties para ser aplicado inline no container root do Tenant
 */
export function getTenantStyleObject(tokens: ThemeTokens): React.CSSProperties {
  return {
    "--color-background": tokens.colorBackground,
    "--color-background-secondary": tokens.colorBackgroundSecondary,
    "--color-surface": tokens.colorSurface,
    "--color-surface-elevated": tokens.colorSurfaceElevated,
    "--color-border": tokens.colorBorder,
    "--color-border-hover": tokens.colorBorderHover,
    "--color-primary": tokens.colorPrimary,
    "--color-primary-hover": tokens.colorPrimaryHover,
    "--color-secondary": tokens.colorSecondary,
    "--color-text-on-primary": tokens.colorTextOnPrimary,
    "--color-text-on-secondary": tokens.colorTextOnSecondary,
    "--color-text-primary": tokens.colorTextPrimary,
    "--color-text-secondary": tokens.colorTextSecondary,
    "--color-text-muted": tokens.colorTextMuted,
    "--color-success": tokens.colorSuccess,
    "--color-warning": tokens.colorWarning,
    "--color-danger": tokens.colorDanger,
    "--color-info": tokens.colorInfo,
  } as React.CSSProperties;
}
