import { useCallback, useEffect, useState } from "react";

import {
  Search,
  User,
  CalendarDays,
  Pencil,
  Trash2,
  CheckCircle2,
  RotateCcw,
  AlertTriangle,
  ListChecks,
  Clock,
  X,
  Save,
  Loader2,
  FileText,
} from "lucide-react";

import { Link, useSearchParams } from "react-router-dom";

import {
  actionFlowApi,
  getErrorMessage,
  getLocalDate,
} from "../services/api";

import type {
  ActionItem,
  Project,
  Priority,
  TaskStatus,
  UpdateTaskInput,
} from "../types";

import {
  PageHeader,
  LoadingState,
  ErrorState,
  EmptyState,
  PriorityBadge,
  StatusBadge,
} from "../components/ui";

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white " +
  "px-3 py-2 text-sm text-slate-800 outline-none " +
  "focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

type StatusFilter =
  | "ALL"
  | TaskStatus
  | "NEEDS_CLARIFICATION"
  | "OVERDUE";

type EditForm = {
  title: string;
  owner: string;
  dueDate: string;
  priority: Priority;
  status: TaskStatus;
};

function needsClarification(task: ActionItem) {
  return (
    task.status !== "COMPLETED" &&
    (!task.owner || !task.dueDate)
  );
}

function isOverdue(task: ActionItem, today: string) {
  return (
    task.status !== "COMPLETED" &&
    Boolean(task.dueDate && task.dueDate < today)
  );
}

