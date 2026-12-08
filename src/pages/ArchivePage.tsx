/**
 * ArchivePage.tsx —— W14 任务 1 的最小演示页
 *
 * 目的只有一个：和 TodoPage 一样调用 useTodos，验证「逻辑复用 ≠ 状态共享」。
 * 因此这里纯内存、不做归档流程、不写 localStorage；刷新后清空是预期行为。
 * UI 直接复用已有的 TodoForm / TodoList，不重写任何组件（两个页面不同时挂载，id 不冲突）。
 */

import { useCallback } from 'react';
import { useTodos } from '../hooks/useTodos';
import TodoForm from '../components/TodoForm';
import TodoList from '../components/TodoList';

export default function ArchivePage() {
  // 与 TodoPage 调的是同一个 Hook，但这次调用会在本组件上新建一份独立的 State
  const { todos, addTodo, toggleTodo, removeTodo, editTodo, moveTodo } =
    useTodos([]);

  const handleEdit = useCallback(
    (id: number) => {
      const target = todos.find((t) => t.id === id);
      if (target === undefined) return;
      const newText = window.prompt('修改归档任务', target.text);
      if (newText === null) return;
      editTodo(id, newText);
    },
    [todos, editTodo],
  );

  return (
    <div>
      <div className="app-header">
        <h1>归档任务 · 演示页</h1>
      </div>
      <p id="archive-tip">
        本页与「任务管理」页调用同一个 useTodos，但各自持有一份独立 todos：纯内存、刷新即清空。
      </p>
      <TodoForm onAdd={addTodo} />
      <p id="archive-stats">归档任务 {todos.length} 条</p>
      <TodoList
        todos={todos}
        onToggle={toggleTodo}
        onEdit={handleEdit}
        onRemove={removeTodo}
        onMove={moveTodo}
      />
    </div>
  );
}
