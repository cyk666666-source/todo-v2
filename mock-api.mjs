/**
 * mock-api.mjs —— V5.0 课程 Mock API（/api/todos、/api/stats）
 *
 * 纯 Node 内置模块实现，零依赖，开发服务器（dev-api.mjs）与生产服务器（server.mjs）共用。
 * 数据保存在进程内存中，重启后回到 3 条种子数据。
 *
 * 接口契约：
 *   GET    /api/todos        → 200 Todo[]
 *   POST   /api/todos        → 201 Todo；重复文本 → 200 { ok:false, message }（业务失败）
 *   PUT    /api/todos/:id    → 200 Todo；重复文本 → 200 { ok:false, message }（业务失败）
 *   DELETE /api/todos/:id    → 204 无响应体
 *   GET    /api/stats        → 200 { total, active, completed }
 *
 * 调试接口（仅用于本地验证错误态）：
 *   POST /api/mock/fault  { target: 'todos'|'stats', mode: '500'|'404'|'network'|'delay'|'none', delayMs? }
 *   POST /api/mock/reset  重置种子数据与故障开关
 */

const MAX_TEXT_LEN = 200;
const SEED_TODOS = [
  { id: 1, text: '学习 Fetch 与错误处理', completed: true },
  { id: 2, text: '封装 useTodos 请求生命周期', completed: false },
  { id: 3, text: '部署 V5.0 并实测 Lighthouse', completed: false },
];

let nextId = SEED_TODOS.length + 1;
let todos = SEED_TODOS.map((todo) => ({ ...todo }));
const faults = { todos: null, stats: null };

class BadRequestError extends Error {}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    ...corsHeaders(),
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function sendNoContent(res) {
  res.writeHead(204, corsHeaders());
  res.end();
}

function normalizeText(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed.length > MAX_TEXT_LEN) return null;
  if (/<\s*script/i.test(trimmed)) return null;
  return trimmed;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 1_000_000) {
        reject(new BadRequestError('请求体过大'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (raw === '') {
        resolve({});
        return;
      }
      try {
        const data = JSON.parse(raw);
        if (typeof data !== 'object' || data === null || Array.isArray(data)) {
          reject(new BadRequestError('请求体必须是 JSON 对象'));
          return;
        }
        resolve(data);
      } catch {
        reject(new BadRequestError('请求体不是合法 JSON'));
      }
    });
    req.on('error', () => reject(new BadRequestError('读取请求体失败')));
  });
}

function parseTodoId(raw) {
  if (!/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function hasDuplicateText(text, excludeId = null) {
  return todos.some((todo) => todo.text === text && todo.id !== excludeId);
}

function buildStats() {
  const total = todos.length;
  const completed = todos.filter((todo) => todo.completed).length;
  return { total, active: total - completed, completed };
}

function targetOf(pathname) {
  if (pathname === '/api/todos' || pathname.startsWith('/api/todos/')) return 'todos';
  if (pathname === '/api/stats') return 'stats';
  return null;
}

/** 故障注入：返回 true 表示已经响应/断开，不再走正常路由 */
async function applyFault(target, req, res) {
  const fault = faults[target];
  if (fault === null) return false;
  if (fault.mode === 'network') {
    req.socket.destroy();
    return true;
  }
  if (fault.mode === 'delay') {
    await wait(Number(fault.delayMs) > 0 ? Number(fault.delayMs) : 1500);
    return false;
  }
  if (fault.mode === '500') {
    sendJson(res, 500, { error: 'Mock API 模拟 500 错误' });
    return true;
  }
  if (fault.mode === '404') {
    sendJson(res, 404, { error: 'Mock API 模拟 404 错误' });
    return true;
  }
  return false;
}

async function handleControl(req, res, pathname) {
  if (pathname === '/api/mock/reset') {
    nextId = SEED_TODOS.length + 1;
    todos = SEED_TODOS.map((todo) => ({ ...todo }));
    faults.todos = null;
    faults.stats = null;
    sendJson(res, 200, { ok: true });
    return true;
  }
  if (pathname === '/api/mock/fault') {
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: '仅支持 POST' });
      return true;
    }
    const body = await readJsonBody(req);
    const target = body.target === 'stats' ? 'stats' : 'todos';
    const modes = ['500', '404', 'network', 'delay', 'none'];
    const mode = modes.includes(body.mode) ? body.mode : 'none';
    faults[target] = mode === 'none' ? null : { mode, delayMs: Number(body.delayMs) || 0 };
    sendJson(res, 200, { ok: true, target, mode });
    return true;
  }
  return false;
}

