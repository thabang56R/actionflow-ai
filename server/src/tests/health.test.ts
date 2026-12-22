import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
} from "vitest";

import request from "supertest";
import { createApp } from "../app.js";
import { createDatabase } from "../database/db.js";

describe("ActionFlow AI Health API", () => {
  const db = createDatabase(":memory:");
  const app = createApp(db);

  beforeAll(() => {
    expect(db.open).toBe(true);
  });

  afterAll(() => {
    db.close();
  });

  it("returns HTTP 200 for the health endpoint", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("ok");
    expect(response.body.application).toBe("ActionFlow AI");
  });

  it("returns a valid ISO timestamp", async () => {
    const response = await request(app).get("/api/health");

    expect(
      new Date(response.body.timestamp).toISOString()
    ).toBe(response.body.timestamp);
  });

  it("returns HTTP 404 for unknown endpoints", async () => {
    const response = await request(app).get("/api/unknown");

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
  });

  it("includes security headers", async () => {
    const response = await request(app).get("/api/health");

    expect(response.headers["x-content-type-options"])
      .toBe("nosniff");

    expect(response.headers["x-powered-by"])
      .toBeUndefined();
  });
});
