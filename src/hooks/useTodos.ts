/**
 * useTodos.ts —— 自定义 Hook：把「增删改」的公共逻辑收拢到一处
 *
 * 定位：只复用逻辑，不共享状态。每次调用 useTodos 都会在调用它的组件上
 * 建立自己的一份 useState 记录（Hook 链上的槽），所以 TodoPage 与
 * ArchivePage 各调一次，数据互不干扰。
 *
 * 三个约定：
 *   1. 全部走函数式更新 setTodos(prev => next)，页面上拿不到 setTodos；
 *   2. 只复制发生变化的条目，未变化的 Todo 对象保持原引用，React.memo 才有意义；
 *   3. 本 Hook 只管内存状态，不做持久化（localStorage 由页面自己的 Effect 负责）。
 *
 * 回调统一用 useCallback 包裹：依赖数组为空是因为只用到 prev 与稳定的 setTodos，
 * 不读闭包里的 todos；一旦以后要读其他响应式值，必须把它们补进依赖数组。
 */

import { useCallback, useState } from 'react';
import { addTodo as appendTodo, updateTodo } from '../todo';
import type { Todo } from '../todo';
import { moveTodo as moveTodoById } from '../sort';

/** Hook 对外暴露的接口：状态 + 五个操作函数（页面只拿到函数，拿不到 setTodos） */
export interface UseTodosResult {
  todos: Todo[];
  addTodo: (text: string) => void;
  toggleTodo: (id: number) => void;
  removeTodo: (id: number) => void;
  editTodo: (id: number, text: string) => void;
  moveTodo: (dragId: number, dropId: number) => void;
}

/**
 * @param initial 初始任务列表（可直接传 loadTodos 这类返回 Todo[] 的函数做惰性初始化）
 */
export function useTodos(initial: Todo[] | (() => Todo[])): UseTodosResult {
  const [todos, setTodos] = useState<Todo[]>(initial);

  /** 添加：校验规则仍复用数据层 appendTodo，这里只负责不可变更新 */
  const addTodo = useCallback((text: string) => {
    setTodos((prev) => {
      const next = prev.slice();          // 只复制数组，已有条目引用不变
      appendTodo(next, text);             // 空串 / 超长 / 注入由数据层拦截
      return next.length === prev.length ? prev : next;
    });
  }, []);

  /** 切换完成：只给命中的那一条生成新对象，其余保持原引用 */
  const toggleTodo = useCallback((id: number) => {
    setTodos((prev) =>
      prev.map((todo) =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo,
      ),
    );
  }, []);

  /** 删除：filter 生成新数组，未删除的条目引用不变 */
  const removeTodo = useCallback((id: number) => {
    setTodos((prev) => prev.filter((todo) => todo.id !== id));
  }, []);

  /** 修改文本：借 updateTodo 复用同一套文本校验，非法输入直接返回旧数组 */
  const editTodo = useCallback((id: number, text: string) => {
    setTodos((prev) => {
      const target = prev.find((todo) => todo.id === id);
      if (target === undefined) return prev;
      const probe: Todo[] = [{ ...target }];   // 在副本上试改，避免污染原对象
      updateTodo(probe, id, text);
      if (probe[0].text === target.text) return prev;   // 文本被拒绝或未变化
      return prev.map((todo) => (todo.id === id ? probe[0] : todo));
    });
  }, []);

  /** 拖拽排序：moveTodo 已返回新数组，且未移动的条目引用不变 */
  const moveTodo = useCallback((dragId: number, dropId: number) => {
    setTodos((prev) => moveTodoById(prev, dragId, dropId));
  }, []);

  return { todos, addTodo, toggleTodo, removeTodo, editTodo, moveTodo };
}
