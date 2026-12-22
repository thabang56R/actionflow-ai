import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  vi,
} from "vitest";

import request from "supertest";

import { createApp } from "../app.js";

import {
  createDatabase,
  type AppDatabase,
} from "../database/db.js";

import { GeminiService } from
  "../services/gemini.service.js";

import { ServiceError } from
  "../services/organiser.service.js";

describe("ActionFlow AI Analysis API", () => {
  let db: AppDatabase;

  const input = {
    rawText:
      "Alex must test the API by 2027-01-05.",
    referenceDate: "2026-12-22",
  };

  const validExtraction = {
    summary: "API testing is required.",
    actionItems: [
      {
        title: "Test the API",
        owner: "Alex",
        dueDate: "2027-01-05",
        priority: "MEDIUM",
        sourceEvidence:
          "Alex must test the API by 2027-01-05.",
      },
    ],
  };

  beforeEach(() => {
    db = createDatabase(":memory:");
  });

  afterEach(() => {
    db.close();
  });

  function appWithResponse(response: string) {
    return createApp(
      db,
      new GeminiService(async () => response)
    );
  }

  it("returns a valid structured extraction", async () => {
    const app = appWithResponse(
      JSON.stringify(validExtraction)
    );

    const response = await request(app)
      .post("/api/ai/analyse")
      .send(input);

    expect(response.status).toBe(200);

    expect(response.body.summary)
      .toBe(validExtraction.summary);

    expect(response.body.actionItems)
      .toHaveLength(1);

    expect(response.body.actionItems[0].owner)
      .toBe("Alex");

    expect(response.body.reviewRequired)
      .toBe(true);
  });

  it("rejects notes that are too short", async () => {
    const provider = vi.fn(async () =>
      JSON.stringify(validExtraction)
    );

    const app = createApp(
      db,
      new GeminiService(provider)
    );

    const response = await request(app)
      .post("/api/ai/analyse")
      .send({
        rawText: "Hi",
        referenceDate: "2026-12-22",
      });

    expect(response.status).toBe(400);
    expect(provider).not.toHaveBeenCalled();
  });

  it("rejects an invalid reference date", async () => {
    const app = appWithResponse(
      JSON.stringify(validExtraction)
    );

    const response = await request(app)
      .post("/api/ai/analyse")
      .send({
        ...input,
        referenceDate: "2026-02-30",
      });

    expect(response.status).toBe(400);
  });

  it("handles malformed AI JSON", async () => {
    const app = appWithResponse("Invalid JSON");

    const response = await request(app)
      .post("/api/ai/analyse")
      .send(input);

    expect(response.status).toBe(502);

    expect(response.body.message)
      .toBe("AI returned invalid JSON.");
  });

  it("rejects invalid AI response structures", async () => {
    const app = appWithResponse(
      JSON.stringify({
        summary: "Invalid response",
        actionItems: "Not an array",
      })
    );

    const response = await request(app)
      .post("/api/ai/analyse")
      .send(input);

    expect(response.status).toBe(502);
  });

  it("flags unsupported source evidence", async () => {
    const app = appWithResponse(
      JSON.stringify({
        summary: "API testing.",
        actionItems: [
          {
            title: "Deploy production application",
            owner: "Michael",
            dueDate: "2027-01-10",
            priority: "HIGH",
            sourceEvidence:
              "Michael must deploy production.",
          },
        ],
      })
    );

    const response = await request(app)
      .post("/api/ai/analyse")
      .send(input);

    expect(response.status).toBe(200);

    expect(
      response.body.actionItems[0].evidenceVerified
    ).toBe(false);

    expect(response.body.actionItems[0].owner)
      .toBeNull();

    expect(response.body.actionItems[0].dueDate)
      .toBeNull();
  });

  it("handles notes with no action items", async () => {
    const app = appWithResponse(
      JSON.stringify({
        summary: "General discussion.",
        actionItems: [],
      })
    );

    const response = await request(app)
      .post("/api/ai/analyse")
      .send({
        ...input,
        rawText: "The meeting was informative.",
      });

    expect(response.status).toBe(200);
    expect(response.body.actionItems).toHaveLength(0);
    expect(response.body.quality.totalTasks).toBe(0);
  });

  it("handles AI quota errors", async () => {
    const service = new GeminiService(async () => {
      throw new ServiceError(
        429,
        "AI request limit reached."
      );
    });

    const app = createApp(db, service);

    const response = await request(app)
      .post("/api/ai/analyse")
      .send(input);

    expect(response.status).toBe(429);
  });

  it("handles unavailable AI services", async () => {
    const service = new GeminiService(async () => {
      throw new ServiceError(
        503,
        "AI service unavailable."
      );
    });

    const app = createApp(db, service);

    const response = await request(app)
      .post("/api/ai/analyse")
      .send(input);

    expect(response.status).toBe(503);
  });

  it("does not save unreviewed AI results", async () => {
    const app = appWithResponse(
      JSON.stringify(validExtraction)
    );

    const analysis = await request(app)
      .post("/api/ai/analyse")
      .send(input);

    expect(analysis.status).toBe(200);

    const notes = await request(app)
      .get("/api/notes");

    const tasks = await request(app)
      .get("/api/tasks");

    expect(notes.body).toHaveLength(0);
    expect(tasks.body).toHaveLength(0);
  });
});
