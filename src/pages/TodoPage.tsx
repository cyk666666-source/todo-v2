/**
 * TodoPage.tsx —— 任务管理页
 *
 * V5.0：useTodos 不再接收 loadTodos，内部直接请求 Mock API /api/todos；
 * 本页仍然只负责「调用 Hook + 把结果交给 TodoApp」。
 */

import { useTodos } from '../hooks/useTodos';
import TodoApp from '../components/TodoApp';

export default function TodoPage() {
  const todoState = useTodos();
  return <TodoApp {...todoState} />;
}
