import { useEffect, useMemo, useState } from "react";
import { Save } from "lucide-react";
import { db, type Evaluation, type KeyItem } from "../../db/db";
import { addHistory } from "../../services/actions";
import { Button, Card, Field, Input, Table, cx, td, th, useToast } from "../../components/ui";

type Row = { q: number; correct: string[]; weight: number; annulled: boolean };

export default function AnswerKeyStep({ ev }: { ev: Evaluation }) {
  const t = useToast();
  const letters = "ABCDEFGH".slice(0, ev.numAlternatives).split("");
  const fromKey = (k: KeyItem[] | null): Row[] =>
    Array.from({ length: ev.numQuestions }, (_, i) => {
      const it = k?.find((x) => x.q === i + 1);
      return { q: i + 1, correct: it ? it.correct.split(",").filter(Boolean) : [], weight: it?.weight ?? 1, annulled: it?.annulled ?? false };
    });
  const [rows, setRows] = useState<Row[]>(() => fromKey(ev.key));
  const [seq, setSeq] = useState("");
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!dirty) setRows(fromKey(ev.key));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ev.key, ev.numQuestions]);

  const edit = (f: (r: Row[]) => Row[]) => {
    setRows(f);
    setDirty(true);
  };
  const toggle = (q: number, l: string, multi: boolean) =>
    edit((rs) => rs.map((r) => (r.q !== q ? r : { ...r, correct: multi ? (r.correct.includes(l) ? r.correct.filter((x) => x !== l) : [...r.correct, l].sort()) : r.correct.length === 1 && r.correct[0] === l ? [] : [l] })));
  const applySeq = () => {
    const s = seq.toUpperCase().replace(/[^A-H]/g, "");
    edit((rs) => rs.map((r, i) => (s[i] && letters.includes(s[i]) ? { ...r, correct: [s[i]] } : r)));
  };
  const missing = rows.filter((r) => !r.annulled && !r.correct.length).length;
  const total = useMemo(() => rows.filter((r) => !r.annulled).reduce((a, r) => a + (Number(r.weight) || 0), 0), [rows]);

  const save = async () => {
    const corrected = await db.scans.where("evaluationId").equals(ev.id).filter((s) => ["read", "reviewed", "needs_review"].includes(s.status)).count();
    if (ev.key && corrected && !confirm(`Já existem ${corrected} cartão(ões) corrigido(s). As notas serão recalculadas com o novo gabarito. Continuar?`)) return;
    if (total <= 0) return t.err(new Error("A soma dos valores das questões válidas deve ser maior que zero."));
    await db.evaluations.update(ev.id, { key: rows.map((r) => ({ q: r.q, correct: r.correct.join(","), weight: Number(r.weight) || 0, annulled: r.annulled })) });
    await addHistory(ev.id, ev.key ? "Gabarito alterado (notas recalculadas)" : "Gabarito cadastrado");
    setDirty(false);
    t.ok(ev.key ? "Gabarito atualizado. As notas foram recalculadas." : "Gabarito salvo.");
  };

  return (
    <Card title="Respostas corretas" actions={<Button icon={<Save className="h-4 w-4" />} onClick={save} disabled={missing > 0 || !dirty}>{ev.key && !dirty ? "Salvo" : "Salvar gabarito"}</Button>}>
      <div className="mb-4 flex flex-wrap items-end gap-2">
        <Field label="Preenchimento rápido" hint={`Digite as respostas em sequência, ex.: ${"ACEBDABCDE".slice(0, Math.min(10, ev.numQuestions))}`} className="flex-1">
          <Input value={seq} onChange={(x) => setSeq(x.target.value)} placeholder="ACEBD..." />
        </Field>
        <Button variant="secondary" onClick={applySeq} disabled={!seq}>Aplicar</Button>
      </div>
      <p className="mb-3 text-xs text-slate-500">
        Clique na alternativa correta. <b>Ctrl+clique</b> aceita mais de uma resposta. Total de pontos: <b>{total.toLocaleString("pt-BR")}</b>
        {missing > 0 && <span className="text-amber-700"> · faltam {missing} questão(ões)</span>}
      </p>
      <div className="max-h-[60vh] overflow-auto rounded-lg border border-slate-200">
        <Table>
          <thead className="sticky top-0"><tr><th className={th}>Questão</th><th className={th}>Resposta correta</th><th className={th}>Valor</th><th className={th}>Anulada</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.q} className={r.annulled ? "bg-slate-50 opacity-70" : ""}>
                <td className={td + " font-semibold tabular-nums"}>{String(r.q).padStart(2, "0")}</td>
                <td className={td}>
                  <div className="flex gap-1">
                    {letters.map((l) => (
                      <button key={l} type="button" disabled={r.annulled} onClick={(x) => toggle(r.q, l, x.ctrlKey || x.metaKey)}
                        className={cx("h-8 w-8 rounded-full text-sm font-semibold ring-1 transition", r.correct.includes(l) ? "bg-blue-700 text-white ring-blue-700" : "bg-white text-slate-600 ring-slate-300 hover:bg-blue-50")}>{l}</button>
                    ))}
                  </div>
                </td>
                <td className={td + " w-28"}><Input type="number" step="0.25" min={0} className="py-1" value={r.weight} onChange={(x) => edit((rs) => rs.map((y) => (y.q === r.q ? { ...y, weight: Number(x.target.value) } : y)))} /></td>
                <td className={td}><input type="checkbox" checked={r.annulled} onChange={(x) => edit((rs) => rs.map((y) => (y.q === r.q ? { ...y, annulled: x.target.checked } : y)))} aria-label={`Anular questão ${r.q}`} /></td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
      <p className="mt-3 text-xs text-slate-500">O gabarito pode ser corrigido depois: as notas são recalculadas automaticamente e a alteração fica no histórico.</p>
    </Card>
  );
}
