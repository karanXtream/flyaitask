const assert = require('node:assert/strict');
const { afterEach, beforeEach, test } = require('node:test');
const { createApp } = require('../index');

let server;
let baseUrl;

beforeEach(async () => {
  server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

afterEach(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

async function request(path, options) {
  return fetch(`${baseUrl}${path}`, options);
}

async function jsonRequest(path, method, body) {
  return request(path, {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

test('root and health endpoints return their documented JSON', async () => {
  const root = await request('/');
  assert.equal(root.status, 200);
  assert.deepEqual(await root.json(), {
    name: 'Task API',
    version: '1.0',
    endpoints: ['/tasks'],
  });

  const health = await request('/health');
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: 'ok' });
});

test('list and get endpoints expose the seed tasks and return 404 for an unknown ID', async () => {
  const list = await request('/tasks');
  assert.equal(list.status, 200);
  assert.deepEqual(await list.json(), [
    { id: 1, title: 'Buy groceries', done: false },
    { id: 2, title: 'Walk the dog', done: true },
    { id: 3, title: 'Read a book', done: false },
  ]);

  const found = await request('/tasks/2');
  assert.equal(found.status, 200);
  assert.deepEqual(await found.json(), { id: 2, title: 'Walk the dog', done: true });

  const missing = await request('/tasks/99');
  assert.equal(missing.status, 404);
  assert.deepEqual(await missing.json(), { error: 'Task 99 not found' });
});

test('create requires a non-empty string title and returns the created task', async () => {
  const invalid = await jsonRequest('/tasks', 'POST', { title: '  ' });
  assert.equal(invalid.status, 400);
  assert.deepEqual(await invalid.json(), { error: 'title is required and cannot be empty' });

  const malformed = await request('/tasks', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{"title":',
  });
  assert.equal(malformed.status, 400);
  assert.deepEqual(await malformed.json(), { error: 'invalid JSON body' });

  const created = await jsonRequest('/tasks', 'POST', { title: '  Buy milk  ' });
  assert.equal(created.status, 201);
  assert.deepEqual(await created.json(), { id: 4, title: 'Buy milk', done: false });
});

test('update validates the body and changes only supplied fields', async () => {
  const empty = await jsonRequest('/tasks/1', 'PUT', {});
  assert.equal(empty.status, 400);

  const invalidTitle = await jsonRequest('/tasks/1', 'PUT', { title: '' });
  assert.equal(invalidTitle.status, 400);

  const invalidDone = await jsonRequest('/tasks/1', 'PUT', { done: 'true' });
  assert.equal(invalidDone.status, 400);

  const updated = await jsonRequest('/tasks/1', 'PUT', { title: '  Shop  ', done: true });
  assert.equal(updated.status, 200);
  assert.deepEqual(await updated.json(), { id: 1, title: 'Shop', done: true });

  const missing = await jsonRequest('/tasks/99', 'PUT', { done: true });
  assert.equal(missing.status, 404);
  assert.deepEqual(await missing.json(), { error: 'Task 99 not found' });
});

test('delete returns an empty 204 response and reports missing tasks', async () => {
  const deleted = await request('/tasks/1', { method: 'DELETE' });
  assert.equal(deleted.status, 204);
  assert.equal(await deleted.text(), '');

  const missing = await request('/tasks/1', { method: 'DELETE' });
  assert.equal(missing.status, 404);
  assert.deepEqual(await missing.json(), { error: 'Task 1 not found' });
});

test('Swagger UI is available at /docs', async () => {
  const response = await request('/docs/');
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /text\/html/);
});
