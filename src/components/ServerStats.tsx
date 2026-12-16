/**
 * ServerStats.tsx —— 服务端统计展示条（V5.0）
 *
 * 自己调用独立的 useStats Hook，与 TodoApp 的 useTodos 完全解耦：
 * /api/stats 失败只把本区域切换为错误态并提供重试，任务列表照常显示。
 */

import { useStats } from '../hooks/useStats';

export interface ServerStatsProps {
  /** 任务写操作成功后由父组件自增，触发重新拉取统计；不影响本组件与列表的错误隔离 */
  refreshKey?: number;
}

export default function ServerStats({ refreshKey = 0 }: ServerStatsProps) {
  const { stats, loading, error, reload } = useStats(refreshKey);

  if (loading) {
    return (
      <div id="server-stats" className="stats-bar">
        <span>服务端统计加载中…</span>
      </div>
    );
  }

  if (error !== null) {
    return (
      <div id="server-stats" className="stats-bar error">
        <span>服务端统计加载失败：{error}</span>
        <button id="stats-retry-btn" onClick={reload}>
          重试
        </button>
      </div>
    );
  }

  if (stats === null) return null;

  return (
    <div id="server-stats" className="stats-bar">
      <span>
        服务端统计：总计 {stats.total} / 进行中 {stats.active} / 已完成 {stats.completed}
      </span>
    </div>
  );
}
