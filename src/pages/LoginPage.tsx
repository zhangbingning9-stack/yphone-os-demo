import { useState } from 'react';
import { App, Button, Form, Input } from 'antd';
import { LockOutlined, UserOutlined, ArrowRightOutlined } from '@ant-design/icons';
import { useNavigate, Navigate } from 'react-router-dom';
import { SEED_ROLES } from '../data/org';
import { REQ_STATS } from '../data/req';
import { useAppStore } from '../store/useAppStore';
import { brandAsset } from '../lib/brand';

export default function LoginPage() {
  const navigate = useNavigate();
  const { message } = App.useApp();
  const login = useAppStore((s) => s.login);
  const account = useAppStore((s) => s.account);
  const [form] = Form.useForm();
  const [err, setErr] = useState('');
  const [active, setActive] = useState<string>('');

  if (account) return <Navigate to="/portal" replace />;

  const submit = (values: { account: string; password: string }) => {
    if (!values.account?.trim() || !values.password) { setErr('请输入账号与密码'); return; }
    const ok = login(values.account, values.password);
    if (!ok) { setErr('账号或密码不正确。演示账号见下方身份卡片，统一密码 123456。'); return; }
    setErr('');
    message.success('登录成功，欢迎回到 Y-PHONE OS');
    navigate('/portal', { replace: true });
  };

  const pick = (r: (typeof SEED_ROLES)[number]) => {
    form.setFieldsValue({ account: r.account, password: r.password });
    setActive(r.account);
    setErr('');
  };

  return (
    <div className="login-wrap">
      <section className="login-art" aria-label="品牌展示区">
        <div className="pattern-bg"><img src={brandAsset('pattern-diamond.png')} alt="" style={{ width: '100%' }} /></div>
        <div className="login-brand">
          <img className="wordmark" src={brandAsset('logo-white.png')} alt="Y-PHONE 永丰控股" />
          <span className="divider" />
          <span className="sys">Y-PHONE OS</span>
        </div>
        <div className="login-hero">
          <div className="eyebrow">Digital Operating System · 2026</div>
          <h1>以数为据，<br /><em>经营有度。</em></h1>
          <p>永丰控股集团数字化管理平台。贯通治理、贸易、制造与服务质量，把每一个经营动作沉淀为可追溯、可分析、可复用的组织资产。</p>
        </div>
        <div className="login-stats">
          <div className="stat"><div className="v">5<small>家</small></div><div className="l">成员企业</div></div>
          <div className="stat"><div className="v">{REQ_STATS.domains}<small>个</small></div><div className="l">业务域</div></div>
          <div className="stat"><div className="v">{REQ_STATS.modules}<small>个</small></div><div className="l">管理模块</div></div>
          <div className="stat"><div className="v">{REQ_STATS.sourceIndex}<small>项</small></div><div className="l">功能基线</div></div>
        </div>
        <div className="login-foot">
          <span>YONG FENG HOLDINGS · Y-PHONE OS</span>
          <span>仅前端演示 · 数据存储于本地浏览器</span>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-form">
          <img className="logo-mark" src={brandAsset('mark-gold.png')} alt="永丰控股标识" />
          <h2>登录工作台</h2>
          <div className="sub">使用集团账号进入 Y-PHONE OS 数字化管理系统</div>
          <Form form={form} layout="vertical" onFinish={submit} initialValues={{ account: '', password: '' }} requiredMark={false}>
            <Form.Item name="account" label="账号" rules={[{ required: true, message: '请输入账号' }]}>
              <Input size="large" prefix={<UserOutlined style={{ color: '#9B9587' }} />} placeholder="例如 chairman / cfo / purchaser" autoComplete="username" onChange={() => setErr('')} />
            </Form.Item>
            <Form.Item name="password" label="密码" rules={[{ required: true, message: '请输入密码' }]}>
              <Input size="large" prefix={<LockOutlined style={{ color: '#9B9587' }} />} type="password" placeholder="演示密码 123456" autoComplete="current-password" onChange={() => setErr('')} />
            </Form.Item>
            {err && <div className="login-error"><LockOutlined />{err}</div>}
            <Button className="login-submit" type="primary" htmlType="submit" icon={<ArrowRightOutlined />} iconPosition="end">进入系统</Button>
          </Form>
          <div className="login-hint">
            <span>演示账号统一密码</span><code>123456</code><span>· 点击下方身份可自动填入</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: 12, color: '#6F6A5E', letterSpacing: '0.06em' }}>演示身份 · 角色权限不同</span>
            <span className="faint" style={{ fontSize: 11 }}>6 个角色</span>
          </div>
          <div className="role-cards">
            {SEED_ROLES.map((r) => (
              <button type="button" key={r.id} className={`role-card ${active === r.account ? 'active' : ''}`} onClick={() => pick(r)}>
                <span className="dot" style={{ background: r.accent }} />
                <span style={{ minWidth: 0 }}>
                  <span className="t">{r.name}</span>
                  <div className="s">{r.scope}</div>
                </span>
              </button>
            ))}
          </div>
          <div className="login-terms">
            本系统仅为前端演示版本，不连接永丰控股真实业务系统；所有单据、设备与财务数据均为演示数据，保存在当前浏览器 IndexedDB 中，可在系统内随时重置。品牌标识与辅助图形来源于《永丰控股品牌 VI 手册 3.0》。
          </div>
        </div>
      </section>
    </div>
  );
}
