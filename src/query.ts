/**
 * query.ts —— Part 3 功能点 1：关键字搜索与实时统计（纯函数层）
 *
 * 与 todo.ts 一样不碰 DOM、不碰 localStorage，只接收数组和关键字，
 * 因此可以直接被 Vitest 测试，也方便在 UI 层复用。
 */

import type { Todo } from './todo';

/** 实时统计结果：当前视图条数 + 全部任务条数 */
export interface TodoStats {
  matched: number;
  total: number;
}

/**
 * 规范化搜索关键字。
 * 边界：null / undefined / 纯空格都视为「没有搜索条件」，返回空串；
 * 大小写不敏感统一转小写，避免「TS」搜不到「ts」。
 */
export function normalizeKeyword(raw: string | null | undefined): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().toLowerCase();
}

/**
 * 按关键字过滤任务列表。
 * - 空关键字（含纯空格）返回全部任务的新副本，而不是空数组；
 * - 用 includes 做子串匹配，关键字里的正则符号（如 .*）按普通字符处理；
 * - 始终返回新数组，不修改传入的 todos。
 */
export function filterTodosByKeyword(
  todos: readonly Todo[],
  keyword: string | null | undefined,
): Todo[] {
  const needle = normalizeKeyword(keyword);
  if (needle === '') return todos.slice();
  return todos.filter((todo) => todo.text.toLowerCase().includes(needle));
}

/** 统计当前视图与全部任务条数，供「当前视图 X 条 / 总计 Y 条」使用 */
export function countTodos(todos: readonly Todo[], shown: readonly Todo[]): TodoStats {
  return { matched: shown.length, total: todos.length };
}
