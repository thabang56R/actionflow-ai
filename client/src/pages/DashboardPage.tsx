import { useCallback, useEffect, useState } from "react";
import {
  ListChecks,
  CircleCheck,
  Flag,
  MessageCircle,
  Clock,
  CalendarDays,
  Sparkles,
  ArrowRight,
  Plus,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  actionFlowApi,
  getErrorMessage,
  getLocalDate,
} from "../services/api";
import type {
  ActionItem,
  DashboardStats,
  NoteSummary,
} from "../types";
import {
  PageHeader,
  LoadingState,
  ErrorState,
  EmptyState,
  PriorityBadge,
} from "../components/ui";

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [tasks, setTasks] = useState<ActionItem[]>([]);
  const [notes, setNotes] = useState<NoteSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [dashboard, taskList, noteList] = await Promise.all([
        actionFlowApi.getDashboard(),
        actionFlowApi.getTasks(),
        actionFlowApi.getNotes(),
      ]);

      setStats(dashboard);
      setTasks(taskList);
      setNotes(noteList);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  if (loading) return <LoadingState />;

  if (error) {
    return <ErrorState message={error} onRetry={loadDashboard} />;
  }

  if (!stats) return null;

  const completionRate = stats.totalTasks
    ? Math.round((stats.completed / stats.totalTasks) * 100)
    : 0;

  const today = getLocalDate();

  const priorityWeight = {
    HIGH: 3,
    MEDIUM: 2,
    LOW: 1,
  };

  function focusScore(task: ActionItem) {
    const overdue = task.dueDate && task.dueDate < today;
    const dueToday = task.dueDate === today;

    return (
      (overdue ? 100 : 0) +
      (dueToday ? 50 : 0) +
      priorityWeight[task.priority] * 10
    );
  }

  const focusTasks = tasks
    .filter((task) => task.status !== "COMPLETED")
    .sort(
      (a, b) =>
        focusScore(b) - focusScore(a) ||
        (a.dueDate || "9999-12-31").localeCompare(
          b.dueDate || "9999-12-31"
        )
    )
    .slice(0, 5);

  const cards = [
    {
      label: "Total tasks",
      value: stats.totalTasks,
      icon: ListChecks,
      color: "bg-brand-50 text-brand-600",
    },
    {
      label: "Completed",
      value: stats.completed,
      icon: CircleCheck,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "High priority",
      value: stats.highPriority,
      icon: Flag,
      color: "bg-red-50 text-red-600",
    },
    {
      label: "Needs clarification",
      value: stats.needsClarification,
      icon: MessageCircle,
      color: "bg-amber-50 text-amber-600",
    },
    {
      label: "Overdue",
      value: stats.overdue,
      icon: Clock,
      color: "bg-rose-50 text-rose-600",
    },
    {
      label: "Due today",
      value: stats.dueToday,
      icon: CalendarDays,
      color: "bg-blue-50 text-blue-600",
    },
  ];

  return (
    <>
      <PageHeader
        title="Workspace overview"
        description="Turn conversations into meaningful action."
        action={
          <Link
            to="/analyse"
            className="flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-700"
          >
            <Plus size={18} />
            Analyse notes
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className={`inline-flex rounded-xl p-3 ${color}`}>
              <Icon size={22} />
            </div>
            <p className="mt-4 text-sm font-medium text-slate-500">
              {label}
            </p>
            <p className="mt-1 text-3xl font-bold text-slate-900">
              {value}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles size={20} className="text-brand-600" />
              <h2 className="text-lg font-bold">Daily focus</h2>
            </div>

            <Link to="/tasks" className="flex items-center gap-1 text-sm font-medium text-brand-600">
              All tasks <ArrowRight size={16} />
            </Link>
          </div>

          <p className="mb-5 mt-2 text-sm text-slate-500">
            Suggested focus based on deadlines and priority.
          </p>

          {focusTasks.length === 0 ? (
            <EmptyState
              title="You are all caught up"
              description="Analyse new notes to create action items."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {focusTasks.map((task) => (
                <div key={task.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-slate-800">{task.title}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {task.owner || "Unassigned"} | {task.dueDate || "No deadline"}
                    </p>
                    {task.dueDate && task.dueDate < today && (
                      <p className="mt-1 text-xs font-medium text-red-600">Overdue</p>
                    )}
                  </div>
                  <PriorityBadge priority={task.priority} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold">Task completion</h2>
          <p className="mt-5 text-4xl font-bold text-brand-600">
            {completionRate}%
          </p>
          <div
            role="progressbar"
            aria-label="Task completion"
            aria-valuenow={completionRate}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-5 h-3 overflow-hidden rounded-full bg-slate-100"
          >
            <div
              className="h-full rounded-full bg-brand-600"
              style={{ width: `${completionRate}%` }}
            />
          </div>

          <p className="mt-3 text-sm text-slate-500">
            {stats.completed} of {stats.totalTasks} tasks completed
          </p>

          <div className="mt-6 space-y-4 border-t border-slate-100 pt-5">
            {[
              ["Pending", stats.pending, "bg-slate-400"],
              ["In progress", stats.inProgress, "bg-blue-500"],
              ["Completed", stats.completed, "bg-emerald-500"],
            ].map(([label, value, color]) => (
              <div key={label} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
                  <span className="text-slate-600">{label}</span>
                </div>
                <span className="font-semibold">{value}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold">Recent notes</h2>
          <Link to="/notes" className="text-sm font-medium text-brand-600">
            View all
          </Link>
        </div>

        {notes.length === 0 ? (
          <EmptyState
            title="No saved notes yet"
            description="Your reviewed notes will appear here."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {notes.slice(0, 4).map((note) => (
              <Link
                key={note.id}
                to={`/notes/${note.id}`}
                className="rounded-xl border border-slate-200 p-4 transition-colors hover:border-brand-500"
              >
                <p className="text-xs font-semibold text-brand-600">
                  {note.projectName}
                </p>
                <h3 className="mt-2 font-semibold">{note.title}</h3>
                <p className="mt-2 line-clamp-2 text-sm text-slate-500">
                  {note.summary}
                </p>
                <p className="mt-3 text-xs text-slate-400">
                  {note.taskCount} action items
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
