import { useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { ChevronRight, Plus, Upload } from "lucide-react";
import { db, newId, now } from "../db/db";
import { Button, Field, Input, Modal, PageHeader, Spinner, useToast } from "../components/ui";
import ImportWizard from "../components/ImportWizard";

export default function Classrooms() {
  const t = useToast();
  const data = useLiveQuery(async () => {
    const classes = await db.classrooms.orderBy("order").toArray();
    const counts: Record<string, number> = {};
    await db.students.each((s) => { if (s.active) counts[s.classroomId] = (counts[s.classroomId] ?? 0) + 1; });
    return { classes, counts };
  }, []);
  const [importing, setImporting] = useState(false);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  if (!data) return <Spinner />;
  const add = async () => {
    if (data.classes.some((c) => c.name.toLowerCase() === name.trim().toLowerCase())) return t.err(new Error("Já existe uma turma com esse nome."));
    await db.classrooms.add({ id: newId(), name: name.trim(), order: data.classes.length, year: String(new Date().getFullYear()), createdAt: now() });
    setName("");
    setAdding(false);
  };
  const grades = ["1º", "2º", "3º"];
  const others = data.classes.filter((c) => !grades.some((g) => c.name.startsWith(g)));
  return (
    <>
      <PageHeader title="Turmas" subtitle="Clique numa turma para ver e editar os estudantes."
        actions={<>
          <Button variant="secondary" icon={<Plus className="h-4 w-4" />} onClick={() => setAdding(true)}>Outra turma</Button>
          <Button icon={<Upload className="h-4 w-4" />} onClick={() => setImporting(true)}>Importar planilha de todas as turmas</Button>
        </>} />
      <div className="space-y-6">
        {[...grades.map((g) => ({ title: `${g} ano`, list: data.classes.filter((c) => c.name.startsWith(g)) })), { title: "Outras", list: others }].filter((grp) => grp.list.length).map((grp) => (
          <section key={grp.title}>
            <h2 className="mb-2 text-sm font-semibold text-slate-600">{grp.title}</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {grp.list.map((c) => (
                <Link key={c.id} to={`/turmas/${c.id}`} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:border-blue-300">
                  <div>
                    <p className="text-lg font-semibold text-slate-900">{c.name}</p>
                    <p className="text-sm text-slate-500">{data.counts[c.id] ?? 0} estudante(s)</p>
                  </div>
                  <ChevronRight className="h-5 w-5 text-slate-400" />
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
      {importing && <ImportWizard onClose={() => setImporting(false)} />}
      <Modal open={adding} onClose={() => setAdding(false)} title="Nova turma" footer={<><Button variant="secondary" onClick={() => setAdding(false)}>Cancelar</Button><Button onClick={add} disabled={!name.trim()}>Criar</Button></>}>
        <Field label="Nome da turma"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: 9º A" autoFocus /></Field>
      </Modal>
    </>
  );
}
