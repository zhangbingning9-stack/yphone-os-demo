import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { del as idbDel, get as idbGet, set as idbSet } from 'idb-keyval';
import type {
  ActivityItem, BizRecord, Company, Currency, Device, DeviceEvent, DeviceStatus, RecordHistory, RecordStatus, ScopeId,
} from '../types';
import { SEED_ACTIVITIES, SEED_COMPANIES, SEED_ROLES, companyById } from '../data/org';
import { DOMAIN_OPS, DOMAIN_META } from '../data/domains';
import { SEED_DEVICES, deviceNextSn } from '../data/devices';
import { NOTIFICATIONS } from '../data/org';
import { canApprove, canEdit, canView, roleByAccount } from '../lib/permissions';
import { nowDate, nowStamp, uid } from '../lib/format';

export const SEED_VERSION = 3;
const STORE_KEY = 'yphone-os-v1';

const idbStorage = {
  getItem: async (name: string) => (await idbGet(name)) ?? null,
  setItem: async (name: string, value: string) => { await idbSet(name, value); },
  removeItem: async (name: string) => { await idbDel(name); },
};

function moduleLabel(domainCode: string, moduleCode: string): string {
  return DOMAIN_OPS[domainCode]?.categories.find((c) => c.moduleCode === moduleCode)?.label ?? moduleCode;
}

function histFor(seed: Pick<BizRecord, 'owner' | 'date' | 'status' | 'domainCode'>): RecordHistory[] {
  const at = `${seed.date} 09:00`;
  const base: RecordHistory[] = [{ at, by: seed.owner, action: '创建', note: '演示数据初始化' }];
  if (seed.status === 'draft') return base;
  const approver = roleByAccount(SEED_ROLES.find((r) => r.id === (APPROVER_LOCAL[seed.domainCode] ?? 'chairman'))?.account)?.name ?? '审批人';
  const submitted: RecordHistory = { at: `${seed.date} 10:30`, by: seed.owner, action: '提交审批' };
  if (seed.status === 'pending') return [...base, submitted];
  if (seed.status === 'rejected') return [...base, submitted, { at: `${seed.date} 14:20`, by: approver, action: '审批驳回', note: '资料不完整，退回补充' }];
  const approved: RecordHistory = { at: `${seed.date} 15:00`, by: approver, action: '审批通过' };
  if (seed.status === 'approved') return [...base, submitted, approved];
  return [...base, submitted, approved, { at: `${seed.date} 16:30`, by: seed.owner, action: '办结归档' }];
}

const APPROVER_LOCAL: Record<string, string> = {
  D01: 'chairman', D02: 'chairman', D03: 'cfo', D04: 'purchaser', D05: 'sales', D06: 'engineer', D07: 'engineer',
  D08: 'sales', D09: 'chairman', D10: 'cfo', D11: 'chairman', D12: 'cfo', D13: 'chairman',
};

function buildSeedRecords(): BizRecord[] {
  const out: BizRecord[] = [];
  for (const [domainCode, cfg] of Object.entries(DOMAIN_OPS)) {
    for (const s of cfg.seeds) {
      const currency: Currency = companyById(s.companyId, SEED_COMPANIES)?.currency ?? 'CNY';
      out.push({
        ...s,
        id: `rec-${s.code}`,
        currency,
        history: histFor({ owner: s.owner, date: s.date, status: s.status, domainCode }),
        createdAt: `${s.date} 09:00`,
        updatedAt: `${s.date} 09:00`,
      });
    }
  }
  // 已通过的历史付款单自动核销对应采购订单（联动口径：付款审批通过 → 采购订单办结）。
  for (const r of out) {
    if (r.domainCode === 'D10' && r.status === 'approved' && r.payload?.['单据类型'] === '付款单' && r.payload?.settleFor) {
      const target = out.find((t) => t.code === r.payload!.settleFor);
      if (target && target.status === 'approved') {
        target.status = 'closed';
        target.history = [...target.history, { at: `${r.date} 15:30`, by: '系统联动', action: '付款完成 · 自动办结', note: `关联付款单 ${r.code}` }];
        target.links = [...(target.links ?? []), r.code];
        target.updatedAt = `${r.date} 15:30`;
      }
    }
  }
  return out;
}

export interface NewRecordInput {
  domainCode: string;
  moduleCode: string;
  title: string;
  party: string;
  amount: number;
  companyId: string;
  owner: string;
  date: string;
  note?: string;
  payload?: Record<string, string | number>;
}

