import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import AppShell from './components/AppShell';
import { useAppStore } from './store/useAppStore';
import LoginPage from './pages/LoginPage';
import GroupPortal from './pages/GroupPortal';
import Workbench from './pages/Workbench';
import Cockpit from './pages/Cockpit';
import DomainPage from './pages/DomainPage';
import Approvals from './pages/Approvals';
import DevicesPage from './pages/DevicesPage';
import CompaniesPage from './pages/CompaniesPage';
import EquityPage from './pages/EquityPage';
import RequirementsPage from './pages/RequirementsPage';
import NotFound from './pages/NotFound';
import { brandAsset } from './lib/brand';

function Splash() {
  return (
    <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16, background: '#F4F2EC' }}>
      <img src={brandAsset('mark-gold.png')} alt="" style={{ width: 52, height: 48, objectFit: 'contain' }} />
      <div style={{ fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.22em', color: '#9B9587' }}>Y-PHONE OS · 正在载入本地工作区</div>
    </div>
  );
}

function ProtectedShell() {
  const hydrated = useAppStore((s) => s.hydrated);
  const account = useAppStore((s) => s.account);
  const location = useLocation();
  // 极端情况下 IndexedDB 回调未触发：1.2 秒后以未登录态放行，避免永久停留在载入页
  useEffect(() => {
    if (hydrated) return;
    const t = setTimeout(() => useAppStore.setState({ hydrated: true }), 1200);
    return () => clearTimeout(t);
  }, [hydrated]);
  if (!hydrated) return <Splash />;
  if (!account) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <AppShell />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedShell />}>
        <Route index element={<Navigate to="/portal" replace />} />
        <Route path="/portal" element={<GroupPortal />} />
        <Route path="/workbench" element={<Workbench />} />
        <Route path="/cockpit" element={<Cockpit />} />
        <Route path="/approvals" element={<Approvals />} />
        <Route path="/devices" element={<DevicesPage />} />
        <Route path="/companies" element={<CompaniesPage />} />
        <Route path="/equity" element={<EquityPage />} />
        <Route path="/requirements" element={<RequirementsPage />} />
        <Route path="/domain/:code" element={<DomainPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
