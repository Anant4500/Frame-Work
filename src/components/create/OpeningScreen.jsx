import { useCallback, useRef } from 'react'
import { useScreenFit } from '../../hooks/useScreenFit'
import {
  limitStory, MOST_LOGLINE_LETTERS, MOST_STORY_LETTERS, MOST_TITLE_LETTERS, storyLetters,
} from '../project/creator/editDraft'
import { FilmText } from './FilmText'
import { PosterPicker } from './PosterPicker'

const STORY_SIZES = [1, .9, .8, .71]

/** Smaller type for a long story. One that is still too long then scrolls inside its field. */
function fitStory(section) {
  const story = section.querySelector('#film-description')
  for (const size of STORY_SIZES) {
    section.style.setProperty('--fit', size)
    if (story.scrollHeight <= story.clientHeight + 1) return
  }
}

const nameSize = (title) => (title.length <= 20 ? 'large' : title.length <= 44 ? 'medium' : 'small')

const oneLine = (text) => text.replace(/\s*[\r\n]+\s*/g, ' ')

/** Enter goes on to the next field, because a new line makes no sense there */
const goTo = (id) => (e) => {
  if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
  e.preventDefault()
  document.getElementById(id).focus()
}

/** The first screen: the poster, the name, one line about the film, and the story */
export function OpeningScreen({ film, picture, problems, banner, onChange }) {
  const sectionRef = useRef(null)
  const { title, logline, description } = film
  const problemOf = (id) => problems.find((problem) => problem.field === id)?.message

  const fit = useCallback(() => fitStory(sectionRef.current), [])
  useScreenFit(sectionRef, fit, JSON.stringify([title, logline, description, problems, banner]))

  return (
    <section className="film-screen film-opening" ref={sectionRef} aria-label="Your film">
      <div className="film-glow" aria-hidden="true">{picture && <img src={picture} alt="" />}</div>
      <h1 className="sr-only">Create a project</h1>
      <PosterPicker file={film.posterFile} picture={picture} onChange={(posterFile) => onChange({ posterFile })} />
      <div className="film-fields">
        {banner && <p className="film-banner" role="alert">{banner}</p>}
        <FilmText
          id="film-title"
          className={`film-name film-name--${nameSize(title)}`}
          label="Name your film"
          hint="your film’s name"
          maxLength={MOST_TITLE_LETTERS}
          autoComplete="off"
          enterKeyHint="next"
          value={title}
          problem={problemOf('film-title')}
          onChange={(text) => onChange({ title: oneLine(text) })}
          onKeyDown={goTo('film-logline')}
        />
        <FilmText
          id="film-logline"
          className="film-line"
          label="Describe it in one line"
          hint="what happens, in one sentence"
          count={`${logline.length} of ${MOST_LOGLINE_LETTERS}`}
          maxLength={MOST_LOGLINE_LETTERS}
          autoComplete="off"
          enterKeyHint="next"
          value={logline}
          problem={problemOf('film-logline')}
          onChange={(text) => onChange({ logline: oneLine(text) })}
          onKeyDown={goTo('film-description')}
        />
        <FilmText
          id="film-description"
          className="film-story"
          label="Tell the story"
          hint="who it is about, what they want, and what stands in their way"
          count={`${storyLetters(description)} of ${MOST_STORY_LETTERS}`}
          value={description}
          problem={problemOf('film-description')}
          onChange={(text) => onChange({ description: limitStory(text) })}
        />
      </div>
    </section>
  )
}
