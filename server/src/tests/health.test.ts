import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "../app.js";

describe("ActionFlow AI Health API", () => {
  it("returns HTTP 200 for the health endpoint", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("ok");
    expect(response.body.application).toBe("ActionFlow AI");
  });

  it("returns a valid ISO timestamp", async () => {
    const response = await request(app).get("/api/health");

    const timestamp = response.body.timestamp;

    expect(typeof timestamp).toBe("string");
    expect(new Date(timestamp).toISOString()).toBe(timestamp);
  });

  it("returns HTTP 404 for unknown endpoints", async () => {
    const response = await request(app).get("/api/unknown");

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Endpoint not found");
  });

  it("includes security headers", async () => {
    const response = await request(app).get("/api/health");

    expect(response.headers["x-content-type-options"]).toBe(
      "nosniff"
    );

    expect(response.headers["x-powered-by"]).toBeUndefined();
  });
});
