/**
 * TodoPage.tsx —— 任务管理页
 *
 * W14 改动：把 todos 的状态与增删改逻辑交给自定义 Hook useTodos（src/hooks/useTodos.ts），
 * 本页只负责「调用 Hook + 把结果交给 TodoApp」，不重写任何已有业务组件。
 * 持久化仍由 TodoApp 的 Effect 负责，Hook 本身不碰 localStorage。
 */

import { useTodos } from '../hooks/useTodos';
import { loadTodos } from '../storage';
import TodoApp from '../components/TodoApp';

export default function TodoPage() {
  // 惰性初始化：直接复用 W12 的 loadTodos，刷新后数据仍能恢复
  const todoState = useTodos(loadTodos);
  return <TodoApp {...todoState} />;
}
