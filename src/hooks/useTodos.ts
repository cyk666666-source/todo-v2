/**
 * useTodos.ts —— V5.0 任务列表 Hook：对接 Mock API /api/todos
 *
 * 请求生命周期：
 *   - 三态：loading / error / data(todos)；
 *   - 可取消：每次加载新建 AbortController，卸载或重新加载时 abort 旧请求；
 *   - 可重试：reload() 重新拉取；
 *   - 不把 abort 当错误：catch 与 finally 都先判断 isAbortError / signal.aborted；
 *   - 防竞态：seqRef 自增序号，只有「最新一次请求」的响应才能写入 State。
 *
 * 写操作（POST / PUT / DELETE）防重复：
 *   - addingRef / pendingRef 是同步挡板，解决「State 还没重渲染、按钮还没禁用」的空窗；
 *   - adding / pendingIds 是响应式状态，用来驱动按钮禁用与样式；
 *   - 拖拽排序只调整本地顺序（Mock API 不提供排序字段）。
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Todo } from '../todo';
import { normalizeTodoText } from '../todo';
import { moveTodo as moveTodoById } from '../sort';
import {
  createTodo,
  deleteTodo as deleteTodoApi,
  fetchTodos,
  isAbortError,
  toErrorMessage,
  updateTodo as updateTodoApi,
} from '../api/todos';

export interface UseTodosResult {
  todos: Todo[];
  loading: boolean;
  error: string | null;
  reload: () => void;
  adding: boolean;
  pendingIds: ReadonlySet<number>;
  actionError: string | null;
  /** 写操作成功一次自增一次，供独立的统计条知道何时重新拉取 /api/stats */
  revision: number;
  addTodo: (text: string) => Promise<boolean>;
  toggleTodo: (id: number) => void;
  removeTodo: (id: number) => void;
  editTodo: (id: number, text: string) => void;
  moveTodo: (dragId: number, dropId: number) => void;
}

export function useTodos(): UseTodosResult {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [pendingIds, setPendingIds] = useState<ReadonlySet<number>>(new Set());
  const [actionError, setActionError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);

  const seqRef = useRef(0);
  const controllerRef = useRef<AbortController | null>(null);
  const todosRef = useRef<Todo[]>([]);
  const addingRef = useRef(false);
  const pendingRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    todosRef.current = todos;
  }, [todos]);

  /** 拉取列表：abort 旧请求 → 记录序号 → 三态切换 → 只接受最新响应 */
  const load = useCallback(() => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);

    void (async () => {
      try {
        const list = await fetchTodos(controller.signal);
        if (controller.signal.aborted || seq !== seqRef.current) return;
        setTodos(list);
      } catch (err: unknown) {
        if (isAbortError(err) || controller.signal.aborted || seq !== seqRef.current) {
          return;
        }
        setError(toErrorMessage(err));
      } finally {
        // 已取消的旧请求不允许碰 loading，否则会把新请求的加载态提前关掉
        if (!controller.signal.aborted && seq === seqRef.current) {
          setLoading(false);
        }
      }
    })();
  }, []);

  useEffect(() => {
    load();
    return () => {
      controllerRef.current?.abort();
    };
  }, [load]);

  /** PUT / DELETE 共用的单条防重复挡板：同一 id 同时只允许一个请求在飞 */
  const runItemAction = useCallback((id: number, action: () => Promise<void>) => {
    if (pendingRef.current.has(id)) return;
    pendingRef.current.add(id);
    setPendingIds(new Set(pendingRef.current));
    setActionError(null);

    void (async () => {
      try {
        await action();
      } catch (err: unknown) {
        if (!isAbortError(err)) setActionError(toErrorMessage(err));
      } finally {
        pendingRef.current.delete(id);
        setPendingIds(new Set(pendingRef.current));
      }
    })();
  }, []);

  /** POST：addingRef 同步挡板 + adding 状态禁用按钮，连续点击只会发出一次请求 */
  const addTodo = useCallback(async (text: string): Promise<boolean> => {
    if (addingRef.current) return false;
    const normalized = normalizeTodoText(text);
    if (normalized === null) {
      setActionError('任务内容需为 1~200 字且不能包含脚本标签');
      return false;
    }
    addingRef.current = true;
    setAdding(true);
    setActionError(null);
    try {
      const created = await createTodo(normalized);
      setTodos((prev) => [...prev, created]);
      setRevision((n) => n + 1);
      return true;
    } catch (err: unknown) {
      if (!isAbortError(err)) setActionError(toErrorMessage(err));
      return false;
    } finally {
      addingRef.current = false;
      setAdding(false);
    }
  }, []);

  /** PUT：切换完成状态，成功后用服务端返回的对象替换本地条目 */
  const toggleTodo = useCallback(
    (id: number) => {
      const target = todosRef.current.find((todo) => todo.id === id);
      if (target === undefined) return;
      runItemAction(id, async () => {
        const updated = await updateTodoApi(id, { completed: !target.completed });
        setTodos((prev) => prev.map((todo) => (todo.id === id ? updated : todo)));
        setRevision((n) => n + 1);
      });
    },
    [runItemAction],
  );

  /** DELETE：删除成功后按 id 过滤本地列表 */
  const removeTodo = useCallback(
    (id: number) => {
      runItemAction(id, async () => {
        await deleteTodoApi(id);
        setTodos((prev) => prev.filter((todo) => todo.id !== id));
        setRevision((n) => n + 1);
      });
    },
    [runItemAction],
  );

  /** PUT：修改文本，校验规则复用数据层 normalizeTodoText */
  const editTodo = useCallback(
    (id: number, text: string) => {
      const normalized = normalizeTodoText(text);
      if (normalized === null) {
        setActionError('任务内容需为 1~200 字且不能包含脚本标签');
        return;
      }
      runItemAction(id, async () => {
        const updated = await updateTodoApi(id, { text: normalized });
        setTodos((prev) => prev.map((todo) => (todo.id === id ? updated : todo)));
        setRevision((n) => n + 1);
      });
    },
    [runItemAction],
  );

  const moveTodo = useCallback((dragId: number, dropId: number) => {
    setTodos((prev) => moveTodoById(prev, dragId, dropId));
  }, []);

  return {
    todos,
    loading,
    error,
    reload: load,
    adding,
    pendingIds,
    actionError,
    revision,
    addTodo,
    toggleTodo,
    removeTodo,
    editTodo,
    moveTodo,
  };
}
