// Y-PHONE OS 端到端冒烟/回归测试（仅前端 + 本地 IndexedDB）
// 运行： node tests/e2e.mjs   （需先启动 dev server，默认 http://127.0.0.1:5174）
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:5174';
const SHOTS = path.resolve('docs/screenshots');
fs.mkdirSync(SHOTS, { recursive: true });

const results = [];
let failed = 0;
const consoleErrors = [];
let page;

async function shot(name, fullPage = true) {
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage });
}
async function step(name, fn) {
  const started = Date.now();
  try {
    await fn();
    results.push({ name, ok: true, ms: Date.now() - started });
    console.log(`  ✓ ${name} (${Date.now() - started}ms)`);
  } catch (e) {
    failed += 1;
    const msg = String(e?.message ?? e).split('\n').slice(0, 3).join(' | ');
    results.push({ name, ok: false, error: msg, ms: Date.now() - started });
    console.log(`  ✗ ${name}\n      ${msg}`);
    try { await page.screenshot({ path: path.join(SHOTS, `fail-${results.length}.png`), fullPage: true }); } catch { /* ignore */ }
  }
}
const msg = (text, timeout = 6000) => page.locator('.ant-message-notice-content').filter({ hasText: text }).first().waitFor({ state: 'visible', timeout });
const visibleText = (text, timeout = 7000) => page.getByText(text, { exact: false }).first().waitFor({ state: 'visible', timeout });

async function switchRole(name) {
  await page.locator('.user-chip').click();
  await page.locator('.ant-dropdown-menu-item').filter({ hasText: name }).first().click();
  await page.waitForTimeout(250);
}

const browser = await chromium.launch({ headless: true, channel: 'chrome' });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
page = await ctx.newPage();
page.on('pageerror', (e) => consoleErrors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(`console: ${m.text().slice(0, 300)}`); });

// 0. 清空本地数据库
await page.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded' });
await page.evaluate(() => new Promise((resolve) => {
  const req = indexedDB.deleteDatabase('keyval-store');
  req.onsuccess = req.onerror = req.onblocked = () => resolve(true);
}));
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForTimeout(800);

// 1. 登录页
await step('登录页渲染与品牌展示', async () => {
  await visibleText('登录工作台');
  const cards = await page.locator('.role-card').count();
  if (cards !== 6) throw new Error(`角色卡应为 6 张，实际 ${cards}`);
  if (!(await page.locator('.login-art img.wordmark').getAttribute('src')).includes('logo-white')) throw new Error('缺少白色品牌横版标识');
  await page.waitForFunction(() => { const img = document.querySelector('.login-art img.wordmark'); return img && img.complete && img.naturalWidth > 0; });
  await shot('01-login', false);
});

await step('错误密码拦截', async () => {
  await page.locator('#account').fill('chairman');
  await page.locator('#password').fill('wrong-pass');
  await page.getByRole('button', { name: /进入系统/ }).click();
  await visibleText('账号或密码不正确');
});

await step('点击身份卡自动填入并登录董事长', async () => {
  await page.locator('.role-card').filter({ hasText: '董事长' }).first().click();
  const acc = await page.locator('#account').inputValue();
  if (acc !== 'chairman') throw new Error(`账号自动填入错误：${acc}`);
  await page.getByRole('button', { name: /进入系统/ }).click();
  await page.waitForURL('**/portal', { timeout: 8000 });
  await visibleText('集团门户');
  await visibleText('五家成员企业');
});

// 2. 集团门户
await step('集团门户：KPI/公司版图/预警/需求基线', async () => {
  await page.waitForTimeout(500);
  const cards = await page.locator('.company-grid .company-card').count();
  if (cards !== 5) throw new Error(`公司卡片应为 5 张，实际 ${cards}`);
  await visibleText('年度累计营收');
  await visibleText('风险与预警');
  await visibleText('在办审批');
  await visibleText('功能条目总数（主索引）');
  const body = await page.locator('.portal-hero').innerText();
  if (!body.includes('513')) throw new Error('门户未展示 513 项功能基线');
  await shot('02-portal');
});

