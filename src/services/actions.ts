// Operações do professor: cartões, revisão, duplicidades, gabarito e notas.
import { db, getSettings, newId, now, type Evaluation, type Scan, type Sheet } from "../db/db";
import { parseLetters } from "../domain/grading";
import { newShortCode, newToken } from "../domain/qr";
import type { SheetPrint } from "../domain/sheetPdf";
import { LAYOUT_VERSION, LETTERS, computeLayout } from "../omr/layout";
import { activeScanFor, startProcessing } from "./processing";

export async function addHistory(evId: string, text: string) {
  await db.evaluations.where("id").equals(evId).modify((e) => {
    e.history = [...(e.history ?? []), { at: now(), text }].slice(-300);
  });
}

// cartões

/** Cria um cartão (QR único) para cada estudante ativo das turmas que ainda não tem. */
export async function ensureSheets(ev: Evaluation, classroomIds = ev.classroomIds): Promise<number> {
  computeLayout(ev.numQuestions, ev.numAlternatives);
  let created = 0;
  await db.transaction("rw", db.sheets, db.students, db.classrooms, async () => {
    for (const cid of classroomIds) {
      const cls = await db.classrooms.get(cid);
      if (!cls) continue;
      const students = (await db.students.where("classroomId").equals(cid).toArray()).filter((s) => s.active);
      const used = new Set((await db.sheets.where("evaluationId").equals(ev.id).toArray()).map((s) => s.shortCode));
      for (const st of students) {
        const existing = await db.sheets.where("[evaluationId+studentId]").equals([ev.id, st.id]).filter((s) => !s.revokedAt).first();
        if (existing) continue;
        let code = newShortCode();
        while (used.has(code)) code = newShortCode();
        used.add(code);
        await db.sheets.add({
          id: newId(), evaluationId: ev.id, studentId: st.id, classroomId: cid, token: newToken(), shortCode: code,
          layoutVersion: LAYOUT_VERSION, numQuestions: ev.numQuestions, numAlternatives: ev.numAlternatives,
          studentName: st.fullName, registration: st.registration, classroomName: cls.name, createdAt: now(), printCount: 0,
        });
        created++;
      }
    }
  });
  if (created) await addHistory(ev.id, `${created} cartão(ões) gerado(s)`);
  return created;
}

export async function sheetsPdf(ev: Evaluation, sheets: Sheet[]): Promise<Blob> {
  const s = await getSettings();
  const items: SheetPrint[] = sheets.map((sh) => ({
    school: s.schoolName, evaluationTitle: ev.title, subject: ev.subject, appliedOn: ev.appliedOn, instructions: ev.instructions,
    studentName: sh.studentName, registration: sh.registration, classroomName: sh.classroomName, token: sh.token,
    shortCode: sh.shortCode, numQuestions: sh.numQuestions, numAlternatives: sh.numAlternatives,
  }));
  const { renderSheetsPdf } = await import("../domain/sheetPdf");
  const doc = renderSheetsPdf(items, ev.title);
  await db.sheets.bulkUpdate(sheets.map((sh) => ({ key: sh.id, changes: { printCount: sh.printCount + 1 } })));
  return doc.output("blob");
}

export async function reissueSheet(sheet: Sheet): Promise<void> {
  const ev = await db.evaluations.get(sheet.evaluationId);
  if (await activeScanFor(sheet.id)) throw new Error("Este cartão já foi corrigido.");
  await db.sheets.update(sheet.id, { revokedAt: now() });
  await ensureSheets(ev!, [sheet.classroomId]);
  await addHistory(sheet.evaluationId, `Nova via emitida para ${sheet.studentName}`);
}

// revisão

function statusFrom(scan: Scan): Scan["status"] {
  const a = scan.answers ?? [];
  if (a.some((x) => x.final === null)) return "needs_review";
  return a.some((x) => x.resolution === "manual") ? "reviewed" : "read";
}

export async function setAnswer(scanId: string, q: number, value: string) {
  const scan = await db.scans.get(scanId);
  if (!scan?.answers) return;
  const ev = await db.evaluations.get(scan.evaluationId);
  const allowed = new Set(LETTERS.slice(0, ev!.numAlternatives).split(""));
  const letters = [...parseLetters(value)].filter((l) => allowed.has(l)).sort().join(",");
  scan.answers = scan.answers.map((a) =>
    a.q === q ? { ...a, final: letters, resolution: letters === a.detected && !a.needsReview ? "confirmed" : "manual", reviewedAt: now() } : a,
  );
  const status = ["read", "needs_review", "reviewed"].includes(scan.status) ? statusFrom(scan) : scan.status;
  await db.scans.update(scanId, { answers: scan.answers, status });
}

