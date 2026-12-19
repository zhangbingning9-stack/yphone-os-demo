import { useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { App, Badge, Button, Dropdown, Input, Modal, Popconfirm, Popover, Select, Tooltip } from 'antd';
import {
  ApartmentOutlined, AppstoreOutlined, BankOutlined, BellOutlined, BranchesOutlined, CheckOutlined, CloseOutlined, CrownOutlined,
  DashboardOutlined, EyeOutlined, FileSearchOutlined, FundProjectionScreenOutlined, IdcardOutlined, LaptopOutlined, LockOutlined,
  LogoutOutlined, MenuOutlined, ReloadOutlined, SearchOutlined, SafetyCertificateOutlined, SwapOutlined, UnorderedListOutlined,
} from '@ant-design/icons';
import type { ReactNode } from 'react';
import { useAppStore } from '../store/useAppStore';
import { SEED_ROLES, NOTIFICATIONS } from '../data/org';
import { REQ_DOMAINS, ALL_FUNCTIONS } from '../data/req';
import { canApprove, allowed } from '../lib/permissions';
import { DOMAIN_OPS } from '../data/domains';
import { brandAsset } from '../lib/brand';

const DOMAIN_SHORT: Record<string, string> = {
  D01: '公司治理', D02: '品牌产品', D03: '采购管理', D04: '仓储运输', D05: '销售管理', D06: '售后服务', D07: '质量技术',
  D08: '电商渠道', D09: '人力资源', D10: '财务税务', D11: '行政后勤', D12: '项目管理', D13: '数据智能',
};

const MAIN_NAV: { path: string; label: string; icon: ReactNode }[] = [
  { path: '/portal', label: '集团门户', icon: <AppstoreOutlined /> },
  { path: '/workbench', label: '个人工作台', icon: <IdcardOutlined /> },
  { path: '/cockpit', label: '战略驾驶舱', icon: <FundProjectionScreenOutlined /> },
];

const PLATFORM_NAV: { path: string; label: string; icon: ReactNode }[] = [
  { path: '/approvals', label: '审批中心', icon: <SafetyCertificateOutlined /> },
  { path: '/devices', label: '一机一档', icon: <LaptopOutlined /> },
  { path: '/companies', label: '公司架构', icon: <BankOutlined /> },
  { path: '/equity', label: '股权穿透', icon: <BranchesOutlined /> },
  { path: '/requirements', label: '需求地图', icon: <FileSearchOutlined /> },
];

export default function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const { message, modal } = App.useApp();
  const account = useAppStore((s) => s.account);
  const viewCompany = useAppStore((s) => s.viewCompany);
  const companies = useAppStore((s) => s.companies);
  const records = useAppStore((s) => s.records);
  const devices = useAppStore((s) => s.devices);
  const readNoticeIds = useAppStore((s) => s.readNoticeIds);
  const switchRole = useAppStore((s) => s.switchRole);
  const setViewCompany = useAppStore((s) => s.setViewCompany);
  const markNoticesRead = useAppStore((s) => s.markNoticesRead);
  const resetDemo = useAppStore((s) => s.resetDemo);
  const logout = useAppStore((s) => s.logout);

  const [cmdOpen, setCmdOpen] = useState(false);
  const [q, setQ] = useState('');
  const [sideOpen, setSideOpen] = useState(false);

  const role = SEED_ROLES.find((r) => r.account === account);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setCmdOpen(true); }
      if (e.key === 'Escape') setCmdOpen(false);
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  useEffect(() => { setSideOpen(false); }, [location.pathname]);

  const pendingMine = useMemo(() => records.filter((r) => r.status === 'pending' && role && canApprove(role, r.domainCode)).length, [records, role]);
  const unread = NOTIFICATIONS.filter((n) => !readNoticeIds.includes(n.id)).length;

  if (!account || !role) return <Navigate to="/login" replace />;

  const title = (() => {
    const p = location.pathname;
    if (p.startsWith('/domain/')) {
      const code = p.split('/')[2];
      const d = REQ_DOMAINS.find((x) => x.code === code);
      return `业务域 · ${d?.name ?? code}`;
    }
    return [...MAIN_NAV, ...PLATFORM_NAV].find((n) => p.startsWith(n.path))?.label ?? '集团门户';
  })();

  const go = (path: string) => { navigate(path); setCmdOpen(false); setQ(''); };

  const roleMenu = {
    items: [
      { key: 'grp-role', type: 'group' as const, label: '切换演示身份（免密码）' },
      ...SEED_ROLES.map((r) => ({
        key: `role:${r.account}`,
        label: (
          <div style={{ minWidth: 220, padding: '2px 0' }}>
            <div className="row" style={{ justifyContent: 'space-between', gap: 10 }}>
              <b style={{ fontSize: 12.5 }}>{r.name}</b>
              {r.account === account && <CheckOutlined style={{ color: '#C98F00', fontSize: 11 }} />}
            </div>
            <div style={{ fontSize: 11, color: '#9B9587', lineHeight: 1.5, marginTop: 2 }}>{r.scope}</div>
          </div>
        ),
      })),
      { type: 'divider' as const },
      { key: 'reset', icon: <ReloadOutlined />, label: '重置演示数据' },
      { key: 'logout', icon: <LogoutOutlined />, label: '退出登录' },
    ],
    onClick: ({ key }: { key: string }) => {
      if (key.startsWith('role:')) {
        switchRole(key.slice(5));
        message.success('已切换演示身份，权限范围已更新');
        navigate('/portal');
      } else if (key === 'reset') {
        modal.confirm({
          title: '重置演示数据？',
          content: '将恢复初始的公司、单据、设备与动态数据，你在本浏览器中新建或修改的内容会被清除。',
          okText: '确认重置', cancelText: '取消', okButtonProps: { danger: true },
          onOk: () => { resetDemo(); message.success('演示数据已恢复初始状态'); navigate('/portal'); },
        });
      } else if (key === 'logout') {
        logout();
        navigate('/login');
      }
    },
  };

  const noticeContent = (
    <div style={{ width: 340 }}>
      <div className="row" style={{ justifyContent: 'space-between', padding: '2px 2px 10px', borderBottom: '1px solid #EFECE3' }}>
        <b style={{ fontSize: 13 }}>消息中心</b>
        <span className="faint" style={{ fontSize: 11 }}>共 {NOTIFICATIONS.length} 条 · 演示消息</span>
      </div>
      {NOTIFICATIONS.map((n) => (
        <div key={n.id} style={{ padding: '11px 2px', borderBottom: '1px dashed #EFECE3', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: readNoticeIds.includes(n.id) ? '#D6D1C4' : '#EEAA01', marginTop: 6, flex: 'none' }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12.5, lineHeight: 1.55 }}>{n.title}</div>
            <div className="faint" style={{ fontSize: 11, marginTop: 2 }}>{n.time} · {n.domain} 业务域</div>
          </div>
        </div>
      ))}
      <div className="row gap8" style={{ justifyContent: 'space-between', paddingTop: 10 }}>
        <Button size="small" type="text" icon={<CheckOutlined />} onClick={markNoticesRead} disabled={unread === 0}>全部标为已读</Button>
        <Button size="small" type="text" onClick={() => { setCmdOpen(true); }}>搜索单据 / 功能…</Button>
      </div>
    </div>
  );

  const searchResults = (() => {
    const kw = q.trim().toLowerCase();
    const pages = [...MAIN_NAV, ...PLATFORM_NAV].filter((n) => !kw || n.label.toLowerCase().includes(kw) || n.path.includes(kw));
    const domains = REQ_DOMAINS.filter((d) => !kw || d.name.toLowerCase().includes(kw) || d.code.toLowerCase().includes(kw) || DOMAIN_SHORT[d.code].includes(kw) || (DOMAIN_OPS[d.code]?.prefix ?? '').toLowerCase().includes(kw));
    const fns = kw ? ALL_FUNCTIONS.filter((f) => `${f.id} ${f.name} ${f.brief} ${f.moduleName}`.toLowerCase().includes(kw)).slice(0, 8) : [];
    const recs = kw ? records.filter((r) => `${r.code} ${r.title} ${r.party}`.toLowerCase().includes(kw)).slice(0, 6) : [];
    const devs = kw ? devices.filter((d) => `${d.sn} ${d.name} ${d.model} ${d.brand}`.toLowerCase().includes(kw)).slice(0, 4) : [];
    return { pages, domains, fns, recs, devs, kw };
  })();

  return (
    <div className="shell">
      {sideOpen && <div className="side-mask" onClick={() => setSideOpen(false)} />}
      <aside className={`side ${sideOpen ? 'open' : ''}`}>
        <div className="side-brand" onClick={() => navigate('/portal')} style={{ cursor: 'pointer' }}>
          <img src={brandAsset('mark-white.png')} alt="永丰控股" />
          <div>
            <div className="sysname">Y-PHONE OS</div>
            <div className="syssub">永丰控股 · 数字化管理</div>
          </div>
        </div>
        <div className="side-caption">OPERATING SYSTEM · v1.0</div>
        <nav className="side-nav">
          <div className="nav-group-title">经营决策</div>
          {MAIN_NAV.map((n) => (
            <div key={n.path} className={`nav-item ${location.pathname === n.path ? 'active' : ''}`} onClick={() => navigate(n.path)}>
              {n.icon}<span className="dom-name">{n.label}</span>
            </div>
          ))}
          <div className="nav-group-title">业务域</div>
          {REQ_DOMAINS.map((d, i) => {
            const visible = role.viewDomains === 'all' || allowed(role.viewDomains, d.code);
            return (
              <Tooltip key={d.code} title={`${d.name} · ${d.modules.length} 模块 · ${d.modules.reduce((s, m) => s + m.functions.length, 0)} 项功能${visible ? '' : ' · 当前角色无查看权限'}`} placement="right" mouseEnterDelay={0.5}>
                <div className={`nav-item ${location.pathname === `/domain/${d.code}` ? 'active' : ''}`} style={{ opacity: visible ? 1 : 0.48 }} onClick={() => navigate(`/domain/${d.code}`)}>
                  <span className="dom-idx">{String(i + 1).padStart(2, '0')}</span>
                  <span className="dom-name">{DOMAIN_SHORT[d.code]}</span>
                  {!visible && <LockOutlined className="mini-lock" />}
                </div>
              </Tooltip>
            );
          })}
          <div className="nav-group-title">平台能力</div>
          {PLATFORM_NAV.map((n) => (
            <div key={n.path} className={`nav-item ${location.pathname === n.path ? 'active' : ''}`} onClick={() => navigate(n.path)}>
              {n.icon}<span className="dom-name">{n.label}</span>
              {n.path === '/approvals' && pendingMine > 0 && <span className="nav-badge">{pendingMine}</span>}
            </div>
          ))}
        </nav>
        <div className="side-foot">
          <span>数据版本 2026.12</span>
          <span className="ver">v1.0 · DEMO</span>
        </div>
      </aside>

      <div className="main-wrap">
        <header className="topbar">
          <button className="icon-btn menu-toggle" onClick={() => setSideOpen(true)} aria-label="打开导航"><MenuOutlined /></button>
          <div className="crumb">
            <span>Y-PHONE OS</span><span className="sep">/</span><b>{title}</b>
          </div>
          <button className="search-trigger" onClick={() => setCmdOpen(true)}>
            <SearchOutlined /><span>搜索功能、单据、设备…</span><kbd>⌘K</kbd>
          </button>
          <Select
            className="company-switch"
            value={viewCompany}
            onChange={(v) => { setViewCompany(v); message.success(`已切换数据口径：${v === 'GROUP' ? '集团合并' : companies.find((c) => c.id === v)?.shortName ?? v}`); }}
            style={{ width: 170 }}
            suffixIcon={<ApartmentOutlined />}
            options={[{ value: 'GROUP', label: '集团合并 · 全集团' }, ...companies.map((c) => ({ value: c.id, label: c.shortName }))]}
            aria-label="切换公司口径"
          />
          <Popover content={noticeContent} trigger="click" placement="bottomRight" title={null}>
            <Badge count={unread} size="small" offset={[-4, 4]}>
              <button className="icon-btn" aria-label="消息中心"><BellOutlined /></button>
            </Badge>
          </Popover>
          <div className="vsep" />
          <Dropdown menu={roleMenu} trigger={['click']} placement="bottomRight">
            <button className="user-chip">
              <span className="avatar">{role.short.slice(0, 1)}</span>
              <span className="nm">
                <div className="a">{role.short}</div>
                <div className="b">演示角色 · 点击切换</div>
              </span>
            </button>
          </Dropdown>
        </header>
        <main className="content" id="content">
          <Outlet />
        </main>
      </div>

      <Modal open={cmdOpen} onCancel={() => { setCmdOpen(false); setQ(''); }} footer={null} closable={false} width={620} styles={{ content: { padding: 0, overflow: 'hidden' } }} style={{ top: 90 }} destroyOnHidden>
        <div style={{ borderBottom: '1px solid #EFECE3' }} className="cmd-input">
          <Input autoFocus prefix={<SearchOutlined style={{ color: '#9B9587' }} />} placeholder="搜索页面、功能基线、单据编号或设备序列号…" value={q} onChange={(e) => setQ(e.target.value)} variant="borderless" allowClear />
        </div>
        <div className="cmd-list">
          {searchResults.pages.length > 0 && <div className="cmd-group">页面</div>}
          {searchResults.pages.map((n) => (
            <div key={n.path} className="cmd-item" onClick={() => go(n.path)}>
              <span className="ci-icon">{n.icon}</span><span>{n.label}</span><span className="ci-sub">{n.path}</span>
            </div>
          ))}
          {searchResults.domains.length > 0 && <div className="cmd-group">业务域</div>}
          {searchResults.domains.map((d) => (
            <div key={d.code} className="cmd-item" onClick={() => go(`/domain/${d.code}`)}>
              <span className="ci-icon"><UnorderedListOutlined /></span><span>{DOMAIN_SHORT[d.code]} · {d.name}</span><span className="ci-sub">{d.code} · {d.modules.length} 模块</span>
            </div>
          ))}
          {searchResults.fns.length > 0 && <div className="cmd-group">功能基线（需求条目）</div>}
          {searchResults.fns.map((f) => (
            <div key={f.id} className="cmd-item" onClick={() => go(`/domain/${f.domainCode}?tab=functions&fn=${f.id}`)}>
              <span className="ci-icon"><FileSearchOutlined /></span>
              <span style={{ flex: 1, minWidth: 0 }}>{f.name}<span className="faint" style={{ marginLeft: 8, fontSize: 11 }}>{f.domainName}</span></span>
              <span className="ci-sub">{f.id}</span>
            </div>
          ))}
          {searchResults.recs.length > 0 && <div className="cmd-group">业务单据</div>}
          {searchResults.recs.map((r) => (
            <div key={r.id} className="cmd-item" onClick={() => go(`/domain/${r.domainCode}?tab=ledger&rec=${r.code}`)}>
              <span className="ci-icon"><AppstoreOutlined /></span>
              <span style={{ flex: 1, minWidth: 0 }}>{r.title}<span className="faint" style={{ marginLeft: 8, fontSize: 11 }}>{r.companyId}</span></span>
              <span className="ci-sub">{r.code}</span>
            </div>
          ))}
          {searchResults.devs.length > 0 && <div className="cmd-group">一机一档</div>}
          {searchResults.devs.map((d) => (
            <div key={d.id} className="cmd-item" onClick={() => go(`/devices?sn=${encodeURIComponent(d.sn)}`)}>
              <span className="ci-icon"><LaptopOutlined /></span><span>{d.name}</span><span className="ci-sub">{d.sn}</span>
            </div>
          ))}
          {searchResults.kw && searchResults.fns.length + searchResults.recs.length + searchResults.devs.length + searchResults.pages.length + searchResults.domains.length === 0 && (
            <div className="empty-hint">没有找到与「{q}」匹配的页面、功能、单据或设备</div>
          )}
          {!searchResults.kw && <div className="empty-hint" style={{ paddingTop: 10 }}>支持搜索：功能名称 / 编号（D03-M04）、单据编号（PO-2612）、设备序列号</div>}
        </div>
      </Modal>
    </div>
  );
}
