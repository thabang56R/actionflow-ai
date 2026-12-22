import axios from "axios";

import type {
  ActionItem,
  AIAnalysis,
  CreateNoteInput,
  DashboardStats,
  NoteDetail,
  NoteSummary,
  Project,
  TaskFilters,
  UpdateTaskInput,
} from "../types";

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    "http://localhost:4000/api",
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.code === "ECONNABORTED") {
      return "The request timed out. Please try again.";
    }

    if (!error.response) {
      return "Unable to connect to the backend server.";
    }

    return (
      error.response.data?.message ||
      "The request could not be completed."
    );
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "An unexpected error occurred.";
}

export function getLocalDate(): string {
  const date = new Date();

  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export const actionFlowApi = {
  async health() {
    const response = await api.get("/health");
    return response.data;
  },

  async getProjects(): Promise<Project[]> {
    const response = await api.get<Project[]>("/projects");
    return response.data;
  },

  async createProject(name: string): Promise<Project> {
    const response = await api.post<Project>(
      "/projects",
      { name }
    );

    return response.data;
  },

  async analyseNotes(
    rawText: string,
    referenceDate = getLocalDate()
  ): Promise<AIAnalysis> {
    const response = await api.post<AIAnalysis>(
      "/ai/analyse",
      { rawText, referenceDate },
      { timeout: 120000 }
    );

    return response.data;
  },

  async createNote(
    input: CreateNoteInput
  ): Promise<NoteDetail> {
    const response = await api.post<NoteDetail>(
      "/notes",
      input
    );

    return response.data;
  },

  async getNotes(): Promise<NoteSummary[]> {
    const response = await api.get<NoteSummary[]>("/notes");
    return response.data;
  },

  async getNote(id: number): Promise<NoteDetail> {
    const response = await api.get<NoteDetail>(
      `/notes/${id}`
    );

    return response.data;
  },

  async deleteNote(id: number): Promise<void> {
    await api.delete(`/notes/${id}`);
  },

  async getTasks(
    filters: TaskFilters = {}
  ): Promise<ActionItem[]> {
    const response = await api.get<ActionItem[]>(
      "/tasks",
      { params: filters }
    );

    return response.data;
  },

  async updateTask(
    id: number,
    input: UpdateTaskInput
  ): Promise<ActionItem> {
    const response = await api.patch<ActionItem>(
      `/tasks/${id}`,
      input
    );

    return response.data;
  },

  async deleteTask(id: number): Promise<void> {
    await api.delete(`/tasks/${id}`);
  },

  async getDashboard(): Promise<DashboardStats> {
    const response = await api.get<DashboardStats>(
      "/dashboard",
      {
        params: {
          today: getLocalDate(),
        },
      }
    );

    return response.data;
  },
};

export default api;
