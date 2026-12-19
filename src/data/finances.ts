// 战略驾驶舱演示数据：单位「万元」，以人民币折算口径展示；12 月为滚动预测。
export const MONTHS = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];

export const REVENUE: Record<string, number[]> = {
  'C-HUBEI': [280, 300, 320, 350, 360, 380, 340, 360, 390, 410, 420, 430],
  'C-INTL': [180, 190, 210, 220, 240, 250, 230, 240, 250, 270, 260, 280],
  'C-TECH': [60, 70, 80, 85, 90, 95, 90, 100, 105, 110, 110, 120],
  'C-RES': [20, 25, 30, 30, 35, 35, 40, 40, 45, 45, 50, 55],
  'C-GROUP': [15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15],
};
export const MARGIN: Record<string, number> = { 'C-HUBEI': 0.185, 'C-INTL': 0.23, 'C-TECH': 0.47, 'C-RES': 0.16, 'C-GROUP': 0.9 };
export const CASH: Record<string, number[]> = {
  'C-HUBEI': [30, 40, 42, 38, 48, 55, 30, 42, 60, 65, 70, 80],
  'C-INTL': [12, 15, 26, 12, 26, 25, 16, 20, 28, 31, 34, 40],
  'C-TECH': [5, 5, 6, 5, 6, 7, 6, 7, 8, 8, 9, 10],
  'C-RES': [2, 2, 2, 3, 3, 3, 2, 3, 3, 4, 4, 5],
  'C-GROUP': [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
};
export const TARGETS: Record<string, number> = { 'C-HUBEI': 4650, 'C-INTL': 3100, 'C-TECH': 1250, 'C-RES': 450, 'C-GROUP': 150 };
export const BACKLOG: Record<string, number> = { 'C-HUBEI': 1080, 'C-INTL': 690, 'C-TECH': 280, 'C-RES': 60, 'C-GROUP': 20 };
export const COMPANY_IDS = ['C-HUBEI', 'C-INTL', 'C-TECH', 'C-RES', 'C-GROUP'];

export const SEGMENTS = [
  { name: '通信设备', value: 46, color: '#EEAA01' },
  { name: '电力设备', value: 27, color: '#2A2C2B' },
  { name: 'IC 芯片', value: 17, color: '#B58A2B' },
  { name: '技术服务', value: 10, color: '#C9C1AE' },
];

export const AR_AGING = [
  { label: '0–30 天', value: 620 },
  { label: '31–60 天', value: 440 },
  { label: '61–90 天', value: 310 },
  { label: '91–180 天', value: 180 },
  { label: '180 天以上', value: 82 },
];
export const INV_AGING = [
  { label: '0–30 天', value: 430 },
  { label: '31–60 天', value: 380 },
  { label: '61–90 天', value: 245 },
  { label: '91–180 天', value: 190 },
  { label: '180 天以上', value: 108 },
];

export function sum(a: number[]): number {
  return a.reduce((x, y) => x + y, 0);
}

/** 将 'GROUP' 或单个主体转换为用于图表的数组；返回按月营收、毛利、现金与合计。 */
export function financeFor(companyId: string) {
  if (companyId === 'GROUP') {
    const revenue = MONTHS.map((_, i) => COMPANY_IDS.reduce((s, id) => s + REVENUE[id][i], 0));
    const grossProfit = MONTHS.map((_, i) => COMPANY_IDS.reduce((s, id) => s + REVENUE[id][i] * MARGIN[id], 0));
    const cash = MONTHS.map((_, i) => COMPANY_IDS.reduce((s, id) => s + CASH[id][i], 0));
    const target = COMPANY_IDS.reduce((s, id) => s + TARGETS[id], 0);
    const backlog = COMPANY_IDS.reduce((s, id) => s + BACKLOG[id], 0);
    return { revenue, grossProfit, cash, revenueTotal: sum(revenue), gpTotal: sum(grossProfit), cashTotal: sum(cash), target, backlog };
  }
  const revenue = REVENUE[companyId] ?? MONTHS.map(() => 0);
  const grossProfit = revenue.map((v) => v * (MARGIN[companyId] ?? 0));
  const cash = CASH[companyId] ?? MONTHS.map(() => 0);
  return {
    revenue,
    grossProfit,
    cash,
    revenueTotal: sum(revenue),
    gpTotal: sum(grossProfit),
    cashTotal: sum(cash),
    target: TARGETS[companyId] ?? 0,
    backlog: BACKLOG[companyId] ?? 0,
  };
}

/** 单个主体在集团营收中的占比（用于折算展示）。 */
export function revenueShare(companyId: string): number {
  if (companyId === 'GROUP') return 1;
  const total = COMPANY_IDS.reduce((s, id) => s + sum(REVENUE[id]), 0);
  return sum(REVENUE[companyId] ?? []) / total;
}

export function financeRank(): { id: string; revenue: number; gp: number; margin: number }[] {
  return COMPANY_IDS.map((id) => {
    const f = financeFor(id);
    return { id, revenue: f.revenueTotal, gp: f.gpTotal, margin: f.revenueTotal ? f.gpTotal / f.revenueTotal : 0 };
  }).sort((a, b) => b.revenue - a.revenue);
}
