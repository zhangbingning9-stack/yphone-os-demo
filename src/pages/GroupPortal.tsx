import { useMemo } from 'react';
import { Button, Tag } from 'antd';
import {
  ArrowRightOutlined, BankOutlined, ClockCircleOutlined, FileDoneOutlined, FundOutlined, ThunderboltOutlined, WarningOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { PageHeader, Kpi, SmallTag } from '../components/ui';
import { useAppStore } from '../store/useAppStore';
import { ALERTS, DATA_DATE, SEED_ROLES, STRATEGY_NOTES, companyById } from '../data/org';
import { REQ_DOMAINS, REQ_STATS, domainReq } from '../data/req';
import { financeFor, financeRank, revenueShare, sum } from '../data/finances';
import { canApprove, canView } from '../lib/permissions';
import { pct } from '../lib/format';
import { brandAsset } from '../lib/brand';

const DOMAIN_SHORT: Record<string, string> = {
  D01: '公司治理', D02: '品牌产品', D03: '采购管理', D04: '仓储运输', D05: '销售管理', D06: '售后服务', D07: '质量技术',
  D08: '电商渠道', D09: '人力资源', D10: '财务税务', D11: '行政后勤', D12: '项目管理', D13: '数据智能',
};

export default function GroupPortal() {
  const navigate = useNavigate();
  const account = useAppStore((s) => s.account);
  const companies = useAppStore((s) => s.companies);
  const records = useAppStore((s) => s.records);
  const devices = useAppStore((s) => s.devices);
  const activities = useAppStore((s) => s.activities);
  const role = SEED_ROLES.find((r) => r.account === account);

  const group = useMemo(() => financeFor('GROUP'), []);
  const rank = useMemo(() => financeRank(), []);
  const pending = records.filter((r) => r.status === 'pending');
  const pendingMine = role ? pending.filter((r) => canApprove(role, r.domainCode)) : [];
  const inStock = devices.filter((d) => d.status === '在库' || d.status === '待售').length;
  const maxRevenue = Math.max(...Object.values(rank.map((r) => r.revenue)));

  const weekday = (() => {
    const d = new Date(`${DATA_DATE}T00:00:00`);
    return ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][d.getDay()];
  })();

  return (
    <div className="page page-enter">
      <div className="portal-hero">
        <img className="pattern" src={brandAsset('pattern-diamond.png')} alt="" />
        <div className="date-line">{DATA_DATE} · {weekday} · 集团经营总览</div>
        <h2>集团门户</h2>
        <p>你好，{role?.name}。这里是永丰控股集团的经营入口：五家成员企业、十三个业务域的信息在此汇聚，你可以从这里进入个人工作台、战略驾驶舱，或直接处理待办审批。</p>
        <div className="hero-quick">
          <a className="q primary" onClick={() => navigate('/cockpit')}><FundOutlined /> 进入战略驾驶舱 <ArrowRightOutlined style={{ fontSize: 11 }} /></a>
          <a className="q" onClick={() => navigate('/approvals')}><FileDoneOutlined /> 审批中心{pendingMine.length > 0 && <b style={{ color: '#EEAA01' }}>· {pendingMine.length} 待办</b>}</a>
          <a className="q" onClick={() => navigate('/workbench')}><ThunderboltOutlined /> 个人工作台</a>
          <a className="q" onClick={() => navigate('/requirements')}><FileDoneOutlined /> 需求地图</a>
        </div>
        <div className="hero-metrics">
          <div className="m"><div className="mv">{companies.length}<small>家</small></div><div className="ml">成员企业</div></div>
          <div className="m"><div className="mv">{REQ_STATS.domains}<small>个</small></div><div className="ml">业务域</div></div>
          <div className="m"><div className="mv">{REQ_STATS.modules}<small>个</small></div><div className="ml">管理模块</div></div>
          <div className="m"><div className="mv">{REQ_STATS.sourceIndex}<small>项</small></div><div className="ml">功能基线</div></div>
          <div className="m"><div className="mv">{pending.length}<small>张</small></div><div className="ml">在办审批</div></div>
          <div className="m"><div className="mv">{devices.length}<small>台</small></div><div className="ml">一机一档设备</div></div>
        </div>
      </div>

      <div className="kpi-grid">
        <Kpi tone="gold" label="年度累计营收（折人民币）" value={(group.revenueTotal / 10000 * 10000).toLocaleString('zh-CN', { maximumFractionDigits: 0 })} unit="万元" icon={<FundOutlined />} sub={<span>全年目标 {group.target.toLocaleString()} 万元 · 完成 <b style={{ color: '#1C6B45' }}>{pct(group.revenueTotal / group.target)}</b></span>} />
        <Kpi label="在手订单" value={group.backlog.toLocaleString()} unit="万元" icon={<ClockCircleOutlined />} sub={<span>覆盖约 {((group.backlog / (group.revenueTotal / 12))).toFixed(1)} 个月的营收</span>} />
        <Kpi label="期末现金储备" value={group.cashTotal.toLocaleString()} unit="万元" icon={<BankOutlined />} sub={<span>五家主体合计 · 12 月数据</span>} />
        <Kpi tone="ink" label="我待处理的审批" value={(pendingMine.length ?? 0).toString()} unit="张" icon={<FileDoneOutlined />} sub={<span>另有 {pending.length - pendingMine.length} 张由其他角色审批</span>} />
      </div>

      <div className="two-col">
        <div className="card">
          <div className="card-head">
            <div className="t">集团版图 <span className="s">五家成员企业 · 营收占比（2026 年累计）</span></div>
            <a className="more muted" style={{ fontSize: 12, cursor: 'pointer' }} onClick={() => navigate('/companies')}>公司架构 <ArrowRightOutlined /></a>
          </div>
          <div className="card-body">
            <div className="company-grid">
              {companies.map((c) => {
                const f = financeFor(c.id);
                const share = revenueShare(c.id);
                const visible = role && canView(role, 'D01');
                return (
                  <div key={c.id} className="company-card" onClick={() => { if (c.id === 'C-GROUP') navigate('/companies'); else navigate(`/domain/D01`); }}>
                    <div className="cc-top">
                      <div>
                        <div className="cc-name">{c.shortName}</div>
                        <div className="cc-full">{c.name}</div>
                      </div>
                      <Tag bordered={false} style={{ margin: 0, fontSize: 10.5, background: c.status === '运营中' ? '#E6F2EA' : '#FBF0D5', color: c.status === '运营中' ? '#1C6B45' : '#7A5200' }}>{c.status}</Tag>
                    </div>
                    <div className="cc-meta">
                      <SmallTag>{c.region}</SmallTag>
                      <SmallTag>{c.category}</SmallTag>
                      {!visible && <SmallTag tone="default">权限受限</SmallTag>}
                    </div>
                    <div className="cc-bar"><i style={{ width: `${Math.max(6, (f.revenueTotal / maxRevenue) * 100)}%` }} /></div>
                    <div className="cc-foot">
                      <span>营收占比 <b style={{ color: '#2A2C2B' }}>{pct(share)}</b></span>
                      <span className="num">{f.revenueTotal.toLocaleString()} 万元</span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="muted" style={{ fontSize: 11.5, marginTop: 12, display: 'flex', gap: 6, alignItems: 'center' }}>
              <WarningOutlined style={{ color: '#C98F00' }} /> 伟峰资源有限公司于 2024 年完成注册，尚未开户，暂未产生经营数据；香港永丰控股为集团控股平台。
            </div>
          </div>
        </div>

        <div className="card alert-card">
          <div className="card-head">
            <div className="t">风险与预警 <span className="s">需关注事项</span></div>
            <span className="faint" style={{ fontSize: 11 }}>{ALERTS.length} 项</span>
          </div>
          <div className="card-body" style={{ paddingTop: 2 }}>
            {ALERTS.map((a) => (
              <div className="alert-row" key={a.id}>
                <span className={`lv ${a.level === 'high' ? 'lv-high' : a.level === 'mid' ? 'lv-mid' : 'lv-low'}`}>{a.level === 'high' ? '高' : a.level === 'mid' ? '中' : '低'}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 600 }}>{a.title}</div>
                  <div className="muted" style={{ fontSize: 12, marginTop: 2, lineHeight: 1.65 }}>{a.detail}</div>
                </div>
                <Button size="small" type="text" onClick={() => navigate(a.link)} style={{ flex: 'none' }}>查看</Button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="section-cap"><h3>2027 战略命题</h3><span className="faint" style={{ fontSize: 11.5 }}>来自集团经营会的三条主线</span></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
        {STRATEGY_NOTES.map((s, i) => (
          <div className="strategy-note" key={s.title ?? i}>
            <div className="sn-idx">{String(i + 1).padStart(2, '0')}</div>
            <div className="sn-title">{s.title}</div>
            <p className="sn-body">{s.body}</p>
          </div>
        ))}
      </div>

      <div className="two-col" style={{ marginTop: 22 }}>
        <div className="card">
          <div className="card-head">
            <div className="t">需求基线 <span className="s">《副本YPHONE-20261215.xlsx》数字化基线</span></div>
            <a className="more muted" style={{ fontSize: 12, cursor: 'pointer' }} onClick={() => navigate('/requirements')}>需求地图 <ArrowRightOutlined /></a>
          </div>
          <div className="card-body">
            <div className="baseline-box">
              <div className="baseline-stat"><div className="v">{REQ_STATS.sourceIndex}</div><div className="l">功能条目总数（主索引）</div></div>
              <div className="baseline-stat"><div className="v">{REQ_STATS.modules}</div><div className="l">管理模块（{REQ_STATS.domains} 个业务域）</div></div>
              <div className="baseline-stat"><div className="v">{REQ_STATS.priority.P0}<span style={{ fontSize: 13, fontWeight: 400, color: '#9B9587' }}> / {REQ_STATS.sourceIndex}</span></div><div className="l">P0 高优先级功能</div></div>
            </div>
            <div style={{ marginTop: 16 }}>
              {([['P0', '#C4121B'], ['P1', '#EEAA01'], ['P2', '#9B9587']] as const).map(([p, color]) => {
                const v = REQ_STATS.priority[p];
                return (
                  <div key={p} className="row gap8" style={{ marginBottom: 10 }}>
                    <span style={{ width: 28, fontSize: 11.5, fontFamily: 'var(--font-num)', color: '#6F6A5E' }}>{p}</span>
                    <div className="progress-line" style={{ flex: 1, height: 8 }}><i style={{ width: `${(v / REQ_STATS.sourceIndex) * 100}%`, background: color }} /></div>
                    <span className="num" style={{ width: 36, textAlign: 'right', fontSize: 12.5 }}>{v}</span>
                  </div>
                );
              })}
            </div>
            <div className="row gap8" style={{ marginTop: 14, flexWrap: 'wrap' }}>
              <SmallTag>一期 {REQ_STATS.phase['一期']} 项</SmallTag><SmallTag>二期 {REQ_STATS.phase['二期']} 项</SmallTag><SmallTag>三期 {REQ_STATS.phase['三期']} 项</SmallTag>
              <span className="faint" style={{ fontSize: 11 }}>P0 且一期共 {REQ_STATS.priorityPhase['P0|一期']} 项为最高优先落点</span>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div className="t">集团动态 <span className="s">最近业务流转</span></div>
          </div>
          <div className="card-body" style={{ paddingTop: 2, maxHeight: 240, overflowY: 'auto' }}>
            {activities.slice(0, 7).map((a) => (
              <div className="list-row" key={a.id}>
                <div className="lr-icon"><ThunderboltOutlined /></div>
                <div className="lr-main">
                  <div className="lr-title"><b>{a.actor}</b> {a.action} <span style={{ color: '#C98F00' }}>{a.target}</span></div>
                  <div className="lr-meta"><span>{a.domainCode ?? '—'}</span>{a.companyId && <span>{companyById(a.companyId, companies)?.shortName ?? a.companyId}</span>}</div>
                </div>
                <span className="lr-time">{a.at.slice(5, 16).replace('T', ' ')}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="section-cap"><h3>十三个业务域</h3><span className="faint" style={{ fontSize: 11.5 }}>点击进入 · 无权限的业务域将提示申请或切换角色</span></div>
      <div className="domain-strip">
        {REQ_DOMAINS.map((d, i) => {
          const fnCount = d.modules.reduce((s, m) => s + m.functions.length, 0);
          const visible = role && canView(role, d.code);
          return (
            <div className="domain-mini" key={d.code} onClick={() => navigate(`/domain/${d.code}`)} style={{ opacity: visible ? 1 : 0.72 }}>
              <div className="dm-idx">{String(i + 1).padStart(2, '0')}</div>
              <div style={{ minWidth: 0 }}>
                <div className="dm-name">{DOMAIN_SHORT[d.code]} <span className="faint" style={{ fontWeight: 400, fontSize: 10 }}>{d.modules.length} 模块</span></div>
                <div className="dm-count">{fnCount} 项功能 · {d.code}{!visible && ' · 需授权'}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="faint" style={{ textAlign: 'center', fontSize: 11, marginTop: 26 }}>
        Y-PHONE OS · 永丰控股集团数字化管理系统（前端演示）· 业务依据《副本YPHONE-20261215.xlsx》· 视觉依据《永丰控股品牌VI手册3.0》
      </div>
    </div>
  );
}
