import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Button, Input, Select, Table, Tabs, Tooltip, Empty, Alert } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { CheckCircleOutlined, EyeOutlined, FileAddOutlined, LockOutlined, PlusOutlined, SearchOutlined, UnorderedListOutlined, AppstoreOutlined, FundOutlined } from '@ant-design/icons';
import { useAppStore } from '../store/useAppStore';
import { SEED_ROLES, companyById } from '../data/org';
import { DOMAIN_OPS, DOMAIN_META } from '../data/domains';
import { ALL_FUNCTIONS, domainReq, coverageOf, COVERAGE_META, moduleNameByCode, type FlatFunction } from '../data/req';
import type { BizRecord, RecordStatus } from '../types';
import { PageHeader, SmallTag, StatusPill, PriorityTag, AccessDenied } from '../components/ui';
import RecordDetailDrawer from '../components/RecordDetailDrawer';
import RecordFormModal from '../components/RecordFormModal';
import FunctionDrawer from '../components/FunctionDrawer';
import { canApprove, canEdit, canView, STATUS_META } from '../lib/permissions';
import { money, nowDate } from '../lib/format';

const TABS = [
  { key: 'ledger', label: '业务台账', icon: <UnorderedListOutlined /> },
  { key: 'functions', label: '功能基线', icon: <CheckCircleOutlined /> },
  { key: 'modules', label: '模块全景', icon: <AppstoreOutlined /> },
];