// 3. 战略驾驶舱
await step('驾驶舱：图表渲染与主体口径切换', async () => {
  await page.goto(`${BASE}/cockpit`);
  await visibleText('战略驾驶舱');
  await page.waitForFunction(() => document.querySelectorAll('canvas').length >= 6, null, { timeout: 8000 });
  await page.waitForTimeout(900);
  const dpr = await page.evaluate(() => document.querySelectorAll('canvas').length);
  if (dpr < 6) throw new Error('ECharts canvas 数量不足');
  const before = await page.locator('.metric-strip').innerText();
  await page.locator('.ant-segmented-item').filter({ hasText: '为峰国际' }).click();
  await page.waitForTimeout(700);
  const after = await page.locator('.metric-strip').innerText();
  if (before === after) throw new Error('切换主体后指标未变化');
  await visibleText('香港为峰国际有限公司');
  await shot('03-cockpit');
  await page.locator('.ant-segmented-item').filter({ hasText: '集团合并' }).click();
  await page.waitForTimeout(500);
  await shot('03b-cockpit-group');
});

// 4. 业务域 D03：新建草稿
await step('采购域：新建采购订单草稿（D03-M04）', async () => {
  await page.goto(`${BASE}/domain/D03`);
  await visibleText('供应商与采购管理');
  await visibleText('业务台账');
  await page.getByRole('button', { name: /新建采购单据/ }).click();
  await page.locator('#title').fill('采购订单 · 自动化测试板卡采购');
  await page.locator('.ant-modal .ant-select').first().click();
  await page.locator('.ant-select-item-option').filter({ hasText: '采购订单' }).first().click();
  await page.locator('#party').fill('自动化测试供应商');
  await page.locator('#amount').fill('12000');
  await page.locator('#owner').fill('测试员');
  await page.locator('#品名').fill('测试板卡 / SFP+ 光模块');
  await page.locator('#数量').fill('5 件');
  await page.getByRole('button', { name: '创建草稿' }).click();
  await msg('已创建');
  await page.locator('.ant-modal-wrap').waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
  await page.locator('.filter-bar input').first().fill('自动化测试');
  await page.waitForTimeout(400);
  const rows = await page.locator('.ant-table-tbody tr.ant-table-row').count();
  if (rows < 1) throw new Error('新草稿未出现在台账中');
  await visibleText('采购订单 · 自动化测试板卡采购');
});

// 5. 打开详情，提交审批
await step('采购域：打开详情抽屉并提交审批', async () => {
  await page.locator('.ant-table-tbody tr.ant-table-row').filter({ hasText: '自动化测试' }).first().click();
  await page.locator('.ant-drawer-content').waitFor({ state: 'visible', timeout: 5000 });
  await visibleText('采购订单 · 自动化测试板卡采购');
  await page.getByRole('button', { name: /提交审批/ }).click();
  await msg('已提交审批');
  await page.waitForTimeout(500);
  await visibleText('等待');
  await shot('04-drawer-pending', false);
  await page.locator('.ant-drawer-close').click();
  await page.waitForTimeout(300);
});

// 6. 切换财务总监，审批通过，检查联动
await step('切换财务总监：审批中心待办可见新单据', async () => {
  await switchRole('财务总监');
  await page.goto(`${BASE}/approvals`);
  await visibleText('审批中心');
  await page.locator('.ant-tabs-tab').filter({ hasText: '待我审批' }).click();
  await page.waitForTimeout(300);
  await page.locator('.filter-bar input').first().fill('自动化测试');
  await page.waitForTimeout(400);
  await visibleText('采购订单 · 自动化测试板卡采购');
});

await step('审批通过并触发联动（D04 入库通知 / D10 应付单）', async () => {
  await page.locator('.ant-table-tbody tr.ant-table-row').filter({ hasText: '自动化测试' }).first().click();
  await page.locator('.ant-drawer-content').waitFor({ state: 'visible', timeout: 5000 });
  await shot('05-approval-drawer', false);
  await page.getByRole('button', { name: /通过审批/ }).click();
  await msg('审批通过');
  await page.waitForTimeout(600);
  await visibleText('已通过');
  await page.locator('.ant-drawer-close').click();
  await page.waitForTimeout(300);
  await page.goto(`${BASE}/domain/D04`);
  await page.locator('.filter-bar input').first().fill('自动化测试');
  await page.waitForTimeout(400);
  await visibleText('入库通知 · 自动化测试板卡采购');
  await page.goto(`${BASE}/domain/D10`);
  await page.locator('.filter-bar input').first().fill('自动化测试');
  await page.waitForTimeout(400);
  await visibleText('应付单 · 自动化测试板卡采购');
  await shot('06-linkage-D10');
});

