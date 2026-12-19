import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { App, Button, Drawer, Form, Input, InputNumber, Modal, Popconfirm, Select, Table, Empty } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ArrowRightOutlined, DeleteOutlined, EditOutlined, LaptopOutlined, PlusOutlined, SearchOutlined, SwapOutlined } from '@ant-design/icons';
import { useAppStore, nextDeviceStatuses } from '../store/useAppStore';
import { SEED_ROLES, companyById } from '../data/org';
import { DEVICE_GRADES, DEVICE_STATUSES } from '../data/devices';
import type { Device, DeviceCategory, DeviceStatus, Currency } from '../types';
import { PageHeader, SmallTag, AccessDenied } from '../components/ui';
import { canAccessPage, canEdit } from '../lib/permissions';
import { money, nowDate } from '../lib/format';

const STATUS_VIEW: Record<DeviceStatus, { color: string; bg: string; dot: string }> = {
  '待检': { color: '#8A5A00', bg: '#FBF0D5', dot: '#EEAA01' },
  '在库': { color: '#1C6B45', bg: '#E6F2EA', dot: '#2E8B57' },
  '待售': { color: '#2F4E73', bg: '#EAF0F6', dot: '#3D5A80' },
  '已售': { color: '#45413A', bg: '#EAE6DC', dot: '#6F6A5E' },
  '维修中': { color: '#8A4B1F', bg: '#FBEDE1', dot: '#C77A3A' },
  '已报废': { color: '#A01A20', bg: '#FAE8E8', dot: '#C4121B' },
};
const CATEGORIES: DeviceCategory[] = ['通信设备', '电力设备', 'IC 芯片'];
const DEVICE_STATUS_ICON: Record<DeviceStatus, string> = { '待检': '检', '在库': '库', '待售': '售', '已售': '出', '维修中': '修', '已报废': '废' };

function DevStatusPill({ s }: { s: DeviceStatus }) {
  const v = STATUS_VIEW[s];
  return <span className="status-pill" style={{ color: v.color, background: v.bg }}><i style={{ background: v.dot }} />{s}</span>;
}

