/**
 * useLocalTodos.ts —— V4.0 的纯内存 useTodos（W14 原实现，现保留给归档演示页）
 *
 * 定位：只复用逻辑，不共享状态。每次调用都会在调用它的组件上新建一份 useState。
 * V5.0 任务管理页已改用对接 Mock API 的 useTodos；本 Hook 供 ArchivePage 演示
 * 「逻辑复用 ≠ 状态共享」，不访问网络、不写 localStorage。
 */

import { useCallback, useState } from 'react';
import { addTodo as appendTodo, updateTodo } from '../todo';
import type { Todo } from '../todo';
import { moveTodo as moveTodoById } from '../sort';

export interface UseLocalTodosResult {
  todos: Todo[];
  addTodo: (text: string) => void;
  toggleTodo: (id: number) => void;
  removeTodo: (id: number) => void;
  editTodo: (id: number, text: string) => void;
  moveTodo: (dragId: number, dropId: number) => void;
}

export function useLocalTodos(initial: Todo[] | (() => Todo[])): UseLocalTodosResult {
  const [todos, setTodos] = useState<Todo[]>(initial);

  const addTodo = useCallback((text: string) => {
    setTodos((prev) => {
      const next = prev.slice();
      appendTodo(next, text);
      return next.length === prev.length ? prev : next;
    });
  }, []);

  const toggleTodo = useCallback((id: number) => {
    setTodos((prev) =>
      prev.map((todo) =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo,
      ),
    );
  }, []);

  const removeTodo = useCallback((id: number) => {
    setTodos((prev) => prev.filter((todo) => todo.id !== id));
  }, []);

  const editTodo = useCallback((id: number, text: string) => {
    setTodos((prev) => {
      const target = prev.find((todo) => todo.id === id);
      if (target === undefined) return prev;
      const probe: Todo[] = [{ ...target }];
      updateTodo(probe, id, text);
      if (probe[0].text === target.text) return prev;
      return prev.map((todo) => (todo.id === id ? probe[0] : todo));
    });
  }, []);

  const moveTodo = useCallback((dragId: number, dropId: number) => {
    setTodos((prev) => moveTodoById(prev, dragId, dropId));
  }, []);

  return { todos, addTodo, toggleTodo, removeTodo, editTodo, moveTodo };
}
