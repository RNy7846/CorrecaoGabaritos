import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Download, Send, Share2 } from "lucide-react";
import { db, type Evaluation } from "../../db/db";
import { fmtDateTime } from "../../lib/format";
import { exportPackage } from "../../services/evalPackage";
import { Alert, Button, Card, Spinner, saveBlob, useToast } from "../../components/ui";
import { useClassroom } from "../../components/EvalSteps";

export default function SendStep({ ev }: { ev: Evaluation }) {
  const t = useToast();
  const { classroomIds, select, label, loading } = useClassroom(ev);
  const [withKey, setWithKey] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const data = useLiveQuery(async () => {
    const sheets = (await db.sheets.where("evaluationId").equals(ev.id).toArray()).filter((s) => !s.revokedAt && classroomIds.includes(s.classroomId));
    const students = (await db.students.where("classroomId").anyOf(classroomIds).toArray()).filter((s) => s.active);
    const withSheet = new Set(sheets.map((s) => s.studentId));
    return { cards: sheets.length, missing: students.filter((s) => !withSheet.has(s.id)).length };
  }, [ev.id, classroomIds.join()]);
  if (loading || !data) return <Spinner />;

  const includeKey = withKey && !!ev.key;
  const canShare = typeof navigator.canShare === "function";
  const run = async (kind: "download" | "share") => {
    setBusy(kind);
    try {
      const file = await exportPackage(ev, classroomIds, includeKey, label);
      if (kind === "share" && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: ev.title, text: `Avaliação "${ev.title}" (${label}). Abra no site Gabaritos, modo Professor, em Receber avaliação.` })
          .catch((e) => { if ((e as Error)?.name !== "AbortError") throw e; });
      } else {
        saveBlob(file, file.name);
        if (kind === "share") t.warn("Este aparelho não permite compartilhar direto. O arquivo foi baixado; envie-o pelo WhatsApp, e-mail ou pendrive.");
      }
    } catch (e) {
      t.err(e);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <Card title={`Arquivo para o professor: ${label}`} actions={select}>
        {!data.cards ? (
          <Alert tone="amber" title="Ainda não há cartões">Gere os cartões na etapa Cartões antes de enviar o arquivo ao professor.</Alert>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              O arquivo leva a lista de estudantes e os códigos dos {data.cards} cartões impressos. O professor abre o site no computador
              ou no celular, escolhe o modo Professor e clica em Receber avaliação. Depois é só corrigir os cartões e baixar a planilha de notas.
            </p>
            {data.missing > 0 && (
              <Alert tone="amber">{data.missing} estudante(s) destas turmas ainda não têm cartão. Gere os cartões que faltam antes de enviar.</Alert>
            )}
            {ev.key ? (
              <label className="flex items-start gap-2 text-sm text-slate-700">
                <input type="checkbox" className="mt-0.5 h-4 w-4" checked={withKey} onChange={(e) => setWithKey(e.target.checked)} />
                <span>Enviar junto o gabarito cadastrado<span className="block text-xs text-slate-500">Sem o gabarito, o professor cadastra as respostas corretas no aparelho dele.</span></span>
              </label>
            ) : (
              <p className="text-sm text-slate-500">Sem gabarito cadastrado: o professor cadastra as respostas corretas no aparelho dele.</p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button icon={<Download className="h-4 w-4" />} loading={busy === "download"} onClick={() => run("download")}>Baixar arquivo para o professor</Button>
              {canShare && <Button variant="secondary" icon={<Share2 className="h-4 w-4" />} loading={busy === "share"} onClick={() => run("share")}>Compartilhar</Button>}
            </div>
            {ev.sentAt && <p className="flex items-center gap-1.5 text-xs text-slate-500"><Send className="h-3.5 w-3.5" /> Último arquivo gerado em {fmtDateTime(ev.sentAt)}.</p>}
          </div>
        )}
      </Card>
      <Alert tone="blue" title="Bom saber">
        O arquivo tem os nomes dos estudantes: envie só para o professor responsável. Se depois do envio você gerar cartões novos
        ou uma nova via, gere e envie o arquivo de novo. O professor só precisa recebê-lo outra vez; as correções dele não se perdem.
        Cada turma pode ir num arquivo separado (escolha a turma acima) quando os professores forem diferentes.
      </Alert>
    </div>
  );
}
