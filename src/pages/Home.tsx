import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowRight, BookOpenCheck, FileInput, Plus, ShieldAlert } from "lucide-react";
import { db, type Evaluation, type Mode } from "../db/db";
import { fmtDate } from "../lib/format";
import { Alert, Badge, Button, Card, Empty, PageHeader, Spinner, useToast } from "../components/ui";
import { StepBar, countsFor, nextStep, stepDone, stepsFor, type Counts } from "../components/EvalSteps";
import { useMode } from "../components/mode";
import { importPackage } from "../services/evalPackage";

export default function Home() {
  const mode = useMode();
  const t = useToast();
  const nav = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [receiving, setReceiving] = useState(false);
  const data = useLiveQuery(async () => {
    const evs = (await db.evaluations.orderBy("createdAt").reverse().toArray()).filter((e) => !e.archived);
    const classes = new Map((await db.classrooms.toArray()).map((c) => [c.id, c.name]));
    const counts = await Promise.all(evs.map(countsFor));
    const settings = await db.settings.get("app");
    const students = await db.students.count();
    return { evs, counts, classes, settings, students };
  }, []);
  if (!data) return <Spinner />;
  const { evs, counts, classes, settings, students } = data;
  const backupOld = evs.length > 0 && (!settings?.lastBackupAt || Date.now() - Date.parse(settings.lastBackupAt) > 14 * 864e5);
  const teacher = mode === "professor";

  const receive = async (f?: File) => {
    if (!f) return;
    setReceiving(true);
    try {
      const r = await importPackage(f);
      t.ok(`${r.isUpdate ? "Avaliação atualizada" : "Avaliação recebida"}: ${r.evaluation.title} (${r.classrooms.join(", ")}, ${r.cards} cartões).`);
      nav(`/avaliacoes/${r.evaluation.id}?aba=${r.evaluation.key ? "correcao" : "gabarito"}`);
    } catch (e) {
      t.err(e);
    } finally {
      setReceiving(false);
    }
  };
  const receiveButton = (
    <>
      <Button icon={<FileInput className="h-4 w-4" />} loading={receiving} onClick={() => fileRef.current?.click()}>Receber avaliação</Button>
      <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={(e) => { receive(e.target.files?.[0]); e.target.value = ""; }} />
    </>
  );

  return (
    <>
      <PageHeader
        title="Avaliações"
        subtitle={teacher
          ? "Receba o arquivo da avaliação enviado pela coordenação, corrija os cartões e baixe a planilha de notas."
          : "Crie a avaliação, imprima os cartões e envie o arquivo da avaliação para o professor."}
        actions={teacher ? receiveButton : <Link to="/avaliacoes/nova"><Button icon={<Plus className="h-4 w-4" />}>Nova avaliação</Button></Link>}
      />
      {!teacher && students === 0 && (
        <div className="mb-4">
          <Alert tone="blue" title="Primeiro passo: cadastre os estudantes">
            As turmas 1º, 2º e 3º ano (A, B e C) já estão criadas. Em <Link to="/turmas" className="font-medium underline">Turmas</Link>, importe a planilha com os nomes ou digite-os.
          </Alert>
        </div>
      )}
      {backupOld && (
        <div className="mb-4">
          <Alert tone="amber" title="Faça um backup">
            Seus dados ficam apenas neste navegador. <Link to="/configuracoes" className="font-medium underline">Baixe um backup</Link> de vez em quando para não perder nada.
          </Alert>
        </div>
      )}
      {!evs.length ? (
        <Card>
          {teacher ? (
            <Empty icon={<FileInput className="h-10 w-10" />} title="Nenhuma avaliação recebida">
              <p className="mx-auto max-w-md text-sm text-slate-500">A coordenação gera um arquivo para cada avaliação (pode chegar por WhatsApp, e-mail ou pendrive). Clique em Receber avaliação e escolha esse arquivo.</p>
              <div className="mt-3">{receiveButton}</div>
            </Empty>
          ) : (
            <Empty icon={<BookOpenCheck className="h-10 w-10" />} title="Nenhuma avaliação ainda">
              <div className="mt-2"><Link to="/avaliacoes/nova"><Button icon={<Plus className="h-4 w-4" />}>Criar a primeira avaliação</Button></Link></div>
            </Empty>
          )}
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {evs.map((e, i) => <EvalCard key={e.id} e={e} c={counts[i]} classes={classes} mode={mode} />)}
        </div>
      )}
      <p className="mt-8 flex items-center gap-1.5 text-xs text-slate-400"><ShieldAlert className="h-3.5 w-3.5" /> Nenhum dado sai deste aparelho sozinho: fotos, nomes e notas ficam no navegador.</p>
    </>
  );
}

function EvalCard({ e, c, classes, mode }: { e: Evaluation; c: Counts; classes: Map<string, string>; mode: Mode }) {
  const steps = stepsFor(mode);
  const next = nextStep(steps, c);
  const allDone = steps.every((s) => s.optional || stepDone(s.key, c));
  const doneLabel = mode === "professor" ? "Ver notas" : "Enviado";
  return (
    <Link to={`/avaliacoes/${e.id}?aba=${next}`} className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-semibold text-slate-900 group-hover:text-blue-800">{e.title}</p>
          <p className="mt-0.5 truncate text-xs text-slate-500">
            {e.classroomIds.map((id) => classes.get(id)).filter(Boolean).join(", ")} · {e.numQuestions} questões{e.appliedOn ? ` · ${fmtDate(e.appliedOn)}` : ""}
          </p>
        </div>
        {c.attention > 0 && <Badge tone="amber">{c.attention} p/ revisar</Badge>}
      </div>
      <div className="mt-4"><StepBar steps={steps} counts={c} compact /></div>
      <div className="mt-3 flex items-center justify-between text-sm">
        <span className="text-slate-500">{c.corrected ? `${c.corrected} corrigido(s)` : `${c.sheets} cartão(ões)`}{c.queued ? ` · ${c.queued} na fila` : ""}</span>
        <span className="inline-flex items-center gap-1 font-medium text-blue-700">{allDone ? doneLabel : steps.find((s) => s.key === next)!.label} <ArrowRight className="h-4 w-4" /></span>
      </div>
    </Link>
  );
}
