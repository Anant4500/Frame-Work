import { useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useFoldedText } from '../../hooks/useFoldedText'
import { PosterGlow } from '../mine/FilmPoster'
import { ShelfFilm } from '../mine/ShelfFilm'
import { PhotoOrInitial } from '../site/PhotoOrInitial'
import { aboutLine, filmsCount, filmsTitle, introSizes, isWordy, nameSize, shelfColumns } from './personPage'

/**
 * Somebody's profile as everyone sees it: who they are on the left, which stays in place while their films go by
 * @param data - what usePerson returned, once it is ready
 */
export function PublicPerson({ data, isOwn }) {
  const { person, skills, films, retry, retrying } = data
  const columns = shelfColumns(films?.length || 0)
  return (
    <section
      className="person-screen" aria-labelledby="person-name"
      data-columns={columns} data-more={films?.length > columns || undefined} data-wordy={isWordy(person, skills) || undefined}
    >
      {films?.length > 0 ? <PosterGlow films={films.slice(0, columns)} /> : <div className="mine-glow person-noglow" />}
      <div className="person-bar">
        <BackButton />
        {isOwn && <Link to="/profile" className="site-underlined">Edit Your Profile</Link>}
      </div>
      <div className="person-room">
        <div className="person-grid">
          <Who person={person} skills={skills} retrying={retrying === 'skills'} onRetry={() => retry('skills')} />
          <Films person={person} films={films} retrying={retrying === 'films'} onRetry={() => retry('films')} />
        </div>
      </div>
    </section>
  )
}

/** To where they came from. Somebody who opened the profile from a link elsewhere has nothing to go back to. */
function BackButton() {
  const navigate = useNavigate()
  const isFirstPage = useLocation().key === 'default'
  return (
    <button type="button" className="person-back" onClick={() => (isFirstPage ? navigate('/explore') : navigate(-1))}>
      <svg viewBox="0 0 9 14" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M7.5 1l-6 6 6 6" /></svg>
      Back
    </button>
  )
}

const TONES = { Available: 'yes', 'Limited availability': 'partly' }

function Who({ person, skills, retrying, onRetry }) {
  const { name, role, photo, bio, availability } = person
  const whoRef = useRef(null)
  const introRef = useRef(null)
  const bioRef = useRef(null)
  const [open, setOpen] = useFoldedText({
    sectionRef: whoRef,
    boxRef: introRef,
    wordsRef: bioRef,
    sizes: introSizes(bio),
    content: skills,
  })
  const line = aboutLine(person)

  return (
    <div className="person-who" ref={whoRef} data-open={open || undefined}>
      <span className="person-face" aria-hidden="true"><PhotoOrInitial src={photo} name={name} /></span>
      <div className="person-id">
        <p className="person-kind">{role === 'creator' ? 'Creator' : 'Collaborator'}</p>
        <h1 id="person-name" data-size={nameSize(name)}>{name}</h1>
      </div>
      {(availability || line) && (
        <p className="person-say">
          {availability && (
            <>
              <span className="person-dot" data-tone={TONES[availability]} aria-hidden="true" />
              <strong>{availability}</strong> for work.{' '}
            </>
          )}
          {line}
        </p>
      )}
      <div className="person-intro" ref={introRef}>
        <h2 className="sr-only">About</h2>
        <p className={bio ? 'person-bio' : 'person-bio person-dim'} ref={bioRef}>{bio || 'No introduction yet.'}</p>
        <button type="button" className="site-underlined person-more" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Show less' : 'Read more'}
        </button>
      </div>
      <Skills skills={skills} retrying={retrying} onRetry={onRetry} />
    </div>
  )
}

function Skills({ skills, retrying, onRetry }) {
  if (skills?.length === 0) return null
  return (
    <div className="person-skills">
      <h2 className="sr-only">Skills</h2>
      {skills
        ? <p>{skills.join(', ')}</p>
        : <Failed text="We couldn’t load the skills." retrying={retrying} onRetry={onRetry} />}
    </div>
  )
}

function Films({ person, films, retrying, onRetry }) {
  return (
    <section className="person-films" aria-labelledby="person-films-title">
      <div className="person-films-head">
        <h2 id="person-films-title">{filmsTitle(person)}</h2>
        <p>{filmsCount(person.role, films)}</p>
      </div>
      {films?.length > 0 ? (
        <ul className="person-shelf">
          {films.map((film, i) => <ShelfFilm key={film.id} film={film} eager={i < 4} />)}
        </ul>
      ) : (
        <>
          <div className="person-shelf person-frames" aria-hidden="true"><span /><span /><span /></div>
          <div className="person-nofilms">
            {films
              ? <p>The films {person.name} {person.role === 'creator' ? 'starts' : 'joins'} will show up here.</p>
              : <Failed text="We couldn’t load the films." retrying={retrying} onRetry={onRetry} />}
          </div>
        </>
      )}
    </section>
  )
}

/** A part of the page that is missing, while the rest is there */
function Failed({ text, retrying, onRetry }) {
  return (
    <p className="person-failed" role="alert">
      {text}{' '}
      <button type="button" className="site-underlined" aria-disabled={retrying || undefined} onClick={onRetry}>
        {retrying ? 'Trying…' : 'Try again'}
      </button>
    </p>
  )
}

/** Grey stand-ins in the same places, while the profile loads */
export function PersonWaiting() {
  return (
    <section className="person-screen" role="status" aria-label="Loading the profile" data-columns={3}>
      <div className="mine-glow person-noglow" />
      <div className="person-bar"><BackButton /></div>
      <div className="person-room" aria-hidden="true">
        <div className="person-grid">
          <div className="person-who">
            <span className="person-face mine-waiting" />
            <div className="person-id">
              <span className="mine-waiting person-line" />
              <span className="mine-waiting person-line" />
            </div>
            <div className="person-intro">
              <span className="mine-waiting person-line" />
              <span className="mine-waiting person-line" />
              <span className="mine-waiting person-line" />
            </div>
          </div>
          <div className="person-films">
            <div className="person-films-head"><span className="mine-waiting person-line" /></div>
            <ul className="person-shelf">
              {[1, 2, 3].map((i) => (
                <li key={i}>
                  <span className="mine-poster mine-waiting" />
                  <span className="mine-waiting mine-waiting-line" />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
