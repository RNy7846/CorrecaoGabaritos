// Planilha de notas (XLSX com uma aba por turma + resumo) e CSV.
import type { Evaluation } from "../db/db";
import { SITUATION_LABEL, stats, type ResultRow } from "./results";

const HEAD = ["Nº", "Matrícula", "Nome do estudante", "Turma", "Acertos", "Erros", "Em branco", "Marcação dupla", "Nota", "Situação", "Nota alterada (justificativa)"];

function answersOf(r: ResultRow, n: number): string[] {
  const by = new Map((r.grade?.details ?? []).map((d) => [d.q, d]));
  return Array.from({ length: n }, (_, i) => {
    const d = by.get(i + 1);
    if (!r.grade || !d) return "";
    if (d.given === null) return "?";
    return d.given ? d.given.replace(",", "/") : "-";
  });
}

function rowValues(r: ResultRow, i: number, ev: Evaluation) {
  const g = r.grade;
  return [
    i + 1,
    r.student.registration || "",
    r.student.fullName,
    r.classroom.name,
    g && r.situation !== "no_key" ? g.correct : null,
    g && r.situation !== "no_key" ? g.wrong : null,
    g && r.situation !== "no_key" ? g.blank : null,
    g && r.situation !== "no_key" ? g.multiple : null,
    g?.final ?? null,
    SITUATION_LABEL[r.situation],
    g?.override ? `${g.override.reason} (calculada: ${g.computed?.toFixed(ev.decimals).replace(".", ",")})` : "",
  ];
}

export function fileBase(ev: Evaluation, suffix = "") {
  const slug = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 50);
  return `notas_${slug(ev.title)}${suffix ? "_" + slug(suffix) : ""}`;
}

export async function buildXlsx(ev: Evaluation, byClass: { name: string; rows: ResultRow[] }[], school: string): Promise<Blob> {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = "Gabaritos";
  const numFmt = ev.decimals === 0 ? "0" : "0." + "0".repeat(ev.decimals);
  const qHead = Array.from({ length: ev.numQuestions }, (_, i) => `Q${i + 1}`);
  const blue = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F4E79" } } as const;

  // Resumo
  const rs = wb.addWorksheet("Resumo");
  rs.addRow([ev.title]).font = { bold: true, size: 14 };
  rs.addRow([[school, ev.subject, ev.appliedOn ? ev.appliedOn.split("-").reverse().join("/") : ""].filter(Boolean).join(" · ")]).font = { color: { argb: "FF555555" } };
  rs.addRow([]);
  const h = rs.addRow(["Turma", "Estudantes", "Com nota", "Revisão pendente", "Sem cartão corrigido", "Média", "Maior nota", "Menor nota"]);
  h.eachCell((c) => { c.font = { bold: true, color: { argb: "FFFFFFFF" } }; c.fill = blue; });
  for (const cls of byClass) {
    const st = stats(cls.rows, ev);
    const r = rs.addRow([cls.name, st.students, st.graded, st.pending, st.noScan, st.mean, st.max, st.min]);
    [6, 7, 8].forEach((i) => (r.getCell(i).numFmt = ev.decimals === 0 ? "0.0" : "0." + "0".repeat(Math.max(2, ev.decimals))));
  }
  rs.addRow([]);
  rs.addRow(["Distribuição das notas (todas as turmas)"]).font = { bold: true };
  const all = stats(byClass.flatMap((c) => c.rows), ev);
  for (const b of all.bins) rs.addRow([`${b.from.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} a ${b.to.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}`, b.count]);
  rs.columns.forEach((c, i) => (c.width = i === 0 ? 34 : 14));

  // Uma aba por turma
  for (const cls of byClass) {
    const ws = wb.addWorksheet(cls.name.replace(/[\\/*?:[\]]/g, "-").slice(0, 31), { views: [{ state: "frozen", xSplit: 3, ySplit: 1 }] });
    const head = ws.addRow([...HEAD, ...qHead]);
    head.eachCell((c) => {
      c.font = { bold: true, color: { argb: "FFFFFFFF" } };
      c.fill = blue;
      c.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    });
    head.height = 30;
    cls.rows.forEach((r, i) => {
      const row = ws.addRow([...rowValues(r, i, ev), ...answersOf(r, ev.numQuestions)]);
      row.getCell(9).numFmt = numFmt;
      row.getCell(9).font = { bold: true };
      const color = r.situation === "no_scan" ? "FFF8D7DA" : r.situation === "pending" ? "FFFFF3CD" : null;
      if (color) row.eachCell({ includeEmpty: true }, (c) => (c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: color } }));
      row.eachCell({ includeEmpty: true }, (c) => (c.border = { bottom: { style: "thin", color: { argb: "FFD0D7DE" } } }));
    });
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: Math.max(1, cls.rows.length + 1), column: HEAD.length + qHead.length } };
    const widths = [5, 13, 38, 9, 8, 7, 9, 9, 8, 20, 34];
    widths.forEach((w, i) => (ws.getColumn(i + 1).width = w));
    for (let i = 0; i < qHead.length; i++) ws.getColumn(HEAD.length + i + 1).width = 5;
    const st = stats(cls.rows, ev);
    ws.addRow([]);
    const sum = ws.addRow(["", "", `Média: ${st.mean === null ? "-" : st.mean.toFixed(2).replace(".", ",")}   Maior: ${st.max ?? "-"}   Menor: ${st.min ?? "-"}   Estudantes: ${st.students}`]);
    sum.font = { italic: true, color: { argb: "FF555555" } };
  }

  // Gabarito
  if (ev.key) {
    const gk = wb.addWorksheet("Gabarito");
    const gh = gk.addRow(["Questão", "Resposta", "Valor", "Anulada"]);
    gh.font = { bold: true };
    ev.key.forEach((k) => gk.addRow([k.q, k.correct.replace(",", "/"), k.weight, k.annulled ? "Sim" : "Não"]));
  }
  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

export function buildCsv(ev: Evaluation, rows: ResultRow[]): Blob {
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? "" : typeof v === "number" ? String(v).replace(".", ",") : String(v);
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const qHead = Array.from({ length: ev.numQuestions }, (_, i) => `Q${i + 1}`);
  const lines = [[...HEAD, ...qHead].join(";")];
  rows.forEach((r, i) => lines.push([...rowValues(r, i, ev), ...answersOf(r, ev.numQuestions)].map(esc).join(";")));
  return new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
}
