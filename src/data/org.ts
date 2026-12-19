import type { Company, RoleDef, ActivityItem } from '../types';

export const DATA_DATE = '2026-12-18';
export const FX: Record<string, number> = { CNY: 1, HKD: 0.92, USD: 7.12 };
export const CURRENCY_SIGN: Record<string, string> = { CNY: '¥', HKD: 'HK$', USD: '$' };
export const CURRENCY_LABEL: Record<string, string> = { CNY: '人民币', HKD: '港币', USD: '美元' };

export const GROUP_COMPANY_ID = 'GROUP';
export const GROUP_VIEW: { id: string; shortName: string; name: string; scopeNote: string } = {
  id: 'GROUP',
  shortName: '集团合并',
  name: '永丰控股 · 全集团',
  scopeNote: '五家主体合并口径',
};

export const SEED_COMPANIES: Company[] = [
  {
    id: 'C-GROUP',
    code: 'YPH-HOLD',
    shortName: '永丰控股',
    name: '香港永丰控股有限公司',
    level: '一级',
    category: '股权投资类',
    region: '中国香港',
    currency: 'HKD',
    status: '运营中',
    role: '股权投资、股权管理、股权交易；负责全局战略规划、组织架构、经营管理、人力资源与财务薪酬。',
    address: '中国香港 · 中环',
    shareholding: '张自勇 100%',
    remark: '集团母公司，承担控股平台与管理服务职能。',
  },
  {
    id: 'C-HUBEI',
    code: 'HB-WF',
    shortName: '为峰通信',
    name: '湖北为峰通信科技有限公司',
    level: '二级',
    category: '贸易类',
    region: '中国大陆 · 湖北襄阳',
    currency: 'CNY',
    status: '运营中',
    role: '中国大陆范围内的产品采购、收集、检测、维修、翻新、包装、仓储、销售、交付及售后服务。',
    address: '湖北省襄阳市襄城区铁佛寺路 3 号上海公馆 11 号楼',
    shareholding: '张自勇 80% · 王选姣 20%',
    remark: '架构表备注：受贸易制裁、供应链脱钩和资本管制影响，外汇账户无法收取海外客户付款，各项业务基本处于暂停状态；公司保留人事关系，支付基本工资和福利保障。',
  },
  {
    id: 'C-INTL',
    code: 'HK-WFI',
    shortName: '为峰国际',
    name: '香港为峰国际有限公司',
    level: '二级',
    category: '贸易类',
    region: '中国香港',
    currency: 'HKD',
    status: '运营中',
    role: '中国大陆以外的产品采购、收集、测试、维修、翻新、包装与仓储；面向非制裁、非限制交易经济体的销售与交付。',
    address: '香港中环德辅道中 130-132 号大生银行大厦 1205 室',
    shareholding: '张自勇 100%',
    remark: '境外采购、销售与交付平台，承担集团境外业务的经营与服务。',
  },
  {
    id: 'C-TECH',
    code: 'HK-WFT',
    shortName: '伟峰技术',
    name: '香港伟峰技术有限公司',
    level: '二级',
    category: '服务类',
    region: '中国香港',
    currency: 'HKD',
    status: '运营中',
    role: '所有产品的技术与质量管理；检测、维修、翻新及售后服务；交付项目的安装、调试与维护；工程师培训、考核与使用。',
    address: '中国香港',
    shareholding: '永丰控股 65% · 曾宪伟 15% · 张自伟 10% · 贾志文 10%',
    remark: '总股本 3,000,000 股；2024 年在马来西亚注册的主体因股权纠纷已注销。',
  },
  {
    id: 'C-RES',
    code: 'HK-WFR',
    shortName: '伟峰资源',
    name: '伟峰资源有限公司',
    level: '二级',
    category: '生产与再生产类',
    region: '中国香港',
    currency: 'HKD',
    status: '筹建中',
    role: '各种通信设备、电力设备和 IC 芯片的回收、拆解与再利用；集团报废资产的合规合法拆解处理。',
    address: '中国香港',
    shareholding: '架构表未载明（待登记）',
    remark: '2024 年完成注册，尚未开户；股权结构在架构表中未载明，系统不做推断。',
  },
];