async function handleTodos(req, res, pathname) {
  if (pathname === '/api/todos') {
    if (req.method === 'GET') {
      sendJson(res, 200, todos);
      return;
    }
    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      const text = normalizeText(body.text);
      if (text === null) {
        sendJson(res, 400, { error: '任务内容需为 1~200 字且不能包含脚本标签' });
        return;
      }
      if (hasDuplicateText(text)) {
        // 业务失败：HTTP 200，但响应体 ok:false，由前端归类为 business 错误
        sendJson(res, 200, { ok: false, message: '已存在相同内容的任务，未重复创建' });
        return;
      }
      const created = { id: nextId, text, completed: false };
      nextId += 1;
      todos.push(created);
      sendJson(res, 201, created);
      return;
    }
    sendJson(res, 405, { error: '不支持的请求方法' });
    return;
  }

  const id = parseTodoId(pathname.slice('/api/todos/'.length));
  if (id === null) {
    sendJson(res, 404, { error: '任务不存在' });
    return;
  }
  const index = todos.findIndex((todo) => todo.id === id);
  if (index === -1) {
    sendJson(res, 404, { error: '任务不存在' });
    return;
  }

  if (req.method === 'PUT') {
    const body = await readJsonBody(req);
    const current = todos[index];
    let nextText = current.text;
    if (body.text !== undefined) {
      const text = normalizeText(body.text);
      if (text === null) {
        sendJson(res, 400, { error: '任务内容需为 1~200 字且不能包含脚本标签' });
        return;
      }
      nextText = text;
    }
    if (nextText !== current.text && hasDuplicateText(nextText, id)) {
      sendJson(res, 200, { ok: false, message: '已存在相同内容的任务，未修改' });
      return;
    }
    const nextCompleted =
      body.completed === undefined ? current.completed : body.completed === true;
    const updated = { id, text: nextText, completed: nextCompleted };
    todos[index] = updated;
    sendJson(res, 200, updated);
    return;
  }

  if (req.method === 'DELETE') {
    todos.splice(index, 1);
    sendNoContent(res);
    return;
  }

  sendJson(res, 405, { error: '不支持的请求方法' });
}

/**
 * 统一的 API 入口：dev-api.mjs 与 server.mjs 都把 /api 开头的请求交给它。
 */
export async function handleApiRequest(req, res) {
  const url = new URL(req.url || '/', 'http://localhost');
  let pathname = url.pathname;
  if (pathname.length > 1 && pathname.endsWith('/')) {
    pathname = pathname.slice(0, -1);
  }

  if (req.method === 'OPTIONS') {
    sendNoContent(res);
    return;
  }

  try {
    if (await handleControl(req, res, pathname)) return;

    const target = targetOf(pathname);
    if (target !== null && (await applyFault(target, req, res))) return;

    if (target === 'stats') {
      if (req.method !== 'GET') {
        sendJson(res, 405, { error: '不支持的请求方法' });
        return;
      }
      sendJson(res, 200, buildStats());
      return;
    }
    if (target === 'todos') {
      await handleTodos(req, res, pathname);
      return;
    }
    sendJson(res, 404, { error: '接口不存在' });
  } catch (err) {
    if (err instanceof BadRequestError) {
      sendJson(res, 400, { error: err.message });
      return;
    }
    sendJson(res, 500, { error: 'Mock API 内部错误' });
  }
}
