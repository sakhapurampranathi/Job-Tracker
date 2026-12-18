// Jest + Supertest tests for the Express API exported from server/app.js
// Uses MONGO_URI_TEST (never the main DB). DB lifecycle:
// beforeAll connects, afterEach clears Users and Applications, afterAll closes.

const request = require("supertest");
const mongoose = require("mongoose");
const User = require("../models/User");
const Application = require("../models/Application");

// Load env vars from .env (default scan finds server/.env and server/.env.test)
require("dotenv").config();

const app = require("../app");

// Test constants
const RUN_ID = Date.now();

let TEST_USER_A;
let TEST_USER_B;

beforeEach(() => {
  const id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  TEST_USER_A = { name: "User A", email: `usera_${id}@example.com`, password: "password123" };
  TEST_USER_B = { name: "User B", email: `userb_${id}@example.com`, password: "password456" };
});

// ---------------------------------------------------------------------------
// Helper: register a user via the API and return its token
// ---------------------------------------------------------------------------
async function registerAndGetToken(user) {
  const res = await request(app).post("/api/auth/register").send(user);
  if (!res.body.token) {
    throw new Error(`Registration failed: ${JSON.stringify(res.body)}`);
  }
  return res.body.token;
}

// ---------------------------------------------------------------------------
// DB lifecycle: connect to the TEST database, clean after each test, close at end
// ---------------------------------------------------------------------------
beforeAll(async () => {
  if (!process.env.MONGO_URI_TEST || process.env.MONGO_URI_TEST === process.env.MONGO_URI) {
    throw new Error("MONGO_URI_TEST must be a separate database from MONGO_URI");
  }
  await mongoose.connect(process.env.MONGO_URI_TEST);
}, 30000);

afterAll(async () => {
  await mongoose.connection.close();
});

describe("GET /api/health", () => {
  it("returns ok", async () => {
    const res = await request(app).get("/api/health");
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });
});

describe("Auth: POST /api/auth/register", () => {
  it("registers a new user with 201 and returns a token", async () => {
    const res = await request(app).post("/api/auth/register").send(TEST_USER_A);

    expect(res.statusCode).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(typeof res.body.token).toBe("string");
    expect(res.body.user).toEqual({
      id: expect.any(String),
      name: TEST_USER_A.name,
      email: TEST_USER_A.email,
    });
  });

  it("returns 400 for a duplicate email", async () => {
    await request(app).post("/api/auth/register").send(TEST_USER_A);

    const res = await request(app).post("/api/auth/register").send({
      name: "Another User",
      email: TEST_USER_A.email,
      password: "password789",
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("Email already exists");
  });

  it("returns 400 for a short password (below 6 characters)", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Short Password User",
      email: "shortpw@example.com",
      password: "123",
    });

    expect(res.statusCode).toBe(400);
  });

  it("returns 400 when fields are missing", async () => {
    const res = await request(app).post("/api/auth/register").send({
      email: "missingfields@example.com",
    });

    expect(res.statusCode).toBe(400);
  });
});

describe("Auth: POST /api/auth/login", () => {
  it("logs in an existing user with 200 and returns a token", async () => {
    await request(app).post("/api/auth/register").send(TEST_USER_A);

    const res = await request(app).post("/api/auth/login").send({
      email: TEST_USER_A.email,
      password: TEST_USER_A.password,
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(typeof res.body.token).toBe("string");
    expect(res.body.user.email).toBe(TEST_USER_A.email);
  });

  it("returns 401 for a wrong password", async () => {
    await request(app).post("/api/auth/register").send(TEST_USER_A);

    const res = await request(app).post("/api/auth/login").send({
      email: TEST_USER_A.email,
      password: "wrongpassword",
    });

    expect(res.statusCode).toBe(401);
    expect(res.body.message).toBe("Invalid credentials");
  });
});

describe("Applications: /api/applications", () => {
  it("returns 401 when no Authorization header is provided", async () => {
    const res = await request(app).get("/api/applications");
    expect(res.statusCode).toBe(401);
    expect(res.body.message).toBe("Authorization token is missing");
  });

  it("creates an application (201) and lists it for its owner", async () => {
    const token = await registerAndGetToken(TEST_USER_A);

    // Create
    const createRes = await request(app)
      .post("/api/applications")
      .set("Authorization", `Bearer ${token}`)
      .send({
        company: "Acme Corp",
        role: "Frontend Developer",
        status: "Applied",
        notes: "Applied via company site",
      });

    expect(createRes.statusCode).toBe(201);
    expect(createRes.body.company).toBe("Acme Corp");
    expect(createRes.body.role).toBe("Frontend Developer");
    expect(createRes.body.status).toBe("Applied");
    expect(createRes.body._id).toBeDefined();

    // List — the created application belongs to the owner
    const listRes = await request(app)
      .get("/api/applications")
      .set("Authorization", `Bearer ${token}`);

    expect(listRes.statusCode).toBe(200);
    expect(Array.isArray(listRes.body)).toBe(true);
    expect(listRes.body.length).toBe(1);
    expect(listRes.body[0]._id).toBe(createRes.body._id);
    expect(listRes.body[0].company).toBe("Acme Corp");
  });

  it("returns 400 when role is missing on create", async () => {
    const token = await registerAndGetToken(TEST_USER_A);

    const res = await request(app)
      .post("/api/applications")
      .set("Authorization", `Bearer ${token}`)
      .send({
        company: "Acme Corp",
        // role deliberately omitted
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("Company and role are required");
  });

  it("returns 400 when deleting with an invalid application id", async () => {
    const token = await registerAndGetToken(TEST_USER_A);

    const res = await request(app)
      .delete("/api/applications/not-a-valid-id")
      .set("Authorization", `Bearer ${token}`);

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("Invalid application id");
  });

  it("user B cannot delete user A's application (404)", async () => {
    // User A registers and creates an application
    const tokenA = await registerAndGetToken(TEST_USER_A);
    const createRes = await request(app)
      .post("/api/applications")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({
        company: "Acme Corp",
        role: "Frontend Developer",
      });
    expect(createRes.statusCode).toBe(201);

    // User B registers (different account)
    const tokenB = await registerAndGetToken(TEST_USER_B);

    // User B tries to delete user A's application
    const deleteRes = await request(app)
      .delete(`/api/applications/${createRes.body._id}`)
      .set("Authorization", `Bearer ${tokenB}`);

    expect(deleteRes.statusCode).toBe(404);
    expect(deleteRes.body.message).toBe("Application not found");
  });
});