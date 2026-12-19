import { useState } from 'react';
import { App, Button, Drawer, Input, Popconfirm, Space, Tooltip } from 'antd';
import { CheckOutlined, CloseOutlined, DeleteOutlined, EditOutlined, LinkOutlined, SendOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import type { BizRecord } from '../types';
import { useAppStore } from '../store/useAppStore';
import { SEED_ROLES, companyById } from '../data/org';
import { DOMAIN_OPS } from '../data/domains';
import { canApprove, canEdit, approverName } from '../lib/permissions';
import { money, shortDate } from '../lib/format';
import { StatusPill, SmallTag } from './ui';
import { moduleNameByCode } from '../data/req';

interface Props {
  record: BizRecord | null;
  open: boolean;
  onClose: () => void;
  onEdit?: (rec: BizRecord) => void;
  onOpenRecord?: (rec: BizRecord) => void;
}

export default function RecordDetailDrawer({ record, open, onClose, onEdit, onOpenRecord }: Props) {
  const { message, modal } = App.useApp();
  const [rejectNote, setRejectNote] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const account = useAppStore((s) => s.account);
  const records = useAppStore((s) => s.records);
  const companies = useAppStore((s) => s.companies);
  const submitRecord = useAppStore((s) => s.submitRecord);
  const approveRecord = useAppStore((s) => s.approveRecord);
  const rejectRecord = useAppStore((s) => s.rejectRecord);
  const deleteRecord = useAppStore((s) => s.deleteRecord);
  const setViewCompany = useAppStore((s) => s.setViewCompany);
  const role = SEED_ROLES.find((r) => r.account === account);

  if (!record) return <Drawer open={open} onClose={onClose} width={600} />;
  const live = records.find((r) => r.id === record.id) ?? record;
  const cfg = DOMAIN_OPS[live.domainCode];
  const editable = !!role && canEdit(role, live.domainCode);
  const approvable = !!role && canApprove(role, live.domainCode);
  const company = companyById(live.companyId, companies);
  const downstream = records.filter((r) => r.sourceCode === live.code || (live.links ?? []).includes(r.code));
  const upstream = live.sourceCode ? records.find((r) => r.code === live.sourceCode) : undefined;
  const moduleName = moduleNameByCode(live.domainCode, live.moduleCode);

  const act = (fn: () => boolean, ok: string, fail: string) => {
    const r = fn();
    if (r) message.success(ok); else message.error(fail || '操作未成功');
  };

  const doReject = () => {
    const note = rejectNote.trim();
    if (!note) { message.warning('请填写驳回意见'); return; }
    if (rejectRecord(live.id, note)) { message.success('已驳回并退回经办人'); setRejecting(false); setRejectNote(''); }
    else message.error('当前角色无权驳回该单据');
  };

  const footer = (
    <div className="drawer-foot">
      <div className="row gap8" style={{ flexWrap: 'wrap' }}>
        {live.status === 'draft' && editable && (
          <>
            <Popconfirm title="删除该草稿？" description="草稿删除后不可恢复。" okText="删除" cancelText="取消" onConfirm={() => act(() => deleteRecord(live.id), '草稿已删除', '删除失败')}>
              <Button danger icon={<DeleteOutlined />}>删除</Button>
            </Popconfirm>
            <Button icon={<EditOutlined />} onClick={() => onEdit?.(live)}>编辑</Button>
            <Button type="primary" icon={<SendOutlined />} onClick={() => act(() => submitRecord(live.id), `已提交审批，等待 ${approverName(live.domainCode)} 处理`, '当前角色无权提交')}>提交审批</Button>
          </>
        )}
        {live.status === 'pending' && approvable && (
          <>
            <Button danger icon={<CloseOutlined />} onClick={() => setRejecting((v) => !v)}>驳回</Button>
            <Button type="primary" icon={<CheckOutlined />} onClick={() => act(() => approveRecord(live.id), '审批通过；如触发下游联动已生成对应单据', '当前角色无权审批')}>通过审批</Button>
          </>
        )}
        {live.status === 'pending' && !approvable && <span className="faint" style={{ fontSize: 11.5 }}>等待「{approverName(live.domainCode)}」审批；当前角色无审批权</span>}
        {live.status === 'draft' && !editable && <span className="faint" style={{ fontSize: 11.5 }}>草稿仅创建与可编辑角色可操作</span>}
        {live.status === 'approved' && <span className="faint" style={{ fontSize: 11.5 }}><CheckOutlined style={{ color: '#1C6B45', marginRight: 5 }} />审批已通过 · 如需后续操作请在关联/下游单据中处理</span>}
        {live.status === 'closed' && <span className="faint" style={{ fontSize: 11.5 }}>该单据已办结归档，仅保留只读追溯</span>}
        {live.status === 'rejected' && <span className="faint" style={{ fontSize: 11.5 }}>已驳回：可参考处理意见后新建单据重新发起</span>}
      </div>
      <Button onClick={onClose}>关闭</Button>
    </div>
  );

  return (
    <Drawer open={open} onClose={onClose} width={620} footer={footer} title={<span style={{ fontSize: 13, letterSpacing: '0.08em', color: '#6F6A5E' }}>'单据详情'</span>}>
      <div className="detail-head">
        <div className="dh-code">{live.code}{upstream && <span style={{ color: '#9B9587', marginLeft: 10 }}>← 上游 {upstream.code}</span>}</div>
        <h3>{live.title}</h3>
        <div className="row gap8" style={{ flexWrap: 'wrap' }}>
          <StatusPill status={live.status} />
          <SmallTag>{live.domainCode} · {moduleName}</SmallTag>
          <SmallTag tone="gold">{shortDate(live.date)}</SmallTag>
        </div>
      </div>

      <div className="kv-grid">
        <div className="kv full"><div className="k">金额</div><div className="v amount-cell" style={{ fontSize: 22 }}>{money(live.amount, live.currency)}</div></div>
        <div className="kv"><div className="k">{cfg?.partyLabel ?? '相对方'}</div><div className="v">{live.party || '—'}</div></div>
        <div className="kv"><div className="k">归属主体</div><div className="v">
          {company ? (
            <a onClick={() => { setViewCompany(company.id); onClose(); }} style={{ color: '#C98F00', cursor: 'pointer' }}>{company.shortName}</a>
          ) : live.companyId}
          <span className="faint" style={{ marginLeft: 6, fontSize: 11 }}>{company?.region}</span>
        </div></div>
        <div className="kv"><div className="k">经办人</div><div className="v">{live.owner}</div></div>
        <div className="kv"><div className="k">业务日期</div><div className="v num">{shortDate(live.date)}</div></div>
      </div>

      {live.note && (
        <>
          <div className="section-title">业务说明 / 审批依据</div>
          <div className="drawer-text">{live.note}</div>
        </>
      )}

      {live.payload && Object.keys(live.payload).length > 0 && (
        <>
          <div className="section-title">业务要素</div>
          <div className="kv-grid">
            {Object.entries(live.payload).filter(([k]) => k !== 'settleFor').map(([k, v]) => (
              <div className={`kv ${String(v).length > 24 ? 'full' : ''}`} key={k}><div className="k">{k}</div><div className="v">{String(v) || '—'}</div></div>
            ))}
            {live.payload.settleFor && (
              <div className="kv full"><div className="k">核销采购订单</div><div className="v">
                {records.filter((r) => r.code === live.payload!.settleFor).map((r) => (
                  <a key={r.id} onClick={() => onOpenRecord?.(r)} style={{ color: '#C98F00', cursor: 'pointer', fontWeight: 600 }}>{r.code} · {r.title} →</a>
                ))}
              </div></div>
            )}
          </div>
        </>
      )}

      <div className="section-title">上下游关联</div>
      {!upstream && downstream.length === 0 && <div className="faint" style={{ fontSize: 12 }}>暂无关联单据。审批通过后，系统将按业务规则自动生成下游单据（如采购订单 → 入库通知 + 应付单）。</div>}
      {upstream && (
        <div className="list-row" style={{ paddingTop: 0 }}>
          <div className="lr-icon"><LinkOutlined /></div>
          <div className="lr-main">
            <div className="lr-title"><a onClick={() => onOpenRecord?.(upstream)} style={{ cursor: 'pointer' }}><span className="link-code">{upstream.code}</span>　{upstream.title}</a></div>
            <div className="lr-meta"><span>上游来源单据</span><StatusPill status={upstream.status} /></div>
          </div>
        </div>
      )}
      {downstream.map((d) => (
        <div className="list-row" key={d.id}>
          <div className="lr-icon"><LinkOutlined /></div>
          <div className="lr-main">
            <div className="lr-title"><a onClick={() => onOpenRecord?.(d)} style={{ cursor: 'pointer' }}><span className="link-code">{d.code}</span>　{d.title}</a></div>
            <div className="lr-meta"><span>下游联动单据 · {d.domainCode}</span><StatusPill status={d.status} /></div>
          </div>
          {onOpenRecord && <Button size="small" type="text" onClick={() => onOpenRecord(d)}>查看</Button>}
        </div>
      ))}

      <div className="section-title">流转记录</div>
      <div className="timeline">
        {[...live.history].reverse().map((h, i) => (
          <div className="tl-item" key={`${h.at}-${i}`}>
            <div className="tl-head"><span className="tl-action">{h.action}</span><span className="tl-by">{h.by}</span><span className="tl-at">{h.at}</span></div>
            {h.note && <div className="tl-note">{h.note}</div>}
          </div>
        ))}
      </div>

      {rejecting && live.status === 'pending' && (
        <div style={{ marginTop: 18, background: '#FAF8F2', border: '1px solid #EFECE3', borderRadius: 10, padding: 14 }}>
          <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 8 }}>驳回意见（必填）</div>
          <Input.TextArea value={rejectNote} onChange={(e) => setRejectNote(e.target.value)} rows={2} placeholder="请填写退回原因与补充要求…" />
          <div className="row gap8" style={{ marginTop: 10, justifyContent: 'flex-end' }}>
            <Button size="small" onClick={() => { setRejecting(false); setRejectNote(''); }}>取消</Button>
            <Button size="small" danger type="primary" onClick={doReject}>确认驳回</Button>
          </div>
        </div>
      )}

      <div style={{ marginTop: 20, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <Link to={`/domain/${live.domainCode}?tab=ledger`} onClick={onClose}><Button size="small" type="text">查看该业务域台账 →</Button></Link>
      </div>
    </Drawer>
  );
}
