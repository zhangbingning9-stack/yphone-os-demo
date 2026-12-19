import { useEffect, useState } from 'react';
import { App, Button, Drawer, Form, Input, Modal, Select, Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ApartmentOutlined, BankOutlined, EditOutlined, GlobalOutlined, PlusOutlined, SearchOutlined, SwapOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import { SEED_ROLES } from '../data/org';
import type { Company, Currency } from '../types';
import { PageHeader, SmallTag, AccessDenied } from '../components/ui';
import { canAccessPage, canEdit } from '../lib/permissions';
import { Input as AntInput } from 'antd';
import { CURRENCY_LABEL } from '../data/org';

const CATEGORIES = ['股权投资类', '贸易类', '服务类', '生产与再生产类'];
const STATUSES = ['运营中', '筹备中', '暂停运营', '已注销'];
const LEVELS = ['一级', '二级', '三级'];

export default function CompaniesPage() {
  const navigate = useNavigate();
  const { message } = App.useApp();
  const account = useAppStore((s) => s.account);
  const companies = useAppStore((s) => s.companies);
  const viewCompany = useAppStore((s) => s.viewCompany);
  const setViewCompany = useAppStore((s) => s.setViewCompany);
  const role = SEED_ROLES.find((r) => r.account === account);

  const [kw, setKw] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Company | null>(null);

  if (!role) return null;
  if (!canAccessPage(role, 'companies')) {
    return <AccessDenied title="当前角色无权访问「公司架构」" hint={`「${role.name}」的可见范围为：${role.scope}。公司架构面向治理职责角色开放，请在右上角切换演示身份（如董事长 chairman）。`} />;
  }

  const editable = canEdit(role, 'D01');
  const selected = companies.find((c) => c.id === selectedId) ?? null;

  const filtered = companies.filter((c) => !kw.trim() || `${c.name} ${c.shortName} ${c.code} ${c.category} ${c.region} ${c.shareholding}`.toLowerCase().includes(kw.trim().toLowerCase()));

  const columns: ColumnsType<Company> = [
    {
      title: '成员企业', dataIndex: 'name', render: (_: string, c: Company) => (
        <div>
          <div className="row gap8"><span className="title-cell">{c.shortName}</span>{c.id === viewCompany && <SmallTag tone="gold">当前口径</SmallTag>}</div>
          <div className="sub-cell">{c.name}</div>
        </div>
      ),
    },
    { title: '编码', dataIndex: 'code', width: 100, render: (v: string) => <span className="link-code">{v}</span> },
    { title: '层级', dataIndex: 'level', width: 78, render: (v: string) => <SmallTag>{v}</SmallTag> },
    { title: '业务类别', dataIndex: 'category', width: 130 },
    { title: '注册 / 经营地区', dataIndex: 'region', width: 168, render: (v: string) => <span className="muted">{v}</span> },
    { title: '记账本位币', dataIndex: 'currency', width: 122, render: (v: Currency) => <span style={{ whiteSpace: 'nowrap' }}>{v} · {CURRENCY_LABEL[v]}</span> },
    { title: '状态', dataIndex: 'status', width: 96, render: (v: string) => <SmallTag tone={v === '运营中' ? 'green' : v === '筹备中' ? 'gold' : 'default'}>{v}</SmallTag> },
  ];

  return (
    <div className="page page-enter">
      <PageHeader
        eyebrow="CORPORATE STRUCTURE · 公司架构"
        title="公司架构"
        chip={<span className="head-chip">{companies.length} 家成员企业 · 1 个控股平台</span>}
        desc="集中维护集团各主体的层级、业务类别、注册地区、本位币、股东与职责。架构事实以公司架构表为准；主数据变更仅董事长 / 集团总经理角色可操作，并同步到全局公司口径切换与股权穿透。"
        actions={editable ? <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); setFormOpen(true); }}>新增公司档案</Button> : <SmallTag tone="default">当前身份仅可查看</SmallTag>}
      />

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className="kpi gold">
          <div className="k-label">成员企业（含集团母公司）</div>
          <div className="k-value">{companies.length}<small>家</small></div>
          <div className="k-sub">一级 {companies.filter((c) => c.level === '一级').length} 家 · 二级 {companies.filter((c) => c.level === '二级').length} 家</div>
        </div>
        <div className="kpi">
          <div className="k-label">运营状态</div>
          <div className="k-value">{companies.filter((c) => c.status === '运营中').length}<small>家运营中</small></div>
          <div className="k-sub">筹备中 {companies.filter((c) => c.status === '筹备中').length} 家 · 暂停 / 其他 {companies.filter((c) => c.status !== '运营中' && c.status !== '筹备中').length} 家</div>
        </div>
        <div className="kpi">
          <div className="k-label">业务类别覆盖</div>
          <div className="k-value">{new Set(companies.map((c) => c.category)).size}<small>类</small></div>
          <div className="k-sub">{Array.from(new Set(companies.map((c) => c.category))).join(' · ')}</div>
        </div>
        <div className="kpi ink">
          <div className="k-label">股权已载明主体</div>
          <div className="k-value">{companies.filter((c) => c.shareholding && !/未载明|待登记/.test(c.shareholding)).length}<small>家</small></div>
          <div className="k-sub">待登记 / 未载明：{companies.filter((c) => !c.shareholding || /未载明|待登记/.test(c.shareholding)).length} 家（如伟峰资源）</div>
        </div>
      </div>

      <div className="filter-bar">
        <AntInput prefix={<SearchOutlined style={{ color: '#9B9587' }} />} placeholder="搜索公司名称、编码、类别、地区、股东…" style={{ width: 320 }} value={kw} onChange={(e) => setKw(e.target.value)} allowClear />
        <span className="faint" style={{ fontSize: 11.5 }}>共 {filtered.length} 家</span>
        <span className="sp" />
        <Button size="small" icon={<ApartmentOutlined />} onClick={() => navigate('/equity')}>查看股权穿透图谱</Button>
      </div>

      <div className="card table-card">
        <Table<Company>
          rowKey="id"
          columns={columns}
          dataSource={filtered}
          pagination={false}
          onRow={(c) => ({ onClick: () => setSelectedId(c.id) })}
          scroll={{ x: 980 }}
        />
      </div>
      <div className="faint" style={{ fontSize: 11.5, marginTop: 10, lineHeight: 1.7 }}>
        点击任意公司行查看完整档案（职责、注册地址、股东结构、备注）。{editable ? '当前身份可编辑公司主数据。' : '当前身份仅可查看；公司主数据维护请切换为董事长 / 集团总经理。'}
      </div>

      <Drawer
        open={!!selected}
        onClose={() => setSelectedId(null)}
        width={600}
        title={<div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span style={{ width: 32, height: 32, borderRadius: 8, background: '#2A2C2B', color: '#EEAA01', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><BankOutlined /></span><div><div style={{ fontSize: 15, fontWeight: 600 }}>{selected?.shortName}</div><div style={{ fontSize: 11.5, color: '#9B9587' }}>{selected?.name}</div></div></div>}
      >
        {selected && (
          <>
            <div className="detail-head">
              <div className="dh-code">ENTITY PROFILE · {selected.code}</div>
              <div className="row gap8" style={{ flexWrap: 'wrap', marginTop: 4 }}>
                <SmallTag tone="gold">{selected.level}主体</SmallTag><SmallTag>{selected.category}</SmallTag><SmallTag>{CURRENCY_LABEL[selected.currency]}（{selected.currency}）</SmallTag>
                <SmallTag tone={selected.status === '运营中' ? 'green' : 'gold'}>{selected.status}</SmallTag>
              </div>
            </div>
            <div className="kv-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <div className="kv"><div className="k">公司全称</div><div className="v">{selected.name}</div></div>
              <div className="kv"><div className="k">公司编码</div><div className="v num">{selected.code}</div></div>
              <div className="kv"><div className="k">注册 / 经营地区</div><div className="v">{selected.region}</div></div>
              <div className="kv"><div className="k">注册地址</div><div className="v">{selected.address || '—'}</div></div>
              <div className="kv full"><div className="k">股东 / 持股结构</div><div className="v">{selected.shareholding || '待登记'}</div></div>
              <div className="kv full"><div className="k">业务职责</div><div className="v drawer-text">{selected.role}</div></div>
              <div className="kv full"><div className="k">备注与来源说明</div><div className="v drawer-text">{selected.remark || '—'}</div></div>
            </div>
            <div className="drawer-foot" style={{ justifyContent: 'space-between' }}>
              <div className="row gap8">
                {editable && <Button icon={<EditOutlined />} onClick={() => { setEditing(selected); setFormOpen(true); setSelectedId(null); }}>编辑公司档案</Button>}
                <Button icon={<SwapOutlined />} onClick={() => { setViewCompany(selected.id); message.success(`数据口径已切换为「${selected.shortName}」`); navigate('/cockpit'); }}>以该公司口径查看驾驶舱</Button>
              </div>
              <div className="row gap8">
                <Button icon={<GlobalOutlined />} onClick={() => { setSelectedId(null); navigate('/equity'); }}>股权穿透</Button>
                <Button onClick={() => setSelectedId(null)}>关闭</Button>
              </div>
            </div>
          </>
        )}
      </Drawer>

      <CompanyFormModal open={formOpen} company={editing} onClose={() => { setFormOpen(false); setEditing(null); }} />
    </div>
  );
}

