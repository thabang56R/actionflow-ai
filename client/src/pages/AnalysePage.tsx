import { useEffect, useState } from "react";
import {
  Sparkles,
  Loader2,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Plus,
  Save,
  FileText,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  actionFlowApi,
  getErrorMessage,
  getLocalDate,
} from "../services/api";
import type {
  AIAnalysis,
  AIActionItem,
  Project,
  Priority,
} from "../types";
import {
  PageHeader,
  ErrorState,
} from "../components/ui";

const sampleNotes = `Customer onboarding meeting.

Lerato must urgently resolve the payment integration issue by 2027-01-04.

Prepare the customer training guide.

Someone needs to verify the account migration records.

David will send the updated onboarding schedule tomorrow.

The previous security review was completed last week.`;

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-brand-500";

export default function AnalysePage() {
  const navigate = useNavigate();

  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState(0);
  const [title, setTitle] = useState("");
  const [rawText, setRawText] = useState("");
  const [referenceDate, setReferenceDate] = useState(getLocalDate());

  const [analysis, setAnalysis] = useState<AIAnalysis | null>(null);
  const [summary, setSummary] = useState("");
  const [tasks, setTasks] = useState<AIActionItem[]>([]);

  const [analysing, setAnalysing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [approved, setApproved] = useState(false);
  const [error, setError] = useState("");

  const busy = analysing || saving;

  useEffect(() => {
    let active = true;

    actionFlowApi.getProjects()
      .then((items) => {
        if (!active) return;

        setProjects(items);

        const general = items.find(
          (project) => project.name === "General"
        );

        setProjectId(general?.id ?? items[0]?.id ?? 0);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err));
      });

    return () => {
      active = false;
    };
  }, []);

  function resetAnalysis() {
    setAnalysis(null);
    setSummary("");
    setTasks([]);
    setApproved(false);
  }

  function loadSample() {
    setTitle("Customer onboarding meeting");
    setRawText(sampleNotes);
    setReferenceDate("2026-12-22");
    setError("");
    resetAnalysis();
  }

  async function analyse() {
    if (rawText.trim().length < 10) {
      setError("Enter at least 10 characters of notes.");
      return;
    }

    if (!referenceDate) {
      setError("Select a reference date.");
      return;
    }

    setError("");
    resetAnalysis();
    setAnalysing(true);

    try {
      const result = await actionFlowApi.analyseNotes(
        rawText,
        referenceDate
      );

      setAnalysis(result);
      setSummary(result.summary);
      setTasks(result.actionItems);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setAnalysing(false);
    }
  }

  function updateTask(
    index: number,
    changes: Partial<AIActionItem>
  ) {
    setTasks((current) =>
      current.map((task, i) =>
        i === index ? { ...task, ...changes } : task
      )
    );

    setApproved(false);
  }

  function removeTask(index: number) {
    setTasks((current) =>
      current.filter((_, i) => i !== index)
    );

    setApproved(false);
  }

  function addTask() {
    setTasks((current) => [
      ...current,
      {
        title: "",
        owner: null,
        dueDate: null,
        priority: "MEDIUM",
        sourceEvidence: "",
        evidenceVerified: false,
        requiresReview: true,
        warnings: ["Manually added task. Confirm before saving."],
      },
    ]);

    setApproved(false);
  }

  async function saveNote() {
    if (!analysis || !approved || busy) return;

    if (!title.trim()) {
      setError("Enter a note title.");
      return;
    }

    if (!projectId) {
      setError("Select a project.");
      return;
    }

    if (!summary.trim()) {
      setError("The summary cannot be empty.");
      return;
    }

    if (tasks.some((task) => !task.title.trim())) {
      setError("Every action item must have a title.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      await actionFlowApi.createNote({
        projectId,
        title: title.trim(),
        rawText: rawText.trim(),
        summary: summary.trim(),
        actionItems: tasks.map((task) => ({
          title: task.title.trim(),
          owner: task.owner?.trim() || null,
          dueDate: task.dueDate || null,
          priority: task.priority,
          sourceEvidence: task.sourceEvidence.trim() || null,
        })),
      });

      navigate("/");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Analyse notes"
        description="Transform unstructured conversations into actionable tasks."
      />

      {error && (
        <div className="mb-6">
          <ErrorState message={error} />
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileText size={21} className="text-brand-600" />
            <h2 className="text-lg font-bold">Your notes</h2>
          </div>

          <button
            disabled={busy}
            onClick={loadSample}
            className="rounded-lg border border-brand-100 bg-brand-50 px-4 py-2 text-sm font-medium text-brand-700 disabled:opacity-50"
          >
            Load example
          </button>
        </div>

        <fieldset disabled={busy} className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-2 text-sm font-medium">
              <span>Note title</span>
              <input
                className={inputClass}
                value={title}
                maxLength={150}
                placeholder="e.g. Sprint planning meeting"
                onChange={(e) => {
                  setTitle(e.target.value);
                  setApproved(false);
                }}
              />
            </label>

            <label className="space-y-2 text-sm font-medium">
              <span>Project</span>
              <select
                className={inputClass}
                value={projectId}
                onChange={(e) => {
                  setProjectId(Number(e.target.value));
                  setApproved(false);
                }}
              >
                <option value={0}>Select project</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block max-w-xs space-y-2 text-sm font-medium">
            <span>Reference date</span>
            <input
              type="date"
              className={inputClass}
              value={referenceDate}
              onChange={(e) => {
                setReferenceDate(e.target.value);
                resetAnalysis();
              }}
            />
          </label>

          <p className="text-xs text-slate-500">
            Used to interpret relative deadlines such as tomorrow.
          </p>

          <label className="block space-y-2 text-sm font-medium">
            <span>Paste your notes or transcript</span>
            <textarea
              className={`${inputClass} min-h-64 resize-y leading-relaxed`}
              value={rawText}
              maxLength={20000}
              placeholder="Paste messy meeting notes, conversations or a voice transcript here..."
              onChange={(e) => {
                setRawText(e.target.value);
                resetAnalysis();
              }}
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-400">
              {rawText.length.toLocaleString()} / 20,000 characters
            </p>

            <button
              onClick={analyse}
              disabled={busy || rawText.trim().length < 10}
              className="flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {analysing ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Sparkles size={18} />
              )}

              {analysing ? "Analysing notes..." : "Analyse with AI"}
            </button>
          </div>
        </fieldset>

        <p className="mt-4 text-xs text-slate-500">
          Notes are sent to Gemini for analysis. Do not include
          confidential or sensitive information.
        </p>
      </section>

      {analysing && (
        <div role="status" className="mt-6 rounded-xl border border-brand-100 bg-brand-50 p-6">
          <div className="flex items-center gap-3 text-brand-700">
            <Loader2 size={22} className="animate-spin" />
            <span className="font-semibold">Extracting action items</span>
          </div>
          <p className="mt-2 text-sm text-slate-600">
            Generating a summary, identifying tasks and checking source evidence.
          </p>
        </div>
      )}

      {analysis && (
        <div className="mt-8 space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center gap-2">
              <Sparkles size={21} className="text-brand-600" />
              <h2 className="text-lg font-bold">AI analysis results</h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              {[
                ["Extracted tasks", analysis.quality.totalTasks],
                ["Evidence matches", analysis.quality.verifiedEvidence],
                ["Flagged for review", analysis.quality.needsReview],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">{label}</p>
                  <p className="mt-2 text-2xl font-bold text-slate-900">
                    {value}
                  </p>
                </div>
              ))}
            </div>

            <label className="mt-6 block space-y-2 text-sm font-medium">
              <span>Generated summary</span>
              <textarea
                disabled={saving}
                className={`${inputClass} min-h-28`}
                value={summary}
                maxLength={5000}
                onChange={(e) => {
                  setSummary(e.target.value);
                  setApproved(false);
                }}
              />
            </label>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold">
                Review action items ({tasks.length})
              </h2>

              <button
                disabled={saving || tasks.length >= 50}
                onClick={addTask}
                className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-brand-700 disabled:opacity-50"
              >
                <Plus size={16} />
                Add task
              </button>
            </div>

            <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <div className="flex items-center gap-2 font-semibold text-amber-800">
                <ShieldCheck size={19} />
                Human review required
              </div>
              <p className="mt-2 text-sm text-amber-700">
                Check every task against the original notes.
                Evidence matching does not guarantee factual accuracy.
                Leave unknown owners and deadlines blank.
              </p>
            </div>

            {tasks.length === 0 && (
              <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500">
                No action items identified. You can save the summary
                or manually add a task.
              </p>
            )}

            <fieldset disabled={saving} className="space-y-5">
              {tasks.map((task, index) => (
                <div
                  key={index}
                  className="rounded-xl border border-slate-200 p-5"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-500">
                      Action item {index + 1}
                    </span>

                    <button
                      aria-label={`Remove action item ${index + 1}`}
                      onClick={() => removeTask(index)}
                      className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  <label className="block space-y-2 text-sm font-medium">
                    <span>Task title</span>
                    <input
                      className={inputClass}
                      value={task.title}
                      maxLength={300}
                      onChange={(e) =>
                        updateTask(index, { title: e.target.value })
                      }
                    />
                  </label>

                  <div className="mt-4 grid gap-4 md:grid-cols-3">
                    <label className="space-y-2 text-sm font-medium">
                      <span>Owner</span>
                      <input
                        className={inputClass}
                        value={task.owner ?? ""}
                        maxLength={100}
                        placeholder="Unassigned"
                        onChange={(e) =>
                          updateTask(index, {
                            owner: e.target.value || null,
                          })
                        }
                      />
                    </label>

                    <label className="space-y-2 text-sm font-medium">
                      <span>Due date</span>
                      <input
                        type="date"
                        className={inputClass}
                        value={task.dueDate ?? ""}
                        onChange={(e) =>
                          updateTask(index, {
                            dueDate: e.target.value || null,
                          })
                        }
                      />
                    </label>

                    <label className="space-y-2 text-sm font-medium">
                      <span>Priority</span>
                      <select
                        className={inputClass}
                        value={task.priority}
                        onChange={(e) =>
                          updateTask(index, {
                            priority: e.target.value as Priority,
                          })
                        }
                      >
                        <option value="LOW">Low</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="HIGH">High</option>
                      </select>
                    </label>
                  </div>

                  {task.sourceEvidence && (
                    <div className="mt-4 rounded-lg bg-slate-50 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Original source evidence
                      </p>
                      <p className="mt-2 text-sm italic text-slate-700">
                        "{task.sourceEvidence}"
                      </p>

                      <div className="mt-3 flex items-center gap-2 text-xs">
                        {task.evidenceVerified ? (
                          <>
                            <CheckCircle2 size={15} className="text-emerald-600" />
                            <span className="text-emerald-700">
                              Original quotation matched
                            </span>
                          </>
                        ) : (
                          <>
                            <AlertTriangle size={15} className="text-amber-600" />
                            <span className="text-amber-700">
                              Evidence requires verification
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  {task.warnings.length > 0 && (
                    <div className="mt-4 space-y-2 rounded-lg bg-amber-50 p-3">
                      <p className="text-xs font-semibold text-amber-800">
                        Original AI review flags
                      </p>

                      {task.warnings.map((warning, i) => (
                        <div key={i} className="flex items-start gap-2 text-xs text-amber-800">
                          <AlertTriangle size={14} className="shrink-0" />
                          {warning}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </fieldset>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                disabled={saving}
                checked={approved}
                onChange={(e) => setApproved(e.target.checked)}
                className="mt-1 h-5 w-5 accent-brand-600"
              />
              <span>
                <span className="block font-semibold text-slate-800">
                  I have reviewed the summary and all action items.
                </span>
                <span className="mt-1 block text-sm text-slate-500">
                  I confirm that the tasks are ready to be saved.
                </span>
              </span>
            </label>

            <button
              onClick={saveNote}
              disabled={!approved || busy}
              className="mt-6 flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Save size={18} />
              )}
              {saving ? "Saving..." : "Save reviewed notes and tasks"}
            </button>
          </section>
        </div>
      )}
    </>
  );
}
