import type { AppDatabase } from "../database/db.js";

import type {
  CreateNoteInput,
  UpdateTaskInput,
  TaskFilters,
} from "../schemas/organiser.schema.js";

export class ServiceError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string
  ) {
    super(message);
  }
}

export class OrganiserService {
  constructor(private readonly db: AppDatabase) {}

  listProjects() {
    return this.db.prepare(`
      SELECT id, name, created_at AS createdAt
      FROM projects
      ORDER BY name
    `).all();
  }

  createProject(name: string) {
    const existing = this.db.prepare(`
      SELECT id FROM projects WHERE name = ?
    `).get(name);

    if (existing) {
      throw new ServiceError(
        409,
        "A project with this name already exists"
      );
    }

    const result = this.db.prepare(`
      INSERT INTO projects (name)
      VALUES (?)
    `).run(name);

    return this.db.prepare(`
      SELECT id, name, created_at AS createdAt
      FROM projects
      WHERE id = ?
    `).get(result.lastInsertRowid);
  }

  createNote(input: CreateNoteInput) {
    const project = this.db.prepare(`
      SELECT id FROM projects WHERE id = ?
    `).get(input.projectId);

    if (!project) {
      throw new ServiceError(404, "Project not found");
    }

    const save = this.db.transaction(() => {
      const result = this.db.prepare(`
        INSERT INTO notes (
          project_id,
          title,
          raw_text,
          summary
        )
        VALUES (?, ?, ?, ?)
        ON CONFLICT(project_id, raw_text) DO NOTHING
      `).run(
        input.projectId,
        input.title,
        input.rawText,
        input.summary
      );

      if (result.changes === 0) {
        throw new ServiceError(
          409,
          "These notes have already been saved in this project. " +
          "Open Saved notes to review the existing entry."
        );
      }

      const noteId = Number(result.lastInsertRowid);

      const insertTask = this.db.prepare(`
        INSERT INTO action_items (
          note_id,
          title,
          owner,
          due_date,
          priority,
          source_evidence
        )
        VALUES (?, ?, ?, ?, ?, ?)
      `);

      for (const task of input.actionItems) {
        insertTask.run(
          noteId,
          task.title,
          task.owner,
          task.dueDate,
          task.priority,
          task.sourceEvidence
        );
      }

      return this.getNote(noteId);
    });

    return save();
  }

  listNotes() {
    return this.db.prepare(`
      SELECT
        n.id,
        n.project_id AS projectId,
        p.name AS projectName,
        n.title,
        n.summary,
        n.created_at AS createdAt,
        COUNT(a.id) AS taskCount
      FROM notes n
      JOIN projects p ON p.id = n.project_id
      LEFT JOIN action_items a ON a.note_id = n.id
      GROUP BY n.id
      ORDER BY n.id DESC
    `).all();
  }

  getNote(id: number) {
    const note = this.db.prepare(`
      SELECT
        n.id,
        n.project_id AS projectId,
        p.name AS projectName,
        n.title,
        n.raw_text AS rawText,
        n.summary,
        n.created_at AS createdAt
      FROM notes n
      JOIN projects p ON p.id = n.project_id
      WHERE n.id = ?
    `).get(id);

    if (!note) {
      throw new ServiceError(404, "Note not found");
    }

    const actionItems = this.db.prepare(`
      SELECT
        id,
        note_id AS noteId,
        title,
        owner,
        due_date AS dueDate,
        priority,
        status,
        source_evidence AS sourceEvidence,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM action_items
      WHERE note_id = ?
      ORDER BY id
    `).all(id);

    return { ...(note as object), actionItems };
  }

