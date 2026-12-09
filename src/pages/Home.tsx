import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowRight, BookOpenCheck, Plus, ShieldAlert } from "lucide-react";
import { db, type Evaluation } from "../db/db";
import { fmtDate } from "../lib/format";
import { Alert, Badge, Button, Card, Empty, PageHeader, Spinner } from "../components/ui";
import { STEPS, StepBar, countsFor, nextStep, stepDone, type Counts } from "../components/EvalSteps";

export default function Home() {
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

  return (
    <>
      <PageHeader
        title="Avaliações"
        subtitle="Crie a avaliação, imprima os cartões, fotografe e baixe a planilha de notas."
        actions={<Link to="/avaliacoes/nova"><Button icon={<Plus className="h-4 w-4" />}>Nova avaliação</Button></Link>}
      />
      {students === 0 && (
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
          <Empty icon={<BookOpenCheck className="h-10 w-10" />} title="Nenhuma avaliação ainda">
            <div className="mt-2"><Link to="/avaliacoes/nova"><Button icon={<Plus className="h-4 w-4" />}>Criar a primeira avaliação</Button></Link></div>
          </Empty>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {evs.map((e, i) => <EvalCard key={e.id} e={e} c={counts[i]} classes={classes} />)}
        </div>
      )}
      <p className="mt-8 flex items-center gap-1.5 text-xs text-slate-400"><ShieldAlert className="h-3.5 w-3.5" /> Nenhum dado sai deste computador: fotos, nomes e notas ficam no navegador.</p>
    </>
  );
}

function EvalCard({ e, c, classes }: { e: Evaluation; c: Counts; classes: Map<string, string> }) {
  const next = nextStep(c);
  const allDone = STEPS.every((s) => stepDone(s.key, c));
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
      <div className="mt-4"><StepBar counts={c} compact /></div>
      <div className="mt-3 flex items-center justify-between text-sm">
        <span className="text-slate-500">{c.corrected ? `${c.corrected} corrigido(s)` : `${c.sheets} cartão(ões)`}{c.queued ? ` · ${c.queued} na fila` : ""}</span>
        <span className="inline-flex items-center gap-1 font-medium text-blue-700">{allDone ? "Ver notas" : STEPS.find((s) => s.key === next)!.label} <ArrowRight className="h-4 w-4" /></span>
      </div>
    </Link>
  );
}
