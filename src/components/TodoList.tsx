/**
 * TodoList.tsx —— 只渲染列表 + 在 ul 上统一处理拖拽
 *
 * 数据向下：todos 由父组件传入，本组件只读；
 * 事件向上：把父组件的回调继续往下递给 TodoItem，自己不加工数据。
 *
 * 拖拽采用事件委托：监听器只挂在 ul 上，通过 closest('li') + dataset.id 识别目标，
 * 不在每个 li 上各绑一套 dragstart / dragover / drop。
 *
 * V5.0：pendingIds 由 useTodos 提供，命中的条目进入 pending（按钮禁用、忽略点击）。
 */

import { useState } from 'react';
import type { DragEvent } from 'react';
import { parseId } from '../todo';
import type { Todo } from '../todo';
import TodoItem from './TodoItem';

export interface TodoListProps {
  todos: Todo[];
  onToggle: (id: number) => void;
  onEdit: (id: number) => void;
  onRemove: (id: number) => void;
  onMove: (dragId: number, dropId: number) => void;
  pendingIds?: ReadonlySet<number>;
}

const EMPTY_PENDING: ReadonlySet<number> = new Set<number>();

/** 从事件目标向上找 li，并安全解析 data-id；点空白处 / 非法 id 一律返回 null */
function getItemId(target: EventTarget | null): number | null {
  if (!(target instanceof Element)) return null;
  const item = target.closest('li');
  if (item === null) return null;
  return parseId(item.dataset.id);
}

export default function TodoList({
  todos,
  onToggle,
  onEdit,
  onRemove,
  onMove,
  pendingIds = EMPTY_PENDING,
}: TodoListProps) {
  const [draggingId, setDraggingId] = useState<number | null>(null);

  function handleDragStart(e: DragEvent<HTMLUListElement>): void {
    const id = getItemId(e.target);
    if (id === null) {
      e.preventDefault();
      return;
    }
    setDraggingId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(id));
  }

  function handleDragOver(e: DragEvent<HTMLUListElement>): void {
    // 只有落在合法 li 上才允许放下；空白区域不 preventDefault，drop 自然不会触发
    if (getItemId(e.target) === null) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }

  function handleDrop(e: DragEvent<HTMLUListElement>): void {
    e.preventDefault();
    const dropId = getItemId(e.target);
    const dragId = parseId(e.dataTransfer.getData('text/plain'));
    setDraggingId(null);
    if (dragId === null || dropId === null || dragId === dropId) return;
    onMove(dragId, dropId);
  }

  function handleDragEnd(): void {
    setDraggingId(null);
  }

  return (
    <ul
      id="todo-list"
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      onDragEnd={handleDragEnd}
    >
      {todos.map((todo) => (
        <TodoItem
          key={todo.id}
          todo={todo}
          dragging={todo.id === draggingId}
          pending={pendingIds.has(todo.id)}
          onToggle={onToggle}
          onEdit={onEdit}
          onRemove={onRemove}
        />
      ))}
    </ul>
  );
}
