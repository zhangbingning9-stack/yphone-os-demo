import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// 本地开发和原测试默认 /；GitHub Actions 构建时设置为 /仓库名/。
const base = process.env.BASE_PATH || '/';

/** GitHub Pages 对未命中的前端路由返回 404；把它带回应用再由浏览器路由接管。 */
function spaFallback404(): Plugin {
  let outDir = resolve('dist');
  let resolvedBase = '/';

  return {
    name: 'yphone-spa-fallback-404',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
      resolvedBase = config.base;
    },
    closeBundle() {
      const baseWithSlash = resolvedBase.endsWith('/') ? resolvedBase : `${resolvedBase}/`;
      const html = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="robots" content="noindex" />
    <title>正在打开 Y-PHONE OS…</title>
    <script>
      (function () {
        var base = ${JSON.stringify(baseWithSlash)};
        // 保留完整路径，应用启动后从 ?redirect= 恢复，不丢失仓库子路径。
        location.replace(base + '?redirect=' + encodeURIComponent(location.pathname + location.search + location.hash));
      })();
    </script>
  </head>
  <body></body>
</html>
`;
      writeFileSync(resolve(outDir, '404.html'), html, 'utf8');
    },
  };
}

export default defineConfig({
  base,
  plugins: [react(), spaFallback404()],
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
  build: { chunkSizeWarningLimit: 1800 },
});
