import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
} from "vitest";

import request from "supertest";
import { createApp } from "../app.js";

import {
  createDatabase,
  type AppDatabase,
} from "../database/db.js";

describe("Duplicate note protection - AF-ORG-001", () => {
  let db: AppDatabase;
  let app: ReturnType<typeof createApp>;

  const sampleNote = {
    projectId: 1,
    title: "Customer onboarding",
    rawText: "Alex must review the API documentation.",
    summary: "Review the API documentation.",
    actionItems: [
      {
        title: "Review API documentation",
        owner: "Alex",
        dueDate: null,
        priority: "MEDIUM",
        sourceEvidence:
          "Alex must review the API documentation.",
      },
    ],
  };

  beforeEach(() => {
    db = createDatabase(":memory:");
    app = createApp(db);
  });

  afterEach(() => {
    db.close();
  });

  async function saveOriginal() {
    const response = await request(app)
      .post("/api/notes")
      .send(sampleNote);

    expect(response.status).toBe(201);

    return response.body;
  }

  it("rejects identical notes in the same project", async () => {
    await saveOriginal();

    const response = await request(app)
      .post("/api/notes")
      .send(sampleNote);

    expect(response.status).toBe(409);
    expect(response.body.message).toContain(
      "already been saved"
    );
  });

  it("preserves original records after duplicate rejection", async () => {
    const original = await saveOriginal();

    const duplicate = await request(app)
      .post("/api/notes")
      .send(sampleNote);

    expect(duplicate.status).toBe(409);

    const notes = await request(app).get("/api/notes");
    const tasks = await request(app).get("/api/tasks");

    expect(notes.body).toHaveLength(1);
    expect(tasks.body).toHaveLength(1);
    expect(notes.body[0].id).toBe(original.id);
    expect(tasks.body[0].id).toBe(
      original.actionItems[0].id
    );
  });

  it("rejects duplicate content even when the title changes", async () => {
    await saveOriginal();

    const response = await request(app)
      .post("/api/notes")
      .send({
        ...sampleNote,
        title: "Renamed meeting",
        summary: "A different generated summary.",
      });

    expect(response.status).toBe(409);
  });

  it("allows identical titles with different source content", async () => {
    await saveOriginal();

    const response = await request(app)
      .post("/api/notes")
      .send({
        ...sampleNote,
        rawText: "Alex must review the updated API documentation.",
      });

    expect(response.status).toBe(201);

    const notes = await request(app).get("/api/notes");

    expect(notes.body).toHaveLength(2);
  });

  it("allows identical content in different projects", async () => {
    await saveOriginal();

    const project = await request(app)
      .post("/api/projects")
      .send({ name: "Second project" });

    expect(project.status).toBe(201);

    const response = await request(app)
      .post("/api/notes")
      .send({
        ...sampleNote,
        projectId: project.body.id,
      });

    expect(response.status).toBe(201);
  });

  it("enforces uniqueness at the database level", async () => {
    await saveOriginal();

    expect(() => {
      db.prepare(`
        INSERT INTO notes (
          project_id,
          title,
          raw_text,
          summary
        )
        VALUES (?, ?, ?, ?)
      `).run(
        sampleNote.projectId,
        sampleNote.title,
        sampleNote.rawText,
        sampleNote.summary
      );
    }).toThrow(/UNIQUE constraint failed/);
  });
});
