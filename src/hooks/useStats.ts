/**
 * useStats.ts —— V5.0 服务端统计 Hook：独立对接 /api/stats
 *
 * 与 useTodos 完全独立：
 *   - 各自持有 State、AbortController、请求序号，互不读写；
 *   - stats 加载失败只影响统计条，任务列表照常显示；
 *   - 同样具备 loading / error / data 三态、可取消、可重试、防竞态。
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchStats, isAbortError, toErrorMessage } from '../api/todos';
import type { StatData } from '../api/todos';

export interface UseStatsResult {
  stats: StatData | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

export function useStats(refreshKey: unknown = null): UseStatsResult {
  const [stats, setStats] = useState<StatData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const seqRef = useRef(0);
  const controllerRef = useRef<AbortController | null>(null);

  const load = useCallback(() => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);

    void (async () => {
      try {
        const data = await fetchStats(controller.signal);
        if (controller.signal.aborted || seq !== seqRef.current) return;
        setStats(data);
      } catch (err: unknown) {
        if (isAbortError(err) || controller.signal.aborted || seq !== seqRef.current) {
          return;
        }
        setError(toErrorMessage(err));
      } finally {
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
  }, [load, refreshKey]);

  return { stats, loading, error, reload: load };
}
