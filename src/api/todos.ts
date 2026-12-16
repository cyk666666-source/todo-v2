/**
 * api/todos.ts —— V5.0 数据访问层：对接课程 Mock API（/api/todos、/api/stats）
 *
 * 职责边界：
 *   1. 所有 fetch 只在这里出现，组件与 Hook 不直接写 URL / 方法 / 响应解析；
 *   2. response.ok 为 false 时绝不继续 res.json()，直接归类为 HTTP 错误；
 *   3. 响应体是 unknown，必须逐字段运行时校验，不用 as 硬转；
 *   4. 错误分为 network / http / business / parse 四类，统一抛 ApiError，
 *      调用方在 catch 里用 instanceof 收窄，不写 any。
 *
 * 基址：开发环境 .env.development 指向 http://localhost:8080/api；
 *       生产环境 .env.production 指向同源 /api（没有 env 时也回落到 /api）。
 */

import type { Todo } from '../todo';

export const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

export type ApiErrorKind = 'network' | 'http' | 'business' | 'parse';

/** 统一的请求错误：kind 让上层能区分四类问题，status 只在 HTTP 错误时有值 */
export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | null;

  constructor(kind: ApiErrorKind, message: string, status: number | null = null) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
  }
}

/** 服务端统计（/api/stats） */
export interface StatData {
  total: number;
  active: number;
  completed: number;
}

export interface TodoPatch {
  text?: string;
  completed?: boolean;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
}

/** 取消请求不是错误：调用方 catch 到它时应该静默返回，而不是展示错误提示 */
export function isAbortError(err: unknown): boolean {
  return err instanceof Error && err.name === 'AbortError';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isTodo(value: unknown): value is Todo {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'number' &&
    typeof value.text === 'string' &&
    typeof value.completed === 'boolean'
  );
}

/** 单条运行时校验：逐字段检查后才返回重新组装的对象，不信任网络数据 */
function parseTodo(value: unknown): Todo {
  if (!isTodo(value)) {
    throw new ApiError('parse', '返回的任务数据格式不正确');
  }
  return { id: value.id, text: value.text, completed: value.completed };
}

/** 列表运行时校验：先 Array.isArray 查顶层，再逐条校验每一项 */
function parseTodoList(data: unknown): Todo[] {
  if (!Array.isArray(data)) {
    throw new ApiError('parse', '返回的任务列表不是数组');
  }
  return data.map((item: unknown) => parseTodo(item));
}

function parseStats(data: unknown): StatData {
  if (!isRecord(data)) {
    throw new ApiError('parse', '返回的统计数据格式不正确');
  }
  const { total, active, completed } = data;
  if (
    typeof total !== 'number' ||
    typeof active !== 'number' ||
    typeof completed !== 'number'
  ) {
    throw new ApiError('parse', '返回的统计数据字段不完整');
  }
  return { total, active, completed };
}

/** HTTP 状态码 → 用户能看懂的话 */
function httpMessage(status: number): string {
  if (status === 404) return '接口不存在（404），请检查 API 地址';
  if (status >= 500) return `服务器出错（${status}），请稍后重试`;
  return `请求失败（HTTP ${status}）`;
}

/** 业务失败：HTTP 200 但响应体明确 ok:false（例如重复创建），与 HTTP/解析错误区分 */
function readBusinessError(data: unknown): string | null {
  if (!isRecord(data)) return null;
  if (data.ok !== false) return null;
  return typeof data.message === 'string' && data.message !== ''
    ? data.message
    : '业务处理失败';
}

/** 204 没有响应体，直接调 res.json() 会抛 SyntaxError，这里单独短路 */
async function readJson(res: Response): Promise<unknown> {
  if (res.status === 204) return null;
  try {
    return await res.json();
  } catch (err: unknown) {
    if (isAbortError(err)) throw err;
    throw new ApiError('parse', '服务器返回的不是合法 JSON');
  }
}

/** 所有请求的唯一出口：网络错误 / HTTP 错误 / 业务错误 / 解析错误都在这里归类 */
async function request(path: string, options: RequestOptions = {}): Promise<unknown> {
  const { method = 'GET', body, signal } = options;
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (err: unknown) {
    if (isAbortError(err)) throw err;
    throw new ApiError('network', '网络连接失败，请检查网络后重试');
  }
  if (!res.ok) {
    throw new ApiError('http', httpMessage(res.status), res.status);
  }
  const data = await readJson(res);
  const businessError = readBusinessError(data);
  if (businessError !== null) {
    throw new ApiError('business', businessError);
  }
  return data;
}

/** 把 unknown 错误转成页面可展示的文案（调用方需先排除 abort） */
export function toErrorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return `请求异常：${err.message}`;
  return '发生未知错误，请稍后重试';
}

export async function fetchTodos(signal?: AbortSignal): Promise<Todo[]> {
  const data = await request('/todos', { signal });
  return parseTodoList(data);
}

export async function fetchStats(signal?: AbortSignal): Promise<StatData> {
  const data = await request('/stats', { signal });
  return parseStats(data);
}

export async function createTodo(text: string, signal?: AbortSignal): Promise<Todo> {
  const data = await request('/todos', { method: 'POST', body: { text }, signal });
  return parseTodo(data);
}

export async function updateTodo(
  id: number,
  patch: TodoPatch,
  signal?: AbortSignal,
): Promise<Todo> {
  const data = await request(`/todos/${id}`, { method: 'PUT', body: patch, signal });
  return parseTodo(data);
}

export async function deleteTodo(id: number, signal?: AbortSignal): Promise<void> {
  await request(`/todos/${id}`, { method: 'DELETE', signal });
}
