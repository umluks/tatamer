import QRCode from "qrcode";

export type ErrorCorrectionLevel = "L" | "M" | "Q" | "H";

export interface QRCodeOptions {
  size?: number;
  margin?: number;
  fgColor?: string;
  bgColor?: string;
  level?: ErrorCorrectionLevel;
}

/**
 * Gera o SVG do QR Code de forma 100% aderente à norma ISO/IEC 18004.
 */
export async function generateQRCodeSVG(
  text: string,
  options: QRCodeOptions = {}
): Promise<string> {
  const {
    size = 240,
    margin = 2,
    fgColor = "#000000",
    bgColor = "#FFFFFF",
    level = "M",
  } = options;

  return QRCode.toString(text, {
    type: "svg",
    width: size,
    margin,
    color: {
      dark: fgColor,
      light: bgColor,
    },
    errorCorrectionLevel: level,
  });
}

/**
 * Gera Data URL base64 do QR Code (png).
 */
export async function generateQRCodeDataURL(
  text: string,
  options: QRCodeOptions = {}
): Promise<string> {
  const {
    size = 300,
    margin = 2,
    fgColor = "#000000",
    bgColor = "#FFFFFF",
    level = "M",
  } = options;

  return QRCode.toDataURL(text, {
    width: size,
    margin,
    color: {
      dark: fgColor,
      light: bgColor,
    },
    errorCorrectionLevel: level,
  });
}

/**
 * Classe compatível com código existente baseada no motor QRCode oficial.
 */
export class QRCodeGenerator {
  text: string;
  level: ErrorCorrectionLevel;

  constructor(text: string, level: ErrorCorrectionLevel = "M") {
    this.text = text;
    this.level = level;
  }

  toSVG(size = 260, margin = 2, fgColor = "#000000", bgColor = "#FFFFFF"): string {
    // QRCode.createSync gera a matriz de dados síncrona
    try {
      const qrData = QRCode.create(this.text, { errorCorrectionLevel: this.level });
      const moduleCount = qrData.modules.size;
      const modulesWithMargin = moduleCount + margin * 2;
      const scale = size / modulesWithMargin;

      let path = "";
      for (let r = 0; r < moduleCount; r++) {
        for (let c = 0; c < moduleCount; c++) {
          if (qrData.modules.get(c, r)) {
            const x = (c + margin) * scale;
            const y = (r + margin) * scale;
            path += `M${x.toFixed(2)},${y.toFixed(2)}h${scale.toFixed(2)}v${scale.toFixed(2)}h-${scale.toFixed(2)}z `;
          }
        }
      }

      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
        <rect width="100%" height="100%" fill="${bgColor}"/>
        <path d="${path.trim()}" fill="${fgColor}"/>
      </svg>`;
    } catch {
      return "";
    }
  }

  toDataURL(size = 260, margin = 2, fgColor = "#000000", bgColor = "#FFFFFF"): string {
    const svg = this.toSVG(size, margin, fgColor, bgColor);
    const base64 = typeof window !== "undefined"
      ? window.btoa(unescape(encodeURIComponent(svg)))
      : Buffer.from(svg).toString("base64");
    return `data:image/svg+xml;base64,${base64}`;
  }
}
