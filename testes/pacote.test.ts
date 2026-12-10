import { describe, expect, it } from "vitest";
import type { Classroom, Evaluation, Sheet, Student } from "../src/db/db";
import { buildPackage, parsePackage, planImport, type EvalPackage } from "../src/domain/evalPackage";

const AT = "2026-12-10T10:00:00.000Z";
const coordClasses: Classroom[] = [
  { id: "c1a", name: "1º A", order: 0, createdAt: AT },
  { id: "c1b", name: "1º B", order: 1, createdAt: AT },
  { id: "c3c", name: "3º C", order: 8, createdAt: AT },
];
const students: Student[] = [
  { id: "s1", classroomId: "c1a", fullName: "Ana Lima", registration: "1", active: true, createdAt: AT },
  { id: "s2", classroomId: "c1a", fullName: "Bruno Sá", registration: "2", active: true, createdAt: AT },
  { id: "s3", classroomId: "c1b", fullName: "Carla Dias", registration: "3", active: true, createdAt: AT },
  { id: "s9", classroomId: "c3c", fullName: "Outra Turma", registration: "9", active: true, createdAt: AT },
];
const ev: Evaluation = {
  id: "ev1", title: "Matemática 1º bimestre", numQuestions: 10, numAlternatives: 5, scaleMode: "normalized", scaleMax: 10,
  decimals: 1, rounding: "half_up", annulledPolicy: "award", classroomIds: ["c1a", "c1b"], createdAt: AT,
  key: Array.from({ length: 10 }, (_, i) => ({ q: i + 1, correct: "ABCDE"[i % 5], weight: 1, annulled: false })),
  history: [{ at: AT, text: "Criada" }], sentAt: AT,
};
const sheet = (id: string, st: Student, extra: Partial<Sheet> = {}): Sheet => ({
  id, evaluationId: "ev1", studentId: st.id, classroomId: st.classroomId, token: `TOKEN${id.toUpperCase()}AAAAAAAAAA`.slice(0, 16),
  shortCode: "ABCD2345", layoutVersion: 2, numQuestions: 10, numAlternatives: 5, studentName: st.fullName, registration: st.registration,
  classroomName: coordClasses.find((c) => c.id === st.classroomId)!.name, createdAt: AT, printCount: 1, ...extra,
});
const sheets = [sheet("h1", students[0]), sheet("h2", students[1]), sheet("h3", students[2])];

// aparelho do professor: turmas padrão criadas com outros códigos
const teacherClasses: Classroom[] = ["1º A", "1º B", "1º C"].map((name, i) => ({ id: `t${i}`, name, order: i, createdAt: AT }));

const pack = (classroomIds: string[], includeKey = true): EvalPackage =>
  parsePackage(JSON.stringify(buildPackage({ ev, classroomIds, classrooms: coordClasses, students, sheets, schoolName: "Escola X", includeKey, at: AT })));

describe("arquivo da avaliação (coordenação para professor)", () => {
  it("leva só as turmas escolhidas, sem histórico e sem dados de outras turmas", () => {
    const p = pack(["c1a"]);
    expect(p.sheets.map((s) => s.id)).toEqual(["h1", "h2"]);
    expect(p.students.map((s) => s.id).sort()).toEqual(["s1", "s2"]);
    expect(p.classrooms.map((c) => c.name)).toEqual(["1º A"]);
    expect(p.evaluation.classroomIds).toEqual(["c1a"]);
    expect("history" in p.evaluation).toBe(false);
    expect("sentAt" in p.evaluation).toBe(false);
  });

  it("pode ir com ou sem o gabarito", () => {
    expect(pack(["c1a"], true).evaluation.key).toHaveLength(10);
    expect(pack(["c1a"], false).evaluation.key).toBeNull();
  });

  it("no professor, reaproveita as turmas pelo nome e mantém os códigos dos cartões", () => {
    const plan = planImport(pack(["c1a", "c1b"]), { classrooms: teacherClasses, at: AT });
    expect(plan.isUpdate).toBe(false);
    expect(plan.newClassrooms).toHaveLength(0);
    expect(plan.evaluation.classroomIds).toEqual(["t0", "t1"]);
    expect(plan.evaluation.importedAt).toBe(AT);
    expect(plan.evaluation.sentAt).toBeUndefined();
    expect(plan.sheets.map((s) => [s.id, s.token, s.classroomId])).toEqual(sheets.map((s, i) => [s.id, s.token, i < 2 ? "t0" : "t1"]));
    expect(plan.students.find((s) => s.id === "s3")!.classroomId).toBe("t1");
    expect(plan.evaluation.key).toHaveLength(10);
  });

  it("cria a turma que o professor ainda não tem", () => {
    const sh9 = sheet("h9", students[3]);
    const p = parsePackage(JSON.stringify(buildPackage({ ev: { ...ev, classroomIds: ["c3c"] }, classroomIds: ["c3c"], classrooms: coordClasses, students, sheets: [sh9], schoolName: "", includeKey: false, at: AT })));
    const plan = planImport(p, { classrooms: teacherClasses, at: AT });
    expect(plan.newClassrooms.map((c) => [c.id, c.name, c.order])).toEqual([["c3c", "3º C", 3]]);
    expect(plan.evaluation.classroomIds).toEqual(["c3c"]);
  });

  it("receber outra turma da mesma avaliação junta as turmas e preserva o gabarito do professor", () => {
    const first = planImport(pack(["c1a"], false), { classrooms: teacherClasses, at: AT });
    const teacherKey = Array.from({ length: 10 }, (_, i) => ({ q: i + 1, correct: "E", weight: 1, annulled: false }));
    const local = { ...first.evaluation, key: teacherKey };
    const second = planImport(pack(["c1b"], true), { classrooms: teacherClasses, evaluation: local, at: "2026-12-11T10:00:00.000Z" });
    expect(second.isUpdate).toBe(true);
    expect(second.evaluation.classroomIds).toEqual(["t0", "t1"]);
    expect(second.evaluation.key).toBe(teacherKey);
    expect(second.evaluation.importedAt).toBe(AT);
    expect(second.evaluation.history.at(-1)!.text).toContain("recebido de novo");
  });

  it("não deixa importar no aparelho que criou a avaliação", () => {
    expect(() => planImport(pack(["c1a"]), { classrooms: coordClasses, evaluation: ev, at: AT })).toThrow(/criada neste aparelho/);
  });

  it("recusa arquivos que não são de avaliação", () => {
    expect(() => parsePackage("não é json")).toThrow(/não é uma avaliação/);
    expect(() => parsePackage(JSON.stringify({ kind: "outra-coisa" }))).toThrow(/não é uma avaliação/);
    expect(() => parsePackage(JSON.stringify({ ...pack(["c1a"]), version: 99 }))).toThrow(/versão mais nova/);
    expect(() => parsePackage(JSON.stringify({ ...pack(["c1a"]), sheets: [] }))).toThrow(/nenhum cartão/);
  });
});
