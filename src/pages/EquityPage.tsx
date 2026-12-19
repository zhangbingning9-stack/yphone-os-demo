import { useMemo, useState } from 'react';
import { Button, Tag } from 'antd';
import { ApartmentOutlined, AimOutlined, TeamOutlined } from '@ant-design/icons';
import { Background, BackgroundVariant, BaseEdge, Controls, EdgeLabelRenderer, Handle, Position, ReactFlow, getSmoothStepPath } from '@xyflow/react';
import type { Edge, EdgeProps, Node } from '@xyflow/react';
import { PageHeader, SmallTag, AccessDenied } from '../components/ui';
import { EQUITY_DATASETS, SEED_ROLES, type EquityDataset, type EquityNode } from '../data/org';
import { useAppStore } from '../store/useAppStore';
import { canAccessPage } from '../lib/permissions';

function EquityCard({ data, selected }: any) {
  const kind: string = data.kind;
  const cls = kind === 'entity' ? 'eq-card entity' : kind === 'pool' ? 'eq-card pool' : 'eq-card person';
  return (
    <div className={`${cls} ${data.featured ? 'featured' : ''} ${data.muted ? 'muted' : ''} ${selected ? 'selected' : ''}`}>
      <Handle type="target" position={Position.Top} className="eq-handle" />
      <div className="eq-node-kind">{kind === 'entity' ? '法人主体' : kind === 'pool' ? '持股平台' : '自然人股东'}</div>
      <div className="eq-node-label">{data.label}</div>
      {data.sub && <div className="eq-node-sub">{data.sub}</div>}
      <Handle type="source" position={Position.Bottom} className="eq-handle" />
    </div>
  );
}
const nodeTypes = { equity: EquityCard };

/**
 * 股权连线：使用自定义标签层（EdgeLabelRenderer），允许按边微调标签偏移，
 * 避免多人同时持股时百分比标签互相压盖；标签层位于节点之上，不会被节点遮挡。
 */
