import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import {
  FileText,
  Search,
  FolderOpen,
  ListChecks,
  CalendarDays,
  ChevronRight,
  Plus,
} from "lucide-react";

import {
  actionFlowApi,
  getErrorMessage,
} from "../services/api";

import type {
  NoteSummary,
  Project,
} from "../types";

import {
  PageHeader,
  LoadingState,
  ErrorState,
  EmptyState,
} from "../components/ui";

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white " +
  "px-3 py-2.5 text-sm text-slate-800 outline-none " +
  "focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

function formatDate(value: string) {
  const date = new Date(
    value.includes("T")
      ? value
      : value.replace(" ", "T") + "Z"
  );

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString("en-ZA", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function NotesPage() {
  const [notes, setNotes] = useState<NoteSummary[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [search, setSearch] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();

  const requestedProjectId = searchParams.get("projectId");

  const projectId =
    requestedProjectId &&
    /^[1-9]\d*$/.test(requestedProjectId) &&
    projects.some(
      (project) => String(project.id) === requestedProjectId
    )
      ? requestedProjectId
      : "ALL";

  function setProjectId(value: string) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);

      if (value === "ALL") {
        next.delete("projectId");
      } else {
        next.set("projectId", value);
      }

      return next;
    });
  }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [noteData, projectData] = await Promise.all([
        actionFlowApi.getNotes(),
        actionFlowApi.getProjects(),
      ]);

      setNotes(noteData);
      setProjects(projectData);
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredNotes = notes.filter((note) => {
    const query = search.trim().toLowerCase();

    const searchable = [
      note.title,
      note.summary,
      note.projectName,
    ].join(" ").toLowerCase();

    return (
      (!query || searchable.includes(query)) &&
      (
        projectId === "ALL" ||
        note.projectId === Number(projectId)
      )
    );
  });

  const totalTasks = notes.reduce(
    (total, note) => total + note.taskCount,
    0
  );

  const activeProjects = new Set(
    notes.map((note) => note.projectId)
  ).size;

  if (loading) {
    return <LoadingState />;
  }

  if (error) {
    return (
      <ErrorState
        message={error}
        onRetry={() => void loadData()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Saved notes"
        description="Revisit your original notes, summaries and action items."
        action={
          <Link
            to="/analyse"
            className="inline-flex items-center gap-2
              rounded-lg bg-brand-600 px-4 py-2.5
              text-sm font-semibold text-white
              hover:bg-brand-700"
          >
            <Plus size={17} />
            Analyse notes
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {
            label: "Saved notes",
            value: notes.length,
            icon: FileText,
            color: "bg-brand-50 text-brand-600",
          },
          {
            label: "Action items",
            value: totalTasks,
            icon: ListChecks,
            color: "bg-emerald-50 text-emerald-600",
          },
          {
            label: "Projects with notes",
            value: activeProjects,
            icon: FolderOpen,
            color: "bg-amber-50 text-amber-600",
          },
        ].map((metric) => (
          <div
            key={metric.label}
            className="rounded-xl border border-slate-200
              bg-white p-5"
          >
            <div className={`mb-3 inline-flex rounded-lg
              p-2 ${metric.color}`}>
              <metric.icon size={20} />
            </div>

            <p className="text-2xl font-bold text-slate-900">
              {metric.value}
            </p>

            <p className="mt-1 text-sm text-slate-500">
              {metric.label}
            </p>
          </div>
        ))}
      </div>

      <section className="space-y-4 rounded-xl border
        border-slate-200 bg-white p-4">

        <div className="grid gap-3 md:grid-cols-3">
          <div className="relative md:col-span-2">
            <Search
              size={18}
              className="absolute left-3 top-3 text-slate-400"
            />

            <input
              aria-label="Search saved notes"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search titles, summaries or projects..."
              className={`${inputClass} pl-10`}
            />
          </div>

          <select
            aria-label="Filter notes by project"
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
            className={inputClass}
          >
            <option value="ALL">All projects</option>

            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-500">
            Showing {filteredNotes.length} of {notes.length} notes
          </p>

          <button
            type="button"
            onClick={() => {
              setSearch("");
              setProjectId("ALL");
            }}
            className="text-sm font-medium text-brand-600"
          >
            Clear filters
          </button>
        </div>
      </section>

      {filteredNotes.length === 0 ? (
        <EmptyState
          title={
            notes.length === 0
              ? "No saved notes yet"
              : "No matching notes"
          }
          description={
            notes.length === 0
              ? "Analyse your first set of notes to get started."
              : "Try changing your search or project filter."
          }
        />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {filteredNotes.map((note) => (
            <article
              key={note.id}
              className="flex flex-col rounded-xl border
                border-slate-200 bg-white p-5
                transition-shadow hover:shadow-sm"
            >
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-brand-50
                  p-3 text-brand-600">
                  <FileText size={22} />
                </div>

                <div className="min-w-0 flex-1">
                  <Link
                    to={`/notes/${note.id}`}
                    className="break-words font-semibold
                      text-slate-900 hover:text-brand-600"
                  >
                    {note.title}
                  </Link>

                  <p className="mt-1 flex items-center gap-1.5
                    text-xs text-slate-500">
                    <FolderOpen size={13} />
                    {note.projectName}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex-1">
                <p className="mb-2 text-xs font-semibold
                  uppercase tracking-wide text-slate-400">
                  Summary
                </p>

                <p className="line-clamp-4 break-words
                  text-sm leading-relaxed text-slate-600">
                  {note.summary}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap gap-4
                text-xs text-slate-500">

                <span className="flex items-center gap-1.5">
                  <CalendarDays size={15} />
                  {formatDate(note.createdAt)}
                </span>

                <span className="flex items-center gap-1.5">
                  <ListChecks size={15} />
                  {note.taskCount} action items
                </span>
              </div>

              <div className="mt-4 flex justify-end
                border-t border-slate-100 pt-4">

                <Link
                  to={`/notes/${note.id}`}
                  className="inline-flex items-center gap-1
                    text-sm font-medium text-brand-600
                    hover:text-brand-700"
                >
                  View details
                  <ChevronRight size={16} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
