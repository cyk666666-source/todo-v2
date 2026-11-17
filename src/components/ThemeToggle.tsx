/**
 * ThemeToggle.tsx —— 主题切换按钮：Context 的消费者之一
 *
 * 不接收任何 Props，theme / setTheme 直接从 Context 取，
 * 证明跨层级的数据不必经过中间的 TodoList 逐层传递。
 */

import { useTheme } from '../ThemeContext';

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  function handleToggle(): void {
    setTheme(theme === 'light' ? 'dark' : 'light');
  }

  return (
    <button id="theme-toggle" type="button" onClick={handleToggle}>
      {theme === 'light' ? '深色模式' : '浅色模式'}
    </button>
  );
}
