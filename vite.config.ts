import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Vite 配置：React 插件 + dev server 端口 + /api 代理。
 * V5.0 起前端基址由 VITE_API_URL 决定：
 *   - 开发环境直接请求 http://localhost:8080/api（npm run mock）；
 *   - 生产环境请求同源 /api（server.mjs 同时托管静态资源与 Mock API）。
 * 这里的 proxy 仅作为把 VITE_API_URL 设为 /api 时的备用转发，目标固定为本地 Mock API。
 */
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
});
