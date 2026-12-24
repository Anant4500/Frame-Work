/**
 * The script half of a screen
 * @param panel - from scriptPanel() or creatorScriptPanel(); says what this person sees
 * @param link - the address of the script
 * @param reader - from useScriptReader()
 */
export function ProjectScript({ panel, link, reader, onSeeRoles, onUpload }) {
  return (
    <div className="project-script" id="script">
      <ScriptDrawing locked={panel.locked} blank={panel.action === 'upload'} />
      <div className="project-script-text">
        <h2 id="script-title" className="project-heading" tabIndex={-1}>{panel.title}</h2>
        <p>{panel.text}</p>
        {panel.action === 'read' && (
          <div className="project-actions">
            <button type="button" className="site-button" onClick={reader.preview}>Preview Script</button>
            <a className="site-button site-button--line" href={link} target="_blank" rel="noopener noreferrer" onClick={reader.openInTab}>
              {panel.openLabel || 'Open Full Screen'}
            </a>
          </div>
        )}
        {panel.action === 'retry' && (
          <div className="project-actions">
            <button
              type="button"
              className="site-button"
              aria-disabled={reader.retrying}
              onClick={() => !reader.retrying && reader.retry()}
            >
              {reader.retrying ? 'Trying…' : 'Try Again'}
            </button>
          </div>
        )}
        {panel.action === 'roles' && (
          <div className="project-actions">
            <button type="button" className="site-button" onClick={onSeeRoles}>View Open Roles</button>
          </div>
        )}
        {panel.action === 'upload' && (
          <div className="project-actions">
            <button type="button" className="site-button" onClick={onUpload}>Upload Script</button>
          </div>
        )}
      </div>
    </div>
  )
}

function ScriptDrawing({ locked, blank }) {
  return (
    <svg className="project-script-drawing" aria-hidden="true" viewBox="0 0 330 370" preserveAspectRatio="xMinYMid meet">
      <rect x="52" y="22" width="226" height="322" rx="4" fill="#8F2E21" transform="rotate(5 165 183)" />
      <g transform="rotate(-3 150 183)">
        <rect x="32" y="16" width="226" height="322" rx="4" fill="#F0F1EF" />
        {!blank && <WrittenLines />}
        <circle cx="52" cy="66" r="6" fill="#E5AE63" />
        <circle cx="52" cy="178" r="6" fill="#E5AE63" />
        <circle cx="52" cy="290" r="6" fill="#E5AE63" />
      </g>
      {locked && (
        <g>
          <path d="M232 252V226a30 30 0 0 1 60 0V252" fill="none" stroke="#F4CB8E" strokeWidth="13" />
          <rect x="212" y="248" width="100" height="82" rx="8" fill="#E5AE63" />
          <circle cx="262" cy="282" r="10" fill="#5E1710" />
          <path d="M262 286V306" stroke="#5E1710" strokeWidth="8" strokeLinecap="round" />
        </g>
      )}
    </svg>
  )
}

function WrittenLines() {
  return (
    <>
      <g fill="#C4ABA6">
        <rect x="74" y="72" width="156" height="7" rx="2" />
        <rect x="74" y="86" width="132" height="7" rx="2" />
        <rect x="106" y="128" width="100" height="7" rx="2" />
        <rect x="106" y="142" width="86" height="7" rx="2" />
        <rect x="74" y="170" width="156" height="7" rx="2" />
        <rect x="74" y="184" width="108" height="7" rx="2" />
        <rect x="106" y="226" width="96" height="7" rx="2" />
        <rect x="106" y="240" width="104" height="7" rx="2" />
        <rect x="74" y="290" width="150" height="7" rx="2" />
        <rect x="74" y="304" width="116" height="7" rx="2" />
      </g>
      <g fill="#5E1710">
        <rect x="74" y="50" width="114" height="9" rx="2" />
        <rect x="132" y="112" width="48" height="8" rx="2" />
        <rect x="128" y="210" width="56" height="8" rx="2" />
        <rect x="74" y="268" width="124" height="9" rx="2" />
      </g>
    </>
  )
}
