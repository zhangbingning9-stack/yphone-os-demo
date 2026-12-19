import raw from './requirements.json';
import type { ReqData, ReqDomain, ReqFunction, ReqModule } from '../types';

export const REQ = raw as unknown as ReqData;
export const REQ_DOMAINS: ReqDomain[] = REQ.domains;
export const REQ_STATS = REQ.meta.stats;

export interface FlatFunction extends ReqFunction {
  domainCode: string;
  domainName: string;
  moduleName: string;
  moduleCode: string;
}

const seen = new Set<string>();
const flat: FlatFunction[] = [];
for (const d of REQ_DOMAINS) {
  for (const m of d.modules) {
    for (const f of m.functions) {
      if (seen.has(f.id)) continue;
      seen.add(f.id);
      flat.push({ ...f, domainCode: d.code, domainName: d.name, moduleName: m.name, moduleCode: m.code });
    }
  }
}
// 主表中有、模块树中未归属的少数功能，也纳入功能地图，确保 513 条基线不遗漏。
for (const f of REQ.functions) {
  if (seen.has(f.id)) continue;
  const m = /^(D\d+)/.exec(f.id);
  const dc = m ? m[1] : '';
  const dm = REQ_DOMAINS.find((x) => x.code === dc);
  seen.add(f.id);
  flat.push({ ...f, domainCode: dc, domainName: dm?.name ?? '未归属域', moduleName: '未归属模块', moduleCode: `${dc}-M00` });
}
export const ALL_FUNCTIONS: FlatFunction[] = flat;

export function domainReq(code: string): ReqDomain | undefined {
  return REQ_DOMAINS.find((d) => d.code === code);
}

export function moduleReq(domainCode: string, moduleCode: string): { module?: ReqModule; domain?: ReqDomain } {
  const domain = domainReq(domainCode);
  const module = domain?.modules.find((m) => m.code === moduleCode);
  return { module, domain };
}

export function moduleNameByCode(domainCode: string, moduleCode: string): string {
  return moduleReq(domainCode, moduleCode).module?.name ?? moduleCode;
}

/** 每个模块在当前前端的实现深度（如实标注，不把“需求登记”说成“已开发”）。 */
export type Coverage = 'demo' | 'ledger' | 'registry';
export interface CoverageInfo { level: Coverage; label: string; note: string }
export const COVERAGE_META: Record<Coverage, { label: string; color: string; bg: string; note: string }> = {
  demo: { label: '场景可演示', color: '#1C6B45', bg: '#E6F2EA', note: '专属页面与完整交互，含跨模块联动' },
  ledger: { label: '台账可操作', color: '#7A5200', bg: '#FBF0D5', note: '通用台账支持增删改查、审批与历史留痕' },
  registry: { label: '需求已登记', color: '#5A6570', bg: '#EDEFF1', note: '需求条目已完整入库、可检索；页面未逐一开发' },
};

const DEMO_MODULES = new Set<string>([
  'D01-M01', 'D01-M02', 'D01-M03', 'D01-M04', // 公司 / 股权 / 组织 / 权限
  'D03-M04', 'D04-M02', 'D04-M03', 'D05-M04', 'D06-M03', 'D07-M04', 'D07-M05', 'D10-M02', 'D10-M03', 'D12-M02',
  'D02-M01', 'D04-M01', 'D07-M01', // 有专属入口
  'D13-M01', 'D13-M02', 'D13-M03',
]);

export function coverageOf(moduleCode: string): CoverageInfo {
  if (DEMO_MODULES.has(moduleCode)) return { level: 'demo', ...COVERAGE_META.demo };
  // 有种子台账的模块视为“台账可操作”
  return { level: 'ledger', ...COVERAGE_META.ledger };
}
export function coverageOfFunction(f: Pick<ReqFunction, 'id' | 'priority'>): CoverageInfo {
  const m = f.id.slice(0, 6);
  return coverageOf(m);
}

export function searchFunctions(q: string, domainCode?: string, priority?: string, phase?: string): FlatFunction[] {
  const kw = q.trim().toLowerCase();
  return ALL_FUNCTIONS.filter((f) => {
    if (domainCode && f.domainCode !== domainCode) return false;
    if (priority && f.priority !== priority) return false;
    if (phase && f.phase !== phase) return false;
    if (!kw) return true;
    return `${f.id} ${f.name} ${f.brief} ${f.category} ${f.domainName} ${f.moduleName}`.toLowerCase().includes(kw);
  });
}
