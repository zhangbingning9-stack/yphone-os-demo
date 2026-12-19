import { Drawer, Tag, Button } from 'antd';
import { FileSearchOutlined } from '@ant-design/icons';
import type { FlatFunction } from '../data/req';
import { coverageOfFunction, COVERAGE_META } from '../data/req';
import { PriorityTag, SmallTag } from './ui';
import { useNavigate } from 'react-router-dom';

export default function FunctionDrawer({ fn, open, onClose }: { fn: FlatFunction | null; open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  if (!fn) return <Drawer open={open} onClose={onClose} width={560} />;
  const cov = COVERAGE_META[coverageOfFunction(fn).level];
  const rows: { k: string; v: string }[] = [
    { k: '业务说明', v: fn.brief || '—' },
    { k: '详细描述', v: fn.desc || '—' },
    { k: '补充说明', v: fn.descNote || '—' },
    { k: '输入', v: fn.input || '—' },
    { k: '输出', v: fn.output || '—' },
    { k: '验收标准', v: fn.acceptance || '—' },
  ];
  return (
    <Drawer
      open={open}
      onClose={onClose}
      width={580}
      title={<span style={{ fontSize: 13, letterSpacing: '0.08em', color: '#6F6A5E' }}>需求基线 · 功能条目</span>}
      footer={<div className="drawer-foot"><span className="faint" style={{ fontSize: 11.5 }}>来源：需求工作簿主索引第 {fn.source.indexRow} 行</span><Button onClick={onClose}>关闭</Button></div>}
    >
      <div className="detail-head">
        <div className="dh-code">{fn.id}</div>
        <h3>{fn.name}</h3>
        <div className="row gap8" style={{ flexWrap: 'wrap' }}>
          <PriorityTag p={fn.priority} />
          <Tag bordered={false} style={{ margin: 0, background: '#F4F1E8', color: '#6F6A5E' }}>{fn.phase}</Tag>
          <Tag bordered={false} style={{ margin: 0, background: '#F4F1E8', color: '#6F6A5E' }}>{fn.type}</Tag>
          <Tag bordered={false} style={{ margin: 0, background: cov.bg, color: cov.color }}>{cov.label}</Tag>
        </div>
      </div>
      <div className="kv-grid">
        <div className="kv"><div className="k">所属业务域</div><div className="v">{fn.domainName}</div></div>
        <div className="kv"><div className="k">所属模块</div><div className="v">{fn.moduleCode} · {fn.moduleName}</div></div>
        <div className="kv"><div className="k">功能分类</div><div className="v">{fn.category || '—'}</div></div>
        <div className="kv"><div className="k">建议岗位</div><div className="v">{fn.role || '—'}</div></div>
      </div>
      <div className="section-title">业务定义</div>
      {rows.filter((r) => r.v && r.v !== '—').map((r) => (
        <div key={r.k} style={{ marginBottom: 14 }}>
          <div className="faint" style={{ fontSize: 11, marginBottom: 3 }}>{r.k}</div>
          <div className="drawer-text">{r.v}</div>
        </div>
      ))}
      <div className="section-title">实现深度（如实标注）</div>
      <div style={{ background: '#FAF8F2', border: '1px solid #EFECE3', borderRadius: 10, padding: '12px 14px' }}>
        <div className="row gap8" style={{ marginBottom: 6 }}><SmallTag tone="default">{cov.label}</SmallTag><span style={{ fontSize: 12.5, fontWeight: 600 }}>{fn.moduleCode} · {fn.moduleName}</span></div>
        <div style={{ fontSize: 12, color: '#6F6A5E', lineHeight: 1.75 }}>{cov.note}。本前端仅演示核心业务链路，详细需求背景与验收口径以上方原文为准。</div>
        <Button size="small" icon={<FileSearchOutlined />} style={{ marginTop: 10 }} onClick={() => { onClose(); navigate(`/domain/${fn.domainCode}?tab=functions&fn=${fn.id}`); }}>在该业务域中查看</Button>
      </div>
      <div className="section-title">来源追溯</div>
      <div className="kv-grid">
        <div className="kv"><div className="k">主索引行</div><div className="v mono">{fn.source.indexRow}</div></div>
        <div className="kv"><div className="k">模块表行 / 需求表行</div><div className="v mono">{fn.source.moduleRow ?? '—'} / {fn.source.requirementRow ?? '—'}</div></div>
        <div className="kv full"><div className="k">匹配方式</div><div className="v mono">{fn.match}</div></div>
      </div>
    </Drawer>
  );
}
