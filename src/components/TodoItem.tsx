/**
 * TodoItem.tsx —— 一行任务：展示 + 三个点击区
 *
 * 红线：todo 是 Props，只读。不能写 todo.completed = ...，
 * 想改状态只能调用父组件传下来的回调，由父组件的 State 重新驱动界面。
 *
 * 拖拽：li 自身可拖，data-id 供 ul 上的事件委托读取；
 * 拖拽逻辑全部由 TodoList 统一处理，本组件不绑定任何 drag 监听器。
 *
 * W14 性能：用 React.memo 包一层，父组件因打字重渲染时，
 * 只要 todo / dragging / pending / 三个回调的引用都没变，本次渲染就被跳过。
 * V5.0：pending 表示该条 PUT/DELETE 正在提交，期间禁用按钮并忽略点击，防止重复提交。
 */

import { memo } from 'react';
import type { MouseEvent } from 'react';
import type { Todo } from '../todo';
import { useTheme } from '../ThemeContext';

export interface TodoItemProps {
  todo: Todo;
  dragging: boolean;
  pending: boolean;
  onToggle: (id: number) => void;
  onEdit: (id: number) => void;
  onRemove: (id: number) => void;
}

function TodoItemView({ todo, dragging, pending, onToggle, onEdit, onRemove }: TodoItemProps) {
  // W14 任务 2：观察用日志——每次组件函数执行都会打印一行，用来数重渲染次数
  console.log('[render] TodoItem', todo.id, todo.text);

  // 第二个 Context 消费者：深层组件直接取主题，不用 TodoList 转发
  const { theme } = useTheme();

  /** 点击按钮时不冒泡到 li，避免「点 × 的同时又切换了完成状态」 */
  function stop(e: MouseEvent<HTMLButtonElement>, action: (id: number) => void): void {
    e.stopPropagation();
    if (pending) return;
    action(todo.id);
  }

  const className = [
    todo.completed ? 'done' : '',
    dragging ? 'dragging' : '',
    pending ? 'pending' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <li
      className={className === '' ? undefined : className}
      data-theme={theme}
      draggable={!pending}
      data-id={todo.id}
      onClick={() => {
        if (!pending) onToggle(todo.id);
      }}
    >
      <span className="text">{todo.text}</span>
      <button className="edit-btn" disabled={pending} onClick={(e) => stop(e, onEdit)}>
        改
      </button>
      <button className="del-btn" disabled={pending} onClick={(e) => stop(e, onRemove)}>
        ×
      </button>
    </li>
  );
}

/** memo 只比较 Props：Props 全部 Object.is 相等才跳过本次由父组件引起的渲染 */
const TodoItem = memo(TodoItemView);

export default TodoItem;
