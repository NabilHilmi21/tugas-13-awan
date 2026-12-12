const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// Configure isolated test environment before loading app modules (Twelve-Factor III)
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'divtask-test-'));
process.env.NODE_ENV = 'test';
process.env.DB_PATH = path.join(tmpDir, 'test.sqlite');
process.env.DB_VERBOSE = 'false';

const config = require('./config');
const app = require('./server');

let server;
let baseUrl;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  const db = require('./db');
  db.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('loadConfig validates PORT and enforces production CORS rules', () => {
  assert.throws(() => config.loadConfig({ PORT: '70000' }), /Invalid environment variable PORT/);
  assert.throws(() => config.loadConfig({ PORT: 'abc' }), /Invalid environment variable PORT/);
  assert.throws(
    () => config.loadConfig({ NODE_ENV: 'production' }),
    /CORS_ORIGIN must be explicitly configured/
  );
  assert.throws(
    () => config.loadConfig({ NODE_ENV: 'production', CORS_ORIGIN: '*' }),
    /Wildcard CORS_ORIGIN/
  );

  const prodCfg = config.loadConfig({
    NODE_ENV: 'production',
    PORT: '8080',
    CORS_ORIGIN: 'https://app.example.com, https://admin.example.com',
  });
  assert.equal(prodCfg.port, 8080);
  assert.deepEqual(prodCfg.corsOrigins, ['https://app.example.com', 'https://admin.example.com']);
});

test('GET /api/health returns active environment from config', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, 'ok');
  assert.equal(body.environment, 'test');
});

test('CRUD /api/tasks (POST, GET, PUT, PATCH, DELETE) works end-to-end', async () => {
  const createRes = await fetch(`${baseUrl}/api/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: '  Implement 12-Factor  ',
      description: 'Codebase, Dependencies, Config',
      assignee: 'Nabil',
      status: 'TODO',
    }),
  });
  assert.equal(createRes.status, 201);
  const created = await createRes.json();
  assert.equal(created.title, 'Implement 12-Factor');
  assert.equal(created.status, 'TODO');

  const listRes = await fetch(`${baseUrl}/api/tasks`);
  assert.equal(listRes.status, 200);
  const tasks = await listRes.json();
  assert.equal(tasks.length, 1);

  const putRes = await fetch(`${baseUrl}/api/tasks/${created.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Implement 12-Factor Updated',
      status: 'IN_PROGRESS',
    }),
  });
  assert.equal(putRes.status, 200);
  const updated = await putRes.json();
  assert.equal(updated.title, 'Implement 12-Factor Updated');
  assert.equal(updated.status, 'IN_PROGRESS');
  assert.equal(updated.assignee, 'Nabil');

  const patchRes = await fetch(`${baseUrl}/api/tasks/${created.id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'DONE' }),
  });
  assert.equal(patchRes.status, 200);
  const patched = await patchRes.json();
  assert.equal(patched.status, 'DONE');

  const delRes = await fetch(`${baseUrl}/api/tasks/${created.id}`, {
    method: 'DELETE',
  });
  assert.equal(delRes.status, 204);
});

test('API returns 400 for invalid payloads and 404 for unknown task IDs', async () => {
  // Missing Content-Type / empty body
  const noBodyRes = await fetch(`${baseUrl}/api/tasks`, { method: 'POST' });
  assert.equal(noBodyRes.status, 400);

  // Malformed JSON
  const badJsonRes = await fetch(`${baseUrl}/api/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{bad json',
  });
  assert.equal(badJsonRes.status, 400);

  // Non-string title / blank title
  const badTypeRes = await fetch(`${baseUrl}/api/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 123 }),
  });
  assert.equal(badTypeRes.status, 400);

  // 404 on non-existent task
  const notFoundRes = await fetch(`${baseUrl}/api/tasks/non-existent-id`, {
    method: 'DELETE',
  });
  assert.equal(notFoundRes.status, 404);
});