interface AppState {
  hydrated: boolean;
  seedVersion: number;
  account: string | null;
  viewCompany: ScopeId;
  companies: Company[];
  records: BizRecord[];
  devices: Device[];
  activities: ActivityItem[];
  readNoticeIds: string[];
  // session
  login: (account: string, password: string) => boolean;
  logout: () => void;
  switchRole: (account: string) => void;
  setViewCompany: (id: ScopeId) => void;
  markNoticesRead: () => void;
  resetDemo: () => void;
  // records
  createRecord: (input: NewRecordInput) => BizRecord | null;
  updateRecord: (id: string, patch: Partial<BizRecord>) => boolean;
  deleteRecord: (id: string) => boolean;
  submitRecord: (id: string) => boolean;
  approveRecord: (id: string, note?: string) => boolean;
  rejectRecord: (id: string, note?: string) => boolean;
  // devices
  createDevice: (input: Omit<Device, 'id' | 'sn' | 'events'> & { sn?: string }) => Device | null;
  updateDevice: (id: string, patch: Partial<Device>, eventTitle?: string, note?: string) => boolean;
  changeDeviceStatus: (id: string, status: DeviceStatus, note?: string) => boolean;
  deleteDevice: (id: string) => boolean;
  // companies
  createCompany: (input: Company) => Company | null;
  updateCompany: (id: string, patch: Partial<Company>) => boolean;
}

function nextCode(domainCode: string, records: BizRecord[], date: string): string {
  const cfg = DOMAIN_OPS[domainCode];
  const ym = date.slice(2, 4) + date.slice(5, 7);
  const re = new RegExp(`^${cfg.prefix}-${ym}-(\\d+)$`);
  const seqs = records.filter((r) => re.test(r.code)).map((r) => Number(re.exec(r.code)![1]));
  const next = seqs.length ? Math.max(...seqs) + 1 : 1;
  return `${cfg.prefix}-${ym}-${String(next).padStart(3, '0')}`;
}

function insertRecord(records: BizRecord[], base: Omit<BizRecord, 'id' | 'code' | 'currency' | 'history' | 'createdAt' | 'updatedAt'> & { date: string; companyId: string }, by: string, at: string, seqRecords: BizRecord[] = records): BizRecord {
  const code = nextCode(base.domainCode, seqRecords, base.date);
  const currency: Currency = companyById(base.companyId, SEED_COMPANIES)?.currency ?? 'CNY';
  // 公司可能为自定义公司，优先取当前公司列表币种 → 在 createRecord 调用处重设。
  return {
    ...base,
    id: uid('rec-'),
    code,
    currency,
    history: [{ at, by, action: '系统联动 · 自动生成', note: `由上游单据触发` }],
    createdAt: at,
    updatedAt: at,
  };
}

const activity = (actor: string, action: string, target: string, domainCode?: string, companyId?: string, at = nowStamp()): ActivityItem => ({
  id: uid('act-'), at, actor, action, target, domainCode, companyId,
});

