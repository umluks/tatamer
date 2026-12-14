import { jsPDF } from "jspdf";
import JSZip from "jszip";

export interface DiplomaData {
  academyName: string;
  studentName: string;
  modalityName: string;
  rankName: string;
  stripes: number;
  graduationDate: string;
  teacherName: string;
  federationRegistry?: string;
  logoUrl?: string;
  primaryColor?: string;
}

function hexToRgb(hex?: string): [number, number, number] {
  const fallback: [number, number, number] = [217, 35, 46]; // #D9232E Vermelho TATAMER
  if (!hex) return fallback;
  const clean = hex.replace("#", "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return fallback;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

export class DiplomaService {
  /**
   * Gera um diploma individual no formato PDF usando jsPDF.
   */
  static generateDiplomaPdf(data: DiplomaData): jsPDF {
    // Orientação paisagem A4 (297mm x 210mm)
    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
    });

    const pageWidth = 297;
    const pageHeight = 210;

    const [r, g, b] = hexToRgb(data.primaryColor);

    // Fundo e bordas cerimoniais com identidade TATAMER / White-Label
    doc.setDrawColor(r, g, b);
    doc.setLineWidth(2);
    doc.rect(10, 10, pageWidth - 20, pageHeight - 20);

    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.5);
    doc.rect(13, 13, pageWidth - 26, pageHeight - 26);

    // Cabeçalho da Academia
    doc.setFont("helvetica", "bold");
    doc.setFontSize(24);
    doc.setTextColor(24, 25, 28);
    doc.text(data.academyName.toUpperCase(), pageWidth / 2, 35, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(14);
    doc.setTextColor(100, 100, 110);
    doc.text("CERTIFICADO OFICIAL DE GRADUAÇÃO", pageWidth / 2, 45, { align: "center" });

    // Linha divisória
    doc.setDrawColor(r, g, b);
    doc.setLineWidth(1);
    doc.line(pageWidth / 2 - 40, 50, pageWidth / 2 + 40, 50);

    // Corpo do texto
    doc.setFont("helvetica", "normal");
    doc.setFontSize(13);
    doc.setTextColor(40, 40, 40);
    doc.text("Certificamos para os devidos fins que o(a) atleta", pageWidth / 2, 75, { align: "center" });

    // Nome do Aluno em destaque
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(r, g, b);
    doc.text(data.studentName.toUpperCase(), pageWidth / 2, 90, { align: "center" });

    // Detalhes da Graduação
    doc.setFont("helvetica", "normal");
    doc.setFontSize(13);
    doc.setTextColor(40, 40, 40);
    const stripesText = data.stripes > 0 ? ` (${data.stripes}º Grau)` : "";
    const textDetails = `concluiu com êxito os requisitos técnicos e foi promovido(a) à graduação de`;
    doc.text(textDetails, pageWidth / 2, 105, { align: "center" });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(20, 20, 40);
    doc.text(`${data.rankName.toUpperCase()}${stripesText}`, pageWidth / 2, 118, { align: "center" });

    doc.setFont("helvetica", "italic");
    doc.setFontSize(12);
    doc.setTextColor(80, 80, 80);
    doc.text(`Modalidade: ${data.modalityName}`, pageWidth / 2, 128, { align: "center" });

    // Data e Local
    const formattedDate = new Date(data.graduationDate).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text(`Graduado em ${formattedDate}`, pageWidth / 2, 145, { align: "center" });

    // Assinaturas
    const signatureY = 175;
    doc.setDrawColor(120, 120, 120);
    doc.setLineWidth(0.5);

    // Linha Professor
    doc.line(pageWidth / 2 - 60, signatureY, pageWidth / 2 + 60, signatureY);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(30, 30, 30);
    doc.text(data.teacherName, pageWidth / 2, signatureY + 6, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);
    const regText = data.federationRegistry ? ` | Reg. Federação: ${data.federationRegistry}` : "";
    doc.text(`Professor Responsável${regText}`, pageWidth / 2, signatureY + 11, { align: "center" });

    // Rodapé de Autenticidade TATAMER
    doc.setFontSize(8);
    doc.setTextColor(160, 160, 160);
    doc.text("Documento emitido e autenticado digitalmente via plataforma TATAMER — www.tatamer.com.br", pageWidth / 2, 195, { align: "center" });

    return doc;
  }

  /**
   * Gera um pacote ZIP contendo diplomas em lote para vários atletas.
   */
  static async generateBatchDiplomasZip(diplomas: DiplomaData[]): Promise<Blob> {
    const zip = new JSZip();

    diplomas.forEach((item, index) => {
      const pdfDoc = this.generateDiplomaPdf(item);
      const pdfBytes = pdfDoc.output("arraybuffer");
      const safeName = item.studentName.replace(/[^a-zA-Z0-9]/g, "_");
      zip.file(`${index + 1}_diploma_${safeName}.pdf`, pdfBytes);
    });

    return await zip.generateAsync({ type: "blob" });
  }
}
