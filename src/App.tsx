import { useEffect, useState } from "react";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import { Alert, Spinner, ToastProvider } from "./components/ui";
import { ensureSetup, recoverInterrupted } from "./db/db";
import { startProcessing } from "./services/processing";
import Home from "./pages/Home";
import Classrooms from "./pages/Classrooms";
import ClassroomDetail from "./pages/ClassroomDetail";
import EvaluationForm from "./pages/EvaluationForm";
import EvaluationDetail from "./pages/EvaluationDetail";
import ScanReview from "./pages/ScanReview";
import SettingsPage from "./pages/Settings";

export default function App() {
  const [ready, setReady] = useState<"loading" | "ok" | "error">("loading");
  useEffect(() => {
    ensureSetup()
      .then(recoverInterrupted)
      .then(() => {
        setReady("ok");
        startProcessing();
      })
      .catch((e) => {
        console.error(e);
        setReady("error");
      });
  }, []);
  if (ready === "loading") return <Spinner />;
  if (ready === "error")
    return (
      <div className="mx-auto mt-20 max-w-lg p-4">
        <Alert tone="red" title="Não foi possível abrir o banco de dados do navegador">
          Verifique se o navegador não está em modo anônimo/privado e se o armazenamento de sites está permitido.
        </Alert>
      </div>
    );
  return (
    <HashRouter>
      <ToastProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="avaliacoes/nova" element={<EvaluationForm />} />
            <Route path="avaliacoes/:id" element={<EvaluationDetail />} />
            <Route path="avaliacoes/:id/leitura/:scanId" element={<ScanReview />} />
            <Route path="turmas" element={<Classrooms />} />
            <Route path="turmas/:id" element={<ClassroomDetail />} />
            <Route path="configuracoes" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </ToastProvider>
    </HashRouter>
  );
}
