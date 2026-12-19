import { useEffect } from 'react';
import { App, Form, Input, InputNumber, Modal, Select, Input as AntInput } from 'antd';
import type { BizRecord } from '../types';
import { DOMAIN_OPS } from '../data/domains';
import { useAppStore } from '../store/useAppStore';
import { nowDate } from '../lib/format';

interface Props {
  open: boolean;
  onClose: () => void;
  domainCode: string;
  record?: BizRecord | null;
  defaultModuleCode?: string;
}

export default function RecordFormModal({ open, onClose, domainCode, record, defaultModuleCode }: Props) {
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const cfg = DOMAIN_OPS[domainCode];
  const companies = useAppStore((s) => s.companies);
  const account = useAppStore((s) => s.account);
  const createRecord = useAppStore((s) => s.createRecord);
  const updateRecord = useAppStore((s) => s.updateRecord);

  const editing = !!record && record.status === 'draft';

  useEffect(() => {
    if (!open) return;
    if (editing && record) {
      form.setFieldsValue({
        moduleCode: record.moduleCode, title: record.title, party: record.party, amount: record.amount,
        companyId: record.companyId, owner: record.owner, date: record.date, note: record.note,
        ...(record.payload ?? {}),
      });
    } else {
      form.resetFields();
      form.setFieldsValue({ moduleCode: defaultModuleCode || cfg.categories[0]?.moduleCode, companyId: 'C-HUBEI', date: nowDate(), amount: 0, owner: '' });
    }
  }, [open, record, editing, cfg, defaultModuleCode, form]);

  const submit = async () => {
    try {
      const v = await form.validateFields();
      const payload: Record<string, string | number> = {};
      for (const f of cfg.extraFields ?? []) {
        if (v[f.key] !== undefined && v[f.key] !== '' && v[f.key] !== null) payload[f.key] = v[f.key];
      }
      const base = {
        moduleCode: v.moduleCode, title: v.title.trim(), party: v.party.trim(), amount: Number(v.amount) || 0,
        companyId: v.companyId, owner: v.owner?.trim() || '', date: v.date || nowDate(), note: v.note || '', payload,
      };
      if (editing && record) {
        const ok = updateRecord(record.id, base);
        if (!ok) { message.error('当前角色无权编辑该单据'); return; }
        message.success('草稿已更新');
      } else {
        const rec = createRecord({ domainCode, ...base });
        if (!rec) { message.error('当前角色无权在该业务域新建单据'); return; }
        message.success(`草稿 ${rec.code} 已创建`);
      }
      onClose();
    } catch { /* 表单校验失败，保留界面提示 */ }
  };

  return (
    <Modal open={open} onCancel={onClose} onOk={submit} title={editing ? `编辑草稿 · ${record?.code}` : cfg.entryLabel} okText={editing ? '保存草稿' : '创建草稿'} cancelText="取消" width={620} destroyOnHidden>
      <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
          <Form.Item name="moduleCode" label="所属模块" rules={[{ required: true, message: '请选择模块' }]}>
            <Select options={cfg.categories.map((c) => ({ value: c.moduleCode, label: `${c.moduleCode} · ${c.label}` }))} />
          </Form.Item>
          <Form.Item name="companyId" label="归属主体" rules={[{ required: true, message: '请选择主体' }]}>
            <Select options={companies.map((c) => ({ value: c.id, label: `${c.shortName}（${c.region}）` }))} />
          </Form.Item>
        </div>
        <Form.Item name="title" label={cfg.titleLabel} rules={[{ required: true, message: '请输入事项名称' }]}>
          <Input placeholder={cfg.titlePlaceholder} maxLength={80} />
        </Form.Item>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
          <Form.Item name="party" label={cfg.partyLabel} rules={[{ required: true, message: '请输入相对方' }]}>
            <Input placeholder={cfg.partyPlaceholder} />
          </Form.Item>
          <Form.Item name="amount" label={cfg.amountLabel}>
            <InputNumber style={{ width: '100%' }} min={0} step={100} placeholder="0" />
          </Form.Item>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0 16px' }}>
          <Form.Item name="owner" label="经办人" rules={[{ required: true, message: '请输入经办人' }]}>
            <Input placeholder="姓名" />
          </Form.Item>
          <Form.Item name="date" label="业务日期" rules={[{ required: true, message: '请选择日期' }]}>
            <AntInput type="date" />
          </Form.Item>
          {(cfg.extraFields ?? []).slice(0, 1).map((f) => (
            <Form.Item key={f.key} name={f.key} label={f.label} rules={[]}>
              {f.type === 'select' ? (
                <Select allowClear placeholder="请选择" options={(f.options ?? []).map((o) => ({ value: o, label: o }))} />
              ) : f.type === 'date' ? <AntInput type="date" /> : f.type === 'number' ? <InputNumber style={{ width: '100%' }} /> : <Input placeholder={f.placeholder} />}
            </Form.Item>
          ))}
        </div>
        {(cfg.extraFields ?? []).slice(1).length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
            {(cfg.extraFields ?? []).slice(1).map((f) => (
              <Form.Item key={f.key} name={f.key} label={f.label}>
                {f.type === 'select' ? (
                  <Select allowClear placeholder="请选择" options={(f.options ?? []).map((o) => ({ value: o, label: o }))} />
                ) : f.type === 'date' ? <AntInput type="date" /> : f.type === 'number' ? <InputNumber style={{ width: '100%' }} /> : <Input placeholder={f.placeholder} />}
              </Form.Item>
            ))}
          </div>
        )}
        <Form.Item name="note" label="备注说明">
          <Input.TextArea rows={3} placeholder="补充业务背景、审批依据或待办事项…" maxLength={300} showCount />
        </Form.Item>
      </Form>
      <div className="faint" style={{ fontSize: 11.5, marginTop: -6 }}>
        新建后为「草稿」，可在详情中编辑并提交审批；审批通过后按业务域规则触发下游单据（演示规则）。当前操作人：{account ? '已登录用户' : '—'}
      </div>
    </Modal>
  );
}