// 7. 持久化：刷新后仍保留身份与数据
await step('刷新页面：登录态、角色与新建/联动数据持久化（IndexedDB）', async () => {
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(900);
  await visibleText('财务税务');
  await visibleText('应付单 · 自动化测试板卡采购');
  const chip = await page.locator('.user-chip').innerText();
  if (!chip.includes('财务总监')) throw new Error('刷新后角色未保持');
  await page.goto(`${BASE}/domain/D03`);
  await page.locator('.filter-bar input').first().fill('自动化测试');
  await page.waitForTimeout(500);
  await visibleText('采购订单 · 自动化测试板卡采购');
  const rowText = await page.locator('.ant-table-tbody tr.ant-table-row').filter({ hasText: '自动化测试' }).first().innerText();
  if (!rowText.includes('已通过')) throw new Error('刷新后审批状态丢失');
});

// 8. 权限：财务总监无 D03 编辑权；采购经理无 D10 查看权
await step('权限边界：财务总监不可在采购域新建', async () => {
  await page.goto(`${BASE}/domain/D03`);
  const newBtn = page.getByRole('button', { name: /新建采购单据/ });
  if (!(await newBtn.isDisabled())) throw new Error('财务总监不应能新建采购单据');
});

await step('权限边界：采购经理访问财务域被拦截', async () => {
  await switchRole('采购经理');
  await page.goto(`${BASE}/domain/D10`);
  await visibleText('当前角色无权访问');
  await visibleText('采购经理');
  await shot('07-access-denied', false);
});

await step('权限边界：采购经理无法审批采购单据', async () => {
  await page.goto(`${BASE}/domain/D03`);
  await page.locator('.filter-bar input').first().fill('施耐德');
  await page.waitForTimeout(500);
  await page.locator('.ant-table-tbody tr.ant-table-row').first().click();
  await page.locator('.ant-drawer-content').waitFor({ state: 'visible', timeout: 5000 });
  const passBtn = await page.locator('.ant-drawer-content').getByRole('button', { name: /通过审批/ }).count();
  if (passBtn > 0) throw new Error('采购经理不应看到通过审批按钮');
  await page.locator('.ant-drawer-close').click();
  await page.waitForTimeout(300);
});

// 9. 系统管理员：只读校验
await step('权限边界：系统管理员采购域只读', async () => {
  await switchRole('系统管理员');
  await page.goto(`${BASE}/domain/D03`);
  await page.waitForTimeout(500);
  const newBtn = page.getByRole('button', { name: /新建采购单据/ });
  if (!(await newBtn.isDisabled())) throw new Error('系统管理员不应能新建采购单据');
});

// 10. 个人工作台
await step('个人工作台：身份权限与快捷入口', async () => {
  await page.goto(`${BASE}/workbench`);
  await visibleText('当前身份与权限边界');
  await visibleText('快捷入口');
  await page.waitForTimeout(300);
  await shot('08-workbench');
});

// 11. 一机一档
await step('一机一档：列表、详情与状态流转', async () => {
  await switchRole('董事长');
  await page.goto(`${BASE}/devices`);
  await visibleText('一机一档');
  await page.waitForTimeout(500);
  const rows = await page.locator('.ant-table-tbody tr.ant-table-row').count();
  if (rows < 5) throw new Error(`设备列表行数异常：${rows}`);
  await shot('09-devices');
  await page.locator('.ant-table-tbody tr.ant-table-row').filter({ hasText: 'WF-2612-0001' }).first().click();
  await page.locator('.ant-drawer-content').waitFor({ state: 'visible', timeout: 5000 });
  await visibleText('设备事件时间线');
  await page.locator('.ant-drawer-content').getByRole('button', { name: /变更为「维修中」/ }).click();
  await page.locator('.ant-modal-confirm').getByRole('button', { name: /确认变更/ }).click();
  await msg('已变更状态');
  await page.waitForTimeout(500);
  await shot('10-device-drawer', false);
  await page.locator('.ant-drawer-close').click();
  await page.waitForTimeout(300);
});

// 12. 公司架构
await step('公司架构：五家公司与详情', async () => {
  await page.goto(`${BASE}/companies`);
  await visibleText('公司架构');
  await page.waitForTimeout(400);
  const rows = await page.locator('.ant-table-tbody tr.ant-table-row').count();
  if (rows !== 5) throw new Error(`公司行数应为 5，实际 ${rows}`);
  await shot('11-companies');
  await page.locator('.ant-table-tbody tr.ant-table-row').filter({ hasText: '伟峰技术' }).first().click();
  await page.locator('.ant-drawer-content').waitFor({ state: 'visible', timeout: 5000 });
  await visibleText('业务职责');
  await page.locator('.ant-drawer-close').click();
  await page.waitForTimeout(300);
});

