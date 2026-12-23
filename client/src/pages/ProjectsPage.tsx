import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  FolderOpen,
  FileText,
  ListChecks,
  Plus,
  Loader2,
  CheckCircle2,
  ArrowRight,
  AlertTriangle,
  Search,
  X,
} from "lucide-react";

import {
  actionFlowApi,
  getErrorMessage,
} from "../services/api";

import type {
  Project,
  NoteSummary,
  ActionItem,
} from "../types";

import {
  PageHeader,
  LoadingState,
  ErrorState,
  EmptyState,
} from "../components/ui";

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [notes, setNotes] = useState<NoteSummary[]>([]);
  const [tasks, setTasks] = useState<ActionItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [creating, setCreating] = useState(false);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [projectData, noteData, taskData] =
        await Promise.all([
          actionFlowApi.getProjects(),
          actionFlowApi.getNotes(),
          actionFlowApi.getTasks(),
        ]);

      setProjects(projectData);
      setNotes(noteData);
      setTasks(taskData);
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  async function createProject() {
    const name = projectName.trim();

    if (!name || creating) {
      return;
    }

    setCreating(true);
    setFormError("");
    setSuccess("");

    try {
      const project = await actionFlowApi.createProject(name);

      setProjects((current) =>
        [...current, project].sort((a, b) =>
          a.name.localeCompare(b.name)
        )
      );

      setProjectName("");
      setSearch("");
      setShowForm(false);

      setSuccess(
        `Project "${project.name}" created successfully.`
      );
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setCreating(false);
    }
  }

  const filteredProjects = projects.filter((project) =>
    project.name.toLowerCase().includes(
      search.trim().toLowerCase()
    )
  );

  const metrics = [
    {
      label: "Total projects",
      value: projects.length,
      Icon: FolderOpen,
      colour: "bg-brand-50 text-brand-600",
    },
    {
      label: "Saved notes",
      value: notes.length,
      Icon: FileText,
      colour: "bg-blue-50 text-blue-600",
    },
    {
      label: "Action items",
      value: tasks.length,
      Icon: ListChecks,
      colour: "bg-emerald-50 text-emerald-600",
    },
  ];

  if (loading) {
    return <LoadingState />;
  }

  if (error) {
    return (
      <ErrorState
        message={error}
        onRetry={() => void loadWorkspace()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects"
        description="Organise your work and monitor project progress."
        action={
          <button
            type="button"
            onClick={() => {
              setShowForm(true);
              setFormError("");
            }}
            className="inline-flex items-center gap-2
              rounded-lg bg-brand-600 px-4 py-2.5
              text-sm font-semibold text-white
              hover:bg-brand-700"
          >
            <Plus size={18} />
            New project
          </button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        {metrics.map(({ label, value, Icon, colour }) => (
          <article
            key={label}
            className="rounded-xl border border-slate-200
              bg-white p-5"
          >
            <div className={`inline-flex rounded-lg p-2 ${colour}`}>
              <Icon size={20} />
            </div>

            <p className="mt-3 text-2xl font-bold text-slate-900">
              {value}
            </p>

            <p className="mt-1 text-sm text-slate-500">
              {label}
            </p>
          </article>
        ))}
      </div>

      {success && (
        <div
          role="status"
          className="flex items-center justify-between gap-3
            rounded-lg border border-emerald-200
            bg-emerald-50 p-4 text-sm text-emerald-700"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} />
            {success}
          </div>

          <button
            type="button"
            aria-label="Dismiss success message"
            onClick={() => setSuccess("")}
          >
            <X size={17} />
          </button>
        </div>
      )}

      {showForm && (
        <section className="rounded-xl border
          border-brand-100 bg-white p-5">

          <h2 className="text-lg font-semibold text-slate-900">
            Create a project
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Group related notes and action items together.
          </p>

          <form
            className="mt-4 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              void createProject();
            }}
          >
            <div>
              <label
                htmlFor="project-name"
                className="mb-2 block text-sm
                  font-medium text-slate-700"
              >
                Project name
              </label>

              <input
                id="project-name"
                value={projectName}
                maxLength={100}
                required
                disabled={creating}
                placeholder="e.g. Product Launch"
                onChange={(event) => {
                  setProjectName(event.target.value);
                  setFormError("");
                }}
                className="w-full rounded-lg border
                  border-slate-200 px-3 py-2.5 text-sm"
              />
            </div>

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg
                  bg-red-50 p-3 text-sm text-red-700"
              >
                <AlertTriangle size={17} className="shrink-0" />
                {formError}
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-3">
              <button
                type="button"
                disabled={creating}
                onClick={() => {
                  setShowForm(false);
                  setProjectName("");
                  setFormError("");
                }}
                className="rounded-lg border border-slate-200
                  px-4 py-2.5 text-sm font-medium text-slate-600"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={creating || !projectName.trim()}
                className="inline-flex items-center gap-2
                  rounded-lg bg-brand-600 px-4 py-2.5
                  text-sm font-semibold text-white
                  hover:bg-brand-700 disabled:opacity-50"
              >
                {creating && (
                  <Loader2 size={16} className="animate-spin" />
                )}

                {creating ? "Creating..." : "Create project"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="rounded-xl border border-slate-200
        bg-white p-4">

        <div className="relative">
          <Search
            size={18}
            className="absolute left-3 top-3 text-slate-400"
          />

          <input
            aria-label="Search projects"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search projects..."
            className="w-full rounded-lg border border-slate-200
              py-2.5 pl-10 pr-4 text-sm"
          />
        </div>

        <div className="mt-3 flex items-center justify-between">
          <p className="text-sm text-slate-500">
            Showing {filteredProjects.length} of {projects.length} projects
          </p>

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="text-sm font-medium text-brand-600"
            >
              Clear search
            </button>
          )}
        </div>
      </section>

      {filteredProjects.length === 0 ? (
        <EmptyState
          title="No projects found"
          description="Create a project or change your search."
        />
      ) : (
        <div className="grid items-start gap-4 xl:grid-cols-2">
          {filteredProjects.map((project) => {
            const projectNotes = notes.filter(
              (note) => note.projectId === project.id
            );

            const noteIds = new Set(
              projectNotes.map((note) => note.id)
            );

            const projectTasks = tasks.filter(
              (task) =>
                task.projectId === project.id ||
                noteIds.has(task.noteId)
            );

            const completed = projectTasks.filter(
              (task) => task.status === "COMPLETED"
            ).length;

            const outstanding =
              projectTasks.length - completed;

            const highPriority = projectTasks.filter(
              (task) =>
                task.priority === "HIGH" &&
                task.status !== "COMPLETED"
            ).length;

            const needsClarification = projectTasks.filter(
              (task) =>
                task.status !== "COMPLETED" &&
                (!task.owner || !task.dueDate)
            ).length;

            const progress = projectTasks.length
              ? Math.round(
                  completed / projectTasks.length * 100
                )
              : 0;

            return (
              <article
                key={project.id}
                className="rounded-xl border border-slate-200
                  bg-white p-5"
              >
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-brand-50
                    p-3 text-brand-600">
                    <FolderOpen size={24} />
                  </div>

                  <div className="min-w-0">
                    <h2 className="break-words font-semibold
                      text-slate-900">
                      {project.name}
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                      {projectNotes.length} saved notes
                      {" / "}
                      {projectTasks.length} action items
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-2">
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">
                      Outstanding
                    </p>
                    <p className="mt-1 text-xl font-bold
                      text-slate-900">
                      {outstanding}
                    </p>
                  </div>

                  <div className="rounded-lg bg-emerald-50 p-3">
                    <p className="text-xs text-emerald-700">
                      Completed
                    </p>
                    <p className="mt-1 text-xl font-bold
                      text-emerald-700">
                      {completed}
                    </p>
                  </div>

                  <div className="rounded-lg bg-red-50 p-3">
                    <p className="text-xs text-red-600">
                      High priority
                    </p>
                    <p className="mt-1 text-xl font-bold
                      text-red-700">
                      {highPriority}
                    </p>
                  </div>
                </div>

                <div className="mt-5">
                  <div className="mb-2 flex items-center
                    justify-between text-sm">

                    <span className="font-medium text-slate-600">
                      Completion progress
                    </span>

                    <span className="font-semibold text-brand-600">
                      {progress}%
                    </span>
                  </div>

                  <div
                    role="progressbar"
                    aria-label={`${project.name} completion`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progress}
                    className="h-2 overflow-hidden
                      rounded-full bg-slate-100"
                  >
                    <div
                      className="h-full rounded-full bg-brand-600"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>

                {needsClarification > 0 && (
                  <div className="mt-4 flex items-center gap-2
                    rounded-lg bg-amber-50 p-3
                    text-xs text-amber-700">
                    <AlertTriangle size={16} className="shrink-0" />

                    {needsClarification} outstanding tasks
                    need clarification.
                  </div>
                )}

                {projectTasks.length === 0 && (
                  <p className="mt-4 rounded-lg bg-slate-50
                    p-3 text-sm text-slate-500">
                    No action items yet. Analyse notes to get started.
                  </p>
                )}

                <div className="mt-5 flex flex-wrap
                  justify-end gap-4 border-t border-slate-100 pt-4">

                  <Link
                    to={`/notes?projectId=${project.id}`}
                    className="inline-flex items-center gap-1
                      text-sm font-medium text-brand-600"
                  >
                    View notes
                    <ArrowRight size={15} />
                  </Link>

                  <Link
                    to={`/tasks?projectId=${project.id}`}
                    className="inline-flex items-center gap-1
                      text-sm font-medium text-brand-600"
                  >
                    View tasks
                    <ArrowRight size={15} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
