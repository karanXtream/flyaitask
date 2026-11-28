const express = require('express');
const swaggerUi = require('swagger-ui-express');
const openapi = require('./openapi.json');

const PORT = 3000;
const SEED_TASKS = [
  { id: 1, title: 'Buy groceries', done: false },
  { id: 2, title: 'Walk the dog', done: true },
  { id: 3, title: 'Read a book', done: false },
];

function createApp() {
  const app = express();
  const tasks = SEED_TASKS.map((task) => ({ ...task }));
  let nextTaskId = 4;

  app.use(express.json());

  app.get('/', (req, res) => {
    res.json({
      name: 'Task API',
      version: '1.0',
      endpoints: ['/tasks'],
    });
  });

  app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/tasks', (req, res) => {
    res.json(tasks);
  });

  app.get('/tasks/:id', (req, res) => {
    const id = Number(req.params.id);
    const task = tasks.find((item) => item.id === id);

    if (!task) {
      return res.status(404).json({ error: `Task ${req.params.id} not found` });
    }

    res.json(task);
  });

  app.post('/tasks', (req, res) => {
    const body = req.body;
    const title = body && !Array.isArray(body) ? body.title : undefined;

    if (typeof title !== 'string' || title.trim() === '') {
      return res.status(400).json({ error: 'title is required and cannot be empty' });
    }

    const task = { id: nextTaskId, title: title.trim(), done: false };
    nextTaskId += 1;
    tasks.push(task);

    res.status(201).json(task);
  });

  app.put('/tasks/:id', (req, res) => {
    const id = Number(req.params.id);
    const task = tasks.find((item) => item.id === id);

    if (!task) {
      return res.status(404).json({ error: `Task ${req.params.id} not found` });
    }

    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({ error: 'request body must include title and/or done' });
    }

    const fields = Object.keys(body);
    const hasTitle = Object.prototype.hasOwnProperty.call(body, 'title');
    const hasDone = Object.prototype.hasOwnProperty.call(body, 'done');

    if (fields.length === 0 || fields.some((field) => field !== 'title' && field !== 'done')) {
      return res.status(400).json({ error: 'request body must include title and/or done' });
    }

    if (hasTitle && (typeof body.title !== 'string' || body.title.trim() === '')) {
      return res.status(400).json({ error: 'title cannot be empty' });
    }

    if (hasDone && typeof body.done !== 'boolean') {
      return res.status(400).json({ error: 'done must be a boolean' });
    }

    if (hasTitle) {
      task.title = body.title.trim();
    }
    if (hasDone) {
      task.done = body.done;
    }

    res.json(task);
  });

  app.delete('/tasks/:id', (req, res) => {
    const id = Number(req.params.id);
    const index = tasks.findIndex((item) => item.id === id);

    if (index === -1) {
      return res.status(404).json({ error: `Task ${req.params.id} not found` });
    }

    tasks.splice(index, 1);
    res.status(204).send();
  });

  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapi));

  app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return res.status(400).json({ error: 'invalid JSON body' });
    }
    next(err);
  });

  return app;
}

if (require.main === module) {
  createApp().listen(PORT, () => {
    console.log(`Task API listening at http://localhost:${PORT}`);
  });
}

module.exports = { createApp };