// 13. 股权穿透
await step('股权穿透：React Flow 图谱、节点详情与口径切换', async () => {
  await page.goto(`${BASE}/equity`);
  await visibleText('股权穿透');
  await page.locator('.react-flow__node').first().waitFor({ state: 'visible', timeout: 6000 });
  await page.waitForTimeout(700);
  const n = await page.locator('.react-flow__node').count();
  if (n < 8) throw new Error(`股权图节点数异常：${n}`);
  await shot('12-equity');
  await page.locator('.react-flow__node').filter({ hasText: '香港伟峰技术有限公司' }).first().click();
  await page.waitForTimeout(300);
  await visibleText('上层出资人');
  await page.getByRole('button', { name: '规划后股权' }).click();
  await page.waitForTimeout(700);
  await visibleText('员工持股平台');
  await shot('12b-equity-plan');
});

// 14. 需求地图
await step('需求地图：513 项基线、筛选与详情抽屉', async () => {
  await page.goto(`${BASE}/requirements`);
  await visibleText('需求地图');
  await visibleText('513 项功能基线');
  await page.waitForTimeout(400);
  const rows = await page.locator('.req-list .fn-row').count();
  if (rows < 8) throw new Error(`需求列表行数异常：${rows}`);
  await shot('13-requirements');
  await page.locator('.filter-bar input').first().fill('序列号');
  await page.waitForTimeout(500);
  const rows2 = await page.locator('.req-list .fn-row').count();
  if (rows2 < 1) throw new Error('需求搜索无结果');
  await page.locator('.req-list .fn-row').first().click();
  await page.locator('.ant-drawer-content').waitFor({ state: 'visible', timeout: 5000 });
  await visibleText('来源追溯');
  await page.locator('.ant-drawer-close').click();
});

// 15. 命令面板
await step('命令面板（Ctrl+K）跨模块跳转', async () => {
  await page.goto(`${BASE}/portal`);
  await page.waitForTimeout(400);
  await page.keyboard.press('Control+k');
  await page.waitForTimeout(400);
  const input = page.locator('.cmd-input input');
  await input.waitFor({ state: 'visible', timeout: 3000 });
  await input.fill('采购订单');
  await page.waitForTimeout(500);
  const items = page.locator('.cmd-item');
  if ((await items.count()) < 1) throw new Error('命令面板搜索无结果');
  await items.first().click();
  await page.waitForTimeout(500);
  if (!page.url().includes('/domain/') && !page.url().includes('/approvals')) throw new Error(`命令面板未跳转：${page.url()}`);
});

// 16. 退出登录
await step('退出登录回到登录页', async () => {
  // 命令面板跳转到了功能条目，会打开功能抽屉；先关闭抽屉再操作顶栏
  if (await page.locator('.ant-drawer-content').isVisible().catch(() => false)) {
    await page.locator('.ant-drawer-close').first().click();
    await page.waitForTimeout(450);
  }
  await page.locator('.user-chip').click();
  await page.locator('.ant-dropdown-menu-item').filter({ hasText: '退出登录' }).click();
  await page.waitForURL('**/login', { timeout: 5000 });
  await visibleText('登录工作台');
});

// 17. 移动端宽度基础渲染
await step('移动端 390×844：登录页与门户不溢出横向滚动', async () => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('.role-card').filter({ hasText: '董事长' }).first().click();
  await page.getByRole('button', { name: /进入系统/ }).click();
  await page.waitForURL('**/portal', { timeout: 8000 });
  await page.waitForTimeout(700);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (overflow > 4) throw new Error(`移动端出现横向溢出：${overflow}px`);
  await shot('14-mobile-portal');
  await page.locator('.menu-toggle').click();
  await page.waitForTimeout(400);
  await shot('14b-mobile-nav', false);
  await page.setViewportSize({ width: 1440, height: 900 });
});

await browser.close();

// 输出报告
const summary = { base: BASE, at: new Date().toISOString(), total: results.length, passed: results.length - failed, failed, consoleErrors, results };
fs.writeFileSync(path.join(SHOTS, '..', 'test-report.json'), JSON.stringify(summary, null, 2));
console.log(`\n===== 测试汇总 =====`);
console.log(`通过 ${summary.passed} / ${summary.total}，失败 ${failed}`);
if (consoleErrors.length) {
  console.log(`浏览器控制台错误 ${consoleErrors.length} 条：`);
  consoleErrors.slice(0, 12).forEach((e) => console.log('  - ' + e));
}
if (failed) process.exitCode = 1;
