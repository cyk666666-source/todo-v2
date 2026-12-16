/**
 * dev-api.mjs —— 本地开发用 Mock API 服务器（npm run mock）
 *
 * 默认监听 8080，对应 .env.development 里的 VITE_API_URL=http://localhost:8080/api。
 * 因为 Vite dev server（5173）与它不同源，mock-api.mjs 在所有响应上带了 CORS 头。
 */

import http from 'node:http';
import { handleApiRequest } from './mock-api.mjs';

const port = Number(process.env.PORT) || 8080;

const server = http.createServer((req, res) => {
  handleApiRequest(req, res).catch(() => {
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end('{"error":"Mock API 未捕获异常"}');
    }
  });
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Mock API 已启动：http://localhost:${port}/api/todos`);
  console.log(`服务端统计：http://localhost:${port}/api/stats`);
});