export async function acceptAllSuggestions(scanId: string) {
  const scan = await db.scans.get(scanId);
  if (!scan?.answers) return;
  scan.answers = scan.answers.map((a) => (a.final === null ? { ...a, final: a.detected, resolution: "confirmed", reviewedAt: now() } : a));
  await db.scans.update(scanId, { answers: scan.answers, status: ["needs_review"].includes(scan.status) ? statusFrom(scan) : scan.status });
}

export async function assignSheet(scanId: string, sheetId: string) {
  const scan = await db.scans.get(scanId);
  const sheet = await db.sheets.get(sheetId);
  if (!scan || !sheet || scan.status !== "unidentified") return;
  const other = await activeScanFor(sheetId, scanId);
  const patch: Partial<Scan> = { sheetId, identifiedBy: "manual", errorMessage: undefined };
  if (other) Object.assign(patch, { status: "duplicate", duplicateOfId: other.id, duplicateReason: "same_sheet", errorMessage: `${sheet.studentName} já tem um cartão corrigido. Escolha qual foto vale.` });
  else patch.status = statusFrom(scan);
  await db.scans.update(scanId, patch);
  await addHistory(scan.evaluationId, `Foto "${scan.fileName}" associada manualmente a ${sheet.studentName}`);
}

export async function resolveDuplicate(scanId: string, action: "keep_old" | "use_new" | "process") {
  const scan = await db.scans.get(scanId);
  if (!scan || scan.status !== "duplicate") return;
  if (action === "keep_old") await db.scans.update(scanId, { status: "discarded" });
  else if (action === "process") {
    await db.scans.update(scanId, { status: "queued", duplicateOfId: undefined, duplicateReason: undefined, errorMessage: undefined });
    startProcessing();
  } else if (action === "use_new" && scan.sheetId) {
    const old = await activeScanFor(scan.sheetId, scanId);
    if (old) await db.scans.update(old.id, { status: "superseded" });
    await db.scans.update(scanId, { status: statusFrom(scan), duplicateOfId: undefined, duplicateReason: undefined, errorMessage: undefined });
    await addHistory(scan.evaluationId, `Foto "${scan.fileName}" substituiu a leitura anterior`);
  }
}

export async function retryScan(scanId: string) {
  await db.scans.update(scanId, { status: "queued", errorMessage: undefined, attempts: 0 });
  startProcessing();
}

export async function discardScan(scanId: string) {
  await db.scans.update(scanId, { status: "discarded" });
}

export async function deleteScanForever(scan: Scan) {
  await db.transaction("rw", db.scans, db.blobs, async () => {
    await db.scans.delete(scan.id);
    await db.blobs.bulkDelete([`${scan.id}:input`, `${scan.id}:original`, `${scan.id}:overlay`]);
  });
}

// notas

export async function setOverride(evaluationId: string, studentId: string, score: number | null, reason: string) {
  const id = `${evaluationId}:${studentId}`;
  const st = await db.students.get(studentId);
  if (score === null) {
    await db.overrides.delete(id);
    await addHistory(evaluationId, `Nota de ${st?.fullName} voltou ao valor calculado. Motivo: ${reason}`);
  } else {
    await db.overrides.put({ id, evaluationId, studentId, score, reason, at: now() });
    await addHistory(evaluationId, `Nota de ${st?.fullName} alterada para ${String(score).replace(".", ",")}. Motivo: ${reason}`);
  }
}

export async function deleteEvaluation(ev: Evaluation) {
  const scans = await db.scans.where("evaluationId").equals(ev.id).toArray();
  await db.transaction("rw", [db.evaluations, db.sheets, db.scans, db.blobs, db.overrides], async () => {
    await db.blobs.bulkDelete(scans.flatMap((s) => [`${s.id}:input`, `${s.id}:original`, `${s.id}:overlay`]));
    await db.scans.where("evaluationId").equals(ev.id).delete();
    await db.sheets.where("evaluationId").equals(ev.id).delete();
    await db.overrides.where("evaluationId").equals(ev.id).delete();
    await db.evaluations.delete(ev.id);
  });
}

/** Apaga as fotos (mantém leituras e notas). Útil para liberar espaço e por privacidade. */
export async function purgePhotos(evaluationId?: string): Promise<number> {
  const scans = evaluationId ? await db.scans.where("evaluationId").equals(evaluationId).toArray() : await db.scans.toArray();
  const keys = scans.flatMap((s) => [`${s.id}:original`, `${s.id}:overlay`]);
  await db.blobs.bulkDelete(keys);
  return scans.length;
}
