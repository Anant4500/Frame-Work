import { useRef } from 'react'
import { useFoldedText } from '../../hooks/useFoldedText'
import { pairShortRows, projectDetails, storyParagraphs, storySizes } from './projectPage'

/**
 * About the Project, beside the Project Details list
 * @param details - rows of the list; one that is `missing` gets an "Add" button, which calls onAddDetail(row)
 * @param empty - shown when there is no story yet
 */
export function ProjectStory({ project, details = projectDetails(project), empty, onAddDetail }) {
  const sectionRef = useRef(null)
  const storyRef = useRef(null)
  const taleRef = useRef(null)
  const { description } = project
  const paragraphs = storyParagraphs(description)
  const [open, setOpen] = useFoldedText({
    sectionRef,
    boxRef: storyRef,
    wordsRef: taleRef,
    sizes: storySizes(description),
    content: project,
  })

  return (
    <section className="project-about" id="about" aria-labelledby="about-title" ref={sectionRef}>
      <div className="project-story" data-open={open || undefined} ref={storyRef}>
        <h2 id="about-title" className="project-heading" tabIndex={-1}>About the Project</h2>
        <div className="project-tale" ref={taleRef}>
          {paragraphs.length > 0
            ? paragraphs.map((text, i) => <p key={i}>{text}</p>)
            : empty || <p className="project-dim">Project description not available yet.</p>}
        </div>
        <button type="button" className="project-more site-underlined" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Show Less' : 'Read More'}
        </button>
      </div>
      <div>
        <h3>Project Details</h3>
        <dl className="project-details">
          {pairShortRows(details).map((row) => (
            <div key={row.label} className={row.wide ? 'is-wide' : undefined}>
              <dt>{row.label}</dt>
              <dd>
                {row.missing ? (
                  <button
                    type="button"
                    className="project-add site-underlined"
                    aria-label={`Add ${row.label.toLowerCase()}`}
                    onClick={() => onAddDetail(row)}
                  >
                    Add
                  </button>
                ) : row.tags ? (
                  <ul className="project-tags">{row.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
                ) : row.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
