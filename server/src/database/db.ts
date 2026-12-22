import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";

export function createDatabase(
  databasePath: string = process.env.DATABASE_PATH ||
    "./data/actionflow.db"
) {
  if (databasePath !== ":memory:") {
    fs.mkdirSync(
      path.dirname(path.resolve(databasePath)),
      { recursive: true }
    );
  }

  const db = new Database(databasePath);

  db.pragma("foreign_keys = ON");
  db.pragma("journal_mode = WAL");

  db.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE COLLATE NOCASE,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      raw_text TEXT NOT NULL,
      summary TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id)
        REFERENCES projects(id)
        ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS action_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      note_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      owner TEXT,
      due_date TEXT,
      priority TEXT NOT NULL DEFAULT 'MEDIUM'
        CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH')),
      status TEXT NOT NULL DEFAULT 'PENDING'
        CHECK (
          status IN (
            'PENDING',
            'IN_PROGRESS',
            'COMPLETED'
          )
        ),
      source_evidence TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (note_id)
        REFERENCES notes(id)
        ON DELETE CASCADE
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_notes_unique_content
      ON notes(project_id, raw_text);

    CREATE INDEX IF NOT EXISTS idx_notes_project
      ON notes(project_id);

    CREATE INDEX IF NOT EXISTS idx_tasks_note
      ON action_items(note_id);

    CREATE INDEX IF NOT EXISTS idx_tasks_status
      ON action_items(status);

    CREATE INDEX IF NOT EXISTS idx_tasks_due_date
      ON action_items(due_date);
  `);

  db.prepare(`
    INSERT OR IGNORE INTO projects (name)
    VALUES (?)
  `).run("General");

  return db;
}

export type AppDatabase = ReturnType<typeof createDatabase>;
