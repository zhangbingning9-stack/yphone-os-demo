# Y-PHONE OS

永丰控股数字化管理系统的前端演示站点，基于 React、TypeScript、Vite、Ant Design 与 ECharts。

**在线体验：** <https://zhangbingning9-stack.github.io/yphone-os-demo/>

> 登录页提供 6 个演示身份卡片，点击即可自动填入账号，统一密码为 `123456`。这是纯前端演示项目，数据只保存在当前浏览器的 IndexedDB 中，不会向真实业务系统提交数据。

## 本地运行

```bash
npm ci
npm run dev
```

打开 <http://127.0.0.1:5173>。

## 构建


```bash
npm run build
npm run preview
```

本地构建默认使用根路径 `/`；GitHub Pages 工作流会以仓库名作为子路径（`/yphone-os-demo/`）构建，素材、路由和 404 回退都已适配。

## 自动部署

推送到 `main` 分支后，[`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) 会执行 `npm ci`、`npm run build` 并把 `dist` 发布到 GitHub Pages。也可以在 Actions 页面手动运行 `Deploy GitHub Pages`。

## 项目内容

- `src/`：集团门户、个人工作台、战略驾驶舱、审批中心、一机一档、公司架构、股权穿透、需求地图及业务域页面
- `public/brand/`：品牌标识与装饰图形
- `docs/`：需求追踪、数据口径说明与界面截图
- `scripts/extract_requirements.py`：需求清单提取脚本
- `tests/e2e.mjs`：Playwright 端到端冒烟测试

## 测试

```bash
BASE_URL=http://127.0.0.1:5174 node tests/e2e.mjs   # 使用本机已安装的 Google Chrome
```

- 测试脚本：`tests/e2e.mjs`（22 步，覆盖登录、门户、驾驶舱、业务域新建/审批/联动、IndexedDB 持久化、权限边界、一机一档、公司架构、股权穿透、需求地图、命令面板、移动端基础适配）。
- 最近一次结果：22 / 22 通过，0 失败，控制台错误 0；报告见 `docs/test-report.json`，截图见 `docs/screenshots/`。
- 开发服务器默认端口 5173；若本机 5173 被占用，可用 `npx vite --host 127.0.0.1 --port 5174 --strictPort` 并设置 `BASE_URL=http://127.0.0.1:5174`。

## 交付文档

- [交付说明](docs/交付说明.md)：启动方式、功能完成清单、测试结果、未完成事项与已知限制
- [数据冲突与处理依据](docs/数据冲突与处理依据.md)
- [需求追踪矩阵](docs/需求追踪矩阵.csv)
