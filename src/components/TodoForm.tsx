/**
 * TodoForm.tsx —— 只负责「收输入」，不碰 todos
 *
 * V5.0：onAdd 可能是异步的（POST /api/todos）。提交期间按钮禁用并显示「添加中…」，
 * 本地 busyRef 同步挡板 + 父组件 adding 状态双保险，连续点击只发一次 POST。
 * onAdd 返回 false 表示未成功（校验失败 / 请求失败），此时保留输入内容不清空。
 */

import { useRef, useState } from 'react';

export interface TodoFormProps {
  onAdd: (text: string) => Promise<boolean> | boolean | void;
  adding?: boolean;
}

export default function TodoForm({ onAdd, adding = false }: TodoFormProps) {
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const busyRef = useRef(false);
  const busy = adding || submitting;

  async function handleAdd(): Promise<void> {
    if (busyRef.current || adding) return;
    busyRef.current = true;
    setSubmitting(true);
    try {
      const accepted = await onAdd(text);
      if (accepted !== false) setText('');
    } finally {
      busyRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div className="todo-form">
      <input
        id="todo-input"
        type="text"
        placeholder="输入待办事项"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <button id="add-btn" onClick={() => { void handleAdd(); }} disabled={busy}>
        {busy ? '添加中…' : '添加'}
      </button>
    </div>
  );
}