export const SEED_ROLES: RoleDef[] = [
  {
    id: 'chairman',
    account: 'chairman',
    password: '123456',
    name: '董事长 / 集团总经理',
    short: '决策者',
    desc: '全集团 13 个业务域；额度与权限不受限；可审批全部在办单据。',
    scope: '全域 · 全权限',
    viewDomains: 'all',
    editDomains: 'all',
    approveDomains: 'all',
    accent: '#EEAA01',
  },
  {
    id: 'cfo',
    account: 'cfo',
    password: '123456',
    name: '财务总监',
    short: '财务总监',
    desc: '查看全部业务域；管理 D01 治理、D10 财务税务资产与 D12 重大项目；审批采购、财务与项目单据。',
    scope: '全域查看 / 财务线管理',
    viewDomains: 'all',
    editDomains: ['D01', 'D10', 'D12'],
    approveDomains: ['D03', 'D10', 'D12'],
    accent: '#B58A2B',
  },
  {
    id: 'purchaser',
    account: 'purchaser',
    password: '123456',
    name: '采购经理',
    short: '采购经理',
    desc: 'D02 品牌产品、D03 采购、D04 仓储、D07 质量域可见；管理采购与仓储单据；审批仓储类单据（采购单据由财务总监审批）。',
    scope: '采购 · 仓储 · 供应商',
    viewDomains: ['D02', 'D03', 'D04', 'D07'],
    editDomains: ['D03', 'D04'],
    approveDomains: ['D04'],
    accent: '#4E5B4A',
  },
  {
    id: 'sales',
    account: 'sales',
    password: '123456',
    name: '销售经理',
    short: '销售经理',
    desc: 'D02 品牌产品、D04 仓储、D05 销售、D06 售后、D08 电商域可见；管理销售与电商；审批销售、电商单据。',
    scope: '销售 · 电商 · 客户',
    viewDomains: ['D02', 'D04', 'D05', 'D06', 'D08'],
    editDomains: ['D05', 'D08'],
    approveDomains: ['D05', 'D08'],
    accent: '#7A4A35',
  },
  {
    id: 'engineer',
    account: 'engineer',
    password: '123456',
    name: '质量工程师',
    short: '质量工程师',
    desc: 'D02 品牌产品、D04 仓储、D06 售后、D07 质量域可见；管理售后与质量单据；审批售后、质量类单据。',
    scope: '售后 · 检测 · 维修翻新',
    viewDomains: ['D02', 'D04', 'D06', 'D07'],
    editDomains: ['D06', 'D07'],
    approveDomains: ['D06', 'D07'],
    accent: '#4F5D75',
  },
  {
    id: 'admin',
    account: 'admin',
    password: '123456',
    name: '系统管理员',
    short: '系统管理员',
    desc: '查看全部业务域；管理 D01 系统与公司治理、D13 数据集成与智能配置；不参与业务审批。',
    scope: '治理配置 · 数据集成',
    viewDomains: 'all',
    editDomains: ['D01', 'D13'],
    approveDomains: [],
    accent: '#5B6470',
  },
];

export const STAFF = [
  { name: '王选姣', post: '湖北为峰通信 法人 / 董事长', extra: '—' },
  { name: '张自勇', post: '永丰控股 控股股东 / 董事长 / 总经理', extra: '可兼职：采购经理' },
  { name: '徐翔', post: '为峰通信 / 为峰国际 / 永丰控股 副总经理 · 采购总监', extra: '主管品牌产品、供应商采购、仓储包装物流' },
  { name: '张自伟', post: '永丰控股 / 为峰国际 副总经理 · 伟峰资源 股东', extra: '可兼职：工程师 / 香港仓储物流包装经理' },
  { name: '曾宪伟', post: '技术与质量 / 检测维修翻新及售后服务总监', extra: '伟峰资源 股东 / 总经理；可兼职工程师' },
  { name: '王真', post: '为峰通信 检测维修翻新经理 / 仓储包装物流经理', extra: '可兼职工程师' },
  { name: '蔡华丽', post: '永丰控股 财务总监 / 为峰通信、为峰国际 财务经理', extra: '可兼职：人力资源与薪酬总监 / 行政后勤总监' },
  { name: '胡红霞', post: '永丰控股 电商与全域渠道总监 / 为峰国际、为峰通信 采购经理', extra: '可兼职：工程师 / 电商 / 品牌 / 产品主管' },
  { name: '刘丽', post: '永丰控股 品牌与产品总监 / 为峰国际、为峰通信 采购经理', extra: '可兼职：电商 / 品牌 / 产品主管' },
  { name: '丁光艳', post: '永丰控股、为峰国际 采购主管 兼职会计 / 为峰通信 会计', extra: '可兼职：电商 / 品牌 / 产品主管' },
];

