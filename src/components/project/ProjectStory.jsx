import { useRef } from 'react'
import { useFoldedText } from '../../hooks/useFoldedText'
import { pairShortRows, projectDetails, storyParagraphs, storySizes } from './projectPage'

/** About the Project, beside the Project Details list */
export function ProjectStory({ project }) {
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
            : <p className="project-dim">Project description not available yet.</p>}
        </div>
        <button type="button" className="project-more site-underlined" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Show Less' : 'Read More'}
        </button>
      </div>
      <div>
        <h3>Project Details</h3>
        <dl className="project-details">
          {pairShortRows(projectDetails(project)).map((row) => (
            <div key={row.label} className={row.wide ? 'is-wide' : undefined}>
              <dt>{row.label}</dt>
              <dd>
                {row.tags ? (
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
