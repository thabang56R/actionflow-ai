import { useEffect, useState } from "react";
import {
  Layers,
  LayoutDashboard,
  Sparkles,
  ListChecks,
  NotebookPen,
  FolderOpen,
  Menu,
  X,
  ShieldCheck,
} from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";
import { actionFlowApi } from "../services/api";

const navigation = [
  { label: "Overview", path: "/", icon: LayoutDashboard },
  { label: "Analyse notes", path: "/analyse", icon: Sparkles },
  { label: "All tasks", path: "/tasks", icon: ListChecks },
  { label: "Saved notes", path: "/notes", icon: NotebookPen },
  { label: "Projects", path: "/projects", icon: FolderOpen },
];

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [connection, setConnection] = useState<
    "checking" | "connected" | "offline"
  >("checking");

  useEffect(() => {
    let active = true;

    async function checkHealth() {
      try {
        await actionFlowApi.health();
        if (active) setConnection("connected");
      } catch {
        if (active) setConnection("offline");
      }
    }

    void checkHealth();
    const timer = window.setInterval(checkHealth, 30000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      {mobileOpen && (
        <button
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-20 items-center gap-3 border-b border-slate-100 px-6">
          <div className="rounded-xl bg-brand-600 p-2.5 text-white">
            <Layers size={24} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              ActionFlow AI
            </h2>
            <p className="text-xs text-slate-500">Intelligent organiser</p>
          </div>
          <button
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
            className="ml-auto lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-4">
          <p className="mb-4 px-3 pt-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </p>

          {navigation.map(({ label, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end={path === "/"}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-brand-50 text-brand-700"
                    : "text-slate-600 hover:bg-slate-50"
                }`
              }
            >
              <Icon size={19} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="m-4 rounded-xl border border-brand-100 bg-brand-50 p-4">
          <div className="flex items-center gap-2 text-brand-700">
            <ShieldCheck size={18} />
            <span className="text-sm font-semibold">Human-first AI</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            Review AI-generated tasks before saving them to your workspace.
          </p>
        </div>

        <div className="border-t border-slate-100 p-5 text-xs text-slate-400">
          ActionFlow AI v1.0
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              aria-label="Open menu"
              className="rounded-lg p-2 hover:bg-slate-100 lg:hidden"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={22} />
            </button>
            <span className="font-semibold text-slate-700">
              My workspace
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                connection === "connected"
                  ? "bg-emerald-500"
                  : connection === "offline"
                    ? "bg-red-500"
                    : "bg-amber-500"
              }`}
            />
            {connection === "connected"
              ? "API connected"
              : connection === "offline"
                ? "API offline"
                : "Connecting..."}
          </div>
        </header>

        <main className="mx-auto max-w-7xl p-4 sm:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
