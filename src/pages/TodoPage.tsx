/**
 * TodoPage.tsx —— 任务管理页
 *
 * 直接复用 W12 的 TodoApp：状态逻辑、组件拆分与 localStorage 持久化全部保留，
 * 不重新初始化一套 Todo 功能。切走时组件卸载，回来时由 loadTodos 恢复数据。
 */

import TodoApp from '../components/TodoApp';

export default function TodoPage() {
  return <TodoApp />;
}
