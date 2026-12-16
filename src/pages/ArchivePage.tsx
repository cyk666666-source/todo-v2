/**
 * ArchivePage.tsx —— W14 任务 1 的最小演示页
 *
 * 目的只有一个：和 TodoPage 一样调用自定义 Hook，验证「逻辑复用 ≠ 状态共享」。
 * V5.0 起任务管理页改用对接 Mock API 的 useTodos，本页保留 V4.0 的纯内存 Hook
 * useLocalTodos，不访问网络、不写 localStorage；刷新后清空是预期行为。
 */

import { useCallback } from 'react';
import { useLocalTodos } from '../hooks/useLocalTodos';
import TodoForm from '../components/TodoForm';
import TodoList from '../components/TodoList';

export default function ArchivePage() {
  const { todos, addTodo, toggleTodo, removeTodo, editTodo, moveTodo } =
    useLocalTodos([]);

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
        本页使用纯内存的 useLocalTodos，与「任务管理」页的 API 请求各自持有独立状态：
        不访问网络、刷新即清空。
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
