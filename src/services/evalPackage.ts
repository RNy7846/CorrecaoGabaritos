// Gravação e leitura do arquivo da avaliação no banco local.
import { db, getSettings, now, type Evaluation } from "../db/db";
import { buildPackage, parsePackage, planImport } from "../domain/evalPackage";
import { fileBase } from "../domain/exportGrades";
import { addHistory } from "./actions";

/** Coordenação: gera o arquivo para o professor com os cartões das turmas escolhidas. */
export async function exportPackage(ev: Evaluation, classroomIds: string[], includeKey: boolean, label: string): Promise<File> {
  const [classrooms, sheets, settings] = await Promise.all([
    db.classrooms.bulkGet(classroomIds),
    db.sheets.where("evaluationId").equals(ev.id).toArray(),
    getSettings(),
  ]);
  const students = await db.students.bulkGet([...new Set(sheets.map((s) => s.studentId))]);
  const at = now();
  const pkg = buildPackage({
    ev, classroomIds, includeKey, at, schoolName: settings.schoolName,
    classrooms: classrooms.filter((c) => !!c), students: students.filter((s) => !!s), sheets,
  });
  if (!pkg.sheets.length) throw new Error("Gere os cartões antes de enviar o arquivo ao professor.");
  await db.evaluations.update(ev.id, { sentAt: at });
  await addHistory(ev.id, `Arquivo para o professor gerado (${label}, ${pkg.sheets.filter((s) => !s.revokedAt).length} cartões${pkg.evaluation.key ? ", com gabarito" : ""})`);
  const name = `${fileBase(ev, label).replace(/^notas_/, "avaliacao_")}.json`;
  return new File([JSON.stringify(pkg)], name, { type: "application/json" });
}

/** Professor: recebe o arquivo da coordenação. */
export async function importPackage(file: File) {
  if (file.size > 20 * 1024 * 1024) throw new Error("Arquivo grande demais para ser uma avaliação.");
  const pkg = parsePackage(await file.text());
  const at = now();
  const plan = planImport(pkg, {
    classrooms: await db.classrooms.toArray(),
    evaluation: await db.evaluations.get(pkg.evaluation.id),
    at,
  });
  await db.transaction("rw", [db.evaluations, db.classrooms, db.students, db.sheets, db.settings], async () => {
    if (plan.newClassrooms.length) await db.classrooms.bulkPut(plan.newClassrooms);
    await db.students.bulkPut(plan.students);
    await db.sheets.bulkPut(plan.sheets);
    await db.evaluations.put(plan.evaluation);
    const s = await db.settings.get("app");
    if (s && !s.schoolName && pkg.schoolName) await db.settings.update("app", { schoolName: pkg.schoolName });
  });
  return {
    evaluation: plan.evaluation,
    isUpdate: plan.isUpdate,
    classrooms: plan.classroomNames,
    cards: plan.sheets.filter((s) => !s.revokedAt).length,
  };
}
