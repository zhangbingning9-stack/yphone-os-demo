import { SEED_ROLES } from '../data/org';
import type { RecordStatus, RoleDef } from '../types';

export function roleByAccount(account: string | null | undefined): RoleDef | undefined {
  return SEED_ROLES.find((r) => r.account === account);
}

export function allowed(list: 'all' | string[], value: string): boolean {
  return list === 'all' || list.includes(value);
}

export function canView(role: RoleDef | undefined, domainCode: string): boolean {
  return !!role && allowed(role.viewDomains, domainCode);
}
export function canEdit(role: RoleDef | undefined, domainCode: string): boolean {
  return !!role && allowed(role.editDomains, domainCode);
}
export function canApprove(role: RoleDef | undefined, domainCode: string): boolean {
  return !!role && allowed(role.approveDomains, domainCode);
}

/** 每个业务域的法定审批角色（演示口径）。 */
export const APPROVER_BY_DOMAIN: Record<string, string> = {
  D01: 'chairman', D02: 'chairman', D03: 'cfo', D04: 'purchaser', D05: 'sales', D06: 'engineer', D07: 'engineer',
  D08: 'sales', D09: 'chairman', D10: 'cfo', D11: 'chairman', D12: 'cfo', D13: 'chairman',
};
export function approverOf(domainCode: string): string {
  return APPROVER_BY_DOMAIN[domainCode] ?? 'chairman';
}
export function approverName(domainCode: string): string {
  return SEED_ROLES.find((r) => r.id === approverOf(domainCode))?.name ?? '董事长 / 集团总经理';
}

export const STATUS_META: Record<RecordStatus, { label: string; color: string; bg: string; dot: string }> = {
  draft: { label: '草稿', color: '#6F6A5E', bg: '#F1EEE5', dot: '#9B9587' },
  pending: { label: '待审批', color: '#8A5A00', bg: '#FBF0D5', dot: '#EEAA01' },
  approved: { label: '已通过', color: '#1C6B45', bg: '#E6F2EA', dot: '#2E8B57' },
  rejected: { label: '已驳回', color: '#A01A20', bg: '#FAE8E8', dot: '#C4121B' },
  closed: { label: '已办结', color: '#45413A', bg: '#EAE6DC', dot: '#6F6A5E' },
};

/** 当前角色能看到的页面级权限（非业务域）。 */
export function canAccessPage(role: RoleDef | undefined, page: 'devices' | 'companies' | 'equity' | 'requirements' | 'approvals' | 'cockpit' | 'portal' | 'workbench'): boolean {
  if (!role) return false;
  if (page === 'devices') return role.viewDomains === 'all' || ['D02', 'D04', 'D06', 'D07'].some((d) => allowed(role.viewDomains, d));
  if (page === 'companies' || page === 'equity') return role.viewDomains === 'all' || allowed(role.viewDomains, 'D01');
  return true;
}
