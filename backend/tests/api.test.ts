import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";

const app = createApp();

describe("API smoke & validation checks", () => {
  it("returns 200 ok from GET /api/health", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.headers["x-request-id"]).toBeTruthy();
  });

  it("returns 404 for unknown /api routes", async () => {
    const res = await request(app).get("/api/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("ENDPOINT_NOT_FOUND");
  });

  it("rejects unauthenticated access to GET /api/urls", async () => {
    const res = await request(app).get("/api/urls");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("MISSING_TOKEN");
  });

  it("rejects dangerous URLs on POST /api/urls", async () => {
    const res = await request(app)
      .post("/api/urls")
      .send({ originalUrl: "javascript:alert(1)" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects reserved custom aliases on POST /api/urls", async () => {
    const res = await request(app)
      .post("/api/urls")
      .send({ originalUrl: "https://example.com", customAlias: "dashboard" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects weak passwords on POST /api/auth/register", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "Alex", email: "alex@example.com", password: "123" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("denies disallowed CORS origins with 403", async () => {
    const res = await request(app)
      .get("/api/health")
      .set("Origin", "https://evil.example.com");
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("CORS_ORIGIN_DENIED");
  });
});
