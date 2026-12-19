import type { ReactNode } from 'react';
import { Button, Tag } from 'antd';
import { LockOutlined, SwapOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import type { Priority, RecordStatus } from '../types';
import { STATUS_META, canView } from '../lib/permissions';
import { useAppStore } from '../store/useAppStore';
import { SEED_ROLES } from '../data/org';

export function PageHeader({ eyebrow, title, desc, chip, actions }: { eyebrow?: string; title: ReactNode; desc?: ReactNode; chip?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="page-head">
      <div style={{ minWidth: 0 }}>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}{chip}</h1>
        {desc && <p className="desc">{desc}</p>}
      </div>
      {actions && <div className="actions">{actions}</div>}
    </div>
  );
}

export function StatusPill({ status }: { status: RecordStatus }) {
  const m = STATUS_META[status];
  return (
    <span className="status-pill" style={{ color: m.color, background: m.bg }}>
      <i style={{ background: m.dot }} />{m.label}
    </span>
  );
}

export function PriorityTag({ p }: { p: Priority }) {
  return <span className={`prio-tag prio-${p}`}>{p}</span>;
}

export function AccessDenied({ title, hint }: { title?: string; hint?: string }) {
  const account = useAppStore((s) => s.account);
  const switchRole = useAppStore((s) => s.switchRole);
  const navigate = useNavigate();
  return (
    <div className="access-denied page-enter">
      <div className="lock"><LockOutlined /></div>
      <h3>{title ?? '当前角色无权访问该业务域'}</h3>
      <p>{hint ?? 'Y-PHONE OS 按岗位职责对业务域与操作进行隔离。可以切换演示角色查看对应权限范围，或返回集团门户。'}</p>
      <div className="row gap8" style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
        <Button className="btn-ink" icon={<SwapOutlined />} onClick={() => switchRole('chairman')}>切换到决策者视角</Button>
        <Button onClick={() => switchRole('admin')}>切换到系统管理员</Button>
        <Button onClick={() => navigate('/portal')}>返回集团门户</Button>
      </div>
      <div className="faint" style={{ marginTop: 18, fontSize: 11.5 }}>
        当前登录：{SEED_ROLES.find((r) => r.account === account)?.name ?? '—'} · 权限可在右上角头像菜单中切换
      </div>
    </div>
  );
}

/** 路由级业务域守卫。 */
export function DomainGuard({ domainCode, children }: { domainCode: string; children: ReactNode }) {
  const account = useAppStore((s) => s.account);
  const role = SEED_ROLES.find((r) => r.account === account);
  if (!role) return null;
  if (!canView(role, domainCode)) return <AccessDenied />;
  return <>{children}</>;
}

export function FieldLabel({ children }: { children: ReactNode }) {
  return <span className="faint" style={{ fontSize: 11, letterSpacing: '0.04em' }}>{children}</span>;
}

export function Kpi({ label, value, unit, sub, icon, tone }: { label: string; value: ReactNode; unit?: string; sub?: ReactNode; icon?: ReactNode; tone?: 'gold' | 'ink' }) {
  return (
    <div className={`kpi ${tone ?? ''}`}>
      {icon && <div className="k-icon">{icon}</div>}
      <div className="k-label">{label}</div>
      <div className="k-value">{value}{unit && <small>{unit}</small>}</div>
      {sub && <div className="k-sub">{sub}</div>}
    </div>
  );
}

export function SmallTag({ children, tone = 'default' }: { children: ReactNode; tone?: 'default' | 'gold' | 'green' | 'red' | 'blue' }) {
  const map: Record<string, { bg: string; c: string }> = {
    default: { bg: '#F3F0E8', c: '#6F6A5E' }, gold: { bg: '#FBF0D5', c: '#7A5200' }, green: { bg: '#E6F2EA', c: '#1C6B45' },
    red: { bg: '#FAE8E8', c: '#A31D22' }, blue: { bg: '#EAF0F6', c: '#3D5A80' },
  };
  const m = map[tone];
  return <Tag bordered={false} style={{ background: m.bg, color: m.c, margin: 0, fontSize: 11, borderRadius: 4 }}>{children}</Tag>;
}
