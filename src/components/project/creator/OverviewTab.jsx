import { ProjectScript } from '../ProjectScript'
import { ProjectStory } from '../ProjectStory'
import { creatorDetails, creatorScriptPanel } from './creatorPage'
import { SCRIPT_READERS } from './editDraft'

/**
 * The story with its details, then the script with who may read it
 * @param onEdit - opens the edit window at a part, and at a field of it
 */
export function OverviewTab({ project, link, reader, onEdit }) {
  return (
    <>
      <ProjectStory
        project={project}
        details={creatorDetails(project)}
        onAddDetail={(row) => onEdit('details', row.field)}
        empty={(
          <>
            <p className="manage-nostory">No project description added yet.</p>
            <button type="button" className="site-button site-button--line" onClick={() => onEdit('story', 'edit-description')}>
              Add a Description
            </button>
          </>
        )}
      />

      <section className="project-last" aria-labelledby="script-title">
        <ProjectScript
          panel={creatorScriptPanel(project, Boolean(link))}
          link={link}
          reader={reader}
          onUpload={() => onEdit('files', 'edit-script')}
        />
        <div className="project-team">
          <div className="project-bar">
            <h2 className="project-heading">Who Can Read It</h2>
          </div>
          <ul className="manage-readers">
            {SCRIPT_READERS.map(({ value, name, text }) => {
              const current = value === project.script_visibility
              return (
                <li key={value} className={current ? 'is-current' : undefined}>
                  <i aria-hidden="true" />
                  <span>
                    <strong>{name}</strong>
                    <span>{text}</span>
                  </span>
                  {current && <em>Current</em>}
                </li>
              )
            })}
          </ul>
          <button
            type="button"
            className="site-button site-button--line"
            onClick={() => onEdit('files', `edit-readers-${project.script_visibility}`)}
          >
            Change Script Access
          </button>
        </div>
      </section>
    </>
  )
}
