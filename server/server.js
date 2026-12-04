const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 3001;
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'errors.json');
const DIST_DIR = path.join(__dirname, '..', 'dist');
const MAX_ERRORS = 10000;

const DEMO_ADMIN = {
  username: process.env.ADMIN_USER || 'admin@explorer.dev',
  password: process.env.ADMIN_PASSWORD || 'AdminMonitor2026!'
};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.svg': 'image/svg+xml'
};

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, '[]', 'utf8');
  }
}

function readErrors() {
  ensureDataFile();
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeErrors(errors) {
  ensureDataFile();
  const sorted = [...errors]
    .sort((a, b) => String(b.timestamp || '').localeCompare(String(a.timestamp || '')))
    .slice(0, MAX_ERRORS);
  fs.writeFileSync(DATA_FILE, JSON.stringify(sorted, null, 2), 'utf8');
  return sorted;
}

function sendJson(res, statusCode, payload) {
  const body = payload === undefined ? '' : JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 1024 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!data) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(data));
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(reqPath, res) {
  if (!fs.existsSync(DIST_DIR)) {
    sendJson(res, 404, { error: 'Frontend build not found. Run npm run build first.' });
    return;
  }

  const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(DIST_DIR, safePath === '/' ? 'index.html' : safePath);

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  fs.readFile(filePath, (err, content) => {
    if (err) {
      sendJson(res, 500, { error: 'Failed to read static asset' });
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    sendJson(res, 204);
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  try {
    if (pathname === '/api/health' && req.method === 'GET') {
      sendJson(res, 200, { status: 'ok', timestamp: new Date().toISOString() });
      return;
    }

    if (pathname === '/api/auth/login' && req.method === 'POST') {
      const body = await readBody(req);
      if (body.username === DEMO_ADMIN.username && body.password === DEMO_ADMIN.password) {
        sendJson(res, 200, {
          token: Buffer.from(`${body.username}:${Date.now()}`).toString('base64'),
          user: { username: body.username, role: 'ADMIN' }
        });
      } else {
        sendJson(res, 401, { error: 'Identifiants invalides' });
      }
      return;
    }

    if (pathname === '/api/test/server-error') {
      sendJson(res, 500, {
        error: 'Internal Server Error',
        message: 'Simulated backend worker crash in mission-orchestrator'
      });
      return;
    }

    if (pathname === '/api/test/sql-error') {
      sendJson(res, 500, {
        type: 'SQL_ERROR',
        code: '42P01',
        component: 'PostgreSQL',
        query: 'SELECT id, robot_id, telemetry FROM robot_missions WHERE active = true;',
        message: 'relation "robot_missions" does not exist'
      });
      return;
    }

    if (pathname === '/api/test/not-found') {
      sendJson(res, 404, { error: 'Resource not found', path: pathname });
      return;
    }

    if (pathname === '/api/errors' && req.method === 'GET') {
      sendJson(res, 200, readErrors());
      return;
    }

    if (pathname === '/api/errors' && req.method === 'POST') {
      const payload = await readBody(req);
      if (!payload || typeof payload.message !== 'string' || typeof payload.component !== 'string') {
        sendJson(res, 400, { error: 'Invalid error log payload' });
        return;
      }
      const entry = {
        id: payload.id || `err_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
        timestamp: payload.timestamp || new Date().toISOString(),
        status: payload.status || 'NEW',
        ...payload
      };
      const errors = readErrors().filter((item) => item.id !== entry.id);
      errors.unshift(entry);
      writeErrors(errors);
      sendJson(res, 201, entry);
      return;
    }

    if (pathname === '/api/errors' && req.method === 'DELETE') {
      writeErrors([]);
      sendJson(res, 204);
      return;
    }

    if (pathname.startsWith('/api/errors/')) {
      const id = decodeURIComponent(pathname.slice('/api/errors/'.length));
      const errors = readErrors();
      const index = errors.findIndex((e) => e.id === id);

      if (req.method === 'GET') {
        if (index === -1) {
          sendJson(res, 404, { error: 'Error log not found' });
        } else {
          sendJson(res, 200, errors[index]);
        }
        return;
      }

      if (req.method === 'PATCH') {
        if (index === -1) {
          sendJson(res, 404, { error: 'Error log not found' });
          return;
        }
        const updates = await readBody(req);
        const updated = { ...errors[index], ...updates, id };
        errors[index] = updated;
        writeErrors(errors);
        sendJson(res, 200, updated);
        return;
      }

      if (req.method === 'DELETE') {
        writeErrors(errors.filter((e) => e.id !== id));
        sendJson(res, 204);
        return;
      }
    }

    if (pathname.startsWith('/api/')) {
      sendJson(res, 404, { error: 'API endpoint not found' });
      return;
    }

    serveStatic(pathname, res);
  } catch (err) {
    sendJson(res, 500, { error: err.message || 'Unexpected server error' });
  }
});

ensureDataFile();
server.listen(PORT, () => {
  console.log(`Explorer Error Monitor API listening on http://localhost:${PORT}`);
});