export interface StrategyNote {
  index: string;
  title: string;
  body: string;
  source: string;
}
export const STRATEGY_NOTES: StrategyNote[] = [
  {
    index: '01',
    title: '第二增长曲线：电力设备与 IC 芯片',
    body: '以通信设备主业积累的供应商与客户资源为支点，向电力设备、IC 芯片延伸；三类行业的客户与渠道高度关联。',
    source: '公司架构表 · 说明 2',
  },
  {
    index: '02',
    title: '组织效能：兼职、代管与 AB 角',
    body: '10 名员工通过兼职、代管和 AB 角承担跨主体、跨部门岗位；系统权限与流程需支持一人多岗、一岗多人。',
    source: '公司架构表 · 说明 3',
  },
  {
    index: '03',
    title: '一机一档，让每一台设备有据可查',
    body: '回收、检测、维修、翻新、仓储、销售与售后都围绕单台设备展开，一条序列号贯穿全生命周期。',
    source: '产品、质量与售后域需求',
  },
];

export interface EquityNode {
  id: string;
  label: string;
  kind: 'person' | 'entity' | 'pool';
  sub?: string;
  entityId?: string;
  x: number;
  y: number;
  muted?: boolean;
  featured?: boolean;
}
export interface EquityEdge {
  from: string;
  to: string;
  label: string;
  note?: string;
  dashed?: boolean;
  /** 标签相对连线条中点的像素偏移（用于避免标签互相重叠） */
  dx?: number;
  dy?: number;
}
export interface EquityDataset {
  id: 'current' | 'plan' | 'voting';
  label: string;
  note: string;
  nodes: EquityNode[];
  edges: EquityEdge[];
  summary: { label: string; value: string; note: string }[];
}

const shareholdersCurrent: EquityNode[] = [
  { id: 'p-zy', label: '张自勇', kind: 'person', sub: '自然人股东', x: 0, y: 0 },
  { id: 'p-wxj', label: '王选姣', kind: 'person', sub: '自然人股东', x: 175, y: 0 },
  { id: 'p-zc', label: '曾宪伟', kind: 'person', sub: '自然人股东', x: 350, y: 0 },
  { id: 'p-zw', label: '张自伟', kind: 'person', sub: '自然人股东', x: 525, y: 0 },
  { id: 'p-jz', label: '贾志文', kind: 'person', sub: '自然人股东', x: 700, y: 0 },
];
const entities = (): EquityNode[] => [
  { id: 'e-hold', label: '香港永丰控股有限公司', kind: 'entity', sub: '一级 · 股权投资类', entityId: 'C-GROUP', x: 0, y: 150, featured: true },
  { id: 'e-hubei', label: '湖北为峰通信科技有限公司', kind: 'entity', sub: '二级 · 贸易类', entityId: 'C-HUBEI', x: 0, y: 420 },
  { id: 'e-intl', label: '香港为峰国际有限公司', kind: 'entity', sub: '二级 · 贸易类', entityId: 'C-INTL', x: 204, y: 420 },
  { id: 'e-tech', label: '香港伟峰技术有限公司', kind: 'entity', sub: '二级 · 服务类', entityId: 'C-TECH', x: 408, y: 420 },
  { id: 'e-res', label: '伟峰资源有限公司', kind: 'entity', sub: '二级 · 生产与再生产类', entityId: 'C-RES', x: 612, y: 420, muted: true },
];

