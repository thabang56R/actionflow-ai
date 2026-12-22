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

describe("ActionFlow AI Organiser API", () => {
  let db: AppDatabase;
  let app: ReturnType<typeof createApp>;

  const sampleNote = {
    projectId: 1,
    title: "Sprint planning",
    rawText: "Alex must test the API by 2027-01-05. " +
      "Someone should review documentation.",
    summary: "API testing and documentation review.",
    actionItems: [
      {
        title: "Test the API",
        owner: "Alex",
        dueDate: "2027-01-05",
        priority: "HIGH",
        sourceEvidence:
          "Alex must test the API by 2027-01-05.",
      },
      {
        title: "Review documentation",
        owner: null,
        dueDate: null,
        priority: "MEDIUM",
        sourceEvidence:
          "Someone should review documentation.",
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

  async function saveNote() {
    const response = await request(app)
      .post("/api/notes")
      .send(sampleNote);

    expect(response.status).toBe(201);

    return response.body;
  }

  it("creates the default General project", async () => {
    const response = await request(app).get("/api/projects");

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0].name).toBe("General");
  });

  it("creates a new project", async () => {
    const response = await request(app)
      .post("/api/projects")
      .send({ name: "Portfolio" });

    expect(response.status).toBe(201);
    expect(response.body.name).toBe("Portfolio");
  });

  it("rejects duplicate project names", async () => {
    const response = await request(app)
      .post("/api/projects")
      .send({ name: "general" });

    expect(response.status).toBe(409);
  });

  it("saves a note and its associated tasks", async () => {
    const note = await saveNote();

    expect(note.title).toBe("Sprint planning");
    expect(note.actionItems).toHaveLength(2);
  });

  it("preserves missing owners and due dates", async () => {
    const note = await saveNote();

    expect(note.actionItems[1].owner).toBeNull();
    expect(note.actionItems[1].dueDate).toBeNull();
  });

  it("retrieves tasks across multiple notes", async () => {
    await saveNote();

    const second = await request(app)
      .post("/api/notes")
      .send({
        ...sampleNote,
        title: "Second sprint planning",
        rawText: sampleNote.rawText + " Follow-up meeting.",
      });

    expect(second.status).toBe(201);

    const response = await request(app).get("/api/tasks");

    expect(response.body).toHaveLength(4);
  });

  it("filters tasks by priority", async () => {
    await saveNote();

    const response = await request(app)
      .get("/api/tasks?priority=HIGH");

    expect(response.body).toHaveLength(1);
    expect(response.body[0].priority).toBe("HIGH");
  });

  it("updates a task to COMPLETED", async () => {
    const note = await saveNote();
    const taskId = note.actionItems[0].id;

    const response = await request(app)
      .patch(`/api/tasks/${taskId}`)
      .send({ status: "COMPLETED" });

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("COMPLETED");
  });

  it("rejects invalid task statuses", async () => {
    const note = await saveNote();
    const taskId = note.actionItems[0].id;

    const response = await request(app)
      .patch(`/api/tasks/${taskId}`)
      .send({ status: "INVALID" });

    expect(response.status).toBe(400);
  });

  it("rejects impossible calendar dates", async () => {
    const note = await saveNote();

    const response = await request(app)
      .patch(`/api/tasks/${note.actionItems[0].id}`)
      .send({ dueDate: "2027-02-30" });

    expect(response.status).toBe(400);
  });

  it("rejects a note with a nonexistent project", async () => {
    const response = await request(app)
      .post("/api/notes")
      .send({ ...sampleNote, projectId: 999 });

    expect(response.status).toBe(404);
  });

  it("calculates dashboard statistics correctly", async () => {
    await saveNote();

    const response = await request(app)
      .get("/api/dashboard?today=2027-01-06");

    expect(response.status).toBe(200);
    expect(response.body.totalTasks).toBe(2);
    expect(response.body.pending).toBe(2);
    expect(response.body.completed).toBe(0);
    expect(response.body.highPriority).toBe(1);
    expect(response.body.overdue).toBe(1);
    expect(response.body.needsClarification).toBe(1);
  });

  it("returns zero statistics for an empty database", async () => {
    const response = await request(app)
      .get("/api/dashboard?today=2027-01-06");

    expect(response.body.totalTasks).toBe(0);
    expect(response.body.pending).toBe(0);
    expect(response.body.overdue).toBe(0);
  });

  it("deletes a note and its associated tasks", async () => {
    const note = await saveNote();

    const response = await request(app)
      .delete(`/api/notes/${note.id}`);

    expect(response.status).toBe(204);

    const tasks = await request(app).get("/api/tasks");

    expect(tasks.body).toHaveLength(0);
  });

  it("rolls back a note when task insertion fails", async () => {
    db.exec(`
      CREATE TRIGGER reject_test_task
      BEFORE INSERT ON action_items
      WHEN NEW.title = 'Review documentation'
      BEGIN
        SELECT RAISE(ABORT, 'Simulated database failure');
      END;
    `);

    const response = await request(app)
      .post("/api/notes")
      .send(sampleNote);

    expect(response.status).toBe(500);

    const notes = await request(app).get("/api/notes");
    const tasks = await request(app).get("/api/tasks");

    expect(notes.body).toHaveLength(0);
    expect(tasks.body).toHaveLength(0);
  });
});
