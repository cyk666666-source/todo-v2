/**
 * NotFoundPage.tsx —— 404 兜底页
 *
 * 由 path="*" 命中；useLocation 只用于展示当前访问的错误路径。
 */

import { Link, useLocation } from 'react-router-dom';

export default function NotFoundPage() {
  const { pathname } = useLocation();

  return (
    <div className="not-found">
      <h1>404</h1>
      <p>
        页面不存在：<code>{pathname}</code>
      </p>
      <Link className="home-cta" to="/">
        返回首页
      </Link>
    </div>
  );
}
