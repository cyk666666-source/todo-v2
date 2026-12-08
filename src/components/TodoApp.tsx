/**
 * TodoApp.tsx —— 任务管理页的 UI 组合层
 *
 * W14 改动：todos 与增删改回调不再由本组件自己 useState，而是由 TodoPage 调用
 * useTodos 之后通过 Props 传进来（UseTodosResult）。本组件只保留「页面级」状态：
 * 筛选条件 filter 与搜索关键字 keyword —— 它们是本页独有的，不属于 Todo 业务逻辑。
 *
 * 性能相关：
 *   1. 过滤 + 搜索 + 统计的结果用 useMemo 缓存，依赖只有 todos / filter / keyword；
 *   2. 传给 TodoList 的回调来自 Hook 内的 useCallback，引用稳定，TodoItem 的 memo 才生效。
 *
 * 关键约束：所有更新都走不可变更新——先复制出新数组/新对象，再交给 setTodos，
 * 绝不在原 State 上 push / splice / 改字段，否则 React 比对引用不变会跳过渲染。
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Todo } from '../todo';
import type { UseTodosResult } from '../hooks/useTodos';
import { countTodos, filterTodosByKeyword } from '../query';
import { loadKeyword, saveKeyword, saveTodos } from '../storage';
import TodoForm from './TodoForm';
import TodoList from './TodoList';
import ThemeToggle from './ThemeToggle';

/** 三个合法视图：字面量联合类型，拼错在编译期就报错 */
export type Filter = 'all' | 'active' | 'done';

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'active', label: '进行中' },
  { value: 'done', label: '已完成' },
];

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
  addTodo,
  toggleTodo,
  removeTodo,
  editTodo,
  moveTodo,
}: UseTodosResult) {
  const [filter, setFilter] = useState<Filter>('all');
  // 搜索关键字是独立 state：只影响「显示哪几条」，从不写进 todos
  const [keyword, setKeyword] = useState<string>(loadKeyword);

  // 数据持久化：todos 变了就写回 localStorage（Hook 本身不负责持久化）
  useEffect(() => {
    saveTodos(todos);
  }, [todos]);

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
  // 需要读取「当前最新」的 todos，但又不能让这个回调随 todos 变化：
  // 直接把 todos 写进 useCallback 依赖，会让 onEdit 每次更新都换引用，
  // TodoItem 的 memo 就全废了（实测：切换一条完成，三条全部重渲染）。
  // 用 ref 保存最新列表，回调依赖只剩稳定的 editTodo，引用才真正固定。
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

  // 视图过滤 → 关键字搜索：只有 todos / filter / keyword 变化才重新计算
  const shown = useMemo(
    () => filterTodosByKeyword(filterTodos(todos, filter), keyword),
    [todos, filter, keyword],
  );
  const stats = useMemo(() => countTodos(todos, shown), [todos, shown]);

  return (
    <div>
      <div className="app-header">
        <h1>Todo 列表 · V4.0 React 版</h1>
        <ThemeToggle />
      </div>
      <TodoForm onAdd={addTodo} />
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
            onClick={() => setFilter(f.value)}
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
      />
    </div>
  );
}
