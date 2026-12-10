// Arquivo da avaliação que a coordenação envia ao professor. Leva a configuração da avaliação,
// as turmas, os estudantes e os códigos (tokens) dos cartões impressos, para que o aparelho do
// professor reconheça cada cartão pelo QR Code. Não leva fotos nem notas.
import type { Classroom, Evaluation, Sheet, Student } from "../db/db";

export const PACKAGE_KIND = "gabaritos-avaliacao";
export const PACKAGE_VERSION = 1;

type PackageEvaluation = Omit<Evaluation, "history" | "archived" | "sentAt" | "importedAt">;

export type EvalPackage = {
  kind: typeof PACKAGE_KIND;
  version: number;
  exportedAt: string;
  schoolName: string;
  evaluation: PackageEvaluation;
  classrooms: { id: string; name: string; order: number }[];
  students: Student[];
  sheets: Sheet[];
};

export function buildPackage(args: {
  ev: Evaluation;
  classroomIds: string[];
  classrooms: Classroom[];
  students: Student[];
  sheets: Sheet[];
  schoolName: string;
  includeKey: boolean;
  at: string;
}): EvalPackage {
  const { ev, classroomIds, includeKey } = args;
  const sheets = args.sheets.filter((s) => s.evaluationId === ev.id && classroomIds.includes(s.classroomId));
  const studentIds = new Set(sheets.map((s) => s.studentId));
  const { history: _h, archived: _a, sentAt: _s, importedAt: _i, ...rest } = ev;
  return {
    kind: PACKAGE_KIND,
    version: PACKAGE_VERSION,
    exportedAt: args.at,
    schoolName: args.schoolName,
    evaluation: { ...rest, classroomIds: [...classroomIds], key: includeKey ? ev.key : null },
    classrooms: args.classrooms.filter((c) => classroomIds.includes(c.id)).map((c) => ({ id: c.id, name: c.name, order: c.order })),
    students: args.students.filter((s) => studentIds.has(s.id)),
    sheets,
  };
}

const bad = () => new Error("Este arquivo não é uma avaliação enviada pela coordenação. Peça o arquivo de novo.");

export function parsePackage(text: string): EvalPackage {
  let p: EvalPackage;
  try {
    p = JSON.parse(text);
  } catch {
    throw bad();
  }
  if (!p || p.kind !== PACKAGE_KIND) throw bad();
  if (typeof p.version !== "number" || p.version > PACKAGE_VERSION) {
    throw new Error("Este arquivo foi gerado por uma versão mais nova do aplicativo. Recarregue a página e tente de novo.");
  }
  const ev = p.evaluation;
  const okEval = ev && typeof ev.id === "string" && typeof ev.title === "string" && Number.isInteger(ev.numQuestions)
    && Number.isInteger(ev.numAlternatives) && Array.isArray(ev.classroomIds);
  if (!okEval || !Array.isArray(p.classrooms) || !Array.isArray(p.students) || !Array.isArray(p.sheets)) throw bad();
  for (const s of p.sheets) {
    if (typeof s.id !== "string" || typeof s.token !== "string" || s.evaluationId !== ev.id || typeof s.studentId !== "string") throw bad();
  }
  if (!p.sheets.length) throw new Error("O arquivo não tem nenhum cartão. A coordenação precisa gerar os cartões antes de enviar.");
  return p;
}

const sameName = (a: string, b: string) => {
  const n = (s: string) => s.toLowerCase().replace(/[°ª]/g, "º").replace(/\s+/g, "");
  return n(a) === n(b);
};

export type ImportPlan = {
  evaluation: Evaluation;
  newClassrooms: Classroom[];
  students: Student[];
  sheets: Sheet[];
  classroomNames: string[];
  isUpdate: boolean;
};

/** Decide o que gravar no aparelho do professor. As turmas são reaproveitadas pelo nome ("1º A"),
 *  estudantes e cartões mantêm os mesmos códigos da coordenação. Receber o mesmo arquivo de novo
 *  (ou o de outra turma da mesma avaliação) só atualiza, sem perder fotos e notas. */
export function planImport(p: EvalPackage, local: { classrooms: Classroom[]; evaluation?: Evaluation; at: string }): ImportPlan {
  if (local.evaluation && !local.evaluation.importedAt) {
    throw new Error("Esta avaliação foi criada neste aparelho. O arquivo serve para o aparelho do professor.");
  }
  if (local.evaluation && (local.evaluation.numQuestions !== p.evaluation.numQuestions || local.evaluation.numAlternatives !== p.evaluation.numAlternatives)) {
    throw new Error("A quantidade de questões deste arquivo é diferente da avaliação já recebida. Peça à coordenação o arquivo atualizado.");
  }
  const map = new Map<string, string>();
  const newClassrooms: Classroom[] = [];
  let order = Math.max(-1, ...local.classrooms.map((c) => c.order));
  for (const c of p.classrooms) {
    const found = local.classrooms.find((l) => l.id === c.id) ?? local.classrooms.find((l) => sameName(l.name, c.name));
    if (found) {
      map.set(c.id, found.id);
    } else {
      newClassrooms.push({ id: c.id, name: c.name, order: ++order, createdAt: local.at });
      map.set(c.id, c.id);
    }
  }
  const mapId = (id: string) => map.get(id) ?? id;
  const students = p.students.map((s) => ({ ...s, classroomId: mapId(s.classroomId) }));
  const sheets = p.sheets.map((s) => ({ ...s, classroomId: mapId(s.classroomId) }));
  const classroomIds = p.evaluation.classroomIds.map(mapId);
  const classroomNames = p.classrooms.map((c) => c.name);
  const label = classroomNames.join(", ");

  let evaluation: Evaluation;
  if (local.evaluation) {
    const prev = local.evaluation;
    evaluation = {
      ...prev,
      classroomIds: [...new Set([...prev.classroomIds, ...classroomIds])],
      key: prev.key ?? p.evaluation.key ?? null,
      history: [...(prev.history ?? []), { at: local.at, text: `Arquivo da coordenação recebido de novo (${label})` }],
    };
  } else {
    evaluation = {
      ...p.evaluation,
      classroomIds,
      key: p.evaluation.key ?? null,
      createdAt: local.at,
      importedAt: local.at,
      archived: false,
      history: [{ at: local.at, text: `Recebida da coordenação (${label})` }],
    };
  }
  return { evaluation, newClassrooms, students, sheets, classroomNames, isUpdate: !!local.evaluation };
}
