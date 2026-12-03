/**
 * HomePage.tsx —— 应用首页
 *
 * 只做展示与入口跳转，不持有任何 Todo 状态：
 * 真正的业务状态在 TodoPage（挂载时从 localStorage 恢复）。
 */

import { Link } from 'react-router-dom';

export default function HomePage() {
  return (
    <div className="home-page">
      <h1>Todo 列表 · V4.0 RC</h1>
      <p className="home-desc">
        从单页面组件组织升级为多页面应用：路由负责页面结构，组件负责界面，
        localStorage 负责持久化。
      </p>
      <ul className="home-features">
        <li>首页 / 任务管理 / 404 兜底三个路由</li>
        <li>站内导航使用 Link 与 NavLink，不整页刷新</li>
        <li>主题与任务数据跨页面、跨刷新保留</li>
      </ul>
      <Link className="home-cta" to="/todos">
        进入任务管理
      </Link>
    </div>
  );
}
