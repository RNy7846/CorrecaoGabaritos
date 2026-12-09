import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { db, newId, now, type Evaluation } from "../db/db";
import { ROUNDING_LABELS } from "../domain/grading";
import { computeLayout } from "../omr/layout";
import { Alert, Button, Card, Field, Input, PageHeader, Select, Textarea, cx, useToast } from "../components/ui";

export type EvalForm = Pick<Evaluation, "title" | "subject" | "appliedOn" | "numQuestions" | "numAlternatives" | "instructions" | "scaleMode" | "scaleMax" | "decimals" | "rounding" | "annulledPolicy" | "classroomIds">;

export const EMPTY_FORM: EvalForm = {
  title: "", subject: "", appliedOn: "", numQuestions: 10, numAlternatives: 5, instructions: "",
  scaleMode: "normalized", scaleMax: 10, decimals: 1, rounding: "half_up", annulledPolicy: "award", classroomIds: [],
};

const PRESETS = [10, 20, 30, 40];

export function EvaluationFields({ v, set, locked }: { v: EvalForm; set: (v: EvalForm) => void; locked?: boolean }) {
  const classes = useLiveQuery(() => db.classrooms.orderBy("order").toArray(), []);
  const counts = useLiveQuery(async () => {
    const m: Record<string, number> = {};
    await db.students.each((s) => { if (s.active) m[s.classroomId] = (m[s.classroomId] ?? 0) + 1; });
    return m;
  }, []);
  const subjects = useLiveQuery(async () => [...new Set((await db.evaluations.toArray()).map((e) => e.subject).filter(Boolean))], []);
  const [advanced, setAdvanced] = useState(false);
  const up = <K extends keyof EvalForm>(k: K) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    set({ ...v, [k]: typeof EMPTY_FORM[k] === "number" ? Number(e.target.value) : e.target.value });

  return (
    <div className="space-y-4">
      <Card>
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Nome da avaliação" className="md:col-span-2">
            <Input value={v.title} onChange={up("title")} placeholder="Ex.: Avaliação Bimestral de Matemática" autoFocus />
          </Field>
          <Field label="Turmas" className="md:col-span-2" hint="A mesma prova pode ser aplicada em várias turmas.">
            <div className="flex flex-wrap gap-2">
              {classes?.map((c) => {
                const on = v.classroomIds.includes(c.id);
                return (
                  <button type="button" key={c.id} onClick={() => set({ ...v, classroomIds: on ? v.classroomIds.filter((x) => x !== c.id) : [...v.classroomIds, c.id] })}
                    className={cx("rounded-full px-3 py-1.5 text-sm ring-1", on ? "bg-blue-700 text-white ring-blue-700" : "bg-white text-slate-700 ring-slate-300 hover:bg-slate-50")}>
                    {c.name} <span className="opacity-70">({counts?.[c.id] ?? 0})</span>
                  </button>
                );
              })}
            </div>
          </Field>
          <Field label="Quantidade de questões">
            <div className="flex gap-2">
              <Input type="number" min={1} max={150} value={v.numQuestions} disabled={locked} className="w-24" onChange={up("numQuestions")} />
              {PRESETS.map((p) => (
                <button type="button" disabled={locked} key={p} onClick={() => set({ ...v, numQuestions: p })}
                  className={cx("rounded-lg px-3 text-sm ring-1", v.numQuestions === p ? "bg-slate-800 text-white ring-slate-800" : "ring-slate-300 hover:bg-slate-50", locked && "opacity-50")}>{p}</button>
              ))}
            </div>
          </Field>
          <Field label="Alternativas por questão">
            <Select value={v.numAlternatives} disabled={locked} onChange={up("numAlternatives")}>
              {[2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n} value={n}>{n} (A-{"ABCDEFGH"[n - 1]})</option>)}
            </Select>
          </Field>
          <Field label="Disciplina (opcional)">
            <Input list="subjects" value={v.subject ?? ""} onChange={up("subject")} placeholder="Matemática" />
            <datalist id="subjects">{subjects?.map((s) => <option key={s} value={s} />)}</datalist>
          </Field>
          <Field label="Data (opcional)"><Input type="date" value={v.appliedOn ?? ""} onChange={up("appliedOn")} /></Field>
        </div>
        {locked && <div className="mt-4"><Alert tone="amber">Os cartões já foram gerados: a quantidade de questões e de alternativas não pode mais mudar. Duplique a avaliação se precisar.</Alert></div>}
        <p className="mt-4 text-xs text-slate-500">Padrão: nota de 0 a 10, uma casa decimal, todas as questões com o mesmo valor.</p>
      </Card>
      <button type="button" onClick={() => setAdvanced(!advanced)} className="flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-slate-900">
        <ChevronDown className={cx("h-4 w-4 transition", advanced && "rotate-180")} /> Opções avançadas (escala da nota, arredondamento, instruções)
      </button>
      {advanced && (
        <Card>
          <div className="grid gap-4 md:grid-cols-4">
            <Field label="Escala da nota">
              <Select value={v.scaleMode === "points" ? "points" : String(v.scaleMax)} onChange={(e) => {
                const val = e.target.value;
                if (val === "points") set({ ...v, scaleMode: "points" });
                else if (val === "custom") set({ ...v, scaleMode: "normalized", scaleMax: [10, 100].includes(v.scaleMax) ? 20 : v.scaleMax });
                else set({ ...v, scaleMode: "normalized", scaleMax: Number(val) });
              }}>
                <option value="10">0 a 10</option>
                <option value="100">0 a 100</option>
                <option value="points">Soma dos pontos</option>
                {v.scaleMode === "normalized" && ![10, 100].includes(v.scaleMax) && <option value={String(v.scaleMax)}>0 a {v.scaleMax}</option>}
                <option value="custom">Outra...</option>
              </Select>
            </Field>
            {v.scaleMode === "normalized" && ![10, 100].includes(v.scaleMax) && <Field label="Nota máxima"><Input type="number" min={1} value={v.scaleMax} onChange={up("scaleMax")} /></Field>}
            <Field label="Casas decimais"><Select value={v.decimals} onChange={up("decimals")}>{[0, 1, 2].map((d) => <option key={d} value={d}>{d}</option>)}</Select></Field>
            <Field label="Arredondamento">
              <Select value={v.rounding} onChange={up("rounding")}>
                {Object.entries(ROUNDING_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </Select>
            </Field>
            <Field label="Questão anulada">
              <Select value={v.annulledPolicy} onChange={up("annulledPolicy")}>
                <option value="award">Todos ganham o ponto</option>
                <option value="exclude">Sai do total</option>
              </Select>
            </Field>
            <Field label="Instruções extras no cartão" className="md:col-span-3" hint="Até 180 caracteres.">
              <Textarea rows={1} maxLength={180} value={v.instructions ?? ""} onChange={up("instructions")} />
            </Field>
          </div>
          <p className="mt-3 text-xs text-slate-500">Valores diferentes por questão são definidos no gabarito.</p>
        </Card>
      )}
    </div>
  );
}

export function validateForm(v: EvalForm): string | null {
  if (v.title.trim().length < 3) return "Informe o nome da avaliação.";
  if (!v.classroomIds.length) return "Selecione ao menos uma turma.";
  try {
    computeLayout(v.numQuestions, v.numAlternatives);
  } catch (e) {
    return (e as Error).message;
  }
  return null;
}

export default function EvaluationForm() {
  const nav = useNavigate();
  const t = useToast();
  const [v, setV] = useState<EvalForm>(EMPTY_FORM);
  const problem = validateForm(v);
  const save = async () => {
    const id = newId();
    await db.evaluations.add({
      ...v, id, title: v.title.trim(), subject: v.subject?.trim() || undefined, appliedOn: v.appliedOn || undefined,
      instructions: v.instructions?.trim() || undefined, key: null, createdAt: now(), history: [{ at: now(), text: "Avaliação criada" }],
    });
    t.ok("Avaliação criada. Agora informe o gabarito.");
    nav(`/avaliacoes/${id}?aba=gabarito`);
  };
  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800"><ArrowLeft className="h-4 w-4" /> Avaliações</Link>
      <PageHeader title="Nova avaliação" />
      <EvaluationFields v={v} set={setV} />
      <div className="mt-6 flex items-center justify-end gap-3">
        {problem && <span className="text-xs text-slate-500">{problem}</span>}
        <Button onClick={save} disabled={!!problem}>Criar avaliação</Button>
      </div>
    </div>
  );
}
