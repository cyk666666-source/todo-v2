/**
 * TodoApp.tsx —— 任务管理页的 UI 组合层
 *
 * V5.0 改动：
 *   1. todos / loading / error / 写操作状态全部来自对接 Mock API 的 useTodos；
 *   2. 服务端统计来自独立的 useStats（/api/stats），它失败只影响统计条，不影响任务列表；
 *   3. 去除 localStorage 的 todos 持久化（数据源改为 Mock API）；搜索词仍保留在本地；
 *   4. 筛选条件同步到 URL 的 ?filter=，刷新 / 切换后页面与地址栏条件一致；
 *   5. 渲染顺序：loading → error（带重试）→ data。
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Todo } from '../todo';
import type { UseTodosResult } from '../hooks/useTodos';
import { countTodos, filterTodosByKeyword } from '../query';
import { loadKeyword, saveKeyword } from '../storage';
import TodoForm from './TodoForm';
import TodoList from './TodoList';
import ThemeToggle from './ThemeToggle';
import ServerStats from './ServerStats';

/** 三个合法视图：字面量联合类型，拼错在编译期就报错 */
export type Filter = 'all' | 'active' | 'done';

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'active', label: '进行中' },
  { value: 'done', label: '已完成' },
];

/** 从 URL 参数解析筛选条件：非法值一律回落到 all */
function parseFilter(raw: string | null): Filter {
  if (raw === 'active' || raw === 'done') return raw;
  return 'all';
}

/** 调试入口：控制台里打印的 State 与页面必须一致（V8 遗留能力的 React 版） */
declare global {
  interface Window {
    TodoApp: {
      getTodos(): Todo[];
    };
  }
}

/** 按当前视图过滤：纯计算，不修改 todos */
function filterTodos(todos: Todo[], filter: Filter): Todo[] {
  if (filter === 'done') return todos.filter((t) => t.completed);
  if (filter === 'active') return todos.filter((t) => !t.completed);
  return todos;
}

export default function TodoApp({
  todos,
  loading,
  error,
  reload,
  adding,
  pendingIds,
  actionError,
  revision,
  addTodo,
  toggleTodo,
  removeTodo,
  editTodo,
  moveTodo,
}: UseTodosResult) {
  const [searchParams, setSearchParams] = useSearchParams();
  const filter = parseFilter(searchParams.get('filter'));

  // 搜索关键字是独立 state：只影响「显示哪几条」，从不写进 todos
  const [keyword, setKeyword] = useState<string>(loadKeyword);

  // 搜索条件持久化：刷新后搜索框仍保留上次的关键字
  useEffect(() => {
    saveKeyword(keyword);
  }, [keyword]);

  // 调试接口：每次渲染后同步最新的 todos，控制台可随时打印
  useEffect(() => {
    window.TodoApp = {
      getTodos: () => todos.map((t) => ({ ...t })),
    };
  }, [todos]);

  /** 修改：取消（null）不改；空串 / 纯空格的拦截仍由数据层负责 */
  // 用 ref 保存最新列表，回调依赖只剩稳定的 editTodo，引用固定，TodoItem 的 memo 才生效。
  const todosRef = useRef(todos);
  useEffect(() => {
    todosRef.current = todos;
  }, [todos]);

  const handleEdit = useCallback(
    (id: number) => {
      const target = todosRef.current.find((t) => t.id === id);
      if (target === undefined) return;
      const newText = window.prompt('修改任务', target.text);
      if (newText === null) return;
      editTodo(id, newText);
    },
    [editTodo],
  );

  /** 切换筛选：写入 URL 查询参数，刷新后仍保持当前条件 */
  const changeFilter = useCallback(
    (next: Filter) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          if (next === 'all') params.delete('filter');
          else params.set('filter', next);
          return params;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  // 视图过滤 → 关键字搜索：只有 todos / filter / keyword 变化才重新计算
  const shown = useMemo(
    () => filterTodosByKeyword(filterTodos(todos, filter), keyword),
    [todos, filter, keyword],
  );
  const stats = useMemo(() => countTodos(todos, shown), [todos, shown]);

  return (
    <div>
      <div className="app-header">
        <h1>Todo 列表 · V5.0 API 版</h1>
        <ThemeToggle />
      </div>

      <ServerStats refreshKey={revision} />

      {loading && <p id="todo-loading">正在从 /api/todos 加载任务…</p>}

      {!loading && error !== null && (
        <div id="todo-error" className="error-box" role="alert">
          <span>任务加载失败：{error}</span>
          <button id="retry-btn" onClick={reload}>
            重试
          </button>
        </div>
      )}

      {!loading && error === null && (
        <>
          <TodoForm onAdd={addTodo} adding={adding} />
          {actionError !== null && (
            <p id="action-error" className="error-box" role="alert">
              {actionError}
            </p>
          )}
          <div className="search-bar">
            <input
              id="search-input"
              type="search"
              placeholder="搜索任务关键字"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
            <span id="todo-stats">
              当前视图 {stats.matched} 条 / 总计 {stats.total} 条
            </span>
          </div>
          <div className="filters">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                className={f.value === filter ? 'filter-btn active' : 'filter-btn'}
                onClick={() => changeFilter(f.value)}
              >
                {f.label}
              </button>
            ))}
          </div>
          <TodoList
            todos={shown}
            onToggle={toggleTodo}
            onEdit={handleEdit}
            onRemove={removeTodo}
            onMove={moveTodo}
            pendingIds={pendingIds}
          />
        </>
      )}
    </div>
  );
}
