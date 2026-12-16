/**
 * HomePage.tsx —— 应用首页
 *
 * 只做展示与入口跳转，不持有任何 Todo 状态：
 * 真正的业务状态在 TodoPage（V5.0 起从 Mock API 加载）。
 */

import { Link } from 'react-router-dom';

export default function HomePage() {
  return (
    <div className="home-page">
      <h1>Todo 列表 · V5.0 API 版</h1>
      <p className="home-desc">
        在 V4.0 多页面应用上对接课程 Mock API：任务列表与统计分别由独立 Hook
        请求 /api/todos 与 /api/stats，具备三态界面、取消与重试、写操作防重复。
      </p>
      <ul className="home-features">
        <li>API 层统一处理 network / http / business / parse 四类错误</li>
        <li>useTodos 与 useStats 各自独立，统计失败不影响任务列表</li>
        <li>POST / PUT / DELETE 防重复提交；筛选条件同步到 URL</li>
      </ul>
      <Link className="home-cta" to="/todos">
        进入任务管理
      </Link>
    </div>
  );
}
