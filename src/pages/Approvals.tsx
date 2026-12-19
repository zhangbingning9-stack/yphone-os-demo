import { useState } from 'react';
import { Input, Select, Table, Tabs, Empty } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { AuditOutlined, CheckCircleOutlined, ClockCircleOutlined, InboxOutlined, SearchOutlined, SwapOutlined } from '@ant-design/icons';
import { Button, Tooltip } from 'antd';
import { useAppStore } from '../store/useAppStore';
import { DATA_DATE, SEED_ROLES, companyById } from '../data/org';
import { DOMAIN_OPS } from '../data/domains';
import { REQ_DOMAINS, moduleNameByCode } from '../data/req';
import type { BizRecord } from '../types';
import { PageHeader, SmallTag, StatusPill } from '../components/ui';
import RecordDetailDrawer from '../components/RecordDetailDrawer';
import { canApprove, approverName } from '../lib/permissions';
import { money } from '../lib/format';

type TabKey = 'mine' | 'done' | 'all' | 'archive';

const DOMAIN_SHORT: Record<string, string> = {
  D01: '公司治理', D02: '品牌产品', D03: '采购管理', D04: '仓储运输', D05: '销售管理', D06: '售后服务', D07: '质量技术',
  D08: '电商渠道', D09: '人力资源', D10: '财务税务', D11: '行政后勤', D12: '项目管理', D13: '数据智能',
};

