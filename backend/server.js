const config = require('./config');
const express = require('express');
const cors = require('cors');
const db = require('./db');
const { v4: uuidv4 } = require('uuid');

const ALLOWED_STATUSES = ['TODO', 'IN_PROGRESS', 'DONE'];
const MAX_TITLE_LENGTH = 200;
const MAX_DESCRIPTION_LENGTH = 2000;
const MAX_ASSIGNEE_LENGTH = 100;
const MAX_TASKS_LIMIT = 500;

const app = express();
app.disable('x-powered-by');

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
});

app.use(cors({
  origin: config.corsOrigins,
}));
app.use(express.json({ limit: '64kb' }));

/**
 * Send consistent 500 error responses without leaking internal details in production.
 */
function handleServerError(res, error) {
  console.error(error);
  const message = config.isProduction ? 'Internal server error' : error.message;
  return res.status(500).json({ error: message });
}

/**
 * Validate and normalize task payload for POST and PUT endpoints.
 */
function validateTaskPayload(body, { requireTitle }) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be a JSON object' };
  }

  const { title, description, assignee, status } = body;

  if (requireTitle) {
    if (typeof title !== 'string' || !title.trim()) {
      return { error: 'Title is required' };
    }
  } else if (title !== undefined) {
    if (typeof title !== 'string' || !title.trim()) {
      return { error: 'Title cannot be empty' };
    }
  }

  if (typeof title === 'string' && title.trim().length > MAX_TITLE_LENGTH) {
    return { error: `Title must be at most ${MAX_TITLE_LENGTH} characters` };
  }

  if (description !== undefined && description !== null && typeof description !== 'string') {
    return { error: 'Description must be a string' };
  }
  if (typeof description === 'string' && description.length > MAX_DESCRIPTION_LENGTH) {
    return { error: `Description must be at most ${MAX_DESCRIPTION_LENGTH} characters` };
  }

  if (assignee !== undefined && assignee !== null && typeof assignee !== 'string') {
    return { error: 'Assignee must be a string' };
  }
  if (typeof assignee === 'string' && assignee.length > MAX_ASSIGNEE_LENGTH) {
    return { error: `Assignee must be at most ${MAX_ASSIGNEE_LENGTH} characters` };
  }

  const resolvedStatus = requireTitle && status === undefined ? 'TODO' : status;
  if (resolvedStatus !== undefined && !ALLOWED_STATUSES.includes(resolvedStatus)) {
    return { error: 'Invalid status' };
  }

  return {
    data: {
      title: typeof title === 'string' ? title.trim() : undefined,
      description: description === undefined ? (requireTitle ? '' : undefined) : (description ?? ''),
      assignee: assignee === undefined ? (requireTitle ? '' : undefined) : (assignee ?? ''),
      status: resolvedStatus,
    },
  };
}

// Health check endpoint for verifying service status
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    ...(config.isProduction ? {} : { environment: config.nodeEnv }),
  });
});

// GET /api/tasks
app.get('/api/tasks', (_req, res) => {
  try {
    const stmt = db.prepare('SELECT * FROM tasks ORDER BY created_at DESC LIMIT ?');
    const tasks = stmt.all(MAX_TASKS_LIMIT);
    res.json(tasks);
  } catch (error) {
    handleServerError(res, error);
  }
});

// POST /api/tasks
app.post('/api/tasks', (req, res) => {
  const { error: validationError, data } = validateTaskPayload(req.body, { requireTitle: true });
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const id = uuidv4();

  try {
    const stmt = db.prepare(`
      INSERT INTO tasks (id, title, description, assignee, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `);
    stmt.run(id, data.title, data.description, data.assignee, data.status);

    const newTask = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
    res.status(201).json(newTask);
  } catch (error) {
    handleServerError(res, error);
  }
});

// PUT /api/tasks/:id
app.put('/api/tasks/:id', (req, res) => {
  const { id } = req.params;
  const { error: validationError, data } = validateTaskPayload(req.body, { requireTitle: false });
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  try {
    const stmt = db.prepare(`
      UPDATE tasks
      SET title = COALESCE(?, title),
          description = COALESCE(?, description),
          assignee = COALESCE(?, assignee),
          status = COALESCE(?, status),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);

    const info = stmt.run(
      data.title ?? null,
      data.description ?? null,
      data.assignee ?? null,
      data.status ?? null,
      id
    );
    if (info.changes === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const updatedTask = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
    res.json(updatedTask);
  } catch (error) {
    handleServerError(res, error);
  }
});

// PATCH /api/tasks/:id/status
app.patch('/api/tasks/:id/status', (req, res) => {
  const { id } = req.params;
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({ error: 'Request body must be a JSON object' });
  }

  const { status } = body;
  if (!ALLOWED_STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  try {
    const stmt = db.prepare(`
      UPDATE tasks
      SET status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);

    const info = stmt.run(status, id);
    if (info.changes === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const updatedTask = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
    res.json(updatedTask);
  } catch (error) {
    handleServerError(res, error);
  }
});

// DELETE /api/tasks/:id
app.delete('/api/tasks/:id', (req, res) => {
  const { id } = req.params;

  try {
    const stmt = db.prepare('DELETE FROM tasks WHERE id = ?');
    const info = stmt.run(id);

    if (info.changes === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    res.status(204).send();
  } catch (error) {
    handleServerError(res, error);
  }
});

// Centralized JSON error handler (catches malformed JSON body syntax errors, etc.)
app.use((err, _req, res, _next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Invalid JSON payload' });
  }
  return handleServerError(res, err);
});

if (require.main === module) {
  app.listen(config.port, config.host, () => {
    console.log(`Server running on http://${config.host}:${config.port} (${config.nodeEnv})`);
  });
}

module.exports = app;