export default function DevicesPage() {
  const navigate = useNavigate();
  const { message, modal } = App.useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const account = useAppStore((s) => s.account);
  const devices = useAppStore((s) => s.devices);
  const companies = useAppStore((s) => s.companies);
  const viewCompany = useAppStore((s) => s.viewCompany);
  const records = useAppStore((s) => s.records);
  const changeDeviceStatus = useAppStore((s) => s.changeDeviceStatus);
  const deleteDevice = useAppStore((s) => s.deleteDevice);
  const role = SEED_ROLES.find((r) => r.account === account);

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [kw, setKw] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Device | null>(null);
  const [flowNote, setFlowNote] = useState('');

  const snParam = searchParams.get('sn');
  const selected = snParam ? devices.find((d) => d.sn === snParam) ?? null : null;

  if (!role) return null;
  if (!canAccessPage(role, 'devices')) {
    return <AccessDenied title="当前角色无权访问「一机一档」" hint={`「${role.name}」的可见范围为：${role.scope}。一机一档面向设备、质量、售后、采购与销售相关角色开放，请在右上角切换演示身份（如工程师 engineer、董事长 chairman）。`} />;
  }

  const canEditDevice = canEdit(role, 'D07') || canEdit(role, 'D04') || canEdit(role, 'D06');
  const canDelDevice = canEdit(role, 'D07');

  const openDevice = (sn: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('sn', sn);
    setSearchParams(next, { replace: true });
  };
  const closeDevice = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('sn');
    setSearchParams(next, { replace: true });
    setFlowNote('');
  };

  const scoped = devices.filter((d) => viewCompany === 'GROUP' || d.companyId === viewCompany);
  const counts: Record<string, number> = { all: scoped.length };
  DEVICE_STATUSES.forEach((s) => { counts[s] = scoped.filter((d) => d.status === s).length; });

  const filtered = scoped.filter((d) => {
    if (statusFilter !== 'all' && d.status !== statusFilter) return false;
    if (categoryFilter !== 'all' && d.category !== categoryFilter) return false;
    if (kw.trim()) {
      const q = kw.trim().toLowerCase();
      if (!`${d.sn} ${d.name} ${d.model} ${d.brand} ${d.location} ${d.source}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const inStockValue = scoped.filter((d) => ['待检', '在库', '待售', '维修中'].includes(d.status)).reduce((s, d) => s + d.cost, 0);
  const avgScore = scoped.length ? Math.round(scoped.reduce((s, d) => s + d.score, 0) / scoped.length) : 0;

  const columns: ColumnsType<Device> = [
    {
      title: '设备（名称 / 型号）', dataIndex: 'name', render: (_: string, d: Device) => (
        <div>
          <div className="title-cell">{d.name}</div>
          <div className="sub-cell">{d.brand} · {d.model}<span style={{ marginLeft: 8 }} className="link-code">{d.sn}</span></div>
        </div>
      ),
    },
    { title: '类别', dataIndex: 'category', width: 108, render: (v: string) => <SmallTag>{v}</SmallTag> },
    {
      title: '成色 / 评分', dataIndex: 'grade', width: 116, render: (_: string, d: Device) => (
        <span className="row gap8"><span className="grade-badge" data-grade={String(d.grade).replace(/[+-]/, '')}>{d.grade}</span><span className="num" style={{ fontSize: 12.5 }}>{d.score}<span className="faint" style={{ fontSize: 10 }}> 分</span></span></span>
      ),
    },
    { title: '状态', dataIndex: 'status', width: 100, render: (v: DeviceStatus) => <DevStatusPill s={v} /> },
    {
      title: '归属 / 库位', dataIndex: 'location', width: 188, render: (_: string, d: Device) => (
        <div><div style={{ fontSize: 12.5 }}>{d.location}</div><div className="sub-cell">{companyById(d.companyId, companies)?.shortName ?? d.companyId}</div></div>
      ),
    },
    {
      title: '成本 → 报价', dataIndex: 'price', width: 148, align: 'right', render: (_: number, d: Device) => (
        <div><div className="amount-cell">{d.price ? money(d.price, d.currency) : <span className="faint">未定价</span>}</div><div className="sub-cell">{money(d.cost, d.currency)}</div></div>
      ),
    },
    { title: '入库日期', dataIndex: 'receivedAt', width: 104, render: (v: string) => <span className="num muted">{v}</span> },
  ];

  const nexts = selected ? nextDeviceStatuses(selected.status) : [];

  const doStatus = (st: DeviceStatus) => {
    if (!selected) return;
    modal.confirm({
      title: `将设备状态变更为「${st}」？`,
      content: (
        <div>
          <p style={{ fontSize: 12.5, color: '#6F6A5E', marginBottom: 6 }}>{selected.name}（{selected.sn}）当前状态：{selected.status}。</p>
          <div className="faint" style={{ fontSize: 11.5 }}>流转记录将写入设备时间线；状态流转遵循 DEVICE_FLOW 规则，逆向变更需要走维修/报废评估。</div>
        </div>
      ),
      okText: '确认变更', cancelText: '取消',
      onOk: () => {
        const ok = changeDeviceStatus(selected.id, st, flowNote.trim() || undefined);
        if (ok) { message.success(`已变更状态：${selected.status} → ${st}`); setFlowNote(''); } else message.error('状态变更失败：当前身份无权限，或该流转不允许');
      },
    });
  };

  const removeSelected = () => {
    if (!selected) return;
    const ok = deleteDevice(selected.id);
    if (ok) { message.success(`已删除设备档案 ${selected.sn}`); closeDevice(); } else message.error('删除失败：当前身份无权限');
  };

  const linked = selected
    ? records.filter((r) => `${r.title} ${r.note ?? ''} ${Object.values(r.payload ?? {}).join(' ')} ${r.party}`.includes(selected.sn) || (selected.status === '已售' && r.moduleCode === 'D04-M03' && r.domainCode === 'D04'))
    : [];

  const statusOrder = ['待检', '在库', '待售', '维修中', '已售', '已报废'] as DeviceStatus[];

  return (
    <div className="page page-enter">
      <PageHeader
        eyebrow="DEVICE PASSPORT · 一机一档"
        title="一机一档"
        chip={<span className="head-chip">序列号贯穿全生命周期</span>}
        desc="每台回收或采购的设备都以唯一序列号建档，检测、维修、翻新、仓储、销售与售后事件逐条沉淀，形成可追溯的设备履历。"
        actions={canEditDevice ? <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); setFormOpen(true); }}>新建设备档案</Button> : <SmallTag tone="default">当前身份仅可查看</SmallTag>}
      />

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className="kpi gold">
          <div className="k-label">设备档案（当前口径）</div>
          <div className="k-value">{scoped.length}<small>台</small></div>
          <div className="k-sub">{viewCompany === 'GROUP' ? '集团合并 · 全主体' : companyById(viewCompany, companies)?.shortName ?? viewCompany}</div>
        </div>
        <div className="kpi">
          <div className="k-label">在库 / 待售设备</div>
          <div className="k-value">{(counts['在库'] ?? 0) + (counts['待售'] ?? 0) + (counts['待检'] ?? 0)}<small>台</small></div>
          <div className="k-sub">其中待检 {counts['待检'] ?? 0} 台 · 待售 {counts['待售'] ?? 0} 台</div>
        </div>
        <div className="kpi">
          <div className="k-label">在库成本占用</div>
          <div className="k-value">{inStockValue.toLocaleString()}<small>本币合计</small></div>
          <div className="k-sub">待检 / 在库 / 待售 / 维修中设备的采购成本</div>
        </div>
        <div className="kpi ink">
          <div className="k-label">平均检测评分</div>
          <div className="k-value">{avgScore}<small>分</small></div>
          <div className="k-sub">A 级 {scoped.filter((d) => String(d.grade).startsWith('A')).length} 台 · 已售 {counts['已售'] ?? 0} 台 · 报废 {counts['已报废'] ?? 0} 台</div>
        </div>
      </div>

      <div className="dev-summary-row">
        <div className={`dev-sum ${statusFilter === 'all' ? 'active' : ''}`} onClick={() => setStatusFilter('all')}>
          <div className="v">{counts.all}</div><div className="l">全部设备</div>
        </div>
        {statusOrder.map((s) => (
          <div key={s} className={`dev-sum ${statusFilter === s ? 'active' : ''}`} onClick={() => setStatusFilter(statusFilter === s ? 'all' : s)}>
            <div className="row gap8" style={{ alignItems: 'center' }}><span className="grade-badge" style={{ background: STATUS_VIEW[s].bg, color: STATUS_VIEW[s].color, borderColor: 'transparent', width: 22, height: 22, fontSize: 11 }}>{DEVICE_STATUS_ICON[s]}</span><div className="v" style={{ margin: 0 }}>{counts[s] ?? 0}</div></div>
            <div className="l">{s}</div>
          </div>
        ))}
      </div>

      <div className="filter-bar">
        <Input prefix={<SearchOutlined style={{ color: '#9B9587' }} />} placeholder="搜索序列号、设备名称、型号、品牌、库位…" style={{ width: 320 }} value={kw} onChange={(e) => setKw(e.target.value)} allowClear />
        <Select style={{ width: 140 }} value={categoryFilter} onChange={setCategoryFilter} options={[{ value: 'all', label: '全部类别' }, ...CATEGORIES.map((c) => ({ value: c, label: c }))]} />
        <span className="faint" style={{ fontSize: 11.5 }}>共 {filtered.length} 台</span>
        <span className="sp" />
        {!canEditDevice && <SmallTag tone="default">当前角色：{role.name} · 只读</SmallTag>}
        {canEditDevice && <SmallTag tone="gold">可建档 / 更新检测与流转（{role.name}）</SmallTag>}
      </div>

      <div className="card table-card">
        <Table<Device>
          rowKey="id"
          columns={columns}
          dataSource={filtered}
          pagination={{ pageSize: 8, showSizeChanger: false, showTotal: (t) => `共 ${t} 台设备` }}
          onRow={(d) => ({ onClick: () => openDevice(d.sn) })}
          locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={<span className="muted">当前筛选条件下没有设备档案，试试调整筛选条件。</span>} style={{ padding: '26px 0' }} /> }}
          scroll={{ x: 1020 }}
        />
      </div>

      <div className="faint" style={{ fontSize: 11.5, marginTop: 10, lineHeight: 1.7 }}>
        点击任意行查看设备档案。状态流转规则：待检 → 在库 / 维修中 / 已报废；在库 → 待售 / 维修中；待售 → 已售 / 维修中；维修中 → 待售 / 已报废；已售与已报废为终态。当前身份：{role.name}（{canEditDevice ? '可维护' : '只读'}）。
      </div>

      <Drawer
        open={!!selected}
        onClose={closeDevice}
        width={660}
        title={
          selected ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ width: 32, height: 32, borderRadius: 8, background: '#2A2C2B', color: '#EEAA01', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><LaptopOutlined /></span>
              <div><div style={{ fontSize: 15, fontWeight: 600 }}>{selected.name}</div><div style={{ fontSize: 11.5, color: '#9B9587', fontFamily: 'var(--mono)', letterSpacing: '0.04em' }}>{selected.sn} · 一机一档</div></div>
            </div>
          ) : '设备档案'
        }
        extra={selected && <div className="row gap8"><SmallTag tone="gold">{selected.grade} 级 · {selected.score} 分</SmallTag><DevStatusPill s={selected.status} /></div>}
      >
        {selected && (
          <>
            <div className="detail-head">
              <div className="dh-code">DEVICE PASSPORT · {selected.id}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div>
                  <h3 style={{ margin: '2px 0 6px', fontSize: 19, fontWeight: 600 }}>{selected.name}</h3>
                  <div className="row gap8" style={{ flexWrap: 'wrap' }}>
                    <SmallTag>{selected.category}</SmallTag><SmallTag>{selected.brand}</SmallTag><SmallTag>{selected.model}</SmallTag>
                    <SmallTag tone="gold">{companyById(selected.companyId, companies)?.shortName ?? selected.companyId}</SmallTag>
                  </div>
                </div>
                <div style={{ textAlign: 'right', flex: 'none' }}><div className="faint" style={{ fontSize: 11 }}>挂牌报价</div><div className="num" style={{ fontSize: 20, fontWeight: 600 }}>{selected.price ? money(selected.price, selected.currency) : '未定价'}</div></div>
              </div>
            </div>

            <div className="section-title">设备评测</div>
            <div className="device-score-bar" style={{ marginBottom: 8 }}><i style={{ width: `${selected.score}%` }} /></div>
            <div className="row gap8" style={{ justifyContent: 'space-between', marginBottom: 16 }}>
              <span className="faint" style={{ fontSize: 11.5 }}>综合检测评分（满分 100）</span><span className="num" style={{ fontSize: 12.5 }}>{selected.score} / 100 · {selected.grade} 级成色</span>
            </div>

            <div className="kv-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <div className="kv"><div className="k">序列号</div><div className="v num">{selected.sn}</div></div>
              <div className="kv"><div className="k">设备类别</div><div className="v">{selected.category}</div></div>
              <div className="kv"><div className="k">品牌 / 型号</div><div className="v">{selected.brand} · {selected.model}</div></div>
              <div className="kv"><div className="k">成色 / 评分</div><div className="v">{selected.grade} 级 · {selected.score} 分</div></div>
              <div className="kv"><div className="k">归属主体</div><div className="v">{companyById(selected.companyId, companies)?.name ?? selected.companyId}</div></div>
              <div className="kv"><div className="k">当前库位</div><div className="v">{selected.location}</div></div>
              <div className="kv"><div className="k">累计成本</div><div className="v num">{money(selected.cost, selected.currency)}</div></div>
              <div className="kv"><div className="k">报价</div><div className="v num">{selected.price ? money(selected.price, selected.currency) : '未定价'}</div></div>
              <div className="kv"><div className="k">入库日期</div><div className="v num">{selected.receivedAt}</div></div>
              <div className="kv"><div className="k">来源 / 备注</div><div className="v">{selected.source}</div></div>
              <div className="kv full"><div className="k">备注</div><div className="v drawer-text">{selected.note || <span className="faint">无</span>}</div></div>
            </div>

            {nexts.length > 0 && (
              <>
                <div className="section-title">状态流转</div>
                {canEditDevice ? (
                  <>
                    <Input.TextArea rows={2} placeholder="流转备注（可选）：如检测结论、维修结果、交付说明等" value={flowNote} onChange={(e) => setFlowNote(e.target.value)} style={{ marginBottom: 10 }} maxLength={120} showCount />
                    <div className="row gap8" style={{ flexWrap: 'wrap', marginBottom: 6 }}>
                      {nexts.map((st) => (
                        <Button key={st} icon={<SwapOutlined />} onClick={() => doStatus(st)} style={{ borderColor: STATUS_VIEW[st].dot, color: STATUS_VIEW[st].color, background: STATUS_VIEW[st].bg }}>变更为「{st}」</Button>
                      ))}
                    </div>
                    <div className="faint" style={{ fontSize: 11.5, marginBottom: 6 }}>当前状态：{selected.status}。可选流转：{nexts.join(' / ')}。变更后自动写入时间线。</div>
                  </>
                ) : <div className="empty-hint">当前身份「{role.name}」无设备状态流转权限。可切换为工程师 / 董事长身份操作。</div>}
              </>
            )}

            <div className="section-title">设备事件时间线（{selected.events.length}）</div>
            <div className="timeline">
              {[...selected.events].reverse().map((ev, i) => (
                <div className="tl-item" key={i}>
                  <div className="tl-head">
                    <span className="tl-action">{ev.title}</span>
                    <span className="tl-by">{ev.by}</span>
                    <span className="tl-at">{ev.at}</span>
                  </div>
                  {ev.note && <div className="tl-note">{ev.note}</div>}
                </div>
              ))}
            </div>

            {linked.length > 0 && (
              <>
                <div className="section-title">关联业务单据（{linked.length}）</div>
                {linked.slice(0, 6).map((r) => (
                  <div className="list-row" key={r.id} style={{ cursor: 'pointer', paddingLeft: 0, paddingRight: 0 }} onClick={() => navigate(`/domain/${r.domainCode}?tab=ledger&rec=${r.code}`)}>
                    <div className="lr-icon"><ArrowRightOutlined /></div>
                    <div className="lr-main"><div className="lr-title"><span className="link-code" style={{ marginRight: 8 }}>{r.code}</span>{r.title}</div><div className="lr-meta"><span>{r.party}</span><span>{r.date}</span></div></div>
                    <span className="amount-cell">{r.amount ? money(r.amount, r.currency) : '—'}</span>
                  </div>
                ))}
              </>
            )}

            <div className="drawer-foot" style={{ justifyContent: 'space-between' }}>
              <div className="row gap8">
                {canEditDevice && <Button icon={<EditOutlined />} onClick={() => { setEditing(selected); setFormOpen(true); closeDevice(); }}>编辑档案</Button>}
                {canDelDevice && (
                  <Popconfirm title="删除该设备档案？" description="删除后不可恢复，相关时间线一并删除。" okText="删除" cancelText="取消" okButtonProps={{ danger: true }} onConfirm={removeSelected}>
                    <Button danger icon={<DeleteOutlined />}>删除档案</Button>
                  </Popconfirm>
                )}
              </div>
              <Button onClick={closeDevice}>关闭</Button>
            </div>
          </>
        )}
      </Drawer>

      <DeviceFormModal
        open={formOpen}
        device={editing}
        onClose={() => { setFormOpen(false); setEditing(null); }}
      />
    </div>
  );
}

function DeviceFormModal({ open, device, onClose }: { open: boolean; device: Device | null; onClose: () => void }) {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const companies = useAppStore((s) => s.companies);
  const createDevice = useAppStore((s) => s.createDevice);
  const updateDevice = useAppStore((s) => s.updateDevice);

  useEffect(() => {
    if (!open) return;
    if (device) {
      form.setFieldsValue({ ...device });
    } else {
      form.resetFields();
      form.setFieldsValue({ category: '通信设备', grade: 'B', score: 80, status: '待检', companyId: 'C-TECH', currency: 'HKD', cost: 0, price: 0, receivedAt: nowDate(), location: '香港大埔仓', source: '手动建档' });
    }
  }, [open, device, form]);

  const submit = (values: any) => {
    const data = {
      ...values,
      score: Number(values.score),
      cost: Number(values.cost),
      price: Number(values.price),
      note: values.note?.trim() || undefined,
    };
    if (device) {
      const ok = updateDevice(device.id, data, '编辑设备档案', '更新档案基础信息');
      if (ok) { message.success('设备档案已更新'); onClose(); } else message.error('更新失败：当前身份无权限');
    } else {
      const created = createDevice({ ...data, location: data.location?.trim() || '香港大埔仓', source: data.source?.trim() || '手动建档' });
      if (created) { message.success(`已新建设备档案 ${created.sn}`); onClose(); } else message.error('新建失败：当前身份无权限');
    }
  };

  return (
    <Modal open={open} onCancel={onClose} onOk={() => form.submit()} title={device ? `编辑设备档案 · ${device.sn}` : '新建设备档案'} okText="保存" cancelText="取消" width={640} destroyOnHidden>
      <Form form={form} layout="vertical" onFinish={submit} requiredMark={false} style={{ marginTop: 12 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 14px' }}>
          <Form.Item name="name" label="设备名称" rules={[{ required: true, message: '请输入设备名称' }]} style={{ gridColumn: '1 / -1' }}><Input placeholder="如：华为 CloudEngine S6730 交换机" /></Form.Item>
          <Form.Item name="category" label="设备类别" rules={[{ required: true }]}><Select options={CATEGORIES.map((c) => ({ value: c, label: c }))} /></Form.Item>
          <Form.Item name="brand" label="品牌" rules={[{ required: true, message: '请输入品牌' }]}><Input placeholder="如 HUAWEI" /></Form.Item>
          <Form.Item name="model" label="型号" rules={[{ required: true, message: '请输入型号' }]}><Input placeholder="如 S6730-H48X6C" /></Form.Item>
          <Form.Item name="grade" label="成色等级" rules={[{ required: true }]}><Select options={DEVICE_GRADES.map((g) => ({ value: g, label: `${g} 级` }))} /></Form.Item>
          <Form.Item name="score" label="检测评分（0–100）" rules={[{ required: true }]}><InputNumber min={0} max={100} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="status" label="当前状态" rules={[{ required: true }]}><Select options={DEVICE_STATUSES.map((s) => ({ value: s, label: s }))} /></Form.Item>
          <Form.Item name="companyId" label="归属主体" rules={[{ required: true }]}><Select options={companies.map((c) => ({ value: c.id, label: c.shortName }))} /></Form.Item>
          <Form.Item name="location" label="库位"><Input placeholder="如 香港大埔仓" /></Form.Item>
          <Form.Item name="cost" label="累计成本" rules={[{ required: true }]}><InputNumber min={0} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="price" label="挂牌报价（0 = 未定价）"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="currency" label="币种" rules={[{ required: true }]}><Select options={(['CNY', 'HKD', 'USD'] as Currency[]).map((c) => ({ value: c, label: c }))} /></Form.Item>
          <Form.Item name="receivedAt" label="入库日期" rules={[{ required: true }]}><Input type="date" /></Form.Item>
          <Form.Item name="source" label="来源"><Input placeholder="如 采购入库 PO-2612-xxx" /></Form.Item>
          <Form.Item name="note" label="备注" style={{ gridColumn: '1 / -1' }}><Input.TextArea rows={2} maxLength={200} /></Form.Item>
        </div>
        <div className="faint" style={{ fontSize: 11.5, marginBottom: 8 }}>保存后自动生成唯一序列号（新建时），并写入「建档入库」时间线事件。新建默认状态建议为「待检」。</div>
      </Form>
    </Modal>
  );
}