  listTasks(filters: TaskFilters = {}) {
    const conditions: string[] = [];
    const parameters: Array<string | number> = [];

    if (filters.status) {
      conditions.push("a.status = ?");
      parameters.push(filters.status);
    }

    if (filters.priority) {
      conditions.push("a.priority = ?");
      parameters.push(filters.priority);
    }

    if (filters.projectId) {
      conditions.push("n.project_id = ?");
      parameters.push(filters.projectId);
    }

    const where = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    return this.db.prepare(`
      SELECT
        a.id,
        a.note_id AS noteId,
        n.title AS noteTitle,
        n.project_id AS projectId,
        p.name AS projectName,
        a.title,
        a.owner,
        a.due_date AS dueDate,
        a.priority,
        a.status,
        a.source_evidence AS sourceEvidence,
        a.created_at AS createdAt,
        a.updated_at AS updatedAt
      FROM action_items a
      JOIN notes n ON n.id = a.note_id
      JOIN projects p ON p.id = n.project_id
      ${where}
      ORDER BY
        CASE WHEN a.status = 'COMPLETED'
          THEN 1 ELSE 0 END,
        CASE a.priority
          WHEN 'HIGH' THEN 1
          WHEN 'MEDIUM' THEN 2
          ELSE 3
        END,
        a.due_date IS NULL,
        a.due_date ASC,
        a.id DESC
    `).all(...parameters);
  }

  getTask(id: number) {
    const task = this.db.prepare(`
      SELECT
        id,
        note_id AS noteId,
        title,
        owner,
        due_date AS dueDate,
        priority,
        status,
        source_evidence AS sourceEvidence,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM action_items
      WHERE id = ?
    `).get(id);

    if (!task) {
      throw new ServiceError(404, "Task not found");
    }

    return task;
  }

  updateTask(id: number, input: UpdateTaskInput) {
    this.getTask(id);

    const fields = {
      title: "title",
      owner: "owner",
      dueDate: "due_date",
      priority: "priority",
      status: "status",
    } as const;

    const updates: string[] = [];
    const values: Array<string | null> = [];

    for (const key of Object.keys(fields) as
      Array<keyof typeof fields>) {
      const value = input[key];

      if (value !== undefined) {
        updates.push(`${fields[key]} = ?`);
        values.push(value);
      }
    }

    if (updates.length === 0) {
      throw new ServiceError(400, "No updates provided");
    }

    this.db.prepare(`
      UPDATE action_items
      SET ${updates.join(", ")},
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(...values, id);

    return this.getTask(id);
  }

  deleteTask(id: number) {
    const result = this.db.prepare(`
      DELETE FROM action_items WHERE id = ?
    `).run(id);

    if (result.changes === 0) {
      throw new ServiceError(404, "Task not found");
    }
  }

  deleteNote(id: number) {
    const result = this.db.prepare(`
      DELETE FROM notes WHERE id = ?
    `).run(id);

    if (result.changes === 0) {
      throw new ServiceError(404, "Note not found");
    }
  }

  getDashboard(today: string) {
    return this.db.prepare(`
      SELECT
        COUNT(*) AS totalTasks,
        COALESCE(SUM(
          CASE WHEN status = 'PENDING'
            THEN 1 ELSE 0 END
        ), 0) AS pending,
        COALESCE(SUM(
          CASE WHEN status = 'IN_PROGRESS'
            THEN 1 ELSE 0 END
        ), 0) AS inProgress,
        COALESCE(SUM(
          CASE WHEN status = 'COMPLETED'
            THEN 1 ELSE 0 END
        ), 0) AS completed,
        COALESCE(SUM(
          CASE WHEN status != 'COMPLETED'
            AND priority = 'HIGH'
            THEN 1 ELSE 0 END
        ), 0) AS highPriority,
        COALESCE(SUM(
          CASE WHEN status != 'COMPLETED'
            AND due_date < ?
            THEN 1 ELSE 0 END
        ), 0) AS overdue,
        COALESCE(SUM(
          CASE WHEN status != 'COMPLETED'
            AND due_date = ?
            THEN 1 ELSE 0 END
        ), 0) AS dueToday,
        COALESCE(SUM(
          CASE WHEN status != 'COMPLETED'
            AND (owner IS NULL OR due_date IS NULL)
            THEN 1 ELSE 0 END
        ), 0) AS needsClarification
      FROM action_items
    `).get(today, today);
  }
}
