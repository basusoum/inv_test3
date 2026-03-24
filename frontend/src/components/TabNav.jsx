export default function TabNav({ tabs, activeTab, onChange }) {
  return (
    <nav className="tab-nav" aria-label="Main tabs">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          className={tab.id === activeTab ? 'tab-link active' : 'tab-link'}
          onClick={() => onChange(tab.id)}
        >
          <span className="tab-kicker">Tab</span>
          <strong>{tab.label}</strong>
        </button>
      ))}
    </nav>
  )
}
