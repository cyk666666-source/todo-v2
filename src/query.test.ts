/**
 * query.test.ts —— 功能点 1：过滤函数单测
 *
 * 覆盖三组：正常匹配 / 边界输入 / 异常输入；
 * 每个用例都断言具体结果，不写 toBeDefined 这类弱断言。
 */

import { test, expect } from 'vitest';
import { countTodos, filterTodosByKeyword } from './query';
import type { Todo } from './todo';

const base: Todo[] = [
  { id: 1, text: '学习TS', completed: false },
  { id: 2, text: '写单测', completed: true },
  { id: 3, text: 'ts 笔记', completed: false },
];

test('正常：子串匹配且忽略大小写', () => {
  const result = filterTodosByKeyword(base, 'TS');
  expect(result.map((todo) => todo.text)).toEqual(['学习TS', 'ts 笔记']);
});

test('正常：过滤不修改原数组', () => {
  filterTodosByKeyword(base, 'TS');
  expect(base.length).toBe(3);
  expect(base.map((todo) => todo.id)).toEqual([1, 2, 3]);
});

test('边界：纯空格 / 空串 / null / undefined 都视为无搜索条件', () => {
  expect(filterTodosByKeyword(base, '   ').length).toBe(3);
  expect(filterTodosByKeyword(base, '').length).toBe(3);
  expect(filterTodosByKeyword(base, null).length).toBe(3);
  expect(filterTodosByKeyword(base, undefined).length).toBe(3);
});

test('边界：前后空格的合法关键字会被 trim 后匹配', () => {
  const result = filterTodosByKeyword(base, '  单测  ');
  expect(result.map((todo) => todo.text)).toEqual(['写单测']);
});

test('异常：没有匹配项时返回空数组，不抛错', () => {
  expect(filterTodosByKeyword(base, '不存在的任务')).toEqual([]);
});

test('异常：关键字里的正则符号按普通字符处理', () => {
  const todos: Todo[] = [
    { id: 1, text: 'a.*b', completed: false },
    { id: 2, text: 'axxb', completed: false },
  ];
  const result = filterTodosByKeyword(todos, '.*');
  expect(result.map((todo) => todo.text)).toEqual(['a.*b']);
});

test('统计：当前视图条数与总计条数分别计算', () => {
  const shown = filterTodosByKeyword(base, '学');
  expect(countTodos(base, shown)).toEqual({ matched: 1, total: 3 });
});
