import { useMemo, useState } from 'react';
import { Button, Dropdown, Empty, Tag } from 'antd';
import { ArrowRightOutlined, CheckOutlined, EditOutlined, EyeOutlined, FileDoneOutlined, FundProjectionScreenOutlined, LaptopOutlined, RocketOutlined, SafetyCertificateOutlined, SwapOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { PageHeader, SmallTag, StatusPill, AccessDenied } from '../components/ui';
import RecordDetailDrawer from '../components/RecordDetailDrawer';
import { useAppStore } from '../store/useAppStore';
import { DATA_DATE, SEED_ROLES } from '../data/org';
import { REQ_DOMAINS, moduleNameByCode } from '../data/req';
import { DOMAIN_OPS } from '../data/domains';
import { allowed, canApprove, canEdit, canView } from '../lib/permissions';
import { brandAsset } from '../lib/brand';
import type { BizRecord } from '../types';

const DOMAIN_SHORT: Record<string, string> = {
  D01: '公司治理', D02: '品牌产品', D03: '采购管理', D04: '仓储运输', D05: '销售管理', D06: '售后服务', D07: '质量技术',
  D08: '电商渠道', D09: '人力资源', D10: '财务税务', D11: '行政后勤', D12: '项目管理', D13: '数据智能',
};

export default function Workbench() {
  const navigate = useNavigate();
  const account = useAppStore((s) => s.account);
  const records = useAppStore((s) => s.records);
  const activities = useAppStore((s) => s.activities);
  const switchRole = useAppStore((s) => s.switchRole);
  const role = SEED_ROLES.find((r) => r.account === account);
  const [selected, setSelected] = useState<BizRecord | null>(null);
  const [open, setOpen] = useState(false);

  if (!role) return null;

  const viewList = role.viewDomains === 'all' ? REQ_DOMAINS.map((d) => d.code) : role.viewDomains;
  const editList = role.editDomains === 'all' ? REQ_DOMAINS.map((d) => d.code) : role.editDomains;
  const approveList = role.approveDomains === 'all' ? REQ_DOMAINS.map((d) => d.code) : role.approveDomains;

  const pendingMine = useMemo(() => records.filter((r) => r.status === 'pending' && canApprove(role, r.domainCode)), [records, role]);
  const myDrafts = useMemo(() => records.filter((r) => r.status === 'draft' && canEdit(role, r.domainCode) && canView(role, r.domainCode)), [records, role]);
  const recent = activities.filter((a) => !a.domainCode || canView(role, a.domainCode)).slice(0, 8);

  const openRec = (r: BizRecord) => { setSelected(r); setOpen(true); };

  const roleMenu = {
    items: SEED_ROLES.map((r) => ({
      key: r.account,
      label: (
        <div style={{ minWidth: 230 }}>
          <b style={{ fontSize: 12.5 }}>{r.name}</b>
          <div style={{ fontSize: 11, color: '#9B9587' }}>{r.scope}</div>
        </div>
      ),
    })),
    onClick: ({ key }: { key: string }) => { switchRole(key); setOpen(false); },
  };

  return (
    <div className="page page-enter">
      <div className="wb-hero">
        <img className="pattern" src={brandAsset('pattern-diamond.png')} alt="" />
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ fontFamily: 'var(--mono)', fontSize: 10.5, letterSpacing: '0.2em', color: '#EEAA01', marginBottom: 8 }}>PERSONAL WORKBENCH · {DATA_DATE}</div>
          <h2>你好，{role.short}</h2>
          <p>{role.desc}</p>
        </div>
        <div className="wb-avatar">{role.short.slice(0, 1)}</div>
      </div>

      <div className="two-col">
        <div className="stack">
          <div className="card">
            <div className="card-head">
              <div className="t">待我审批 <span className="s">需当前身份审批的在办单据</span></div>
              <SmallTag tone={pendingMine.length ? 'gold' : 'default'}>{pendingMine.length} 张</SmallTag>
            </div>
            <div className="card-body" style={{ paddingTop: 2 }}>
              {pendingMine.length === 0 && <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={<span className="muted">当前没有需要你审批的单据。可切换为「{approveList.length ? '财务总监 / 采购经理' : '其他角色'}」查看对应待办。</span>} style={{ margin: '18px 0' }} />}
              {pendingMine.slice(0, 6).map((r) => (
                <div className="list-row" key={r.id} style={{ cursor: 'pointer' }} onClick={() => openRec(r)}>
                  <div className="lr-icon" style={{ background: '#FBF0D5', color: '#C98F00' }}><FileDoneOutlined /></div>
                  <div className="lr-main">
                    <div className="lr-title"><span className="link-code" style={{ marginRight: 8 }}>{r.code}</span>{r.title}</div>
                    <div className="lr-meta"><span>{DOMAIN_SHORT[r.domainCode]} · {r.party || '—'}</span><span>经办人 {r.owner}</span><span>{r.date}</span></div>
                  </div>
                  <ArrowRightOutlined className="faint" style={{ fontSize: 11, marginTop: 6 }} />
                </div>
              ))}
              {pendingMine.length > 0 && (
                <div style={{ paddingTop: 12 }}><Button type="link" size="small" style={{ padding: 0 }} onClick={() => navigate('/approvals')}>进入审批中心查看全部 <ArrowRightOutlined /></Button></div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <div className="t">我的草稿 <span className="s">可编辑业务域内的草稿单据</span></div>
              <SmallTag>{myDrafts.length} 张</SmallTag>
            </div>
            <div className="card-body" style={{ paddingTop: 2 }}>
              {myDrafts.length === 0 && <div className="empty-hint">暂无草稿。可在有编辑权限的业务域中新建单据保存为草稿。</div>}
              {myDrafts.slice(0, 6).map((r) => (
                <div className="list-row" key={r.id} style={{ cursor: 'pointer' }} onClick={() => openRec(r)}>
                  <div className="lr-icon"><EditOutlined /></div>
                  <div className="lr-main">
                    <div className="lr-title"><span className="link-code" style={{ marginRight: 8 }}>{r.code}</span>{r.title}</div>
                    <div className="lr-meta"><span>{DOMAIN_SHORT[r.domainCode]} · {moduleNameByCode(r.domainCode, r.moduleCode)}</span><span>{r.date}</span></div>
                  </div>
                  <StatusPill status={r.status} />
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-head"><div className="t">最近动态 <span className="s">仅显示当前角色可见业务域</span></div></div>
            <div className="card-body" style={{ paddingTop: 2 }}>
              {recent.length === 0 && <div className="empty-hint">当前角色可见范围内暂无动态</div>}
              {recent.map((a) => (
                <div className="list-row" key={a.id}>
                  <div className="lr-icon"><RocketOutlined /></div>
                  <div className="lr-main">
                    <div className="lr-title"><b>{a.actor}</b> {a.action} <span style={{ color: '#C98F00' }}>{a.target}</span></div>
                    <div className="lr-meta"><span>{a.domainCode ?? '—'}</span></div>
                  </div>
                  <span className="lr-time">{a.at.slice(5, 16).replace('T', ' ')}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="stack">
          <div className="card">
            <div className="card-head">
              <div className="t">当前身份与权限边界</div>
              <Dropdown menu={roleMenu} trigger={['click']}>
                <Button size="small" icon={<SwapOutlined />}>切换身份</Button>
              </Dropdown>
            </div>
            <div className="card-body">
              <div className="row gap12" style={{ marginBottom: 14 }}>
                <div style={{ width: 44, height: 44, borderRadius: 10, background: role.accent, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 16, flex: 'none' }}>{role.short.slice(0, 1)}</div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>{role.name}</div>
                  <div className="faint" style={{ fontSize: 11.5, marginTop: 1 }}>账号 {role.account} · 演示角色</div>
                </div>
              </div>
              <div style={{ marginBottom: 12 }}>
                <div className="faint" style={{ fontSize: 11, marginBottom: 6 }}><EyeOutlined /> 可查看业务域（{viewList.length} / 13）</div>
                <div className="perm-chips">
                  {REQ_DOMAINS.map((d) => <span key={d.code} className={`perm-chip ${viewList.includes(d.code) ? 'on' : ''}`} style={{ opacity: viewList.includes(d.code) ? 1 : 0.42 }}>{DOMAIN_SHORT[d.code]}</span>)}
                </div>
              </div>
              <div style={{ marginBottom: 12 }}>
                <div className="faint" style={{ fontSize: 11, marginBottom: 6 }}><EditOutlined /> 可编辑业务域（{editList.length} / 13）</div>
                <div className="perm-chips">
                  {REQ_DOMAINS.map((d) => <span key={d.code} className={`perm-chip ${editList.includes(d.code) ? 'on' : ''}`} style={{ opacity: editList.includes(d.code) ? 1 : 0.42 }}>{DOMAIN_SHORT[d.code]}</span>)}
                </div>
              </div>
              <div>
                <div className="faint" style={{ fontSize: 11, marginBottom: 6 }}><CheckOutlined /> 可审批业务域（{approveList.length} / 13）</div>
                <div className="perm-chips">
                  {REQ_DOMAINS.map((d) => <span key={d.code} className={`perm-chip ${approveList.includes(d.code) ? 'on' : ''}`} style={{ opacity: approveList.includes(d.code) ? 1 : 0.42 }}>{DOMAIN_SHORT[d.code]}</span>)}
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-head"><div className="t">快捷入口</div></div>
            <div className="card-body">
              <div className="quick-grid">
                <div className="quick-tile" onClick={() => navigate('/cockpit')}><div className="qt-icon"><FundProjectionScreenOutlined /></div><div><div className="qt-name">战略驾驶舱</div><div className="qt-sub">经营与财务分析</div></div></div>
                <div className="quick-tile" onClick={() => navigate('/approvals')}><div className="qt-icon"><SafetyCertificateOutlined /></div><div><div className="qt-name">审批中心</div><div className="qt-sub">{pendingMine.length} 张待我审批</div></div></div>
                <div className="quick-tile" onClick={() => navigate('/devices')}><div className="qt-icon"><LaptopOutlined /></div><div><div className="qt-name">一机一档</div><div className="qt-sub">设备全生命周期</div></div></div>
                <div className="quick-tile" onClick={() => navigate('/equity')}><div className="qt-icon"><RocketOutlined /></div><div><div className="qt-name">股权穿透</div><div className="qt-sub">当前 / 规划 / 表决权</div></div></div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-head"><div className="t">可编辑业务域快捷新建</div></div>
            <div className="card-body">
              <div className="perm-chips">
                {editList.map((code) => (
                  <button key={code} className="perm-chip on" style={{ cursor: 'pointer', border: 'none' }} onClick={() => navigate(`/domain/${code}?new=1`)}>
                    + {DOMAIN_SHORT[code]}
                  </button>
                ))}
              </div>
              <div className="faint" style={{ fontSize: 11.5, marginTop: 10 }}>点击后进入对应业务域并打开新建单据表单。</div>
            </div>
          </div>
        </div>
      </div>

      <RecordDetailDrawer record={selected} open={open} onClose={() => setOpen(false)} onOpenRecord={(r) => setSelected(r)} />
    </div>
  );
}
