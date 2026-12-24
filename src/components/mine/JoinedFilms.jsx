import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useScreenFit } from '../../hooks/useScreenFit'
import { FilmPoster, PosterGlow } from './FilmPoster'
import { filmStage } from './minePage'
import { ShortList } from './ShortList'
import { TeamChatLink } from './TeamChatLink'

/** How far the words may shrink, step by step, when a long title needs more than the screen */
const FITS = [1, .9, .8, .7, .6, .5]

function fitWords(section) {
  const words = section.querySelector('.mine-joined-words')
  for (const fit of FITS) {
    section.style.setProperty('--fit', String(fit))
    if (words.scrollHeight <= words.clientHeight + 1) return
  }
}

/** The films you are on, like credits: one in front with its poster; choosing another brings that one to the front */
export function JoinedFilms({ films }) {
  const [chosenId, setChosenId] = useState(null)
  const chosen = films.find((film) => film.id === chosenId) || films[0]
  const others = useMemo(() => films.filter((film) => film !== chosen), [films, chosen])
  const sectionRef = useRef(null)
  const titleRef = useRef(null)

  const fit = useCallback(() => fitWords(sectionRef.current), [])
  useScreenFit(sectionRef, fit, chosen)

  // The button that was used has become the title, which can be out of sight on a phone or above a long list
  useEffect(() => {
    if (chosenId === null) return
    titleRef.current.focus({ preventScroll: true })
    sectionRef.current.scrollIntoView()
  }, [chosenId])

  const { title, role, creatorId, creatorName, location } = chosen
  return (
    <section className="mine-screen mine-joined" aria-label="Films you’re on" ref={sectionRef}>
      <PosterGlow films={[chosen]} />
      <div className="mine-joined-words">
        <div className="mine-chosen">
          <p className="mine-chosen-role">{role}</p>
          <h2 tabIndex={-1} ref={titleRef}>{title}</h2>
          <p className="mine-chosen-facts">
            by {creatorId ? <Link to={`/profile/${creatorId}`}>{creatorName}</Link> : creatorName}
            {location && `, ${location}`}. {filmStage(chosen)}.
          </p>
          <div className="mine-chosen-actions">
            <Link to={`/project/${chosen.id}`} className="site-button">Open Project</Link>
            <TeamChatLink film={chosen} className="site-button site-button--line" />
          </div>
        </div>
        {others.length > 0 && (
          <ShortList
            className="mine-credits"
            items={others}
            seeAll={`See all ${films.length} films`}
            renderItem={(film) => (
              <button type="button" onClick={() => setChosenId(film.id)}>
                <span>{film.role}, {filmStage(film).toLowerCase()}</span>
                <strong>{film.title}</strong>
              </button>
            )}
          />
        )}
      </div>
      <div className="mine-joined-poster"><FilmPoster key={chosen.id} film={chosen} eager /></div>
    </section>
  )
}

/** Grey stand-ins in the same places, while the films load */
export function JoinedFilmsWaiting() {
  return (
    <section className="mine-screen mine-joined" role="status" aria-label="Loading your films">
      <div className="mine-joined-words" aria-hidden="true">
        <div className="mine-waiting-words">
          <span className="mine-waiting" />
          <span className="mine-waiting" />
          <span className="mine-waiting" />
        </div>
      </div>
      <div className="mine-joined-poster" aria-hidden="true"><span className="mine-poster mine-waiting" /></div>
    </section>
  )
}
