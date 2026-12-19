export type Priority = 'P0' | 'P1' | 'P2';
export type Phase = '一期' | '二期' | '三期';

export interface ReqFunction {
  id: string;
  name: string;
  type: string;
  priority: Priority;
  phase: Phase;
  category: string;
  brief: string;
  input: string;
  output: string;
  acceptance: string;
  image: string;
  link: string;
  desc: string;
  descNote: string;
  role: string;
  source: { indexRow: number; moduleRow: number | null; requirementRow: number | null };
  match: string;
}

export interface ReqModule {
  code: string;
  name: string;
  domainCode: string;
  shortName: string;
  functions: ReqFunction[];
}

export interface ReqDomain {
  code: string;
  name: string;
  short: string;
  accent: string;
  modules: ReqModule[];
  priorityCounts: Record<string, number>;
  phaseCounts: Record<string, number>;
}

export interface ReqData {
  meta: {
    title: string;
    source: string;
    generatedAt: string;
    rule: string;
    stats: {
      sourceIndex: number;
      sourceModule: number;
      sourceRequirement: number;
      domains: number;
      modules: number;
      priority: Record<string, number>;
      phase: Record<string, number>;
      types: Record<string, number>;
      matched: number;
      indexOnly: number;
      legacyOnly: number;
      domainFunctionCounts: Record<string, number>;
      priorityPhase: Record<string, number>;
    };
  };
  domains: ReqDomain[];
  functions: ReqFunction[];
  legacyOnly: any[];
}

export type Currency = 'CNY' | 'HKD' | 'USD';
export type ScopeId = 'GROUP' | string;

export interface Company {
  id: string;
  code: string;
  shortName: string;
  name: string;
  level: string;
  category: string;
  region: string;
  currency: Currency;
  status: string;
  role: string;
  address: string;
  shareholding: string;
  remark?: string;
}

export interface RoleDef {
  id: string;
  account: string;
  password: string;
  name: string;
  short: string;
  desc: string;
  scope: string;
  viewDomains: 'all' | string[];
  editDomains: 'all' | string[];
  approveDomains: 'all' | string[];
  accent: string;
}

export type RecordStatus = 'draft' | 'pending' | 'approved' | 'rejected' | 'closed';

export interface RecordHistory {
  at: string;
  by: string;
  action: string;
  note?: string;
}

export interface BizRecord {
  id: string;
  code: string;
  domainCode: string;
  moduleCode: string;
  title: string;
  party: string;
  amount: number;
  currency: Currency;
  owner: string;
  date: string;
  status: RecordStatus;
  companyId: string;
  note?: string;
  payload?: Record<string, string | number>;
  sourceCode?: string;
  links?: string[];
  history: RecordHistory[];
  createdAt: string;
  updatedAt: string;
}

export type DeviceStatus = '待检' | '在库' | '待售' | '已售' | '维修中' | '已报废';
export type DeviceCategory = '通信设备' | '电力设备' | 'IC 芯片';

export interface DeviceEvent {
  at: string;
  title: string;
  by: string;
  note?: string;
}

export interface Device {
  id: string;
  sn: string;
  name: string;
  category: DeviceCategory;
  brand: string;
  model: string;
  grade: 'A' | 'A-' | 'B+' | 'B' | 'C' | 'D';
  score: number;
  status: DeviceStatus;
  companyId: string;
  location: string;
  cost: number;
  price: number;
  currency: Currency;
  receivedAt: string;
  source: string;
  events: DeviceEvent[];
  note?: string;
}

export interface ActivityItem {
  id: string;
  at: string;
  actor: string;
  action: string;
  target: string;
  domainCode?: string;
  companyId?: string;
}

export interface FieldDef {
  key: string;
  label: string;
  type?: 'text' | 'textarea' | 'number' | 'date' | 'select';
  options?: string[];
  required?: boolean;
  placeholder?: string;
  suffix?: string;
}

export interface DomainOpsConfig {
  ledgerLabel: string;
  ledgerDesc: string;
  entryLabel: string;
  prefix: string;
  titleLabel: string;
  titlePlaceholder: string;
  partyLabel: string;
  partyPlaceholder: string;
  amountLabel: string;
  categories: { moduleCode: string; label: string }[];
  extraFields?: FieldDef[];
  seeds: SeedRecord[];
}

export type SeedRecord = Omit<BizRecord, 'id' | 'currency' | 'history' | 'createdAt' | 'updatedAt'> &
  Partial<Pick<BizRecord, 'history' | 'createdAt' | 'updatedAt'>>;