export const EQUITY_DATASETS: EquityDataset[] = [
  {
    id: 'current',
    label: '当前股权',
    note: '以公司架构表「目前股权状态」为准；伟峰资源在表中未载明股权，节点标为「待登记」，不连接任何股权线。',
    nodes: [...shareholdersCurrent, ...entities()],
    edges: [
      { from: 'p-zy', to: 'e-hold', label: '100%' },
      { from: 'p-zy', to: 'e-hubei', label: '80%' },
      { from: 'p-wxj', to: 'e-hubei', label: '20%' },
      { from: 'p-zy', to: 'e-intl', label: '100%', dx: 100 },
      { from: 'e-hold', to: 'e-tech', label: '65%' },
      { from: 'p-zc', to: 'e-tech', label: '15%' },
      { from: 'p-zw', to: 'e-tech', label: '10%' },
      { from: 'p-jz', to: 'e-tech', label: '10%' },
    ],
    summary: [
      { label: '永丰控股直接持股', value: '100%', note: '张自勇个人持股' },
      { label: '伟峰技术控股比例', value: '65%', note: '永丰控股 · 总股本 3,000,000 股' },
      { label: '架构表登记主体', value: '5 家', note: '4 家已载明股权 · 1 家待登记' },
    ],
  },
  {
    id: 'plan',
    label: '规划后股权',
    note: '以公司架构表「未来调整计划」为准：仅调整永丰控股股东层；子公司股权沿用当前登记口径。规划草案，尚未生效。',
    nodes: [
      { id: 'p-zy', label: '张自勇', kind: 'person', sub: '创始人 / 实际控制人', x: 0, y: 0 },
      { id: 'p-lp', label: '有限合伙人企业', kind: 'pool', sub: '员工持股平台 · 持股 10%', x: 160, y: 0 },
      { id: 'p-wxj', label: '王选姣', kind: 'person', sub: '持股 8% · 张自勇代持', x: 320, y: 0 },
      { id: 'p-zbn', label: '张秉宁', kind: 'person', sub: '持股 5% · 张自勇代持', x: 480, y: 0 },
      { id: 'p-pool', label: '预留池', kind: 'pool', sub: '持股 5% · 张自勇代持 · 员工年终奖', x: 640, y: 0 },
      { id: 'p-wzj', label: '王选姣', kind: 'person', sub: '自然人股东', x: 800, y: 0 },
      { id: 'p-zc', label: '曾宪伟', kind: 'person', sub: '自然人股东', x: 230, y: 165 },
      { id: 'p-zw', label: '张自伟', kind: 'person', sub: '自然人股东', x: 400, y: 165 },
      { id: 'p-jz', label: '贾志文', kind: 'person', sub: '自然人股东', x: 570, y: 165 },
      ...entities(),
    ],
    edges: [
      { from: 'p-zy', to: 'e-hold', label: '67%' },
      { from: 'p-lp', to: 'e-hold', label: '10%' },
      { from: 'p-wxj', to: 'e-hold', label: '8%' },
      { from: 'p-zbn', to: 'e-hold', label: '5%' },
      { from: 'p-pool', to: 'e-hold', label: '5%' },
      { from: 'p-zy', to: 'e-hubei', label: '80%' },
      { from: 'p-wzj', to: 'e-hubei', label: '20%' },
      { from: 'p-zy', to: 'e-intl', label: '100%', dx: 100 },
      { from: 'e-hold', to: 'e-tech', label: '65%' },
      { from: 'p-zc', to: 'e-tech', label: '15%' },
      { from: 'p-zw', to: 'e-tech', label: '10%' },
      { from: 'p-jz', to: 'e-tech', label: '10%' },
    ],
    summary: [
      { label: '张自勇持股', value: '67%', note: '原 100% · 让渡 33% 用于平台、代持与预留' },
      { label: '员工持股平台', value: '10%', note: '有限合伙人企业' },
      { label: '员工预留池', value: '5%', note: '由张自勇代持 · 用于员工年终奖' },
    ],
  },
  {
    id: 'voting',
    label: '规划后表决权',
    note: '「调整后的表决权」口径：张自勇 85% 表决权、有限合伙人企业 15% 表决权；其余登记股权的表决权安排未在表中载明，按原表保留为代持登记，不做推断。',
    nodes: [
      { id: 'p-zy', label: '张自勇', kind: 'person', sub: '表决权 85%', x: 20, y: 0, featured: true },
      { id: 'p-lp', label: '有限合伙人企业', kind: 'pool', sub: '表决权 15%', x: 240, y: 0 },
      { id: 'p-wxj', label: '王选姣 8%', kind: 'person', sub: '由张自勇代持 · 表决权未单列', x: 460, y: 135, muted: true },
      { id: 'p-zbn', label: '张秉宁 5%', kind: 'person', sub: '由张自勇代持 · 表决权未单列', x: 630, y: 135, muted: true },
      { id: 'p-pool', label: '预留池 5%', kind: 'pool', sub: '由张自勇代持 · 表决权未单列', x: 800, y: 135, muted: true },
      { id: 'e-hold', label: '香港永丰控股有限公司', kind: 'entity', sub: '一级 · 股权投资类', entityId: 'C-GROUP', x: 20, y: 270, featured: true },
      { id: 'e-hubei', label: '湖北为峰通信科技有限公司', kind: 'entity', sub: '二级 · 贸易类', entityId: 'C-HUBEI', x: 0, y: 420 },
      { id: 'e-intl', label: '香港为峰国际有限公司', kind: 'entity', sub: '二级 · 贸易类', entityId: 'C-INTL', x: 204, y: 420 },
      { id: 'e-tech', label: '香港伟峰技术有限公司', kind: 'entity', sub: '二级 · 服务类', entityId: 'C-TECH', x: 408, y: 420 },
      { id: 'e-res', label: '伟峰资源有限公司', kind: 'entity', sub: '二级 · 生产与再生产类', entityId: 'C-RES', x: 612, y: 420, muted: true },
    ],
    edges: [
      { from: 'p-zy', to: 'e-hold', label: '85% 表决权' },
      { from: 'p-lp', to: 'e-hold', label: '15% 表决权' },
      { from: 'e-hold', to: 'e-tech', label: '65%' },
      { from: 'p-zy', to: 'e-hubei', label: '80%' },
      { from: 'p-zy', to: 'e-intl', label: '100%', dx: 100 },
    ],
    summary: [
      { label: '张自勇表决权', value: '85%', note: '含代持与一致行动安排（以表为准）' },
      { label: '有限合伙人企业', value: '15%', note: '持股 10% · 表决权 15%' },
      { label: '分红权', value: '按持股', note: '张自勇 67% · 有限合伙 15% · 其余按登记比例' },
    ],
  },
];