function CompanyFormModal({ open, company, onClose }: { open: boolean; company: Company | null; onClose: () => void }) {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const createCompany = useAppStore((s) => s.createCompany);
  const updateCompany = useAppStore((s) => s.updateCompany);

  useEffect(() => {
    if (!open) return;
    if (company) form.setFieldsValue({ ...company });
    else {
      form.resetFields();
      form.setFieldsValue({ level: '二级', category: '贸易类', currency: 'HKD', status: '筹备中', region: '中国香港' });
    }
  }, [open, company, form]);

  const submit = (values: any) => {
    const payload = {
      name: values.name?.trim(), shortName: values.shortName?.trim(), code: values.code?.trim(), level: values.level, category: values.category,
      region: values.region?.trim(), currency: values.currency, status: values.status, role: values.role?.trim() || '', address: values.address?.trim() || '', shareholding: values.shareholding?.trim() || '待登记', remark: values.remark?.trim() || undefined,
    };
    if (company) {
      const ok = updateCompany(company.id, payload);
      if (ok) { message.success('公司档案已更新'); onClose(); } else message.error('更新失败：当前身份无权限');
    } else {
      if (!payload.name || !payload.shortName) { message.error('请填写公司全称与简称'); return; }
      const c = createCompany(payload as Company);
      if (c) { message.success(`已新增成员企业「${c.shortName}」，可在全局公司口径切换中选择`); onClose(); } else message.error('新增失败：当前身份无权限，请切换为董事长身份');
    }
  };

  return (
    <Modal open={open} onCancel={onClose} onOk={() => form.submit()} title={company ? `编辑公司档案 · ${company.shortName}` : '新增公司档案'} okText="保存" cancelText="取消" width={640} destroyOnHidden>
      <Form form={form} layout="vertical" onFinish={submit} requiredMark={false} style={{ marginTop: 12 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 14px' }}>
          <Form.Item name="name" label="公司全称" rules={[{ required: true, message: '请输入公司全称' }]} style={{ gridColumn: '1 / -1' }}><Input placeholder="如：香港为峰国际有限公司" /></Form.Item>
          <Form.Item name="shortName" label="简称" rules={[{ required: true, message: '请输入简称' }]}><Input placeholder="如：为峰国际" /></Form.Item>
          <Form.Item name="code" label="公司编码" rules={[{ required: true, message: '请输入编码' }]}><Input placeholder="如 HK-WFI" /></Form.Item>
          <Form.Item name="level" label="层级" rules={[{ required: true }]}><Select options={LEVELS.map((x) => ({ value: x, label: x }))} /></Form.Item>
          <Form.Item name="category" label="业务类别" rules={[{ required: true }]}><Select options={CATEGORIES.map((x) => ({ value: x, label: x }))} /></Form.Item>
          <Form.Item name="currency" label="记账本位币" rules={[{ required: true }]}><Select options={(['CNY', 'HKD', 'USD'] as Currency[]).map((c) => ({ value: c, label: `${c} · ${CURRENCY_LABEL[c]}` }))} /></Form.Item>
          <Form.Item name="status" label="运营状态" rules={[{ required: true }]}><Select options={STATUSES.map((x) => ({ value: x, label: x }))} /></Form.Item>
          <Form.Item name="region" label="注册 / 经营地区" rules={[{ required: true }]}><Input placeholder="如 中国香港" /></Form.Item>
          <Form.Item name="shareholding" label="股东 / 持股结构"><Input placeholder="如 张自勇 100%" /></Form.Item>
          <Form.Item name="address" label="注册地址" style={{ gridColumn: '1 / -1' }}><Input /></Form.Item>
          <Form.Item name="role" label="业务职责" style={{ gridColumn: '1 / -1' }}><Input.TextArea rows={2} placeholder="该主体在集团内承担的职能" /></Form.Item>
          <Form.Item name="remark" label="备注" style={{ gridColumn: '1 / -1' }}><Input.TextArea rows={2} /></Form.Item>
        </div>
        <div className="faint" style={{ fontSize: 11.5 }}>公司档案为全局主数据：新增或修改后，全局公司口径切换、驾驶舱与股权穿透将同步反映。</div>
      </Form>
    </Modal>
  );
}
