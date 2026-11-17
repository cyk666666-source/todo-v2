/**
 * ThemeContext.tsx —— 跨层级主题：创建 → 提供 → 消费
 *
 * Provider 持有 theme，值通过 Context 直接到达深层组件，
 * 中间的 TodoList 不需要写任何 theme 属性（对照「回调穿透」看边界）。
 */

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { loadTheme, saveTheme } from './storage';
import type { Theme } from './storage';

interface ThemeContextValue {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

/** 默认值 null：找不到 Provider 时由 useTheme 抛错，避免静默拿到假主题 */
const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  // 惰性初始化：首次渲染前就把 localStorage 里的主题读好，避免先亮后暗
  const [theme, setTheme] = useState<Theme>(loadTheme);

  // 单 Effect：theme 变了才写 localStorage，并同步到 <html data-theme> 供 CSS 变量使用
  useEffect(() => {
    saveTheme(theme);
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // value 是对象：不缓存的话每次渲染都是新引用，所有消费者都会被安排重渲染
  const value = useMemo<ThemeContextValue>(() => ({ theme, setTheme }), [theme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** 消费入口：非空收窄后返回，调用方不用再判 null */
export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (ctx === null) throw new Error('useTheme 必须在 ThemeProvider 内使用');
  return ctx;
}
