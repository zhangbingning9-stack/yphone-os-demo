import { useMemo } from 'react';
import { Button, Segmented } from 'antd';
import { ArrowRightOutlined, BarChartOutlined, DollarOutlined, RiseOutlined, WalletOutlined } from '@ant-design/icons';
import type { EChartsOption } from 'echarts';
import { useNavigate } from 'react-router-dom';
import EChart from '../components/EChart';
import { PageHeader, SmallTag } from '../components/ui';
import { useAppStore } from '../store/useAppStore';
import { AR_AGING, COMPANY_IDS, INV_AGING, MONTHS, SEGMENTS, financeFor, financeRank, revenueShare } from '../data/finances';
import { companyById, DATA_DATE } from '../data/org';
import { pct } from '../lib/format';

const CHART_AXIS = { axisLine: { lineStyle: { color: '#E6E2D7' } }, axisTick: { show: false }, axisLabel: { color: '#9B9587', fontSize: 11 } };
const SPLIT = { lineStyle: { color: '#F0EDE5' } };

export default function Cockpit() {
  const navigate = useNavigate();
  const viewCompany = useAppStore((s) => s.viewCompany);
  const setViewCompany = useAppStore((s) => s.setViewCompany);
  const companies = useAppStore((s) => s.companies);

  const scope = viewCompany === 'GROUP' ? 'GROUP' : viewCompany;
  const f = useMemo(() => financeFor(scope), [scope]);
  const rank = useMemo(() => financeRank(), []);
  const rate = f.target ? f.revenueTotal / f.target : 0;
  const margin = f.revenueTotal ? f.gpTotal / f.revenueTotal : 0;
  const co = companyById(scope, companies);
  const isGroup = scope === 'GROUP';

  const revenueOption = useMemo<EChartsOption>(() => ({
    tooltip: { trigger: 'axis', backgroundColor: '#2A2C2B', borderWidth: 0, textStyle: { color: '#fff', fontSize: 12 } },
    legend: { data: ['营业收入', '毛利额'], top: 0, right: 4, textStyle: { color: '#6F6A5E', fontSize: 11 }, itemWidth: 10, itemHeight: 10 },
    grid: { left: 4, right: 8, top: 36, bottom: 0, containLabel: true },
    xAxis: { type: 'category', data: MONTHS, ...CHART_AXIS },
    yAxis: { type: 'value', name: '万元', nameTextStyle: { color: '#9B9587', fontSize: 10 }, splitLine: SPLIT, axisLabel: { color: '#9B9587', fontSize: 11 } },
    series: [
      { name: '营业收入', type: 'bar', data: f.revenue as unknown as number[], barWidth: '46%', itemStyle: { color: '#EEAA01', borderRadius: [3, 3, 0, 0] } },
      { name: '毛利额', type: 'line', data: f.grossProfit as unknown as number[], smooth: true, symbol: 'circle', symbolSize: 5, lineStyle: { color: '#2A2C2B', width: 2 }, itemStyle: { color: '#2A2C2B' }, areaStyle: { color: 'rgba(42,44,43,0.05)' } },
    ],
  }), [f]);

  const gaugeOption = useMemo<EChartsOption>(() => ({
    series: [{
      type: 'gauge', startAngle: 220, endAngle: -40, min: 0, max: 1.25, splitNumber: 5, center: ['50%', '58%'], radius: '92%',
      axisLine: { lineStyle: { width: 14, color: [[Math.min(1, rate), '#EEAA01'], [1.25, '#EFECE3']] } },
      progress: { show: false }, pointer: { show: false }, axisTick: { show: false }, splitLine: { show: false },
      axisLabel: { color: '#B4AE9F', fontSize: 10, distance: -34, formatter: (v: number) => `${Math.round(v * 100)}%` },
      detail: { valueAnimation: true, offsetCenter: [0, '-4%'], fontSize: 38, fontWeight: 600, color: '#2A2C2B', fontFamily: 'DIN Alternate, Bahnschrift, sans-serif', formatter: (v: number) => `${(v * 100).toFixed(1)}%` },
      title: { offsetCenter: [0, '24%'], color: '#6F6A5E', fontSize: 12 },
      data: [{ value: rate, name: '年度目标完成率' }],
    }],
  }), [rate]);

  const structureOption = useMemo<EChartsOption>(() => ({
    tooltip: { trigger: 'item', formatter: '{b}：{c}%', backgroundColor: '#2A2C2B', borderWidth: 0, textStyle: { color: '#fff', fontSize: 12 } },
    legend: { bottom: 0, icon: 'circle', itemWidth: 8, itemHeight: 8, textStyle: { color: '#6F6A5E', fontSize: 11 } },
    series: [{
      type: 'pie', radius: ['54%', '76%'], center: ['50%', '43%'], avoidLabelOverlap: true,
      itemStyle: { borderColor: '#fff', borderWidth: 3 },
      label: { show: false }, labelLine: { show: false },
      data: SEGMENTS.map((s) => ({ name: s.name, value: s.value, itemStyle: { color: s.color } })),
    }],
    graphic: [{
      type: 'text', left: 'center', top: '37%',
      style: { text: `${f.revenueTotal.toLocaleString()}\n万元`, textAlign: 'center', fill: '#2A2C2B', fontSize: 19, fontWeight: 600, lineHeight: 24, fontFamily: 'DIN Alternate, sans-serif' },
    }, { type: 'text', left: 'center', top: '49%', style: { text: '年度营收', fill: '#9B9587', fontSize: 11, textAlign: 'center' } }],
  }), [f]);

  const rankOption = useMemo<EChartsOption>(() => {
    const sorted = [...rank].reverse();
    return {
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: '#2A2C2B', borderWidth: 0, textStyle: { color: '#fff', fontSize: 12 }, valueFormatter: (v) => `${Number(v).toLocaleString()} 万元` },
      grid: { left: 8, right: 46, top: 8, bottom: 0, containLabel: true },
      xAxis: { type: 'value', splitLine: SPLIT, axisLabel: { color: '#9B9587', fontSize: 11 } },
      yAxis: { type: 'category', data: sorted.map((r) => companyById(r.id, companies)?.shortName ?? r.id), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: '#6F6A5E', fontSize: 12 } },
      series: [{
        type: 'bar', barWidth: '42%', data: sorted.map((r) => ({ value: r.revenue, itemStyle: { color: r.id === scope ? '#EEAA01' : '#CFC7B2', borderRadius: [0, 4, 4, 0] } })),
        label: { show: true, position: 'right', formatter: (p: any) => Number(p.value).toLocaleString(), color: '#6F6A5E', fontSize: 11, fontFamily: 'DIN Alternate, sans-serif' },
      }],
    };
  }, [rank, scope, companies]);

  const agingOption = useMemo<EChartsOption>(() => ({
    tooltip: { trigger: 'axis', backgroundColor: '#2A2C2B', borderWidth: 0, textStyle: { color: '#fff', fontSize: 12 }, valueFormatter: (v) => `${Number(v).toLocaleString()} 万元` },
    grid: { left: 4, right: 8, top: 28, bottom: 0, containLabel: true },
    xAxis: { type: 'category', data: AR_AGING.map((a) => a.label), ...CHART_AXIS, axisLabel: { color: '#9B9587', fontSize: 10.5, interval: 0 } },
    yAxis: { type: 'value', splitLine: SPLIT, axisLabel: { color: '#9B9587', fontSize: 11 } },
    series: [{ type: 'bar', data: AR_AGING.map((a, i) => ({ value: a.value, itemStyle: { color: ['#F0C96B', '#E7B441', '#EEAA01', '#C98F00', '#2A2C2B'][i], borderRadius: [4, 4, 0, 0] } })), barWidth: '46%' }],
  }), []);

  const invOption = useMemo<EChartsOption>(() => ({
    tooltip: { trigger: 'axis', backgroundColor: '#2A2C2B', borderWidth: 0, textStyle: { color: '#fff', fontSize: 12 }, valueFormatter: (v) => `${Number(v).toLocaleString()} 万元` },
    grid: { left: 4, right: 8, top: 28, bottom: 0, containLabel: true },
    xAxis: { type: 'category', data: INV_AGING.map((a) => a.label), ...CHART_AXIS, axisLabel: { color: '#9B9587', fontSize: 10.5, interval: 0 } },
    yAxis: { type: 'value', splitLine: SPLIT, axisLabel: { color: '#9B9587', fontSize: 11 } },
    series: [{ type: 'bar', data: INV_AGING.map((a, i) => ({ value: a.value, itemStyle: { color: ['#9FB0B8', '#7C919B', '#5C7682', '#3D5A63', '#2A3C42'][i], borderRadius: [4, 4, 0, 0] } })), barWidth: '46%' }],
  }), []);

  const arTotal = AR_AGING.reduce((s, a) => s + a.value, 0);
  const invTotal = INV_AGING.reduce((s, a) => s + a.value, 0);

  return (
    <div className="page page-enter">
      <PageHeader
        eyebrow="STRATEGY COCKPIT · 经营决策"
        title="战略驾驶舱"
        chip={<span className="head-chip">{isGroup ? 'GROUP · 合并口径' : co?.code ?? scope}</span>}
        desc={isGroup ? '以集团合并口径俯瞰五家成员企业的增长、盈利与现金。数据为前端演示数据，金额按人民币折算，单位：万元。' : `${co?.name ?? ''} · ${co?.region ?? ''} · ${co?.category ?? ''}。金额按人民币折算，单位：万元；账龄结构仍为集团合并口径（演示）。`}
        actions={<Button type="primary" icon={<BarChartOutlined />} onClick={() => navigate('/requirements')}>查看需求基线</Button>}
      />

      <div style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <span className="faint" style={{ fontSize: 12 }}>数据口径</span>
        <Segmented value={scope} onChange={(v) => setViewCompany(String(v))} options={[{ value: 'GROUP', label: '集团合并' }, ...companies.map((c) => ({ value: c.id, label: c.shortName }))]} />
        <span className="faint" style={{ fontSize: 11.5 }}>数据截至 {DATA_DATE} · 12 月为滚动预测</span>
        {!isGroup && <SmallTag tone="gold">单主体营收占集团 {pct(revenueShare(scope))}</SmallTag>}
      </div>

      <div className="metric-strip">
        <div className="ms"><div className="k">年度营收目标</div><div className="v">{f.target.toLocaleString()}<small>万元</small></div><div className="s">2026 财年</div></div>
        <div className="ms"><div className="k">累计营业收入</div><div className="v">{f.revenueTotal.toLocaleString()}<small>万元</small></div><div className="s">{isGroup ? '五家主体合并' : co?.shortName}</div></div>
        <div className="ms"><div className="k">毛利额 / 毛利率</div><div className="v">{Math.round(f.gpTotal).toLocaleString()}<small>万元</small></div><div className="s"><b style={{ color: '#1C6B45' }}>{pct(margin)}</b> · 同比口径不变</div></div>
        <div className="ms"><div className="k">期末现金储备</div><div className="v">{f.cashTotal.toLocaleString()}<small>万元</small></div><div className="s">12 月末余额</div></div>
        <div className="ms"><div className="k">在手订单</div><div className="v">{f.backlog.toLocaleString()}<small>万元</small></div><div className="s">待交付确认收入</div></div>
        <div className="ms"><div className="k">目标完成率</div><div className="v" style={{ color: rate >= 1 ? '#1C6B45' : rate >= 0.9 ? '#C98F00' : '#C4121B' }}>{pct(rate)}</div><div className="s">距目标 {f.target - f.revenueTotal > 0 ? `还差 ${Math.round(f.target - f.revenueTotal).toLocaleString()} 万元` : '已超额达成'}</div></div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.9fr) minmax(0, 1fr)', gap: 16, marginBottom: 16 }} className="cockpit-row">
        <div className="card">
          <div className="card-head"><div className="t">月度营收与毛利趋势 <span className="s">单位：万元</span></div></div>
          <div className="card-body"><EChart option={revenueOption} height={290} /></div>
        </div>
        <div className="card">
          <div className="card-head"><div className="t">年度目标达成</div><span className="faint" style={{ fontSize: 11 }}>目标 {f.target.toLocaleString()} 万元</span></div>
          <div className="card-body">
            <EChart option={gaugeOption} height={220} />
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed #EFECE3', paddingTop: 12, marginTop: 4 }}>
              <div><div className="faint" style={{ fontSize: 11 }}>累计营收</div><div className="num" style={{ fontSize: 17, fontWeight: 600 }}>{f.revenueTotal.toLocaleString()}</div></div>
              <div style={{ textAlign: 'right' }}><div className="faint" style={{ fontSize: 11 }}>利润贡献（毛利）</div><div className="num" style={{ fontSize: 17, fontWeight: 600 }}>{Math.round(f.gpTotal).toLocaleString()}</div></div>
            </div>
          </div>
        </div>
      </div>

      <div className="two-col" style={{ marginBottom: 16 }}>
        <div className="card">
          <div className="card-head"><div className="t">业务结构 <span className="s">按业务板块收入占比（集团口径）</span></div></div>
          <div className="card-body"><EChart option={structureOption} height={250} /></div>
        </div>
        <div className="card">
          <div className="card-head"><div className="t">主体经营贡献 <span className="s">年度累计营收 · 万元</span></div><MouseRank scope={scope} /></div>
          <div className="card-body"><EChart option={rankOption} height={250} /></div>
          <div className="card-body" style={{ paddingTop: 0, paddingBottom: 16 }}>
            {rank.map((r, i) => (
              <div className="pulse-row" key={r.id}>
                <span className="row gap8"><span className="rank-no">{String(i + 1).padStart(2, '0')}</span>{companyById(r.id, companies)?.shortName}<span className="faint" style={{ fontSize: 11 }}>{companyById(r.id, companies)?.category}</span></span>
                <span className="num">毛利率 <b>{pct(r.margin)}</b></span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="two-col" style={{ marginBottom: 16 }}>
        <div className="card">
          <div className="card-head"><div className="t">应收账龄结构 <span className="s">集团合并口径 · 合计 {arTotal.toLocaleString()} 万元</span></div><SmallTag tone="gold">180 天以上 {pct(AR_AGING[4].value / arTotal)}</SmallTag></div>
          <div className="card-body"><EChart option={agingOption} height={240} /></div>
        </div>
        <div className="card">
          <div className="card-head"><div className="t">库存账龄结构 <span className="s">集团合并口径 · 合计 {invTotal.toLocaleString()} 万元</span></div><SmallTag tone="red">90 天以上 {pct((INV_AGING[2].value + INV_AGING[3].value + INV_AGING[4].value) / invTotal)}</SmallTag></div>
          <div className="card-body"><EChart option={invOption} height={240} /></div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <div className="t">经营脉搏 <span className="s">需要经营者持续关注的五个经营信号</span></div>
          <Button type="link" size="small" onClick={() => navigate('/portal')}>返回集团门户 <ArrowRightOutlined /></Button>
        </div>
        <div className="card-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0 24px' }}>
          <Pulse icon={<DollarOutlined />} title="应收与回款" value={`${arTotal.toLocaleString()} 万元`} note={`其中 180 天以上 ${AR_AGING[4].value} 万元，需重点催收`} />
          <Pulse icon={<WalletOutlined />} title="库存资金占用" value={`${invTotal.toLocaleString()} 万元`} note={`90 天以上库龄合计 ${INV_AGING[2].value + INV_AGING[3].value + INV_AGING[4].value} 万元`} />
          <Pulse icon={<RiseOutlined />} title="现金安全垫" value={`${(f.cashTotal / (f.revenueTotal / 12)).toFixed(1)} 个月`} note="以当前营收节奏估算的可覆盖月数" />
          <Pulse icon={<BarChartOutlined />} title="在手订单覆盖" value={`${((f.backlog / (f.revenueTotal / 12)) || 0).toFixed(1)} 个月`} note={`在手订单 ${f.backlog.toLocaleString()} 万元`} />
          <Pulse icon={<DollarOutlined />} title="毛利率" value={pct(margin)} note={isGroup ? '通信设备主业贡献主要毛利' : `${co?.shortName} · 按主体结构测算`} />
        </div>
      </div>

      <div className="faint" style={{ textAlign: 'center', fontSize: 11, marginTop: 20 }}>
        说明：本页经营指标为前端演示数据，用于展示驾驶舱交互与可视化能力，不代表永丰控股真实财务数据。
      </div>
    </div>
  );
}

function Pulse({ icon, title, value, note }: { icon: React.ReactNode; title: string; value: string; note: string }) {
  return (
    <div style={{ padding: '13px 0', borderBottom: '1px dashed #EFECE3' }}>
      <div className="row gap8" style={{ color: '#6F6A5E', fontSize: 12 }}><span style={{ color: '#C98F00' }}>{icon}</span>{title}</div>
      <div className="num" style={{ fontSize: 22, fontWeight: 600, margin: '5px 0 3px' }}>{value}</div>
      <div className="faint" style={{ fontSize: 11.5, lineHeight: 1.6 }}>{note}</div>
    </div>
  );
}

function MouseRank({ scope }: { scope: string }) {
  const scopeLabel = scope === 'GROUP' ? '集团合并' : '所选主体高亮';
  return <span className="faint" style={{ fontSize: 11 }}>{scopeLabel}</span>;
}
