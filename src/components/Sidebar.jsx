import { useState } from 'react';
import { Users, BarChart3, Settings, CheckCircle2, LogOut, ShoppingBag, Receipt, FolderOpen, Leaf, Navigation, Mail, ChevronDown, List, Anchor, Truck, Citrus, ClipboardList, Tag, TrendingUp } from 'lucide-react';
import '../index.css';

const COMPANIES = [
  { id: 'cmp-sweetfresh-0001', name: 'Sweet Fresh', slug: 'sweet-fresh', color: '#ff6b00' },
  { id: 'cmp-wft-0001',        name: 'WFT',         slug: 'wft',         color: '#59b031' },
];

const Sidebar = ({ activeTab, setActiveTab, onLogout, company, onSwitchCompany, mobileOpen, onCloseMobile }) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const menuItems = [
    { id: 'leads',      label: 'Leads',      icon: Users },
    { id: 'customers',  label: 'Customers',  icon: CheckCircle2 },
    { id: 'orders',     label: 'Orders',     icon: ShoppingBag },
    { id: 'orderRequests', label: 'Order Requests', icon: ClipboardList },
    { id: 'shipments',  label: 'Shipments',  icon: List },
    { id: 'tracking',   label: 'Tracking',   icon: Navigation },
    { id: 'vessels',    label: 'Vessels',    icon: Anchor },
    { id: 'growers',    label: 'Growers',    icon: Leaf },
    { id: 'products',   label: 'Products',   icon: Citrus },
    { id: 'carriers',   label: 'Carriers',   icon: Truck },
    { id: 'accounting', label: 'Accounting', icon: Receipt },
    { id: 'outreach',   label: 'Outreach',   icon: Mail },
    { id: 'documents',  label: 'Documents',  icon: FolderOpen },
    { id: 'analytics',  label: 'P&L',        icon: BarChart3 },
    { id: 'market',     label: 'Market Data', icon: TrendingUp },
    { id: 'pricing',    label: 'Weekly Pricing', icon: Tag, internalOnly: true },
    { id: 'followups',  label: 'Follow-ups', icon: ClipboardList, internalOnly: true },
    { id: 'settings',   label: 'Settings',   icon: Settings },
  ];

  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('citrus_user') || '{}');
    } catch { return {}; }
  })();
  const username = currentUser.username || 'Admin';
  const userRole = currentUser.role || 'User';

  const isSuperAdmin = userRole === 'super admin';
  const activeCompany = company || COMPANIES[0];

  const handleSelect = (co) => {
    setDropdownOpen(false);
    if (onSwitchCompany) onSwitchCompany(co);
  };

  return (
    <aside className={`sidebar glass-panel ${mobileOpen ? 'mobile-open' : ''}`}>
      <div className="sidebar-logo">
        <div style={{ width: 44, height: 44, borderRadius: '50%', background: '#111', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          <img src="/logo.png" alt="Sweet Fresh" style={{ width: '85%', height: '85%', objectFit: 'contain' }} />
        </div>
        <div className="logo-text">
          <span className="text-gradient">Sweet Fresh</span> Portal
        </div>
      </div>

      {/* Backdrop to close dropdown */}
      {dropdownOpen && (
        <div
          onClick={() => setDropdownOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 98 }}
        />
      )}

      {/* Company switcher */}
      <div style={{ margin: '0 12px 8px', position: 'relative', zIndex: 99 }}>
        <button
          onClick={() => isSuperAdmin && setDropdownOpen(v => !v)}
          style={{ cursor: isSuperAdmin ? 'pointer' : 'default',
            width: '100%',
            padding: '8px 12px',
            borderRadius: 10,
            background: `${activeCompany.color}15`,
            border: `1px solid ${activeCompany.color}40`,
            display: 'flex', alignItems: 'center', gap: 8,
            cursor: 'pointer',
          }}
        >
          <div style={{
            width: 26, height: 26, borderRadius: 7, flexShrink: 0,
            background: `${activeCompany.color}25`,
            border: `1px solid ${activeCompany.color}60`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.6rem', fontWeight: 800, color: activeCompany.color,
            fontFamily: 'monospace',
          }}>
            {activeCompany.name.slice(0, 2).toUpperCase()}
          </div>
          <span style={{ flex: 1, fontSize: '0.82rem', fontWeight: 700, color: activeCompany.color, textAlign: 'left' }}>
            {activeCompany.name}
          </span>
          {isSuperAdmin && <ChevronDown size={13} style={{ color: activeCompany.color, transition: 'transform 0.2s', transform: dropdownOpen ? 'rotate(180deg)' : 'none' }} />}
        </button>

        {dropdownOpen && (
          <div style={{
            position: 'absolute', top: 'calc(100% + 6px)', left: 0, right: 0, zIndex: 100,
            background: '#1a1f2e', border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: 12, padding: '6px',
            boxShadow: '0 16px 40px rgba(0,0,0,0.6)',
          }}>
            {COMPANIES.map(co => {
              const isActive = co.id === activeCompany.id;
              return (
                <button
                  key={co.id}
                  onClick={() => handleSelect(co)}
                  style={{
                    width: '100%', textAlign: 'left',
                    background: isActive ? `${co.color}18` : 'transparent',
                    border: `1px solid ${isActive ? co.color + '40' : 'transparent'}`,
                    borderRadius: 8, padding: '10px 12px', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: 10,
                    fontSize: '0.84rem', fontWeight: isActive ? 700 : 500,
                    color: isActive ? co.color : 'var(--text-primary)',
                    marginBottom: 2, transition: 'all 0.15s',
                  }}
                  onMouseEnter={e => { if (!isActive) { e.currentTarget.style.background = `${co.color}10`; e.currentTarget.style.borderColor = `${co.color}25`; }}}
                  onMouseLeave={e => { if (!isActive) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'transparent'; }}}
                >
                  <div style={{
                    width: 22, height: 22, borderRadius: 6,
                    background: `${co.color}20`, border: `1px solid ${co.color}50`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.58rem', fontWeight: 800, color: co.color, fontFamily: 'monospace',
                  }}>
                    {co.name.slice(0, 2).toUpperCase()}
                  </div>
                  {co.name}
                  {isActive && <span style={{ marginLeft: 'auto', fontSize: '0.65rem', color: co.color }}>✓</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <nav className="sidebar-nav">
        {menuItems.filter(item => !(item.internalOnly && userRole === 'customer')).filter(item => !(userRole === 'market' || String(userRole).startsWith('market ')) || item.id === 'market').map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const color = activeCompany.color;
          return (
            <button
              key={item.id}
              className={`nav-item ${isActive ? 'active' : ''}`}
              onClick={() => { setDropdownOpen(false); setActiveTab(item.id); if (onCloseMobile) onCloseMobile(); }}
              style={isActive ? {
                background: `${color}18`,
                borderColor: `${color}30`,
                color: color,
              } : {}}
            >
              <Icon size={20} style={isActive ? { color } : {}} />
              <span>{item.label}</span>
              {isActive && <div className="active-indicator" style={{ background: color }} />}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="user-profile" style={{ flex: 1, minWidth: 0 }}>
          <div className="avatar">{username.charAt(0).toUpperCase()}</div>
          <div className="user-info" style={{ minWidth: 0, flex: 1 }}>
            <div className="user-name" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{username}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div className="user-role" style={{ textTransform: 'capitalize' }}>{userRole}</div>
              {onLogout && (
                <button className="logout-btn" onClick={onLogout} title="Sign Out" style={{ padding: '2px 6px', fontSize: '0.7rem', display: 'flex', alignItems: 'center', gap: 3 }}>
                  <LogOut size={12} /> Sign out
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