function EquityLine({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, style, markerEnd, data }: EdgeProps) {
  const [path, labelX, labelY] = getSmoothStepPath({
    sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition, borderRadius: 6,
  });
  const d = (data ?? {}) as { text?: string; dx?: number; dy?: number };
  return (
    <>
      <BaseEdge id={id} path={path} style={style} markerEnd={markerEnd} />
      {d.text && (
        <EdgeLabelRenderer>
          <div
            className="eq-edge-label"
            style={{ transform: `translate(-50%, -50%) translate(${labelX + (d.dx ?? 0)}px, ${labelY + (d.dy ?? 0)}px)` }}
          >
            {d.text}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
const edgeTypes = { equityLine: EquityLine };

export default function EquityPage() {
  const account = useAppStore((s) => s.account);
  const role = SEED_ROLES.find((r) => r.account === account);
  const [datasetId, setDatasetId] = useState<EquityDataset['id']>('current');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const dataset = EQUITY_DATASETS.find((d) => d.id === datasetId) ?? EQUITY_DATASETS[0];

  const nodes: Node[] = useMemo(
    () => dataset.nodes.map((n: EquityNode) => ({
      id: n.id,
      type: 'equity',
      position: { x: n.x, y: n.y },
      data: { ...n },
      selected: n.id === selectedId,
      draggable: true,
      style: { width: n.kind === 'entity' ? 190 : 140 },
    })),
    [dataset, selectedId],
  );

  const edges: Edge[] = useMemo(
    () => dataset.edges.map((e) => ({
      id: `${e.from}-${e.to}`,
      source: e.from,
      target: e.to,
      type: 'equityLine',
      data: { text: e.label, dx: e.dx ?? 0, dy: e.dy ?? 0 },
      animated: false,
      style: { stroke: e.dashed ? '#C9C1AE' : '#C2A35B', strokeWidth: 1.6, strokeDasharray: e.dashed ? '5 4' : undefined },
      markerEnd: { type: 'arrowclosed' as any, color: '#C2A35B', width: 16, height: 16 },
    })),
    [dataset],
  );

  if (!role) return null;
  if (!canAccessPage(role, 'equity')) {
    return <AccessDenied title="当前角色无权访问「股权穿透」" hint={`「${role.name}」的可见范围为：${role.scope}。股权穿透面向公司治理相关角色开放，请在右上角切换演示身份（如董事长 chairman）。`} />;
  }

  const selNode = dataset.nodes.find((n) => n.id === selectedId) ?? null;
  const inEdges = dataset.edges.filter((e) => e.to === selectedId);
  const outEdges = dataset.edges.filter((e) => e.from === selectedId);

  return (
    <div className="page page-enter">
      <PageHeader
        eyebrow="EQUITY PENETRATION · 股权与表决权"
        title="股权穿透"
        chip={<span className="head-chip">架构表口径 · 3 个视角</span>}
        desc="以永丰控股为核心向上穿透至自然人股东与持股平台，向下穿透至各成员企业；同时区分当前股权、规划后股权与规划后表决权三个口径，避免把规划误读为既成事实。"
        actions={
          <div className="row gap8">
            {EQUITY_DATASETS.map((d) => (
              <Button key={d.id} type={d.id === datasetId ? 'primary' : 'default'} onClick={() => { setDatasetId(d.id); setSelectedId(null); }}>{d.label}</Button>
            ))}
          </div>
        }
      />

      <div className="two-col" style={{ gridTemplateColumns: 'minmax(0, 1.75fr) minmax(0, 1fr)' }}>
        <div className="card">
          <div className="card-head">
            <div className="t">{dataset.label} <span className="s">拖拽节点可调整布局 · 滚轮缩放 · 点击节点查看权益明细</span></div>
            <SmallTag tone="gold">{dataset.nodes.length} 节点 · {dataset.edges.length} 条股权线</SmallTag>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            <div className="equity-canvas">
              <ReactFlow
                key={dataset.id}
                nodes={nodes}
                edges={edges}
                edgeTypes={edgeTypes}
                nodeTypes={nodeTypes}
                fitView
                fitViewOptions={{ padding: 0.05 }}
                minZoom={0.3}
                maxZoom={1.5}
                nodesConnectable={false}
                onNodeClick={(_: any, node: Node) => setSelectedId(node.id)}
                onPaneClick={() => setSelectedId(null)}
                proOptions={{ hideAttribution: true }}
              >
                <Background variant={BackgroundVariant.Dots} gap={22} size={1.2} color="#DDD6C6" />
                <Controls showInteractive={false} position="bottom-right" />
              </ReactFlow>
            </div>
            <div className="eq-legend">
              <span><i className="lg-dot person" /> 自然人股东</span>
              <span><i className="lg-dot pool" /> 持股平台 / 预留池</span>
              <span><i className="lg-dot entity" /> 法人主体（深色 = 核心主体）</span>
              <span><i className="lg-line" /> 股权 / 表决权比例</span>
            </div>
          </div>
        </div>

        <div className="stack">
          <div className="card">
            <div className="card-head"><div className="t">口径摘要 <span className="s">{dataset.label}</span></div></div>
            <div className="card-body">
              {dataset.summary.map((s, i) => (
                <div key={i} className="pulse-row" style={{ paddingTop: i === 0 ? 0 : 12 }}>
                  <div className="row gap8" style={{ justifyContent: 'space-between' }}>
                    <span className="muted" style={{ fontSize: 12 }}>{s.label}</span>
                    <span className="num" style={{ fontSize: 17, fontWeight: 600 }}>{s.value}</span>
                  </div>
                  <div className="faint" style={{ fontSize: 11.5, marginTop: 3, lineHeight: 1.6 }}>{s.note}</div>
                </div>
              ))}
              <div style={{ marginTop: 12, background: '#FDF7E6', border: '1px dashed #E9D49B', borderRadius: 8, padding: '10px 12px', fontSize: 11.5, lineHeight: 1.75, color: '#6B551B' }}>
                <b>口径说明：</b>{dataset.note}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-head"><div className="t">节点与权益明细</div></div>
            <div className="card-body">
              {!selNode && (
                <div className="empty-hint">
                  <AimOutlined style={{ marginRight: 6 }} />在左侧图谱中点击任意股东、持股平台或企业节点，查看其上层出资人与下层被投资主体的股权 / 表决权比例。
                </div>
              )}
              {selNode && (
                <>
                  <div className="row gap8" style={{ marginBottom: 10 }}>
                    <span className="grade-badge" style={{ width: 30, height: 30, background: selNode.kind === 'entity' ? '#2A2C2B' : '#FBF0D5', color: selNode.kind === 'entity' ? '#EEAA01' : '#8A5A00', borderColor: 'transparent' }}>
                      {selNode.kind === 'entity' ? <ApartmentOutlined /> : <TeamOutlined />}
                    </span>
                    <div><div style={{ fontSize: 14, fontWeight: 600 }}>{selNode.label}</div><div className="faint" style={{ fontSize: 11.5 }}>{selNode.sub}</div></div>
                    {selNode.muted && <Tag bordered={false} color="default" style={{ marginLeft: 'auto' }}>待登记 / 未载明</Tag>}
                  </div>
                  <div className="kv-grid" style={{ gridTemplateColumns: '1fr' }}>
                    <div className="kv">
                      <div className="k">上层出资人（{inEdges.length}）</div>
                      <div className="v drawer-text">
                        {inEdges.length === 0 && <span className="faint">{selNode.kind === 'person' || selNode.kind === 'pool' ? '自然人 / 平台节点，无上层股权登记。' : '架构表未载明上层出资人（如伟峰资源：尚未载明股权，暂不连线）。'}</span>}
                        {inEdges.map((e) => <div key={`${e.from}-${e.to}`}>· {dataset.nodes.find((n) => n.id === e.from)?.label} → <b>{e.label}</b></div>)}
                      </div>
                    </div>
                    <div className="kv">
                      <div className="k">下层被投资主体（{outEdges.length}）</div>
                      <div className="v drawer-text">
                        {outEdges.length === 0 && <span className="faint">无下层出资。</span>}
                        {outEdges.map((e) => <div key={`${e.from}-${e.to}`}>· {dataset.nodes.find((n) => n.id === e.to)?.label} → <b>{e.label}</b></div>)}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-head"><div className="t">登记事实与待确认项</div></div>
            <div className="card-body" style={{ fontSize: 12, lineHeight: 1.8, color: '#6F6A5E' }}>
              <div>· 伟峰资源有限公司 2024 年注册，尚未开户，架构表「目前股权状态」未载明其股权，图谱中不臆造连线。</div>
              <div>· 规划后股权与表决权为「未来调整计划 / 调整后的表决权」口径，属规划草案，尚未生效；不得与当前登记股权混用。</div>
              <div>· 张自勇代持的王选姣 8%、张秉宁 5%、预留池 5% 在上层按登记口径列示，表决权未单列。</div>
              <div>· 规划后表决权：张自勇 85%、有限合伙人企业 15%（持股 10%）；其余股权表决权安排表中未载明，按原表保留、不做推断。</div>
            </div>
          </div>
        </div>
      </div>
      <div className="faint" style={{ fontSize: 11.5, marginTop: 12, lineHeight: 1.7 }}>
        数据来源：《副本YPHONE-20261215.xlsx》· 公司架构表（目前股权状态 / 未来调整计划 / 调整后的表决权）。本页仅做结构与口径展示，不提供股权变更办理。
      </div>
    </div>
  );
}