export default function Approvals() {
  const account = useAppStore((s) => s.account);
  const records = useAppStore((s) => s.records);
  const companies = useAppStore((s) => s.companies);
  const switchRole = useAppStore((s) => s.switchRole);
  const role = SEED_ROLES.find((r) => r.account === account);
  const [tab, setTab] = useState<TabKey>('mine');
  const [kw, setKw] = useState('');
  const [domainFilter, setDomainFilter] = useState('all');
  const [recCode, setRecCode] = useState<string | null>(null);

  if (!role) return null;

  const pending = records.filter((r) => r.status === 'pending');
  const minePending = pending.filter((r) => canApprove(role, r.domainCode));
  const myDecisions = records.filter((r) => r.history.some((h) => h.by === role.short && (h.action === '审批通过' || h.action === '审批驳回')));
  const archive = records.filter((r) => r.status === 'approved' || r.status === 'closed' || r.status === 'rejected');
  const draftCount = records.filter((r) => r.status === 'draft').length;

  const pool = tab === 'mine' ? minePending : tab === 'done' ? myDecisions : tab === 'archive' ? archive : pending;
  const filtered = pool.filter((r) => {
    if (domainFilter !== 'all' && r.domainCode !== domainFilter) return false;
    if (kw.trim()) {
      const q = kw.trim().toLowerCase();
      if (!`${r.code} ${r.title} ${r.party} ${r.owner} ${moduleNameByCode(r.domainCode, r.moduleCode)}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const columns: ColumnsType<BizRecord> = [
    { title: '编号', dataIndex: 'code', width: 136, render: (v: string) => <span className="link-code">{v}</span> },
    {
      title: '审批事项', dataIndex: 'title', render: (_: string, r: BizRecord) => (
        <div>
          <div className="title-cell">{r.title}</div>
          <div className="sub-cell">{DOMAIN_SHORT[r.domainCode]} · {moduleNameByCode(r.domainCode, r.moduleCode)}</div>
        </div>
      ),
    },
    { title: '类型', dataIndex: 'domainCode', width: 104, render: (v: string) => <SmallTag>{DOMAIN_OPS[v]?.entryLabel.replace('新建', '').replace('发起', '') || v}</SmallTag> },
    { title: '提交人', dataIndex: 'owner', width: 100 },
    { title: '归属主体', dataIndex: 'companyId', width: 104, render: (v: string) => <span className="muted">{companyById(v, companies)?.shortName ?? v}</span> },
    { title: '金额', dataIndex: 'amount', width: 128, align: 'right', render: (v: number, r: BizRecord) => <span className="amount-cell">{v ? money(v, r.currency) : <span className="faint">—</span>}</span> },
    { title: '提交日期', dataIndex: 'date', width: 104, render: (v: string) => <span className="num muted">{v}</span> },
    { title: '当前状态', dataIndex: 'status', width: 102, render: (v: BizRecord['status']) => <StatusPill status={v} /> },
  ];

  const emptyText = tab === 'mine'
    ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={<span className="muted">「{role.name}」当前没有待审批的单据。各业务域审批权见右上角“切换身份”：采购类由财务负责人审批，销售类由销售负责人审批，售后与质量类由工程师审批，治理类由董事长审批。</span>} />
    : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={<span className="muted">当前分类下暂无记录。</span>} />;

  const liveRec = records.find((r) => r.code === recCode) ?? null;

  return (
    <div className="page page-enter">
      <PageHeader
        eyebrow="APPROVAL CENTER · 审批流转"
        title="审批中心"
        chip={<span className="head-chip">{role.name} · 待办 {minePending.length}</span>}
        desc="所有业务域单据的审批入口。审批权限按业务域划分：只有具备对应审批权的角色才能通过或驳回；审批通过将触发跨模块联动（采购入库、销售出库、应收应付、维修工单、项目执行等）。"
        actions={<Button icon={<InboxOutlined />} type="primary" onClick={() => setTab('mine')}>查看我的待办</Button>}
      />

      <div className="kpi-grid">
        <div className="kpi gold">
          <div className="k-label">待我审批</div>
          <div className="k-value">{minePending.length}<small>张</small></div>
          <div className="k-sub">当前身份：{role.name}</div>
        </div>
        <div className="kpi">
          <div className="k-label">我已处理</div>
          <div className="k-value">{myDecisions.length}<small>张</small></div>
          <div className="k-sub">由我通过或驳回的历史单据</div>
        </div>
        <div className="kpi">
          <div className="k-label">全部在办</div>
          <div className="k-value">{pending.length}<small>张</small></div>
          <div className="k-sub">其中 {pending.length - minePending.length} 张由其他角色审批</div>
        </div>
        <div className="kpi ink">
          <div className="k-label">已归档 / 草稿</div>
          <div className="k-value">{archive.length}<small>张</small></div>
          <div className="k-sub">另有草稿 {draftCount} 张尚未提交</div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16, overflow: 'hidden' }}>
        <div className="card-head"><div className="t">审批链路 <span className="s">按业务流程自动分派 · 无需手动选择审批人</span></div><span className="faint" style={{ fontSize: 11.5 }}>数据截至 {DATA_DATE}</span></div>
        <div className="card-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12 }}>
          <FlowStep icon={<AuditOutlined />} no="1" title="经办人起草" sub="业务域内保存草稿，可随时编辑或删除" />
          <FlowStep icon={<ClockCircleOutlined />} no="2" title="提交审批" sub="进入所在业务域的审批待办" />
          <FlowStep icon={<CheckCircleOutlined />} no="3" title="审批人处理" sub="按业务域分派：董事 / 财务 / 采购 / 销售 / 工程师" />
          <FlowStep icon={<SwapOutlined />} no="4" title="通过并联动" sub="自动生成下游单据并回填关联关系；驳回则退回" />
        </div>
      </div>

      <Tabs
        className="page-tabs"
        activeKey={tab}
        onChange={(k) => { setTab(k as TabKey); setRecCode(null); }}
        items={[
          { key: 'mine', label: <span>待我审批 <span className="nav-badge" style={{ marginLeft: 4, position: 'static' }}>{minePending.length}</span></span> },
          { key: 'done', label: <span>我已处理 <span className="faint" style={{ fontSize: 11 }}>{myDecisions.length}</span></span> },
          { key: 'all', label: <span>全部在办 <span className="faint" style={{ fontSize: 11 }}>{pending.length}</span></span> },
          { key: 'archive', label: <span>已归档 <span className="faint" style={{ fontSize: 11 }}>{archive.length}</span></span> },
        ]}
      />

      <div className="filter-bar">
        <Input prefix={<SearchOutlined style={{ color: '#9B9587' }} />} placeholder="搜索编号、事项、相对方、提交人…" style={{ width: 280 }} value={kw} onChange={(e) => setKw(e.target.value)} allowClear />
        <Select style={{ width: 200 }} value={domainFilter} onChange={setDomainFilter} options={[{ value: 'all', label: '全部业务域' }, ...REQ_DOMAINS.map((d) => ({ value: d.code, label: `${d.code} · ${DOMAIN_SHORT[d.code]}` }))]} />
        <span className="faint" style={{ fontSize: 11.5 }}>共 {filtered.length} 张</span>
        <span className="sp" />
        {tab === 'all' && role.account !== 'chairman' && (
          <Tooltip title="切到董事长身份可查看全部业务域的待办">
            <Button size="small" onClick={() => switchRole('chairman')}>切换为董事长演示</Button>
          </Tooltip>
        )}
        {tab === 'mine' && minePending.length > 0 && <SmallTag tone="gold">当前身份可审批：{myPendingDomains(role.approveDomains)}</SmallTag>}
      </div>

      <div className="card table-card">
        <Table<BizRecord>
          rowKey="id"
          columns={columns}
          dataSource={filtered}
          pagination={{ pageSize: 10, showSizeChanger: false, showTotal: (t) => `共 ${t} 条` }}
          onRow={(r) => ({ onClick: () => setRecCode(r.code) })}
          locale={{ emptyText }}
          scroll={{ x: 1000 }}
        />
      </div>
      <div className="faint" style={{ fontSize: 11.5, marginTop: 10, lineHeight: 1.75 }}>
        提示：点击任意行打开单据详情即可审批或驳回。审批操作会写入单据流转记录、业务动态，并立即在下游业务域台账中生成联动单据。
        {tab === 'mine' && minePending.length === 0 && '当前没有待办时，可切换演示身份（如财务总监 cfo、工程师 engineer、销售经理 sales）后回到本页。'}
      </div>

      <RecordDetailDrawer record={liveRec} open={!!liveRec} onClose={() => setRecCode(null)} onOpenRecord={(r) => setRecCode(r.code)} />
    </div>
  );
}

function myPendingDomains(list: string[] | 'all'): string {
  if (list === 'all') return '全部业务域';
  return list.map((d) => DOMAIN_SHORT[d] ?? d).join('、');
}

function FlowStep({ icon, no, title, sub }: { icon: React.ReactNode; no: string; title: string; sub: string }) {
  return (
    <div style={{ display: 'flex', gap: 10, padding: '10px 12px', background: '#FAF8F3', border: '1px solid #EFECE3', borderRadius: 10, alignItems: 'flex-start' }}>
      <div style={{ width: 30, height: 30, borderRadius: 8, background: '#FBF0D5', color: '#B07A00', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, flex: 'none' }}>{icon}</div>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 12.5, fontWeight: 600 }}>{title} <span className="faint" style={{ fontWeight: 400, fontSize: 10.5, fontFamily: 'var(--mono)' }}>STEP {no}</span></div>
        <div className="faint" style={{ fontSize: 11.5, marginTop: 2, lineHeight: 1.6 }}>{sub}</div>
      </div>
    </div>
  );
}
