// Geração vetorial dos cartões-resposta em PDF (A4) no navegador, com jsPDF.
import { jsPDF } from "jspdf";
import * as L from "../omr/layout";
import { formatShortCode, qrMatrix, qrPayload } from "./qr";

export type SheetPrint = {
  school: string;
  evaluationTitle: string;
  subject?: string;
  appliedOn?: string;
  instructions?: string;
  studentName: string;
  registration: string;
  classroomName: string;
  token: string;
  shortCode: string;
  numQuestions: number;
  numAlternatives: number;
};

function fitText(doc: jsPDF, text: string, x: number, y: number, maxW: number, size: number, bold = false, minSize = 6.5) {
  doc.setFont("helvetica", bold ? "bold" : "normal");
  let s = size;
  doc.setFontSize(s);
  while (s > minSize && doc.getTextWidth(text) > maxW) {
    s -= 0.5;
    doc.setFontSize(s);
  }
  let t = text;
  while (doc.getTextWidth(t) > maxW && t.length > 4) t = t.slice(0, -2) + "...";
  doc.text(t, x, y);
}

function fmtDate(iso?: string) {
  if (!iso) return "____/____/________";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

function drawSheet(doc: jsPDF, d: SheetPrint) {
  const lay = L.computeLayout(d.numQuestions, d.numAlternatives);
  // Marcadores de referência
  doc.setFillColor(0, 0, 0);
  for (const [x, y] of L.MARKERS) doc.rect(x, y, L.MARKER_SIZE, L.MARKER_SIZE, "F");

  // Cabeçalho
  doc.setTextColor(0);
  fitText(doc, d.school || "", 26, 15.5, 130, 8.5);
  fitText(doc, "CARTÃO-RESPOSTA", 26, 21.5, 130, 14, true);
  doc.setDrawColor(0);
  doc.setLineWidth(0.25);
  doc.line(26, 24.5, 184, 24.5);

  // Dados
  const fields: [string, string, boolean][] = [
    ["ESTUDANTE", d.studentName, true],
    ["MATRÍCULA", d.registration || "-", false],
    ["TURMA", d.classroomName, false],
    ["AVALIAÇÃO", d.evaluationTitle, false],
    ["DISCIPLINA", d.subject || "-", false],
    ["DATA", fmtDate(d.appliedOn), false],
  ];
  let y = 34;
  for (const [label, value, bold] of fields) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(90);
    doc.text(label, 16, y);
    doc.setTextColor(0);
    fitText(doc, value, 40, y, 120, 10, bold);
    y += 6;
  }

  // QR Code: somente o token opaco
  const m = qrMatrix(qrPayload(d.token));
  const cell = L.QR_CELL;
  const ox = L.QR_X + 2 * cell;
  const oy = L.QR_Y + 2 * cell;
  doc.setFillColor(0, 0, 0);
  for (let r = 0; r < m.length; r++) {
    let c = 0;
    while (c < m.length) {
      if (!m[r][c]) {
        c++;
        continue;
      }
      let e = c;
      while (e + 1 < m.length && m[r][e + 1]) e++;
      doc.rect(ox + c * cell, oy + r * cell, (e - c + 1) * cell + 0.01, cell + 0.01, "F");
      c = e + 1;
    }
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text(formatShortCode(d.shortCode), L.QR_X + L.QR_SIZE / 2, L.QR_Y + L.QR_SIZE + 3.5, { align: "center" });

  // Assinatura
  doc.setLineWidth(0.2);
  doc.line(16, 76, 120, 76);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(90);
  doc.text("ASSINATURA DO(A) ESTUDANTE", 16, 79);

  // Instruções
  doc.setTextColor(0);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("INSTRUÇÕES", 16, 85);
  const lines = [
    "Preencha completamente apenas uma alternativa por questão, com caneta azul ou preta (ou lápis escuro).",
    "Não rasure, não dobre e não amasse este cartão. Não escreva sobre os quadrados pretos nem sobre o QR Code.",
  ];
  if (d.instructions) lines.push(d.instructions.replace(/\s+/g, " ").slice(0, 180));
  let yy = 89;
  for (const line of lines.slice(0, 3)) {
    fitText(doc, line, 16, yy, 144, 7.5, false, 6);
    yy += 3.6;
  }
  // Exemplos
  const ex = 172;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  doc.text("Correto:", ex - 6, 86);
  doc.setLineWidth(0.3);
  doc.circle(ex + 7, 85, 2, "FD");
  doc.text("Errado:", ex - 6, 91.5);
  ["x", "/", "•"].forEach((mk, i) => {
    const cx = ex + 7 + i * 5.5;
    doc.circle(cx, 90.5, 2, "S");
    doc.text(mk, cx, 91.4, { align: "center" });
  });

  // Grade de respostas
  doc.setDrawColor(140);
  doc.setLineWidth(0.25);
  doc.rect(L.GRID_LEFT - 3, L.GRID_TOP - 3, L.GRID_RIGHT - L.GRID_LEFT + 6, L.GRID_BOTTOM - L.GRID_TOP + 5, "S");
  const fontQ = Math.max(6.5, Math.min(9, lay.pitch * 1.15));
  for (const col of lay.columns) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(fontQ);
    doc.setTextColor(0);
    for (let a = 0; a < lay.numAlternatives; a++) {
      doc.text(L.LETTERS[a], col.x + L.LABEL_W + lay.pitch * (a + 0.5), L.GRID_TOP + 4.2, { align: "center" });
    }
    for (let q = col.first; q <= col.last; q++) {
      const row = q - col.first;
      const cy = L.rowY(lay.pitch, row);
      if (row % 5 === 0 && row > 0) {
        doc.setDrawColor(200);
        doc.setLineWidth(0.15);
        const yl = cy - lay.pitch / 2;
        doc.line(col.x, yl, col.x + L.LABEL_W + lay.numAlternatives * lay.pitch, yl);
      }
      doc.text(String(q).padStart(2, "0"), col.x + L.LABEL_W - 2, cy + fontQ * 0.12, { align: "right" });
    }
  }
  doc.setDrawColor(0);
  doc.setLineWidth(0.35);
  for (const b of lay.bubbles) doc.circle(b.cx, b.cy, b.r, "S");

  // Rodapé
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(90);
  doc.text(`${d.numQuestions} questões · código ${formatShortCode(d.shortCode)} · layout v${L.LAYOUT_VERSION}`, L.PAGE_W / 2, L.PAGE_H - 13.5, { align: "center" });
}

export function renderSheetsPdf(items: SheetPrint[], title = "Cartões-resposta"): jsPDF {
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait", compress: true });
  doc.setProperties({ title, creator: "Gabaritos" });
  items.forEach((it, i) => {
    if (i > 0) doc.addPage();
    drawSheet(doc, it);
  });
  return doc;
}
