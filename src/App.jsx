import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useParams } from 'react-router-dom';
import { Menu } from 'lucide-react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import LoginPage from './components/LoginPage';
import ShipmentTracking from './components/ShipmentTracking';
import './index.css';
import OrdersPage from './pages/OrdersPage';
import AccountingPage from './pages/AccountingPage';
import SettingsPage from './pages/SettingsPage';
import DocumentsPage from './pages/DocumentsPage';
import GrowersPage from './pages/GrowersPage';
import OutreachPage from './pages/OutreachPage';
import ShipmentsListPage from './pages/ShipmentsListPage';
import VesselSchedulePage from './pages/VesselSchedulePage';
import PLPage from './pages/PLPage';
import CarriersPage from './pages/CarriersPage';
import ProductsPage from './pages/ProductsPage';
import OrderRequestsPage from './pages/OrderRequestsPage';
import MarketDataPage from './pages/MarketDataPage';
import FollowUpPage from './pages/FollowUpPage';
import PricingPage from './pages/PricingPage';
import PublicOrderRequestPage from './pages/PublicOrderRequestPage';

// Protected Route Component
const ProtectedRoute = ({ children, isAuthenticated }) => {
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
};

const TAB_TO_PATH = {
  leads: '/leads', customers: '/customers', orders: '/orders',
  shipments: '/shipments', tracking: '/tracking', vessels: '/vessels', growers: '/growers',
  carriers: '/carriers',
  products: '/products',
  orderRequests: '/order-requests',
  accounting: '/accounting', outreach: '/outreach', documents: '/documents',
  analytics: '/pl', market: '/market', followups: '/follow-ups', pricing: '/pricing', settings: '/settings',
};
const PATH_TO_TAB = Object.fromEntries(Object.entries(TAB_TO_PATH).map(([k, v]) => [v, k]));

function AppInner({ isAuthenticated, selectedCompany, handleLogout, handleSwitchCompany }) {
  const navigate = useNavigate();
  const { page } = useParams();
  const activeTab = PATH_TO_TAB[`/${page}`] || 'leads';
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const setActiveTab = (tab) => navigate(`/${TAB_TO_PATH[tab].slice(1)}`);

  // 'market' accounts only get the Market Data page (the server enforces this too)
  let role = '';
  try { role = JSON.parse(localStorage.getItem('citrus_user') || '{}').role || ''; } catch { /* ignore */ }
  const isMarketRole = role === 'market' || role.startsWith('market ');
  if (isMarketRole && activeTab !== 'market') return <Navigate to="/market" replace />;
  // Follow-ups: internal staff only, never customer-portal or market accounts (the server enforces this too)
  if ((activeTab === 'followups' || activeTab === 'pricing') && (role === 'customer' || isMarketRole)) return <Navigate to="/leads" replace />;

  return (
    <>
      <div className="bg-glow-orange"></div>
      <div className="bg-glow-green"></div>
      <div className="app-container">
        <div className={`sidebar-backdrop ${mobileNavOpen ? 'mobile-open' : ''}`} onClick={() => setMobileNavOpen(false)} />
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onLogout={handleLogout}
          company={selectedCompany}
          onSwitchCompany={handleSwitchCompany}
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen(false)}
        />
        <main className="main-content">
          {isMarketRole ? (
            // Market-only accounts: no campaign/search header, just the phone menu button (it holds Sign out)
            <header className="header glass-panel">
              <div className="header-left">
                <button className="icon-btn menu-btn" onClick={() => setMobileNavOpen(v => !v)} title="Menu"><Menu size={20} /></button>
                <h2>Market Data</h2>
              </div>
            </header>
          ) : (
            <Header company={selectedCompany} onMenuClick={() => setMobileNavOpen(v => !v)} />
          )}
          <div className="scroll-content" key={selectedCompany?.id}>
            {(activeTab === 'leads' || activeTab === 'customers') && <Dashboard activeTab={activeTab} selectedCompany={selectedCompany} />}
            {activeTab === 'shipments' && <ShipmentsListPage selectedCompany={selectedCompany} />}
            {activeTab === 'tracking' && <ShipmentTracking selectedCompany={selectedCompany} />}
            {activeTab === 'vessels' && <VesselSchedulePage selectedCompany={selectedCompany} />}
            {activeTab === 'orders' && <OrdersPage selectedCompany={selectedCompany} />}
            {activeTab === 'accounting' && <AccountingPage selectedCompany={selectedCompany} />}
            {activeTab === 'documents' && <DocumentsPage selectedCompany={selectedCompany} />}
            {activeTab === 'growers' && <GrowersPage selectedCompany={selectedCompany} />}
            {activeTab === 'carriers' && <CarriersPage />}
            {activeTab === 'products' && <ProductsPage selectedCompany={selectedCompany} />}
            {activeTab === 'orderRequests' && <OrderRequestsPage />}
            {activeTab === 'outreach' && <OutreachPage />}
            {activeTab === 'analytics' && <PLPage selectedCompany={selectedCompany} />}
            {activeTab === 'market' && <MarketDataPage />}
            {activeTab === 'followups' && <FollowUpPage />}
            {activeTab === 'pricing' && <PricingPage />}
            {activeTab === 'settings' && <SettingsPage />}
          </div>
        </main>
      </div>
    </>
  );
}

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const DEFAULT_COMPANY = { id: 'cmp-sweetfresh-0001', name: 'Sweet Fresh', slug: 'sweet-fresh', color: '#ff6b00' };
  const [selectedCompany, setSelectedCompany] = useState(() => {
    try { return JSON.parse(localStorage.getItem('citrus_company') || 'null') || DEFAULT_COMPANY; } catch { return DEFAULT_COMPANY; }
  });
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('citrus_token');
    if (token) {
      const apiBase = import.meta.env.VITE_API_URL || '/api';
      fetch(`${apiBase}/auth/verify`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
        .then(async res => {
          if (res.ok) {
            const userData = await res.json();
            setIsAuthenticated(true);
            localStorage.setItem('citrus_user', JSON.stringify({
              username: userData.username,
              role: userData.role,
              contactId: userData.contactId
            }));
          } else {
            localStorage.removeItem('citrus_token');
            localStorage.removeItem('citrus_user');
            localStorage.removeItem('citrus_company');
          }
        })
        .catch(() => {})
        .finally(() => setChecking(false));
    } else {
      setChecking(false);
    }
  }, []);

  const handleLogin = () => setIsAuthenticated(true);

  const handleCompanySelect = (company) => {
    localStorage.setItem('citrus_company', JSON.stringify(company));
    setSelectedCompany(company);
  };

  const handleSwitchCompany = (co) => {
    localStorage.setItem('citrus_company', JSON.stringify(co));
    // Force full page reload so all API calls use the new company header
    window.location.reload();
  };

  const handleLogout = () => {
    localStorage.removeItem('citrus_token');
    localStorage.removeItem('citrus_user');
    localStorage.removeItem('citrus_company');
    setIsAuthenticated(false);
    setSelectedCompany(null);
  };

  if (checking) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
        Loading...
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={isAuthenticated ? <Navigate to="/leads" /> : <LoginPage onLogin={handleLogin} />} />
        <Route path="/order/:token" element={<PublicOrderRequestPage />} />
        <Route
          path="/:page"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated}>
              <AppInner
                isAuthenticated={isAuthenticated}
                selectedCompany={selectedCompany}
                handleLogout={handleLogout}
                handleSwitchCompany={handleSwitchCompany}
              />
            </ProtectedRoute>
          }
        />
        <Route path="/" element={<Navigate to="/leads" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
