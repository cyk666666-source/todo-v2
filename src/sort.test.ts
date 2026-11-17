/**
 * sort.test.ts —— 功能点 2：排序函数单测
 *
 * 覆盖三组：正常上移 / 下移、边界同 id / 非法 id、不可变性与过滤视图下的重排。
 */

import { test, expect } from 'vitest';
import { moveTodo } from './sort';
import type { Todo } from './todo';

function makeTodos(): Todo[] {
  return [
    { id: 1, text: 'A', completed: false },
    { id: 2, text: 'B', completed: false },
    { id: 3, text: 'C', completed: false },
    { id: 4, text: 'D', completed: false },
  ];
}

test('正常：向下拖动，目标项上移一位', () => {
  const next = moveTodo(makeTodos(), 1, 3);
  expect(next.map((todo) => todo.id)).toEqual([2, 3, 1, 4]);
});

test('正常：向上拖动，目标项下移一位', () => {
  const next = moveTodo(makeTodos(), 4, 1);
  expect(next.map((todo) => todo.id)).toEqual([4, 1, 2, 3]);
});

test('边界：拖到自己身上，顺序不变', () => {
  const next = moveTodo(makeTodos(), 2, 2);
  expect(next.map((todo) => todo.id)).toEqual([1, 2, 3, 4]);
});

test('边界：非法 / 不存在的 id，顺序不变且不抛错', () => {
  expect(moveTodo(makeTodos(), 999, 1).map((todo) => todo.id)).toEqual([1, 2, 3, 4]);
  expect(moveTodo(makeTodos(), 1, 999).map((todo) => todo.id)).toEqual([1, 2, 3, 4]);
  expect(moveTodo([], 1, 2)).toEqual([]);
});

test('异常：返回新数组，原数组与其中对象都不被修改', () => {
  const base = makeTodos();
  const snapshot = base.map((todo) => ({ ...todo }));
  const next = moveTodo(base, 1, 3);

  expect(next).not.toBe(base);
  expect(base).toEqual(snapshot);
  expect(next[2].id).toBe(1);
});

test('过滤视图下按 id 重排：隐藏项保持原有相对顺序', () => {
  const base: Todo[] = [
    { id: 1, text: 'A', completed: false },
    { id: 2, text: 'B', completed: false },
    { id: 3, text: 'C', completed: false },
    { id: 4, text: 'D', completed: false },
    { id: 5, text: 'E', completed: false },
  ];
  // 可见子集是 [2, 4]，把 4 拖到 2 的位置
  const next = moveTodo(base, 4, 2);
  expect(next.map((todo) => todo.id)).toEqual([1, 4, 2, 3, 5]);
});