export const SEED_ACTIVITIES: ActivityItem[] = [
  { id: 'a1', at: '2026-12-18T09:12:00', actor: '决策者', action: '通过采购订单', target: 'PO-2612-007 · 华为 MA5800 备件采购', domainCode: 'D03', companyId: 'C-INTL' },
  { id: 'a2', at: '2026-12-17T17:42:00', actor: '财务总监', action: '通过付款单', target: 'AP-2612-003 · 供应商 12 月货款结算', domainCode: 'D10', companyId: 'C-INTL' },
  { id: 'a3', at: '2026-12-17T15:08:00', actor: '采购经理', action: '提交采购订单', target: 'PO-2612-006 · 施耐德 UPS 备件采购', domainCode: 'D03', companyId: 'C-HUBEI' },
  { id: 'a4', at: '2026-12-17T11:30:00', actor: '销售经理', action: '提交销售订单', target: 'SO-2612-004 · 中兴 ZXR10 交换机批量订单', domainCode: 'D05', companyId: 'C-INTL' },
  { id: 'a5', at: '2026-12-16T16:20:00', actor: '质量工程师', action: '更新设备档案', target: 'YF-2612-011 · 维谛 NetSure 531 电源', domainCode: 'D07', companyId: 'C-TECH' },
  { id: 'a6', at: '2026-12-16T10:05:00', actor: '决策者', action: '通过项目立项', target: 'PRJ-2612-001 · IC 芯片检测重构产线', domainCode: 'D12', companyId: 'C-GROUP' },
];

export const NOTIFICATIONS = [
  { id: 'n1', title: '3 张采购订单等待审批', time: '今天 09:12', domain: 'D03' },
  { id: 'n2', title: '伟峰技术 · 商业登记证将于 2027-03-31 到期', time: '昨天 14:00', domain: 'D01' },
  { id: 'n3', title: '一机一档：4 台在库设备库龄超过 90 天', time: '昨天 09:30', domain: 'D04' },
  { id: 'n4', title: '需求基线 v12.15 已导入 513 项功能', time: '12 月 15 日', domain: 'D13' },
];

export const ALERTS = [
  { id: 'al1', level: 'high', title: '证照临期', detail: '伟峰技术商业登记证 · 2027-03-31 到期，剩 103 天', domain: 'D01', link: '/companies' },
  { id: 'al2', level: 'mid', title: '库龄预警', detail: '4 台在库设备库龄超过 90 天，占用资金约 HK$ 18.6 万', domain: 'D04', link: '/devices' },
  { id: 'al3', level: 'mid', title: '应收账龄', detail: '180 天以上应收约 82 万元，占应收余额 5.0%', domain: 'D10', link: '/domain/D10' },
  { id: 'al4', level: 'low', title: '需求基线冲突', detail: '《模块管理》《需求描述》对售后域口径不一致，已按索引 13 域收敛并留痕', domain: 'D13', link: '/requirements' },
];

export function companyById(id: string, companies: Company[]): Company | undefined {
  return companies.find((c) => c.id === id);
}