const DEVICE_FLOW: Record<string, DeviceStatus[]> = {
  '待检': ['在库', '维修中', '已报废'],
  '在库': ['待售', '维修中'],
  '待售': ['已售', '维修中'],
  '维修中': ['待售', '已报废'],
  '已售': [],
  '已报废': [],
};
export function nextDeviceStatuses(s: DeviceStatus): DeviceStatus[] {
  return DEVICE_FLOW[s] ?? [];
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      seedVersion: SEED_VERSION,
      account: null,
      viewCompany: 'GROUP',
      companies: SEED_COMPANIES,
      records: buildSeedRecords(),
      devices: SEED_DEVICES,
      activities: SEED_ACTIVITIES,
      readNoticeIds: [],

      login: (account, password) => {
        const role = SEED_ROLES.find((r) => r.account === account.trim() && r.password === password);
        if (!role) return false;
        set({ account: role.account, viewCompany: 'GROUP' });
        return true;
      },
      logout: () => set({ account: null, viewCompany: 'GROUP' }),
      switchRole: (account) => {
        const role = roleByAccount(account);
        if (!role) return;
        set({ account: role.account, viewCompany: 'GROUP' });
      },
      setViewCompany: (id) => set({ viewCompany: id }),
      markNoticesRead: () => set({ readNoticeIds: NOTIFICATIONS.map((n) => n.id) }),
      resetDemo: () => set((state) => ({
        seedVersion: SEED_VERSION,
        companies: SEED_COMPANIES,
        records: buildSeedRecords(),
        devices: SEED_DEVICES,
        activities: SEED_ACTIVITIES,
        readNoticeIds: [],
        viewCompany: 'GROUP',
        account: state.account,
      })),

      createRecord: (input) => {
        const state = get();
        const role = roleByAccount(state.account);
        if (!role || !canEdit(role, input.domainCode)) return null;
        const at = nowStamp();
        const code = nextCode(input.domainCode, state.records, input.date);
        const currency: Currency = companyById(input.companyId, state.companies)?.currency ?? 'CNY';
        const rec: BizRecord = {
          id: uid('rec-'),
          code,
          domainCode: input.domainCode,
          moduleCode: input.moduleCode,
          title: input.title,
          party: input.party,
          amount: input.amount || 0,
          currency,
          owner: input.owner || role.short,
          date: input.date,
          status: 'draft',
          companyId: input.companyId,
          note: input.note,
          payload: input.payload,
          history: [{ at, by: role.name, action: '创建', note: '新建草稿' }],
          createdAt: at,
          updatedAt: at,
        };
        set({ records: [rec, ...state.records], activities: [activity(role.name, '新建了', `${input.domainCode} · ${input.title}`, input.domainCode, input.companyId), ...state.activities].slice(0, 80) });
        return rec;
      },

      updateRecord: (id, patch) => {
        const state = get();
        const role = roleByAccount(state.account);
        const rec = state.records.find((r) => r.id === id);
        if (!role || !rec || rec.status !== 'draft' || !canEdit(role, rec.domainCode)) return false;
        const at = nowStamp();
        set({
          records: state.records.map((r) => (r.id === id ? { ...r, ...patch, id: r.id, code: r.code, status: 'draft', updatedAt: at, history: [...r.history, { at, by: role.name, action: '编辑草稿' }] } : r)),
          activities: [activity(role.name, '编辑了', `${rec.code} · ${patch.title ?? rec.title}`, rec.domainCode, rec.companyId), ...state.activities].slice(0, 80),
        });
        return true;
      },

      deleteRecord: (id) => {
        const state = get();
        const role = roleByAccount(state.account);
        const rec = state.records.find((r) => r.id === id);
        if (!role || !rec || rec.status !== 'draft' || !canEdit(role, rec.domainCode)) return false;
        set({
          records: state.records.filter((r) => r.id !== id),
          activities: [activity(role.name, '删除了草稿', `${rec.code} · ${rec.title}`, rec.domainCode, rec.companyId), ...state.activities].slice(0, 80),
        });
        return true;
      },

      submitRecord: (id) => {
        const state = get();
        const role = roleByAccount(state.account);
        const rec = state.records.find((r) => r.id === id);
        if (!role || !rec || rec.status !== 'draft' || !canEdit(role, rec.domainCode)) return false;
        const at = nowStamp();
        set({
          records: state.records.map((r) => (r.id === id ? { ...r, status: 'pending' as RecordStatus, updatedAt: at, history: [...r.history, { at, by: role.name, action: '提交审批' }] } : r)),
          activities: [activity(role.name, '提交了审批', `${rec.code} · ${rec.title}`, rec.domainCode, rec.companyId), ...state.activities].slice(0, 80),
        });
        return true;
      },

      approveRecord: (id, note) => {
        const state = get();
        const role = roleByAccount(state.account);
        const rec = state.records.find((r) => r.id === id);
        if (!role || !rec || rec.status !== 'pending' || !canApprove(role, rec.domainCode)) return false;
        const at = nowStamp();
        const approved: BizRecord = { ...rec, status: 'approved', updatedAt: at, history: [...rec.history, { at, by: role.name, action: '审批通过', note }] };
        let records = state.records.map((r) => (r.id === id ? approved : r));
        const newActs: ActivityItem[] = [activity(role.name, '审批通过了', `${rec.code} · ${rec.title}`, rec.domainCode, rec.companyId, at)];
        const created: BizRecord[] = [];
        const linked: string[] = [...(approved.links ?? [])];

        const makeLinked = (
          domainCode: string, moduleCode: string, title: string, party: string, amount: number, companyId: string,
          payload: Record<string, string | number>, note: string,
        ) => {
          const cfg = DOMAIN_OPS[domainCode];
          const seqRecords = [...records, ...created];
          const code = nextCode(domainCode, seqRecords, nowDate());
          const currency: Currency = companyById(companyId, state.companies)?.currency ?? 'CNY';
          const r: BizRecord = {
            id: uid('rec-'), code, domainCode, moduleCode, title, party, amount, currency, owner: role.short, date: nowDate(),
            status: 'draft', companyId, note, payload, sourceCode: rec.code, links: [],
            history: [{ at, by: role.name, action: '联动生成', note: `由 ${rec.code} 审批通过自动生成` }],
            createdAt: at, updatedAt: at,
          };
          created.push(r);
          linked.push(code);
          newActs.push(activity(role.name, '联动生成了', `${code} · ${title}`, domainCode, companyId, at));
        };

        if (rec.domainCode === 'D03' && rec.moduleCode === 'D03-M04') {
          makeLinked('D04', 'D04-M02', `入库通知 · ${rec.title.replace(/^采购订单\s*·\s*/, '')}`, rec.party, rec.amount, rec.companyId,
            { 仓库: '香港大埔仓', 来源: '采购到货', 关联采购: rec.code, 通知类型: '采购到货' },
            `采购订单 ${rec.code} 已审批通过，仓库据此收货、质检并上架。`);
          makeLinked('D10', 'D10-M03', `应付单 · ${rec.title.replace(/^采购订单\s*·\s*/, '')}`, rec.party, rec.amount, rec.companyId,
            { 单据类型: '应付单', 关联采购单: rec.code, 付款条件: String(rec.payload?.['付款条件'] ?? '按合同约定') },
            '采购订单审批通过自动生成应付单，待验收后办理付款。');
        }
        if (rec.domainCode === 'D05' && rec.moduleCode === 'D05-M04') {
          makeLinked('D04', 'D04-M03', `出库通知 · ${rec.title.replace(/^销售订单\s*·\s*/, '')}`, rec.party, rec.amount, rec.companyId,
            { 仓库: '香港大埔仓', 来源: '销售出库', 关联销售: rec.code, 通知类型: '销售出库' },
            `销售订单 ${rec.code} 已审批通过，仓库据此备货、出库并交付。`);
          makeLinked('D10', 'D10-M02', `应收单 · ${rec.title.replace(/^销售订单\s*·\s*/, '')}`, rec.party, rec.amount, rec.companyId,
            { 单据类型: '应收单', sourceSO: rec.code, 账期: String(rec.payload?.['账期'] ?? '按合同约定') },
            '销售订单审批通过自动生成应收单，按合同账期跟踪回款。');
        }
        if (rec.domainCode === 'D06') {
          makeLinked('D07', 'D07-M04', `维修工单 · ${rec.title.replace(/^售后工单\s*·\s*/, '')}`, rec.party, 0, rec.companyId,
            { 关联售后单: rec.code, 设备序列号: String(rec.payload?.['设备序列号'] ?? '待补录'), 故障: String(rec.payload?.['故障'] ?? rec.title), 优先级: '普通' },
            '售后工单审批通过自动派发维修工单至质量工程师。');
        }
        if (rec.domainCode === 'D10' && rec.payload?.['单据类型'] === '付款单' && typeof rec.payload?.settleFor === 'string') {
          const target = records.find((r) => r.code === rec.payload!.settleFor);
          if (target && target.status !== 'closed') {
            records = records.map((r) => (r.id === target.id ? {
              ...r, status: 'closed' as RecordStatus, updatedAt: at,
              links: [...(r.links ?? []), rec.code],
              history: [...r.history, { at, by: '系统联动', action: '付款完成 · 自动办结', note: `关联付款单 ${rec.code}` }],
            } : r));
            newActs.push(activity(role.name, '核销了', `${target.code} · 付款办结`, target.domainCode, target.companyId, at));
          }
        }
        if (rec.domainCode === 'D12' && rec.moduleCode === 'D12-M02') {
          makeLinked('D12', 'D12-M04', `项目执行计划 · ${rec.title.replace(/^项目立项\s*·\s*/, '')}`, rec.party, rec.amount, rec.companyId,
            { 关联立项: rec.code, 负责人: String(rec.payload?.['项目负责人'] ?? rec.owner), 周期: String(rec.payload?.['周期'] ?? '12 个月') },
            '项目立项审批通过后生成执行协作计划与里程碑。');
        }

        // 若下游含付款/收款单据，保持业务域“单据类型”一致。
        records = [...records.map((r) => (r.id === id ? { ...approved, links: linked, updatedAt: at } : r)), ...created];
        set({ records, activities: [...newActs, ...state.activities].slice(0, 80) });
        return true;
      },

      rejectRecord: (id, note) => {
        const state = get();
        const role = roleByAccount(state.account);
        const rec = state.records.find((r) => r.id === id);
        if (!role || !rec || rec.status !== 'pending' || !canApprove(role, rec.domainCode)) return false;
        const at = nowStamp();
        set({
          records: state.records.map((r) => (r.id === id ? { ...r, status: 'rejected' as RecordStatus, updatedAt: at, history: [...r.history, { at, by: role.name, action: '审批驳回', note: note || '退回修改' }] } : r)),
          activities: [activity(role.name, '驳回了', `${rec.code} · ${rec.title}`, rec.domainCode, rec.companyId), ...state.activities].slice(0, 80),
        });
        return true;
      },

      createDevice: (input) => {
        const state = get();
        const role = roleByAccount(state.account);
        if (!role || !(canEdit(role, 'D07') || canEdit(role, 'D04') || canEdit(role, 'D06'))) return null;
        const at = nowStamp();
        const sn = input.sn?.trim() || deviceNextSn(state.devices);
        const dev: Device = {
          ...input,
          id: uid('dev-'),
          sn,
          events: [{ at, title: '建档入库', by: role.short, note: input.note }],
        };
        set({
          devices: [dev, ...state.devices],
          activities: [activity(role.name, '新建了设备档案', `${dev.sn} · ${dev.name}`, 'D07', dev.companyId), ...state.activities].slice(0, 80),
        });
        return dev;
      },

      updateDevice: (id, patch, eventTitle, note) => {
        const state = get();
        const role = roleByAccount(state.account);
        const dev = state.devices.find((d) => d.id === id);
        if (!role || !dev || !(canEdit(role, 'D07') || canEdit(role, 'D04'))) return false;
        const at = nowStamp();
        const ev: DeviceEvent[] = eventTitle ? [{ at, title: eventTitle, by: role.short, note }] : [];
        set({
          devices: state.devices.map((d) => (d.id === id ? { ...d, ...patch, id: d.id, sn: d.sn, events: [...d.events, ...ev] } : d)),
          activities: [activity(role.name, '更新了设备档案', `${dev.sn} · ${patch.name ?? dev.name}`, 'D07', dev.companyId), ...state.activities].slice(0, 80),
        });
        return true;
      },

      changeDeviceStatus: (id, status, note) => {
        const state = get();
        const role = roleByAccount(state.account);
        const dev = state.devices.find((d) => d.id === id);
        if (!role || !dev || !(canEdit(role, 'D07') || canEdit(role, 'D04'))) return false;
        if (!nextDeviceStatuses(dev.status).includes(status) && status !== dev.status) return false;
        const at = nowStamp();
        set({
          devices: state.devices.map((d) => (d.id === id ? { ...d, status, events: [...d.events, { at, title: `${dev.status} → ${status}`, by: role.name, note }] } : d)),
          activities: [activity(role.name, '变更了设备状态', `${dev.sn} ${dev.status} → ${status}`, 'D07', dev.companyId), ...state.activities].slice(0, 80),
        });
        return true;
      },

      deleteDevice: (id) => {
        const state = get();
        const role = roleByAccount(state.account);
        const dev = state.devices.find((d) => d.id === id);
        if (!role || !dev || !canEdit(role, 'D07')) return false;
        set({
          devices: state.devices.filter((d) => d.id !== id),
          activities: [activity(role.name, '删除了设备档案', `${dev.sn} · ${dev.name}`, 'D07', dev.companyId), ...state.activities].slice(0, 80),
        });
        return true;
      },

      createCompany: (input) => {
        const state = get();
        const role = roleByAccount(state.account);
        if (!role || !canEdit(role, 'D01')) return null;
        if (!input.name.trim()) return null;
        const c: Company = { ...input, id: uid('C-'), code: input.code.trim() || `YPH-${state.companies.length + 1}` };
        set({
          companies: [...state.companies, c],
          activities: [activity(role.name, '新增了成员企业', c.name, 'D01', c.id), ...state.activities].slice(0, 80),
        });
        return c;
      },

      updateCompany: (id, patch) => {
        const state = get();
        const role = roleByAccount(state.account);
        const c = state.companies.find((x) => x.id === id);
        if (!role || !c || !canEdit(role, 'D01')) return false;
        set({
          companies: state.companies.map((x) => (x.id === id ? { ...x, ...patch, id: x.id } : x)),
          activities: [activity(role.name, '更新了公司档案', patch.name ?? c.name, 'D01', id), ...state.activities].slice(0, 80),
        });
        return true;
      },
    }),
    {
      name: STORE_KEY,
      version: 1,
      storage: createJSONStorage(() => idbStorage),
      partialize: (s) => ({
        seedVersion: s.seedVersion,
        account: s.account,
        viewCompany: s.viewCompany,
        companies: s.companies,
        records: s.records,
        devices: s.devices,
        activities: s.activities,
        readNoticeIds: s.readNoticeIds,
      }),
      onRehydrateStorage: () => (state) => {
        if (state && state.seedVersion !== SEED_VERSION) {
          state.resetDemo();
        }
        useAppStore.setState({ hydrated: true });
      },
    },
  ),
);

export { moduleLabel, DOMAIN_META };
export type { AppState };
