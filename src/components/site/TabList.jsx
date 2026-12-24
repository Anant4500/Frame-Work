const STEPS = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

/** Which tab a key goes to, or undefined */
function tabForKey(key, current, count) {
  if (key === 'Home') return 0
  if (key === 'End') return count - 1
  return key in STEPS ? (current + STEPS[key] + count) % count : undefined
}

/**
 * Tabs for the redesigned pages. The Tab key reaches the chosen one; arrow keys, Home and End move between them.
 * What they show needs the id `${name}-panel`; the tabs themselves are called `${name}-tab-${tab.id}`.
 * @param tabs - objects with at least an id
 * @param renderTab - what is written on a tab
 */
export function TabList({ name, label, className, vertical, tabs, chosen, onChoose, renderTab }) {
  const handleKeyDown = (e) => {
    const next = tabForKey(e.key, tabs.findIndex((tab) => tab.id === chosen), tabs.length)
    if (next === undefined) return
    e.preventDefault()
    e.currentTarget.children[next].focus({ preventScroll: true })
    onChoose(tabs[next].id)
  }

  return (
    <div
      className={className}
      role="tablist"
      aria-label={label}
      aria-orientation={vertical ? 'vertical' : undefined}
      onKeyDown={handleKeyDown}
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          id={`${name}-tab-${tab.id}`}
          aria-selected={tab.id === chosen}
          aria-controls={`${name}-panel`}
          tabIndex={tab.id === chosen ? 0 : -1}
          onClick={() => onChoose(tab.id)}
        >
          {renderTab(tab)}
        </button>
      ))}
    </div>
  )
}
