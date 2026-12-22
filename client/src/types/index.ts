export type Priority = "LOW" | "MEDIUM" | "HIGH";

export type TaskStatus =
  | "PENDING"
  | "IN_PROGRESS"
  | "COMPLETED";

export interface Project {
  id: number;
  name: string;
  createdAt: string;
}

export interface ActionItemInput {
  title: string;
  owner: string | null;
  dueDate: string | null;
  priority: Priority;
  sourceEvidence: string | null;
}

export interface ActionItem extends ActionItemInput {
  id: number;
  noteId: number;
  status: TaskStatus;
  createdAt: string;
  updatedAt: string;
  projectId?: number;
  projectName?: string;
  noteTitle?: string;
}

export interface AIActionItem extends ActionItemInput {
  sourceEvidence: string;
  evidenceVerified: boolean;
  requiresReview: boolean;
  warnings: string[];
}

export interface AIAnalysis {
  summary: string;
  actionItems: AIActionItem[];
  quality: {
    totalTasks: number;
    verifiedEvidence: number;
    needsReview: number;
  };
  referenceDate: string;
  reviewRequired: boolean;
}

export interface NoteSummary {
  id: number;
  projectId: number;
  projectName: string;
  title: string;
  summary: string;
  createdAt: string;
  taskCount: number;
}

export interface NoteDetail {
  id: number;
  projectId: number;
  projectName: string;
  title: string;
  rawText: string;
  summary: string;
  createdAt: string;
  actionItems: ActionItem[];
}

export interface CreateNoteInput {
  projectId: number;
  title: string;
  rawText: string;
  summary: string;
  actionItems: ActionItemInput[];
}

export interface DashboardStats {
  totalTasks: number;
  pending: number;
  inProgress: number;
  completed: number;
  highPriority: number;
  overdue: number;
  dueToday: number;
  needsClarification: number;
}

export interface TaskFilters {
  status?: TaskStatus;
  priority?: Priority;
  projectId?: number;
}

export type UpdateTaskInput = Partial<{
  title: string;
  owner: string | null;
  dueDate: string | null;
  priority: Priority;
  status: TaskStatus;
}>;
