/**
 * Integration tests for TTCU Member API.
 * Uses a real in-memory SQLite instance via the app.
 * Run: npm test
 */
const http   = require("http");
const assert = require("assert");

// Override DB path to use in-memory database for tests
process.env.NODE_ENV = "test";

// Patch db to use in-memory before requiring app
const Database = require("better-sqlite3");
const path     = require("path");

// Monkey-patch the db module to use :memory:
const Module = require("module");
const _resolveFilename = Module._resolveFilename.bind(Module);
Module._resolveFilename = function (request, parent, isMain, options) {
  return _resolveFilename(request, parent, isMain, options);
};

// Use a fresh in-memory DB for tests
const testDb = new Database(":memory:");
testDb.exec(`
  CREATE TABLE IF NOT EXISTS members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    first_name TEXT NOT NULL, last_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE, phone TEXT,
    member_type TEXT NOT NULL DEFAULT 'checking',
    status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

// Replace the db module cache with our test db
const dbPath = require.resolve("./db");
require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: testDb };

const app    = require("./server");
const server = http.createServer(app);

function request(method, path, body) {
  return new Promise((resolve, reject) => {
    server.listen(0, () => {
      const port    = server.address().port;
      const options = {
        hostname: "127.0.0.1", port, path,
        method, headers: { "Content-Type": "application/json" },
      };
      const req = http.request(options, (res) => {
        let data = "";
        res.on("data", chunk => data += chunk);
        res.on("end", () => {
          server.close();
          try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
          catch { resolve({ status: res.statusCode, body: data }); }
        });
      });
      req.on("error", reject);
      if (body) req.write(JSON.stringify(body));
      req.end();
    });
  });
}

async function run() {
  let passed = 0; let failed = 0;

  async function test(name, fn) {
    try { await fn(); console.log(`  ✅ ${name}`); passed++; }
    catch (e) { console.log(`  ❌ ${name}: ${e.message}`); failed++; }
  }

  console.log("\nTTCU Member API — Integration Tests\n");

  await test("GET / returns service info", async () => {
    const r = await request("GET", "/");
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.body.service, "TTCU Member API");
  });

  await test("GET /members returns empty list initially", async () => {
    const r = await request("GET", "/members");
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.body.count, 0);
  });

  await test("POST /members creates a member", async () => {
    const r = await request("POST", "/members", {
      first_name: "Jane", last_name: "Smith",
      email: "jane@ttcu.test", phone: "9185550100",
      member_type: "checking",
    });
    assert.strictEqual(r.status, 201);
    assert.strictEqual(r.body.email, "jane@ttcu.test");
    assert.ok(r.body.id);
  });

  await test("POST /members rejects duplicate email (409)", async () => {
    const r = await request("POST", "/members", {
      first_name: "Jane2", last_name: "Smith2", email: "jane@ttcu.test",
    });
    assert.strictEqual(r.status, 409);
  });

  await test("POST /members rejects missing required fields (422)", async () => {
    const r = await request("POST", "/members", { first_name: "No Email" });
    assert.strictEqual(r.status, 422);
    assert.ok(r.body.errors);
  });

  await test("POST /members rejects invalid member_type (422)", async () => {
    const r = await request("POST", "/members", {
      first_name: "Test", last_name: "User",
      email: "test2@ttcu.test", member_type: "premium",
    });
    assert.strictEqual(r.status, 422);
  });

  await test("GET /members/:id returns member", async () => {
    const r = await request("GET", "/members/1");
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.body.first_name, "Jane");
  });

  await test("GET /members/:id returns 404 for unknown id", async () => {
    const r = await request("GET", "/members/9999");
    assert.strictEqual(r.status, 404);
  });

  await test("PATCH /members/:id updates a field", async () => {
    const r = await request("PATCH", "/members/1", { status: "inactive" });
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.body.status, "inactive");
  });

  await test("PATCH /members/:id returns 404 for unknown id", async () => {
    const r = await request("PATCH", "/members/9999", { status: "active" });
    assert.strictEqual(r.status, 404);
  });

  await test("GET /members filters by status", async () => {
    // Add an active member first
    await request("POST", "/members", {
      first_name: "Bob", last_name: "Active",
      email: "bob@ttcu.test", status: "active",
    });
    const r = await request("GET", "/members?status=inactive");
    assert.strictEqual(r.status, 200);
    assert.ok(r.body.members.every(m => m.status === "inactive"));
  });

  await test("DELETE /members/:id removes member", async () => {
    const r = await request("DELETE", "/members/1");
    assert.strictEqual(r.status, 204);
  });

  await test("GET /members/:id returns 404 after delete", async () => {
    const r = await request("GET", "/members/1");
    assert.strictEqual(r.status, 404);
  });

  console.log(`\n${passed + failed} tests — ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

run();
