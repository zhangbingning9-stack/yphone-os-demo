import type { Device, DeviceStatus } from '../types';
import { DATA_DATE } from './org';
import type { ScopeId } from '../types';

/** 服务型主体（伟峰技术）的一机一档演示数据。所有金额单位为设备原币种。 */
const e = (at: string, title: string, by: string, note?: string) => ({ at, title, by, note });

export const DEVICE_STATUSES: DeviceStatus[] = ['待检', '在库', '待售', '已售', '维修中', '已报废'];
export const DEVICE_GRADES = ['A', 'A-', 'B+', 'B', 'C'];

export const SEED_DEVICES: Device[] = [
  {
    id: 'DEV-0001', sn: 'WF-2612-0001', name: '华为 CloudEngine S6730 交换机', category: '通信设备', brand: 'HUAWEI', model: 'S6730-H48X6C', grade: 'A-', score: 92,
    status: '待售', companyId: 'C-TECH', location: '香港大埔仓', cost: 5200, price: 7800, currency: 'HKD', receivedAt: '2026-11-04', source: '采购入库 PO-2612-002',
    events: [e('2026-11-04 10:20', '到货签收', '仓库'), e('2026-11-05 09:40', '外观检测 · A-', '曾宪伟', '面板轻微使用痕迹，端口完整'), e('2026-11-05 14:10', '检测合格 · 92 分', '曾宪伟'), e('2026-11-06 11:00', '上架待售', '仓库')],
  },
  {
    id: 'DEV-0002', sn: 'WF-2612-0002', name: '中兴 ZXR10 5960 交换机', category: '通信设备', brand: 'ZTE', model: 'ZXR10 5960-64DL', grade: 'B', score: 84,
    status: '维修中', companyId: 'C-TECH', location: '香港大埔仓', cost: 3800, price: 6200, currency: 'HKD', receivedAt: '2026-11-02', source: '采购入库 PO-2612-002',
    events: [e('2026-11-02 15:00', '到货签收', '仓库'), e('2026-11-03 10:10', '检测不合格 · 2 号电源模块异常', '曾宪伟'), e('2026-11-03 16:30', '转维修工单 QC-2612-002', '曾宪伟')],
    note: '待更换电源模块，维修费用待报价。',
  },
  {
    id: 'DEV-0003', sn: 'WF-2612-0003', name: '华为 OptiX OSN 9800 光传输设备', category: '通信设备', brand: 'HUAWEI', model: 'OSN 9800 U16', grade: 'A', score: 96,
    status: '已售', companyId: 'C-TECH', location: '在途 · 待交付', cost: 15800, price: 23600, currency: 'HKD', receivedAt: '2026-10-18', source: '香港仓储调拨',
    events: [e('2026-10-18 09:00', '到货签收', '仓库'), e('2026-10-19 11:20', '检测合格 · 96 分', '曾宪伟'), e('2026-10-22 10:00', '上架待售', '仓库'), e('2026-11-20 15:40', '销售出库 · SO-2612-001', '仓库', '买方：香港电讯设备贸易有限公司')],
  },
  {
    id: 'DEV-0004', sn: 'WF-2612-0004', name: '台达 UPS 电源模块', category: '电力设备', brand: 'DELTA', model: 'Modulon DPH 75kVA', grade: 'B+', score: 88,
    status: '待检', companyId: 'C-TECH', location: '香港大埔仓', cost: 6500, price: 9800, currency: 'HKD', receivedAt: '2026-12-16', source: '采购入库 PO-2612-003',
    events: [e('2026-12-16 16:10', '到货签收', '仓库', '待检测排期')],
  },
  {
    id: 'DEV-0005', sn: 'WF-2612-0005', name: '德州仪器 DLP 投影光机模组', category: 'IC 芯片', brand: 'TI', model: 'DLP660TE', grade: 'A', score: 95,
    status: '待售', companyId: 'C-TECH', location: '香港资源处理点', cost: 1800, price: 3100, currency: 'HKD', receivedAt: '2026-12-01', source: '伟峰资源调拨',
    events: [e('2026-12-01 10:00', '到货签收', '仓库'), e('2026-12-02 14:30', '检测合格 · 95 分', '王真'), e('2026-12-03 09:20', '上架待售', '仓库'), e('2026-12-15 11:40', '价格调整 2800 → 3100', '张自伟', '按同类品近期成交价上调')],
  },
  {
    id: 'DEV-0006', sn: 'WF-2612-0006', name: '爱立信 RAN 基带单元', category: '通信设备', brand: 'ERICSSON', model: 'Baseband 6630', grade: 'B+', score: 87,
    status: '在库', companyId: 'C-TECH', location: '襄阳铁佛寺仓', cost: 4200, price: 6500, currency: 'CNY', receivedAt: '2026-09-12', source: '历史采购批次',
    events: [e('2026-09-12 09:30', '到货签收', '仓库'), e('2026-09-13 15:00', '检测合格 · 87 分', '曾宪伟', '已入在库位 A-03，暂不定价'),
      e('2026-11-30 10:00', '库龄提醒 · 已 79 天', '系统', '建议启动调拨或促销评估')],
    note: '襄阳仓在库，出口需另行安排调拨至香港。',
  },
  {
    id: 'DEV-0007', sn: 'WF-2612-0007', name: '施耐德配电柜框架断路器', category: '电力设备', brand: 'SCHNEIDER', model: 'MasterPact MTZ2', grade: 'B', score: 82,
    status: '待售', companyId: 'C-TECH', location: '香港大埔仓', cost: 7600, price: 11200, currency: 'HKD', receivedAt: '2026-11-18', source: '采购入库 PO-2612-004',
    events: [e('2026-11-18 10:30', '到货签收', '仓库'), e('2026-11-19 11:00', '检测合格 · 82 分', '王真'), e('2026-11-20 09:30', '上架待售', '仓库')],
  },
  {
    id: 'DEV-0008', sn: 'WF-2612-0008', name: '华为 MA5800 光接入 OLT', category: '通信设备', brand: 'HUAWEI', model: 'MA5800-X17', grade: 'A-', score: 90,
    status: '已售', companyId: 'C-TECH', location: '已交付', cost: 9400, price: 14200, currency: 'HKD', receivedAt: '2026-10-08', source: '采购入库 PO-2612-002',
    events: [e('2026-10-08 09:00', '到货签收', '仓库'), e('2026-10-09 10:00', '检测合格 · 90 分', '曾宪伟'), e('2026-11-22 13:30', '销售出库 · SO-2612-002', '仓库', '买方：香港电讯设备贸易有限公司')],
  },
  {
    id: 'DEV-0009', sn: 'WF-2612-0009', name: '英飞凌 IGBT 功率模块', category: 'IC 芯片', brand: 'INFINEON', model: 'FF1200R12IE5', grade: 'A', score: 93,
    status: '在库', companyId: 'C-TECH', location: '香港大埔仓', cost: 2200, price: 3600, currency: 'HKD', receivedAt: '2026-12-10', source: '采购入库 PO-2612-008',
    events: [e('2026-12-10 10:00', '到货签收', '仓库'), e('2026-12-10 16:40', '检测合格 · 93 分', '王真', '供应商到货即检')],
  },
  {
    id: 'DEV-0010', sn: 'WF-2612-0010', name: '旧款直流电源模块（报废）', category: '电力设备', brand: 'EMERSON', model: 'R48-5800A', grade: 'C', score: 41,
    status: '已报废', companyId: 'C-TECH', location: '香港资源处理点', cost: 300, price: 0, currency: 'HKD', receivedAt: '2026-08-02', source: '历史库存清理',
    events: [e('2026-08-02 09:00', '到货签收', '仓库'), e('2026-08-03 10:00', '检测不合格 · 41 分', '曾宪伟'), e('2026-10-15 14:00', '报废处置审批通过', '董事长', '按残值移交资源处理')],
    note: '不可再销售，留档用于质量追溯。',
  },
];

export function deviceScopeLabel(id: ScopeId): string {
  if (id === 'GROUP') return '全集团';
  const map: Record<string, string> = { 'C-HUBEI': '为峰通信', 'C-INTL': '为峰国际', 'C-TECH': '伟峰技术', 'C-RES': '伟峰资源', 'C-GROUP': '永丰控股' };
  return map[id] ?? id;
}

export function deviceNextSn(devices: Device[]): string {
  const prefix = 'WF-2612-';
  let max = 0;
  for (const d of devices) {
    const m = /^WF-\d{4}-(\d+)$/.exec(d.sn);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `${prefix}${String(max + 1).padStart(4, '0')}`;
}

export { DATA_DATE };