function formatDate(value: string | null) {
  if (!value) {
    return "No deadline";
  }

  return new Date(value + "T00:00:00")
    .toLocaleDateString("en-ZA", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<ActionItem[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");
  const [status, setStatus] =
    useState<StatusFilter>("ALL");

  const [priority, setPriority] =
    useState<Priority | "ALL">("ALL");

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

  const [editingId, setEditingId] =
    useState<number | null>(null);

  const [editForm, setEditForm] =
    useState<EditForm | null>(null);

  const [busyId, setBusyId] =
    useState<number | null>(null);

  const [expandedId, setExpandedId] =
    useState<number | null>(null);

  const today = getLocalDate();

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError("");

    try {
      const [taskData, projectData] = await Promise.all([
        actionFlowApi.getTasks(),
        actionFlowApi.getProjects(),
      ]);

      setTasks(taskData);
      setProjects(projectData);
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredTasks = tasks.filter((task) => {
    const query = search.trim().toLowerCase();

    const searchable = [
      task.title,
      task.owner ?? "",
      task.projectName ?? "",
      task.noteTitle ?? "",
    ].join(" ").toLowerCase();

    if (query && !searchable.includes(query)) {
      return false;
    }

    if (status === "NEEDS_CLARIFICATION") {
      if (!needsClarification(task)) {
        return false;
      }
    } else if (status === "OVERDUE") {
      if (!isOverdue(task, today)) {
        return false;
      }
    } else if (
      status !== "ALL" &&
      task.status !== status
    ) {
      return false;
    }

    if (
      priority !== "ALL" &&
      task.priority !== priority
    ) {
      return false;
    }

    if (
      projectId !== "ALL" &&
      task.projectId !== Number(projectId)
    ) {
      return false;
    }

    return true;
  });

  const completedCount = tasks.filter(
    (task) => task.status === "COMPLETED"
  ).length;

  const clarificationCount = tasks.filter(
    needsClarification
  ).length;

  const overdueCount = tasks.filter(
    (task) => isOverdue(task, today)
  ).length;

  function clearFilters() {
    setSearch("");
    setStatus("ALL");
    setPriority("ALL");
    setProjectId("ALL");
  }

  function startEdit(task: ActionItem) {
    setActionError("");
    setNotice("");
    setEditingId(task.id);

    setEditForm({
      title: task.title,
      owner: task.owner ?? "",
      dueDate: task.dueDate ?? "",
      priority: task.priority,
      status: task.status,
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setEditForm(null);
  }

  async function updateTask(
    taskId: number,
    input: UpdateTaskInput,
    message: string
  ) {
    if (busyId !== null) {
      return false;
    }

    setBusyId(taskId);
    setActionError("");
    setNotice("");

    try {
      const updated = await actionFlowApi.updateTask(
        taskId,
        input
      );

      setTasks((current) =>
        current.map((task) =>
          task.id === taskId
            ? { ...task, ...updated }
            : task
        )
      );

      setNotice(message);

      return true;
    } catch (error) {
      setActionError(getErrorMessage(error));

      return false;
    } finally {
      setBusyId(null);
    }
  }

  async function saveEdit() {
    if (editingId === null || !editForm) {
      return;
    }

    if (!editForm.title.trim()) {
      setActionError("Task title is required.");
      return;
    }

    const success = await updateTask(
      editingId,
      {
        title: editForm.title.trim(),
        owner: editForm.owner.trim() || null,
        dueDate: editForm.dueDate || null,
        priority: editForm.priority,
        status: editForm.status,
      },
      "Task updated successfully."
    );

    if (success) {
      cancelEdit();
    }
  }

  async function toggleCompleted(task: ActionItem) {
    const nextStatus: TaskStatus =
      task.status === "COMPLETED"
        ? "PENDING"
        : "COMPLETED";

    await updateTask(
      task.id,
      { status: nextStatus },
      nextStatus === "COMPLETED"
        ? "Task marked as completed."
        : "Task reopened."
    );
  }

  async function deleteTask(task: ActionItem) {
    if (busyId !== null) {
      return;
    }

    const confirmed = window.confirm(
      `Delete "${task.title}"? This cannot be undone.`
    );

    if (!confirmed) {
      return;
    }

    setBusyId(task.id);
    setActionError("");
    setNotice("");

    try {
      await actionFlowApi.deleteTask(task.id);

      setTasks((current) =>
        current.filter((item) => item.id !== task.id)
      );

      if (editingId === task.id) {
        cancelEdit();
      }

      setNotice("Task deleted successfully.");
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return <LoadingState />;
  }

  if (loadError) {
    return (
      <ErrorState
        message={loadError}
        onRetry={() => void loadData()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="All tasks"
        description="Manage, prioritise and track your action items."
        action={
          <Link
            to="/analyse"
            className="rounded-lg bg-brand-600 px-4 py-2.5
              text-sm font-semibold text-white
              hover:bg-brand-700"
          >
            Analyse new notes
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: "Total tasks",
            value: tasks.length,
            icon: ListChecks,
            color: "text-brand-600 bg-brand-50",
          },
          {
            label: "Completed",
            value: completedCount,
            icon: CheckCircle2,
            color: "text-emerald-600 bg-emerald-50",
          },
          {
            label: "Needs clarification",
            value: clarificationCount,
            icon: AlertTriangle,
            color: "text-amber-600 bg-amber-50",
          },
          {
            label: "Overdue",
            value: overdueCount,
            icon: Clock,
            color: "text-red-600 bg-red-50",
          },
        ].map((metric) => (
          <div
            key={metric.label}
            className="rounded-xl border border-slate-200
              bg-white p-4"
          >
            <div className={`mb-3 inline-flex rounded-lg
              p-2 ${metric.color}`}>
              <metric.icon size={18} />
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

      <div className="rounded-xl border border-slate-200
        bg-white p-4 space-y-4">

        <div className="relative">
          <Search
            size={18}
            className="absolute left-3 top-3 text-slate-400"
          />

          <input
            aria-label="Search tasks"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="Search tasks, owners or projects..."
            className={`${inputClass} pl-10`}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <label className="space-y-1">
            <span className="text-xs font-medium text-slate-600">
              Status
            </span>

            <select
              className={inputClass}
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as StatusFilter)
              }
            >
              <option value="ALL">All statuses</option>
              <option value="PENDING">Pending</option>
              <option value="IN_PROGRESS">In progress</option>
              <option value="COMPLETED">Completed</option>
              <option value="NEEDS_CLARIFICATION">
                Needs clarification
              </option>
              <option value="OVERDUE">Overdue</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-xs font-medium text-slate-600">
              Priority
            </span>

            <select
              className={inputClass}
              value={priority}
              onChange={(event) =>
                setPriority(
                  event.target.value as Priority | "ALL"
                )
              }
            >
              <option value="ALL">All priorities</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-xs font-medium text-slate-600">
              Project
            </span>

            <select
              className={inputClass}
              value={projectId}
              onChange={(event) =>
                setProjectId(event.target.value)
              }
            >
              <option value="ALL">All projects</option>

              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-500">
            Showing {filteredTasks.length} of {tasks.length} tasks
          </p>

          <button
            type="button"
            onClick={clearFilters}
            className="text-sm font-medium text-brand-600
              hover:text-brand-700"
          >
            Clear filters
          </button>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200
            bg-red-50 p-4 text-sm text-red-700"
        >
          {actionError}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between
            rounded-lg border border-emerald-200
            bg-emerald-50 p-4 text-sm text-emerald-700"
        >
          <span>{notice}</span>

          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setNotice("")}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {filteredTasks.length === 0 ? (
        <EmptyState
          title="No matching tasks"
          description="Try changing your filters or analysing new notes."
        />
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((task) => (
            <article
              key={task.id}
              className="rounded-xl border border-slate-200
                bg-white p-4 sm:p-5"
            >
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  disabled={
                    busyId !== null ||
                    editingId !== null
                  }
                  onClick={() => void toggleCompleted(task)}
                  aria-label={
                    task.status === "COMPLETED"
                      ? `Reopen ${task.title}`
                      : `Complete ${task.title}`
                  }
                  className={`mt-1 flex h-6 w-6 shrink-0
                    items-center justify-center rounded-full
                    border-2 disabled:opacity-50
                    ${
                      task.status === "COMPLETED"
                        ? "border-emerald-500 bg-emerald-500 text-white"
                        : "border-slate-300 hover:border-brand-500"
                    }`}
                >
                  {task.status === "COMPLETED" && (
                    <CheckCircle2 size={17} />
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  <h3 className={`font-semibold text-slate-900
                    ${
                      task.status === "COMPLETED"
                        ? "line-through opacity-60"
                        : ""
                    }`}>
                    {task.title}
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    {task.projectName ?? "General"}
                    {" / "}
                    {task.noteTitle ?? "Saved note"}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <PriorityBadge priority={task.priority} />
                    <StatusBadge status={task.status} />

                    {isOverdue(task, today) && (
                      <span className="rounded-full bg-red-50
                        px-2.5 py-1 text-xs font-medium text-red-700">
                        Overdue
                      </span>
                    )}

                    {needsClarification(task) && (
                      <span className="rounded-full bg-amber-50
                        px-2.5 py-1 text-xs font-medium text-amber-700">
                        Needs clarification
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-4 text-sm">
                <span className={`flex items-center gap-2
                  ${task.owner ? "text-slate-600" : "text-amber-700"}`}>
                  <User size={16} />
                  {task.owner ?? "Unassigned"}
                </span>

                <span className={`flex items-center gap-2
                  ${task.dueDate ? "text-slate-600" : "text-amber-700"}`}>
                  <CalendarDays size={16} />
                  {formatDate(task.dueDate)}
                </span>
              </div>

              {editingId === task.id && editForm && (
                <fieldset
                  disabled={busyId !== null}
                  className="mt-4 space-y-3 rounded-lg
                    border border-brand-100 bg-brand-50/40 p-4"
                >
                  <h4 className="font-semibold text-slate-800">
                    Edit task
                  </h4>

                  <label className="block space-y-1">
                    <span className="text-xs font-medium">
                      Task title
                    </span>

                    <input
                      className={inputClass}
                      value={editForm.title}
                      maxLength={300}
                      onChange={(event) =>
                        setEditForm({
                          ...editForm,
                          title: event.target.value,
                        })
                      }
                    />
                  </label>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="space-y-1">
                      <span className="text-xs font-medium">
                        Owner
                      </span>

                      <input
                        className={inputClass}
                        value={editForm.owner}
                        maxLength={100}
                        placeholder="Unassigned"
                        onChange={(event) =>
                          setEditForm({
                            ...editForm,
                            owner: event.target.value,
                          })
                        }
                      />
                    </label>

                    <label className="space-y-1">
                      <span className="text-xs font-medium">
                        Due date
                      </span>

                      <input
                        type="date"
                        className={inputClass}
                        value={editForm.dueDate}
                        onChange={(event) =>
                          setEditForm({
                            ...editForm,
                            dueDate: event.target.value,
                          })
                        }
                      />
                    </label>

                    <label className="space-y-1">
                      <span className="text-xs font-medium">
                        Priority
                      </span>

                      <select
                        className={inputClass}
                        value={editForm.priority}
                        onChange={(event) =>
                          setEditForm({
                            ...editForm,
                            priority: event.target.value as Priority,
                          })
                        }
                      >
                        <option value="HIGH">High</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="LOW">Low</option>
                      </select>
                    </label>

                    <label className="space-y-1">
                      <span className="text-xs font-medium">
                        Status
                      </span>

                      <select
                        className={inputClass}
                        value={editForm.status}
                        onChange={(event) =>
                          setEditForm({
                            ...editForm,
                            status: event.target.value as TaskStatus,
                          })
                        }
                      >
                        <option value="PENDING">Pending</option>
                        <option value="IN_PROGRESS">
                          In progress
                        </option>
                        <option value="COMPLETED">
                          Completed
                        </option>
                      </select>
                    </label>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void saveEdit()}
                      className="inline-flex items-center gap-2
                        rounded-lg bg-brand-600 px-4 py-2
                        text-sm font-medium text-white
                        hover:bg-brand-700 disabled:opacity-50"
                    >
                      {busyId === task.id
                        ? <Loader2 size={16} className="animate-spin" />
                        : <Save size={16} />}
                      Save changes
                    </button>

                    <button
                      type="button"
                      onClick={cancelEdit}
                      className="rounded-lg border border-slate-200
                        bg-white px-4 py-2 text-sm text-slate-600"
                    >
                      Cancel
                    </button>
                  </div>
                </fieldset>
              )}

              <div className="mt-4 flex flex-wrap items-center
                gap-3 border-t border-slate-100 pt-3">

                <button
                  type="button"
                  disabled={
                    busyId !== null ||
                    editingId !== null
                  }
                  onClick={() => startEdit(task)}
                  className="inline-flex items-center gap-1.5
                    text-sm text-slate-600 hover:text-brand-600
                    disabled:opacity-50"
                >
                  <Pencil size={15} />
                  Edit
                </button>

                <button
                  type="button"
                  disabled={
                    busyId !== null ||
                    editingId !== null
                  }
                  onClick={() => void toggleCompleted(task)}
                  className="inline-flex items-center gap-1.5
                    text-sm text-emerald-700
                    disabled:opacity-50"
                >
                  {task.status === "COMPLETED" ? (
                    <>
                      <RotateCcw size={15} />
                      Reopen
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={15} />
                      Complete
                    </>
                  )}
                </button>

                <button
                  type="button"
                  aria-expanded={expandedId === task.id}
                  onClick={() =>
                    setExpandedId(
                      expandedId === task.id ? null : task.id
                    )
                  }
                  className="inline-flex items-center gap-1.5
                    text-sm text-brand-600"
                >
                  <FileText size={15} />
                  {expandedId === task.id
                    ? "Hide evidence"
                    : "Source evidence"}
                </button>

                <button
                  type="button"
                  disabled={
                    busyId !== null ||
                    editingId !== null
                  }
                  onClick={() => void deleteTask(task)}
                  className="ml-auto inline-flex items-center
                    gap-1.5 text-sm text-red-600
                    hover:text-red-700 disabled:opacity-50"
                >
                  <Trash2 size={15} />
                  Delete
                </button>
              </div>

              {expandedId === task.id && (
                <div className="mt-3 rounded-lg bg-slate-50 p-4">
                  <p className="mb-2 text-xs font-semibold
                    uppercase tracking-wide text-slate-500">
                    Original source evidence
                  </p>

                  <p className="whitespace-pre-wrap text-sm
                    leading-relaxed text-slate-700">
                    {task.sourceEvidence ??
                      "No source evidence was recorded."}
                  </p>

                  <p className="mt-2 text-xs text-slate-500">
                    Evidence reflects the original extracted text.
                    Task details may have been edited during review.
                  </p>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
