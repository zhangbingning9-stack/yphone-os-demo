import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Input, Pagination, Select, Tooltip } from 'antd';
import { AppstoreOutlined, CheckOutlined, DatabaseOutlined, FileSearchOutlined, SearchOutlined } from '@ant-design/icons';
import { PageHeader, SmallTag, PriorityTag } from '../components/ui';
import FunctionDrawer from '../components/FunctionDrawer';
import { ALL_FUNCTIONS, COVERAGE_META, REQ_DOMAINS, REQ_STATS, coverageOf, type FlatFunction } from '../data/req';

const PAGE_SIZE = 12;
const ALL_TYPES = Array.from(new Set(ALL_FUNCTIONS.map((f) => f.type)));

const TREE = REQ_DOMAINS.map((d) => ({ code: d.code, name: d.name, count: d.modules.reduce((s, m) => s + m.functions.length, 0), modules: d.modules.length }));

export default function RequirementsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [domain, setDomain] = useState<string>('all');
  const [moduleCode, setModuleCode] = useState<string>('all');
  const [priority, setPriority] = useState<string>('all');
  const [phase, setPhase] = useState<string>('all');
  const [type, setType] = useState<string>('all');
  const [kw, setKw] = useState<string>('');
  const [page, setPage] = useState(1);

  const fnId = searchParams.get('fn');

  const domainObj = domain === 'all' ? null : REQ_DOMAINS.find((d) => d.code === domain) ?? null;

  const pool = useMemo(() => ALL_FUNCTIONS.filter((f) => {
    if (domain !== 'all' && f.domainCode !== domain) return false;
    if (moduleCode !== 'all' && f.moduleCode !== moduleCode) return false;
    if (priority !== 'all' && f.priority !== priority) return false;
    if (phase !== 'all' && f.phase !== phase) return false;
    if (type !== 'all' && f.type !== type) return false;
    if (kw.trim()) {
      const q = kw.trim().toLowerCase();
      if (!`${f.id} ${f.name} ${f.brief} ${f.desc} ${f.category} ${f.moduleName}`.toLowerCase().includes(q)) return false;
    }
    return true;
  }), [domain, moduleCode, priority, phase, type, kw]);

  const totalPages = Math.max(1, Math.ceil(pool.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = pool.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const fnObj = fnId ? ALL_FUNCTIONS.find((f) => f.id === fnId) ?? null : null;
  const openFn = (f: FlatFunction) => { const n = new URLSearchParams(searchParams); n.set('fn', f.id); setSearchParams(n, { replace: true }); };
  const closeFn = () => { const n = new URLSearchParams(searchParams); n.delete('fn'); setSearchParams(n, { replace: true }); };

  const reset = () => { setModuleCode('all'); setPriority('all'); setPhase('all'); setType('all'); setKw(''); setPage(1); };
  const pickDomain = (code: string) => { setDomain(code); setModuleCode('all'); setPage(1); };

  // 域内分组：按模块显示条数用于提示
  const countByDomain = useMemo(() => {
    const m: Record<string, number> = { all: ALL_FUNCTIONS.length };
    REQ_DOMAINS.forEach((d) => { m[d.code] = d.modules.reduce((s, x) => s + x.functions.length, 0); });
    return m;
  }, []);

  const demoModules = new Set(Array.from(new Set(pool.map((f) => f.moduleCode))).filter((mc) => coverageOf(mc).level === 'demo'));

  return (
    <div className="page page-enter">
      <PageHeader
        eyebrow="REQUIREMENT BASELINE · 需求地图"
        title="需求地图"
        chip={<span className="head-chip">v12.15 · {REQ_STATS.sourceIndex} 项功能基线</span>}
        desc="以《副本YPHONE-20261215.xlsx》为唯一需求依据，将 3 张源表中的功能条目归一为「13 个业务域 · 84 个管理模块 · 513 项功能」的统一基线。每条功能保留源表行号与本系统中实现深度的如实标注。"
      />

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className="kpi gold">
          <div className="k-label">功能条目（主索引）</div>
          <div className="k-value">{REQ_STATS.sourceIndex}<small>项</small></div>
          <div className="k-sub">模块表挂接 {REQ_STATS.sourceModule ?? 500} 项 + 未归属模块 {REQ_STATS.sourceIndex - (REQ_STATS.sourceModule ?? 500)} 项 · 本系统全部登记</div>
        </div>
        <div className="kpi">
          <div className="k-label">业务域 / 管理模块</div>
          <div className="k-value">{REQ_STATS.domains}<small>域</small> · {REQ_STATS.modules}<small>模块</small></div>
          <div className="k-sub">模块表原 85 个模块按主索引口径归并为 13 域 · 84 模块</div>
        </div>
        <div className="kpi">
          <div className="k-label">功能类型（{ALL_TYPES.length} 类）</div>
          <div className="k-value">{REQ_STATS.types['作业']}<small>项作业类</small></div>
          <div className="k-sub">作业 {REQ_STATS.types['作业']} · 配置 {REQ_STATS.types['配置']} · 审批 {REQ_STATS.types['审批']} · 计算 {REQ_STATS.types['计算']} · 录入 {REQ_STATS.types['录入']} · 其他 {REQ_STATS.sourceIndex - REQ_STATS.types['作业'] - REQ_STATS.types['配置'] - REQ_STATS.types['审批'] - REQ_STATS.types['计算'] - REQ_STATS.types['录入']}</div>
        </div>
        <div className="kpi ink">
          <div className="k-label">三表对照与口径差异</div>
          <div className="k-value">{REQ_STATS.matched}<small>项 / 513 已匹配</small></div>
          <div className="k-sub">仅主索引出现 {REQ_STATS.indexOnly} 项 · 旧版需求表独有 {REQ_STATS.legacyOnly} 项（保留待确认，不删除）</div>
        </div>
      </div>

      <div className="row gap8" style={{ flexWrap: 'wrap', marginBottom: 16 }}>
        <SmallTag tone="gold">P0 {REQ_STATS.priority.P0}</SmallTag><SmallTag>P1 {REQ_STATS.priority.P1}</SmallTag><SmallTag>P2 {REQ_STATS.priority.P2}</SmallTag>
        <span className="faint" style={{ fontSize: 11 }}>·</span>
        <SmallTag>一期 {REQ_STATS.phase['一期']}</SmallTag><SmallTag>二期 {REQ_STATS.phase['二期']}</SmallTag><SmallTag>三期 {REQ_STATS.phase['三期']}</SmallTag>
        <span className="faint" style={{ fontSize: 11.5 }}>· P0 且一期 {REQ_STATS.priorityPhase['P0|一期']} 项为最高优先落点；全部条目可在 business 域台账/功能基线中按域查看。</span>
      </div>

      <div className="req-layout">
        <aside className="card req-tree">
          <div className="rt-title">业务域 <span className="faint" style={{ fontWeight: 400 }}>13 个</span></div>
          <div className={`rt-node ${domain === 'all' ? 'active' : ''}`} onClick={() => pickDomain('all')}>
            <span className="rt-name">全部业务域</span><span className="rt-count">{countByDomain.all}</span>
          </div>
          {TREE.map((d, i) => (
            <div key={d.code} className={`rt-node ${domain === d.code ? 'active' : ''}`} onClick={() => pickDomain(d.code)}>
              <span className="rt-name"><span className="rt-idx">{String(i + 1).padStart(2, '0')}</span>{d.name}</span>
              <span className="rt-count">{d.count}</span>
            </div>
          ))}
          <div style={{ padding: '14px 12px 4px', borderTop: '1px dashed #EFECE3', marginTop: 8, fontSize: 11.5, lineHeight: 1.8, color: '#6F6A5E' }}>
            <div><CheckOutlined style={{ color: '#C98F00' }} /> 513 项需求全部登记并可检索</div>
            <div><FileSearchOutlined style={{ color: '#C98F00', marginTop: 6 }} /> 每条保留来源：主索引行号 / 模块表行号 / 需求表行号</div>
            <div><DatabaseOutlined style={{ color: '#C98F00', marginTop: 6 }} /> 需求冲突与三表差异已形成文档留痕（docs/）</div>
          </div>
        </aside>

        <div className="stack">
          <div className="filter-bar" style={{ marginBottom: 0 }}>
            <Input prefix={<SearchOutlined style={{ color: '#9B9587' }} />} placeholder="搜索编号、功能名称、业务说明…" style={{ width: 250 }} value={kw} onChange={(e) => { setKw(e.target.value); setPage(1); }} allowClear />
            {domain !== 'all' && (
              <Select style={{ width: 190 }} value={moduleCode} onChange={(v) => { setModuleCode(v); setPage(1); }} options={[{ value: 'all', label: '全部模块' }, ...(domainObj?.modules ?? []).map((m) => ({ value: m.code, label: `${m.code} ${m.name}` }))]} />
            )}
            <Select style={{ width: 118 }} value={priority} onChange={(v) => { setPriority(v); setPage(1); }} options={[{ value: 'all', label: '全部优先级' }, { value: 'P0', label: 'P0' }, { value: 'P1', label: 'P1' }, { value: 'P2', label: 'P2' }]} />
            <Select style={{ width: 118 }} value={phase} onChange={(v) => { setPhase(v); setPage(1); }} options={[{ value: 'all', label: '全部阶段' }, { value: '一期', label: '一期' }, { value: '二期', label: '二期' }, { value: '三期', label: '三期' }]} />
            <Select style={{ width: 128 }} value={type} onChange={(v) => { setType(v); setPage(1); }} options={[{ value: 'all', label: '全部类型' }, ...ALL_TYPES.map((t) => ({ value: t, label: t }))]} />
            <span className="faint" style={{ fontSize: 11.5 }}>{pool.length} / {REQ_STATS.sourceIndex} 项</span>
            <span className="sp" />
            <a className="muted" style={{ fontSize: 12, cursor: 'pointer' }} onClick={reset}>清空筛选</a>
          </div>

          <div className="card req-list" style={{ overflow: 'hidden' }}>
            {pageRows.length === 0 && <div className="empty-hint">没有匹配的功能条目。可清空筛选条件或扩大业务域范围后重试。</div>}
            {pageRows.map((f) => {
              const cov = coverageOf(f.moduleCode);
              return (
                <div className="fn-row" key={f.id} onClick={() => openFn(f)}>
                  <div className="fn-id">{f.id}</div>
                  <div className="fn-main">
                    <div className="row gap8" style={{ flexWrap: 'wrap' }}>
                      <span className="fn-name">{f.name}</span>
                      <PriorityTag p={f.priority} /><span className="phase-tag">{f.phase}</span><span className="phase-tag">{f.type}</span>
                      <Tooltip title={COVERAGE_META[cov.level].note}>
                        <span className="phase-tag" style={{ background: COVERAGE_META[cov.level].bg, color: COVERAGE_META[cov.level].color }}>{cov.label}</span>
                      </Tooltip>
                    </div>
                    <div className="muted" style={{ fontSize: 12, marginTop: 4, lineHeight: 1.65 }}>{f.brief}</div>
                    <div className="faint" style={{ fontSize: 11, marginTop: 4 }}>{f.domainCode} · {f.category} · {f.moduleName}{demoModules.has(f.moduleCode) ? ' · 本模块含可演示场景' : ''}</div>
                  </div>
                  <FileSearchOutlined className="faint" style={{ fontSize: 13, marginTop: 4 }} />
                </div>
              );
            })}
          </div>

          <div className="row gap12" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <span className="faint" style={{ fontSize: 11.5 }}>第 {safePage} / {totalPages} 页 · 共 {pool.length} 项 · 每页 {PAGE_SIZE} 项</span>
            <Pagination current={safePage} pageSize={PAGE_SIZE} total={pool.length} onChange={(p) => setPage(p)} showSizeChanger={false} size="small" />
          </div>

          <div className="card">
            <div className="card-head"><div className="t">实现深度口径 <span className="s">如实标注，不虚报功能完成度</span></div></div>
            <div className="card-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 12 }}>
              <div style={{ background: '#FDF8EA', border: '1px solid #F0E0B8', borderRadius: 10, padding: '12px 14px' }}>
                <div className="row gap8" style={{ marginBottom: 6 }}><AppstoreOutlined style={{ color: '#C98F00' }} /><b style={{ fontSize: 12.5 }}>场景可演示</b><SmallTag tone="gold">{Array.from(new Set(ALL_FUNCTIONS.map((f) => f.moduleCode))).filter((mc) => coverageOf(mc).level === 'demo').length} 个模块</SmallTag></div>
                <div style={{ fontSize: 12, lineHeight: 1.75, color: '#6F6A5E' }}>{COVERAGE_META.demo.note}。包含台账增删改查、状态流转、审批与跨模块联动等可交互场景。</div>
              </div>
              <div style={{ background: '#F6F5F1', border: '1px solid #EAE7DF', borderRadius: 10, padding: '12px 14px' }}>
                <div className="row gap8" style={{ marginBottom: 6 }}><FileSearchOutlined style={{ color: '#6F6A5E' }} /><b style={{ fontSize: 12.5 }}>需求已登记</b><SmallTag tone="default">{REQ_STATS.modules - Array.from(new Set(ALL_FUNCTIONS.map((f) => f.moduleCode))).filter((mc) => coverageOf(mc).level === 'demo').length} 个模块</SmallTag></div>
                <div style={{ fontSize: 12, lineHeight: 1.75, color: '#6F6A5E' }}>{COVERAGE_META.ledger.note}。完整功能名称、业务说明、输入输出与验收标准已结构化入库，可在本页或对应业务域「功能基线」中检索查看，但不代表已逐项完成专属界面开发。</div>
              </div>
            </div>
          </div>

          <div className="faint" style={{ fontSize: 11.5, lineHeight: 1.75 }}>
            差异说明：三张源表（主索引 513 项、模块管理表 81 个模块、需求描述表）对业务域/模块的划分、功能命名与排序存在不一致。系统采用主索引 513 项作为功能基线，按功能编号/M1-M？小类/名称三级匹配后，478 项在三表均有对应；仅主索引出现 35 项；旧版需求表独有 57 项（不删除，归档于 requirements.json 的 legacyOnly 与差异文档，待业务确认）。详见 docs/数据冲突与处理依据.md。
          </div>
        </div>
      </div>

      <FunctionDrawer fn={fnObj} open={!!fnObj} onClose={closeFn} />
    </div>
  );
}