export default function DomainPage() {
  const { code = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const account = useAppStore((s) => s.account);
  const records = useAppStore((s) => s.records);
  const companies = useAppStore((s) => s.companies);
  const viewCompany = useAppStore((s) => s.viewCompany);
  const role = SEED_ROLES.find((r) => r.account === account);

  const cfg = DOMAIN_OPS[code];
  const domain = domainReq(code);
  const meta = DOMAIN_META[code];
  const editable = !!role && canEdit(role, code);

  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [moduleFilter, setModuleFilter] = useState<string>('all');
  const [fnKeyword, setFnKeyword] = useState('');
  const [fnModule, setFnModule] = useState<string>('all');
  const [fnPriority, setFnPriority] = useState<string>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [editRec, setEditRec] = useState<BizRecord | null>(null);

  const tab = searchParams.get('tab') ?? 'ledger';
  const fnParam = searchParams.get('fn');
  const recParam = searchParams.get('rec');

  const patchParams = (patch: Record<string, string | undefined>, replace = true) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([k, v]) => { if (v === undefined) next.delete(k); else next.set(k, v); });
    setSearchParams(next, { replace });
  };

  const closeFn = () => patchParams({ fn: undefined });
  const openFn = (f: FlatFunction) => patchParams({ fn: f.id });
  const closeRec = () => patchParams({ rec: undefined });
  const openRec = (r: BizRecord) => patchParams({ rec: r.code });

  // 从工作台「快捷新建」进入：?new=1
  useEffect(() => {
    const isNew = searchParams.get('new');
    if (isNew === '1') {
      if (editable) setCreateOpen(true);
      patchParams({ new: undefined }, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // 切换业务域时清理局部筛选
  useEffect(() => { setKeyword(''); setStatusFilter('all'); setModuleFilter('all'); setFnKeyword(''); setFnModule('all'); setFnPriority('all'); }, [code]);

  const domainFns = useMemo(() => ALL_FUNCTIONS.filter((f) => f.domainCode === code), [code]);
  const fnObj = fnParam ? ALL_FUNCTIONS.find((f) => f.id === fnParam) ?? null : null;

  if (!role) return null;
  if (!cfg || !domain) return <AccessDenied title="未找到该业务域" hint="请从集团门户或侧边导航重新进入。" />;
  if (!canView(role, code)) return <AccessDenied title={`当前角色无权访问「${domain.name}」`} hint={`「${role.name}」的可见范围为：${role.scope}。如需查看本业务域，请在右上角切换演示身份。`} />;

  const domainRecords = records.filter((r) => r.domainCode === code);
  const scopedRecords = domainRecords.filter((r) => viewCompany === 'GROUP' || r.companyId === viewCompany);
  const scopedList = tab === 'ledger' ? scopedRecords : domainRecords;

  // 统计（集团口径，避免切公司后 KPI 清零带来误解）
  const pendingCount = domainRecords.filter((r) => r.status === 'pending').length;
  const approvedCount = domainRecords.filter((r) => r.status === 'approved' || r.status === 'closed').length;
  const p0Count = domainFns.filter((f) => f.priority === 'P0').length;
  const phase1 = domainFns.filter((f) => f.phase === '一期').length;

  const filtered = domainRecords.length >= 0 ? tab === 'ledger' ? scopedList.filter((r) => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (moduleFilter !== 'all' && r.moduleCode !== moduleFilter) return false;
    if (keyword.trim()) {
      const kw = keyword.trim().toLowerCase();
      if (!`${r.code} ${r.title} ${r.party} ${r.owner} ${r.note ?? ''}`.toLowerCase().includes(kw)) return false;
    }
    return true;
  }) : [] : [];

  const filteredFns = domainFns.filter((f) => {
    if (fnModule !== 'all' && f.moduleCode !== fnModule) return false;
    if (fnPriority !== 'all' && f.priority !== fnPriority) return false;
    if (fnKeyword.trim()) {
      const kw = fnKeyword.trim().toLowerCase();
      if (!`${f.id} ${f.name} ${f.brief} ${f.category}`.toLowerCase().includes(kw)) return false;
    }
    return true;
  });

  const columns: ColumnsType<BizRecord> = [
    { title: '编号', dataIndex: 'code', width: 138, render: (v: string) => <span className="link-code">{v}</span> },
    {
      title: '事项 / 模块', dataIndex: 'title', render: (_: string, r: BizRecord) => (
        <div>
          <div className="title-cell">{r.title}</div>
          <div className="sub-cell">{moduleNameByCode(r.domainCode, r.moduleCode)} · {r.owner}</div>
        </div>
      ),
    },
    { title: cfg.partyLabel.replace(/\s*\/.*$/, ''), dataIndex: 'party', width: 190, ellipsis: true, render: (v: string) => <span className="muted">{v}</span> },
    { title: '金额', dataIndex: 'amount', width: 130, align: 'right', render: (v: number, r: BizRecord) => <span className="amount-cell">{v === 0 ? <span className="faint">—</span> : money(v, r.currency)}</span> },
    { title: '归属主体', dataIndex: 'companyId', width: 108, render: (v: string) => <span className="muted">{companyById(v, companies)?.shortName ?? v}</span> },
    { title: '日期', dataIndex: 'date', width: 106, render: (v: string) => <span className="num muted">{v}</span> },
    { title: '状态', dataIndex: 'status', width: 104, render: (v: RecordStatus) => <StatusPill status={v} /> },
  ];

  const statusOptions = [{ value: 'all', label: '全部状态' }, ...Object.entries(STATUS_META).map(([k, v]) => ({ value: k, label: v.label }))];

  return (
    <div className="page page-enter">
      <PageHeader
        eyebrow={`${code} · BUSINESS DOMAIN · ${domain.name}`}
        title={domain.name}
        chip={<span className="head-chip">{cfg.prefix} · 台账</span>}
        desc={<>{meta?.tagline ?? cfg.ledgerDesc}　<span className="faint">交付基线：{domainFns.length} 项功能 · {domain.modules.length} 个模块</span></>}
        actions={
          <Tooltip title={editable ? '' : `当前身份「${role.name}」仅可查看，不能在本业务域新建单据`}>
            <Button type="primary" icon={editable ? <PlusOutlined /> : <LockOutlined />} disabled={!editable} onClick={() => setCreateOpen(true)}>{cfg.entryLabel}</Button>
          </Tooltip>
        }
      />

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className="kpi gold">
          <div className="k-label">业务台账（本域全部）</div>
          <div className="k-value">{domainRecords.length}<small>张</small></div>
          <div className="k-sub">当前显示口径：{viewCompany === 'GROUP' ? '集团合并 · 全主体' : (companyById(viewCompany, companies)?.shortName ?? viewCompany)} · {scopedRecords.length} 张</div>
        </div>
        <div className="kpi">
          <div className="k-label">待审批</div>
          <div className="k-value">{pendingCount}<small>张</small></div>
          <div className="k-sub">已通过 / 已办结 {approvedCount} 张{role && canApprove(role, code) ? ' · 当前身份可审批' : ' · 当前身份无审批权'}</div>
        </div>
        <div className="kpi">
          <div className="k-label">功能基线</div>
          <div className="k-value">{domainFns.length}<small>项</small></div>
          <div className="k-sub">P0 {p0Count} 项 · P1 {domainFns.filter((f) => f.priority === 'P1').length} 项 · P2 {domainFns.filter((f) => f.priority === 'P2').length} 项</div>
        </div>
        <div className="kpi">
          <div className="k-label">模块 / 一期落点</div>
          <div className="k-value">{domain.modules.length}<small>模块</small></div>
          <div className="k-sub">一期功能 {phase1} 项 · 二期 {domainFns.filter((f) => f.phase === '二期').length} 项 · 三期 {domainFns.filter((f) => f.phase === '三期').length} 项</div>
        </div>
      </div>

      <Tabs
        className="page-tabs"
        activeKey={tab}
        onChange={(k) => patchParams({ tab: k === 'ledger' ? undefined : k, fn: undefined, rec: undefined })}
        items={TABS.map((t) => ({
          key: t.key,
          label: <span>{t.icon}<span style={{ marginLeft: 6 }}>{t.label}</span><span className="faint" style={{ marginLeft: 6, fontSize: 11 }}>{t.key === 'ledger' ? domainRecords.length : t.key === 'functions' ? domainFns.length : domain.modules.length}</span></span>,
        }))}
      />

      {tab === 'ledger' && (
        <>
          {meta?.flowHint && (
            <Alert
              style={{ marginBottom: 14, background: '#FDF8EA', border: '1px solid #F0E0B8', borderRadius: 10 }}
              type="info"
              showIcon
              icon={<FundOutlined style={{ color: '#C98F00' }} />}
              message={<span style={{ fontSize: 12.5, color: '#6B551B' }}><b>跨模块联动规则：</b>{meta.flowHint}</span>}
            />
          )}
          <div className="filter-bar">
            <Input prefix={<SearchOutlined style={{ color: '#9B9587' }} />} placeholder="搜索编号、事项、相对方、经办人…" style={{ width: 280 }} value={keyword} onChange={(e) => setKeyword(e.target.value)} allowClear />
            <Select style={{ width: 140 }} value={statusFilter} onChange={setStatusFilter} options={statusOptions} />
            <Select style={{ width: 190 }} value={moduleFilter} onChange={setModuleFilter} options={[{ value: 'all', label: '全部模块' }, ...cfg.categories.map((c) => ({ value: c.moduleCode, label: c.label }))]} />
            <span className="faint" style={{ fontSize: 11.5 }}>共 {filtered.length} 张{filtered.length !== scopedRecords.length ? ` / ${scopedRecords.length}` : ''}</span>
            <span className="sp" />
            {viewCompany !== 'GROUP' && (
              <SmallTag tone="gold">当前口径：{companyById(viewCompany, companies)?.shortName ?? viewCompany}</SmallTag>
            )}
            {editable && <Button icon={<FileAddOutlined />} onClick={() => { setKeyword(''); setStatusFilter('all'); setModuleFilter('all'); }}>清空筛选</Button>}
          </div>
          <div className="card table-card">
            <Table<BizRecord>
              rowKey="id"
              columns={columns}
              dataSource={filtered}
              pagination={{ pageSize: 10, showSizeChanger: false, showTotal: (t) => `共 ${t} 条记录` }}
              onRow={(r) => ({ onClick: () => openRec(r) })}
              locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={<span className="muted">当前筛选条件下暂无台账记录。{editable ? '点击右上角新建，或清空筛选条件。' : '当前身份无新建权限。'}</span>} style={{ padding: '28px 0' }} /> }}
              scroll={{ x: 980 }}
            />
          </div>
          <div className="faint" style={{ fontSize: 11.5, marginTop: 10, lineHeight: 1.7 }}>
            操作说明：点击任意行打开详情抽屉。草稿可编辑、提交审批；<b>待审批</b>单据由具备该业务域审批权的角色（如审批中心/右上角切换身份）处理；审批通过后按上方规则自动生成下游单据。当前角色：{role.name}（编辑权：{editable ? '有' : '无'}；审批权：{canApprove(role, code) ? '有' : '无'}）。
          </div>
        </>
      )}

      {tab === 'functions' && (
        <>
          <div className="filter-bar">
            <Input prefix={<SearchOutlined style={{ color: '#9B9587' }} />} placeholder="搜索功能编号、名称、说明…" style={{ width: 280 }} value={fnKeyword} onChange={(e) => setFnKeyword(e.target.value)} allowClear />
            <Select style={{ width: 180 }} value={fnModule} onChange={setFnModule} options={[{ value: 'all', label: '全部模块' }, ...domain.modules.map((m) => ({ value: m.code, label: m.name }))]} />
            <Select style={{ width: 130 }} value={fnPriority} onChange={setFnPriority} options={[{ value: 'all', label: '全部优先级' }, { value: 'P0', label: 'P0 · 核心' }, { value: 'P1', label: 'P1 · 重要' }, { value: 'P2', label: 'P2 · 增强' }]} />
            <span className="faint" style={{ fontSize: 11.5 }}>共 {filteredFns.length} / {domainFns.length} 项</span>
          </div>
          <div className="card req-list" style={{ overflow: 'hidden' }}>
            {filteredFns.length === 0 && <div className="empty-hint">没有匹配的功能条目，试试调整关键词或筛选条件。</div>}
            {filteredFns.map((f) => {
              const cov = coverageOf(f.moduleCode);
              return (
                <div className="fn-row" key={f.id} onClick={() => openFn(f)}>
                  <div className="fn-id">{f.id}</div>
                  <div className="fn-main">
                    <div className="row gap8" style={{ flexWrap: 'wrap' }}>
                      <span className="fn-name">{f.name}</span>
                      <PriorityTag p={f.priority} /><span className="phase-tag">{f.phase}</span><span className="phase-tag">{f.type}</span>
                      <span className="phase-tag" style={{ background: COVERAGE_META[cov.level].bg, color: COVERAGE_META[cov.level].color }}>{cov.label}</span>
                    </div>
                    <div className="muted" style={{ fontSize: 12, marginTop: 4, lineHeight: 1.65 }}>{f.brief}</div>
                    <div className="faint" style={{ fontSize: 11, marginTop: 4 }}>{f.moduleCode} · {f.moduleName} · {f.category}</div>
                  </div>
                  <EyeOutlined className="faint" style={{ fontSize: 13, marginTop: 4 }} />
                </div>
              );
            })}
          </div>
          <div className="faint" style={{ fontSize: 11.5, marginTop: 10 }}>「实现深度」如实标注：场景可演示 / 台账可操作 / 需求已登记。完整业务定义、输入输出与验收标准见单条详情。</div>
        </>
      )}

      {tab === 'modules' && (
        <>
          <div className="module-grid">
            {domain.modules.map((m) => {
              const cov = coverageOf(m.code);
              return (
                <div className="module-card" key={m.code}>
                  <div className="mc-top">
                    <span className="mc-code">{m.code}</span>
                    <span className="prio-tag" style={{ background: COVERAGE_META[cov.level].bg, color: COVERAGE_META[cov.level].color }}>{cov.label}</span>
                  </div>
                  <div className="mc-name">{m.name}</div>
                  <div className="mc-desc">{m.functions.length} 项功能 · P0 {m.functions.filter((f) => f.priority === 'P0').length} · 一期 {m.functions.filter((f) => f.phase === '一期').length} · 专属台账 {domainRecords.filter((r) => r.moduleCode === m.code).length} 张</div>
                  <div className="mc-fns">
                    {m.functions.map((f) => (
                      <span key={f.id} className="fn-chip" onClick={() => openFn({ ...f, domainCode: code, domainName: domain.name, moduleName: m.name, moduleCode: m.code })}>
                        {f.priority === 'P0' && <span className="p0">P0</span>}{f.name}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="faint" style={{ fontSize: 11.5, marginTop: 12 }}>点击模块内的功能标签可查看完整需求定义。{meta?.quickLinks?.length ? `本域还关联：${meta.quickLinks.map((q) => q.label).join('、')}。` : ''}</div>
        </>
      )}

      <RecordDetailDrawer
        record={records.find((r) => r.code === recParam) ?? null}
        open={!!recParam && !!records.find((r) => r.code === recParam)}
        onClose={closeRec}
        onEdit={(r) => setEditRec(r)}
        onOpenRecord={(r) => { setEditRec(null); setCreateOpen(false); openRec(r); }}
      />
      <RecordFormModal
        open={createOpen || !!editRec}
        onClose={() => { setCreateOpen(false); setEditRec(null); }}
        domainCode={code}
        record={editRec}
        defaultModuleCode={moduleFilter !== 'all' ? moduleFilter : undefined}
      />
      <FunctionDrawer fn={fnObj} open={!!fnObj} onClose={closeFn} />
    </div>
  );
}
