import { FilmPoster } from '../../mine/FilmPoster'
import { storyParagraphs } from '../projectPage'
import { creatorDetails, READERS } from './creatorPage'
import { FoldedText } from '../FoldedText'

/**
 * The film as it is now: poster, story, script and details
 * @param hasLink - whether the script can be opened
 * @param onEdit - opens Edit at a part, and at a field of it
 */
export function Overview({ project, hasLink, reader, onEdit }) {
  const story = storyParagraphs(project.description).join('\n\n')
  return (
    <div className="manage-overview">
      <div className="manage-picture"><FilmPoster film={{ title: project.title, poster: project.poster_url }} eager /></div>

      <section className="manage-about" aria-labelledby="about-title">
        <h2 id="about-title">About the Project</h2>
        {project.logline && <p className="manage-logline">{project.logline}</p>}
        {story ? <FoldedText text={story} /> : (
          <p className="manage-story">
            No description yet.{' '}
            <button type="button" className="manage-link" onClick={() => onEdit('story', 'edit-description')}>Add a Description</button>
          </p>
        )}
      </section>

      <section className="manage-script-cell" aria-labelledby="script-title">
        <h2 id="script-title">Script</h2>
        <ScriptDrawing blank={!project.script_url} />
        <Script project={project} hasLink={hasLink} reader={reader} onEdit={onEdit} />
      </section>

      <section className="manage-facts" aria-labelledby="facts-title">
        <h2 id="facts-title">Project Details</h2>
        <dl>
          {creatorDetails(project).map(({ label, field, value }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                {value || (
                  <button type="button" className="manage-link" aria-label={`Add ${label.toLowerCase()}`} onClick={() => onEdit('details', field)}>
                    Add
                  </button>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}

function Script({ project, hasLink, reader, onEdit }) {
  if (!project.script_url) {
    return (
      <>
        <button type="button" className="site-button site-button--line" onClick={() => onEdit('files', 'edit-script')}>Upload Script</button>
        <p>No script has been uploaded yet.</p>
      </>
    )
  }
  return (
    <>
      {hasLink ? (
        <button type="button" className="site-button site-button--line" onClick={reader.preview}>Open Script</button>
      ) : (
        <button
          type="button"
          className="site-button site-button--line"
          aria-disabled={reader.retrying}
          onClick={() => !reader.retrying && reader.retry()}
        >
          {reader.retrying ? 'Trying…' : 'Try Again'}
        </button>
      )}
      <p>
        {hasLink ? READERS[project.script_visibility] : 'We couldn’t open the script just now.'}{' '}
        {hasLink && (
          <button
            type="button"
            className="site-underlined"
            aria-label="Change who can read the script"
            onClick={() => onEdit('files', `edit-readers-${project.script_visibility}`)}
          >
            Change
          </button>
        )}
      </p>
    </>
  )
}

function ScriptDrawing({ blank }) {
  return (
    <svg className="manage-drawing" viewBox="0 0 88 106" fill="#070808" stroke="#C3C9C7" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      <path d="M22 9l58 7-9 84-20-2" />
      <path d="M4 4h58v96H4z" />
      {!blank && <path d="M24 20h18M14 32h38M14 39h30M26 53h14M20 60h26M20 67h22M14 81h38M14 88h24" stroke="#8B9593" />}
    </svg>
  )
}
