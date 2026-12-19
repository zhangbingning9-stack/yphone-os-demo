import { Button } from 'antd';
import { useNavigate } from 'react-router-dom';
import { CompassOutlined } from '@ant-design/icons';

export default function NotFound() {
  const navigate = useNavigate();
  return (
    <div className="page page-enter" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '70vh' }}>
      <div style={{ textAlign: 'center', maxWidth: 460 }}>
        <div style={{ width: 64, height: 64, margin: '0 auto 18px', borderRadius: 16, background: '#FBF0D5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, color: '#B07A00' }}><CompassOutlined /></div>
        <div style={{ fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.18em', color: '#C98F00' }}>404 · PAGE NOT FOUND</div>
        <h2 style={{ fontSize: 28, fontWeight: 700, margin: '10px 0 8px', letterSpacing: '-0.02em' }}>这条路径不在经营地图上</h2>
        <p style={{ color: '#6F6A5E', fontSize: 13, lineHeight: 1.85, marginBottom: 20 }}>你访问的页面不存在，或已被移入其他功能入口。可以回到集团门户，或从侧边栏进入十三个业务域。</p>
        <Button type="primary" onClick={() => navigate('/portal')}>返回集团门户</Button>
      </div>
    </div>
  );
}
