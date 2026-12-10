import { useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { BookOpenCheck, FileDown, GraduationCap, Loader2, Menu, Settings, X } from "lucide-react";
import { MODE_LABEL, db } from "../db/db";
import { useMode } from "./mode";
import { cx } from "./ui";

const NAV = [
  { to: "/", label: "Avaliações", icon: BookOpenCheck, match: (p: string) => p === "/" || p.startsWith("/avaliacoes") },
  { to: "/turmas", label: "Turmas", icon: GraduationCap, match: (p: string) => p.startsWith("/turmas"), coordOnly: true },
  { to: "/configuracoes", label: "Configurações", icon: Settings, match: (p: string) => p.startsWith("/configuracoes") },
];

export default function Layout() {
  const [open, setOpen] = useState(false);
  const mode = useMode();
  const { pathname } = useLocation();
  const school = useLiveQuery(() => db.settings.get("app").then((s) => s?.schoolName ?? ""), []);
  const busy = useLiveQuery(() => db.scans.where("status").anyOf("queued", "processing").count(), []);
  return (
    <div className="min-h-screen lg:flex">
      <aside className={cx("fixed inset-y-0 left-0 z-40 flex w-60 flex-col bg-slate-900 text-slate-200 transition-transform lg:static lg:translate-x-0", open ? "translate-x-0" : "-translate-x-full")}>
        <div className="flex items-center gap-2 px-5 py-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
            <FileDown className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white">Gabaritos</p>
            <p className="truncate text-xs text-slate-400">{MODE_LABEL[mode]}{school ? ` · ${school}` : ""}</p>
          </div>
          <button className="ml-auto rounded p-1 text-slate-400 lg:hidden" onClick={() => setOpen(false)} aria-label="Fechar menu">
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex-1 space-y-1 px-3">
          {NAV.filter((n) => !n.coordOnly || mode === "coordenacao").map((n) => (
            <NavLink key={n.to} to={n.to} onClick={() => setOpen(false)}
              className={cx("flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm", n.match(pathname) ? "bg-slate-800 font-medium text-white" : "text-slate-300 hover:bg-slate-800/60 hover:text-white")}>
              <n.icon className="h-4 w-4" />
              {n.label}
            </NavLink>
          ))}
        </nav>
        {!!busy && (
          <div className="mx-3 mb-3 flex items-center gap-2 rounded-lg bg-slate-800 px-3 py-2 text-xs text-slate-200">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Corrigindo {busy} foto(s)...
          </div>
        )}
        <p className="border-t border-slate-800 p-4 text-[11px] leading-relaxed text-slate-500">Os dados ficam só neste aparelho. Faça backup em Configurações.</p>
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={() => setOpen(false)} />}
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} className="rounded p-1 text-slate-600" aria-label="Abrir menu">
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-semibold text-slate-800">Gabaritos</span>
          <span className="text-xs text-slate-500">{MODE_LABEL[mode]}</span>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
