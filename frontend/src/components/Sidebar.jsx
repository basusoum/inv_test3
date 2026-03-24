import React from 'react';

export default function Sidebar({ tabs, activeTab, onChange }) {
  // We'll add some dummy elements to make it look like the template's sidebar
  const dummyLinksTop = [
    { id: 'dashboard', label: 'Dashboard Overview', icon: '⊞' },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-mark-sidebar">Company Logo</div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section-title">Overview</div>
        <button
          className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => onChange('dashboard')}
        >
          <span className="nav-icon">⊞</span>
          <span className="nav-label">Dashboard</span>
        </button>

        <div className="nav-divider"></div>
        <div className="nav-section-title">Views</div>

        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={`nav-item ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => onChange(tab.id)}
          >
            <span className="nav-icon">
              {tab.id === 'allocation' ? '☰' : tab.id === 'alerts' ? '⚠' : '📊'}
            </span>
            <span className="nav-label">{tab.label}</span>
          </button>
        ))}
      </nav>
    </aside>
  );
}
