/**
 * App.tsx —— 应用外壳：路由运行环境 + 全局导航 + 页面匹配
 *
 * BrowserRouter 只包一次；导航放在 Routes 外，切页时不会被卸载。
 * 四个路由：/ → 首页，/todos → 任务管理，/archive → 归档演示页（W14 新增），* → 404 兜底。
 */

import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage';
import TodoPage from './pages/TodoPage';
import ArchivePage from './pages/ArchivePage';
import NotFoundPage from './pages/NotFoundPage';

/** NavLink 的当前页状态：由路由库提供，不手写判断 */
function navClass({ isActive }: { isActive: boolean }): string {
  return isActive ? 'nav-link active' : 'nav-link';
}

export default function App() {
  return (
    <BrowserRouter>
      <nav className="site-nav">
        <NavLink to="/" end className={navClass}>
          首页
        </NavLink>
        <NavLink to="/todos" className={navClass}>
          任务管理
        </NavLink>
        <NavLink to="/archive" className={navClass}>
          归档演示
        </NavLink>
      </nav>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/todos" element={<TodoPage />} />
        <Route path="/archive" element={<ArchivePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
