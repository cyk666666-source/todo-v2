/**
 * sort.ts —— Part 3 功能点 2：拖拽排序（纯函数层）
 *
 * 排序只认 id，不认界面下标：搜索过滤后列表是「子集」，
 * 用可见下标去改 todos 会把隐藏项的顺序也搅乱，所以由 UI 传拖拽项与目标项的 id。
 */

import type { Todo } from './todo';

/**
 * 把 dragId 对应任务移动到 dropId 对应任务的位置。
 * - 返回新数组（slice + splice 作用在副本上），不修改传入的 todos；
 * - dragId === dropId、任一 id 不存在 → 顺序不变，仍返回新数组；
 * - 移动方向（上移 / 下移）由两个 id 在原数组中的相对位置决定。
 */
export function moveTodo(todos: readonly Todo[], dragId: number, dropId: number): Todo[] {
  const next = todos.slice();
  if (dragId === dropId) return next;

  const fromIndex = next.findIndex((todo) => todo.id === dragId);
  const toIndex = next.findIndex((todo) => todo.id === dropId);
  if (fromIndex === -1 || toIndex === -1) return next;

  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}
