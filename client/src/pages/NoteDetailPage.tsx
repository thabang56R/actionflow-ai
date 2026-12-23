import { useCallback, useEffect, useState } from "react";

import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  ArrowLeft,
  FileText,
  Sparkles,
  ListChecks,
  User,
  CalendarDays,
  FolderOpen,
  Trash2,
  Loader2,
  ShieldCheck,
} from "lucide-react";

import {
  actionFlowApi,
  getErrorMessage,
} from "../services/api";

import type { NoteDetail } from "../types";

import {
  PageHeader,
  LoadingState,
  ErrorState,
  EmptyState,
  PriorityBadge,
  StatusBadge,
} from "../components/ui";

function formatDeadline(value: string | null) {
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

export default function NoteDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [note, setNote] = useState<NoteDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const noteId = Number(id);

  const loadNote = useCallback(async () => {
    setLoading(true);
    setError("");
    setDeleteError("");

    if (!Number.isSafeInteger(noteId) || noteId <= 0) {
      setError("Invalid note identifier.");
      setLoading(false);
      return;
    }

    try {
      const result = await actionFlowApi.getNote(noteId);

      setNote(result);
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [noteId]);

  useEffect(() => {
    void loadNote();
  }, [loadNote]);

  async function deleteNote() {
    if (!note || deleting) {
      return;
    }

    const confirmed = window.confirm(
      `Delete "${note.title}" and its ` +
      `${note.actionItems.length} associated action items? ` +
      "This cannot be undone."
    );

    if (!confirmed) {
      return;
    }

    setDeleting(true);
    setDeleteError("");

    try {
      await actionFlowApi.deleteNote(note.id);

      navigate("/notes", { replace: true });
    } catch (error) {
      setDeleteError(getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return <LoadingState />;
  }

  if (error || !note) {
    return (
      <div className="space-y-4">
        <Link
          to="/notes"
          className="inline-flex items-center gap-2
            text-sm font-medium text-brand-600"
        >
          <ArrowLeft size={16} />
          Back to saved notes
        </Link>

        <ErrorState
          message={error || "Note not found."}
          onRetry={() => void loadNote()}
        />
      </div>
    );
  }

  const completed = note.actionItems.filter(
    (task) => task.status === "COMPLETED"
  ).length;

  const progress = note.actionItems.length
    ? Math.round(
        completed / note.actionItems.length * 100
      )
    : 0;

  return (
    <div className="space-y-6">
      <Link
        to="/notes"
        className="inline-flex items-center gap-2
          text-sm font-medium text-brand-600"
      >
        <ArrowLeft size={16} />
        Back to saved notes
      </Link>

      <PageHeader
        title={note.title}
        description="Review the original source and associated action items."
        action={
          <button
            type="button"
            disabled={deleting}
            onClick={() => void deleteNote()}
            className="inline-flex items-center gap-2
              rounded-lg border border-red-200 bg-white
              px-4 py-2.5 text-sm font-medium text-red-600
              hover:bg-red-50 disabled:opacity-50"
          >
            {deleting
              ? <Loader2 size={16} className="animate-spin" />
              : <Trash2 size={16} />}
            Delete note
          </button>
        }
      />

      {deleteError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200
            bg-red-50 p-4 text-sm text-red-700"
        >
          {deleteError}
        </div>
      )}

      <section className="rounded-xl border
        border-slate-200 bg-white p-5">

        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-2
            rounded-lg bg-brand-50 px-3 py-2
            text-sm font-medium text-brand-700">
            <FolderOpen size={16} />
            {note.projectName}
          </span>

          <span className="text-sm text-slate-500">
            {note.actionItems.length} associated action items
          </span>
        </div>

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-medium text-slate-700">
              Task completion
            </span>

            <span className="text-sm font-semibold text-brand-600">
              {progress}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-label="Task completion"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2 overflow-hidden rounded-full bg-slate-100"
          >
            <div
              className="h-full rounded-full bg-brand-600"
              style={{ width: `${progress}%` }}
            />
          </div>

          <p className="mt-2 text-xs text-slate-500">
            {completed} of {note.actionItems.length} tasks completed
          </p>
        </div>
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-2">
        <section className="rounded-xl border
          border-slate-200 bg-white p-5">

          <div className="mb-4 flex items-center gap-2">
            <Sparkles size={20} className="text-brand-600" />

            <h2 className="font-semibold text-slate-900">
              Saved summary
            </h2>
          </div>

          <p className="whitespace-pre-wrap break-words
            text-sm leading-relaxed text-slate-700">
            {note.summary}
          </p>

          <div className="mt-5 flex items-start gap-2
            rounded-lg bg-brand-50 p-3
            text-xs leading-relaxed text-brand-700">

            <ShieldCheck size={17} className="shrink-0" />

            <span>
              This summary was saved after the review process.
              Refer to the original notes for full context.
            </span>
          </div>
        </section>

        <section className="rounded-xl border
          border-slate-200 bg-white p-5">

          <div className="mb-4 flex items-center gap-2">
            <FileText size={20} className="text-brand-600" />

            <h2 className="font-semibold text-slate-900">
              Original notes
            </h2>
          </div>

          <div className="max-h-96 overflow-y-auto
            whitespace-pre-wrap break-words rounded-lg
            bg-slate-50 p-4 text-sm leading-relaxed
            text-slate-700">
            {note.rawText}
          </div>
        </section>
      </div>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between
          gap-3">

          <div className="flex items-center gap-2">
            <ListChecks size={21} className="text-brand-600" />

            <h2 className="text-lg font-semibold text-slate-900">
              Associated action items
            </h2>
          </div>

          <Link
            to="/tasks"
            className="text-sm font-medium text-brand-600"
          >
            Manage all tasks
          </Link>
        </div>

        {note.actionItems.length === 0 ? (
          <EmptyState
            title="No associated action items"
            description="This note currently contains no saved tasks."
          />
        ) : (
          <div className="space-y-3">
            {note.actionItems.map((task) => (
              <article
                key={task.id}
                className="rounded-xl border border-slate-200
                  bg-white p-5"
              >
                <div className="flex flex-wrap items-start
                  justify-between gap-3">

                  <h3 className={`break-words font-semibold
                    text-slate-900 ${
                      task.status === "COMPLETED"
                        ? "line-through opacity-60"
                        : ""
                    }`}>
                    {task.title}
                  </h3>

                  <div className="flex flex-wrap gap-2">
                    <PriorityBadge priority={task.priority} />
                    <StatusBadge status={task.status} />
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-4
                  text-sm text-slate-600">

                  <span className="flex items-center gap-2">
                    <User size={16} />
                    {task.owner ?? "Unassigned"}
                  </span>

                  <span className="flex items-center gap-2">
                    <CalendarDays size={16} />
                    {formatDeadline(task.dueDate)}
                  </span>
                </div>

                {task.sourceEvidence && (
                  <details className="mt-4 rounded-lg
                    bg-slate-50 p-3">

                    <summary className="cursor-pointer text-sm
                      font-medium text-brand-600">
                      Original source evidence
                    </summary>

                    <p className="mt-3 whitespace-pre-wrap
                      break-words text-sm leading-relaxed
                      text-slate-600">
                      {task.sourceEvidence}
                    </p>

                    <p className="mt-2 text-xs text-slate-500">
                      Task details may have been updated after
                      the original extraction.
                    </p>
                  </details>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
