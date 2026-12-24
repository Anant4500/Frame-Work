import { useCallback, useRef, useState } from 'react'
import { useScreenFit } from '../../hooks/useScreenFit'
import { formatOptions, GENRES } from '../../utils/projectDetailsFormatters'
import { ChoiceBlank, DateBlank, LocationBlank, TextBlank } from '../blanks/Blanks'
import { toOptions } from '../blanks/choices'
import { SEVERAL_PLACES } from '../project/locationSuggestions'
import { FilmTags } from './FilmTags'
import { article, budgetWords, dayWords, HINTS } from './filmDraft'

const SIZES = [1, .92, .84, .76, .68, .6, .52, .45]

/** Smaller type when a long answer would make the section taller than the screen */
function fitSentence(section) {
  for (const size of SIZES) {
    section.style.setProperty('--fit', size)
    if (section.offsetHeight <= Math.ceil(parseFloat(getComputedStyle(section).minHeight))) return
  }
}

const OTHER = 'Other'

/** Two blanks that are checked against each other */
const PAIRS = [['shootStart', 'shootEnd'], ['budgetMin', 'budgetMax']]
const pairOf = (field) => PAIRS.find((pair) => pair.includes(field)) || [field]

/** The film in one sentence, with blanks to fill in, and its tags */
export function DetailsScreen({ film, problems, banner, afterPress, onChange }) {
  const [editing, setEditing] = useState(null) // the field that is being filled in
  const sectionRef = useRef(null)

  // What is wrong with a date or an amount is only said once it is there
  const shown = problems.filter(({ field, missing }) => missing || !pairOf(editing).includes(field.replace('film-', '')))

  const fit = useCallback(() => fitSentence(sectionRef.current), [])
  useScreenFit(sectionRef, fit, JSON.stringify([film, editing, shown, banner]))

  const blank = (field, label) => ({
    id: `film-${field}`,
    label,
    noteId: 'film-details-note',
    value: film[field],
    hint: HINTS[field],
    isOpen: editing === field,
    isWrong: shown.some((problem) => problem.field === `film-${field}`),
    onOpen: () => setEditing(field),
    onClose: () => afterPress(() => {
      // Going to another window takes the focus away too, but not for good
      if (document.activeElement?.id !== `film-${field}`) setEditing((current) => (current === field ? null : current))
    }),
    onChange: (next) => onChange((current) => ({ [field]: typeof next === 'function' ? next(current[field]) : next })),
  })

  return (
    <section className="film-screen film-details" ref={sectionRef} aria-label="About your film">
      {banner && <p className="film-banner" role="alert">{banner}</p>}
      <div className="film-sentence">
        It’s {film.format !== OTHER && 'a '}
        <ChoiceBlank
          {...blank('format', 'Film type')}
          words={film.format === OTHER ? 'another kind of film' : film.format}
          options={toOptions(formatOptions, film.format)}
        />
        , {article(film.genre)} <ChoiceBlank {...blank('genre', 'Genre')} options={toOptions(GENRES)} required />
        {' '}story in <TextBlank {...blank('language', 'Language')} maxLength={60} />
        , shot in <LocationBlank {...blank('location', 'City')} places={SEVERAL_PLACES} maxLength={120} required />
        {' '}from <DateBlank {...blank('shootStart', 'First day of shooting')} words={dayWords(film.shootStart)} />
        {' '}to <DateBlank {...blank('shootEnd', 'Last day of shooting')} words={dayWords(film.shootEnd)} min={film.shootStart} />
        . The budget is{' '}
        <TextBlank
          {...blank('budgetMin', 'Lowest budget in rupees')}
          words={budgetWords(film.budgetMin)}
          prefix="₹"
          inputMode="numeric"
          maxLength={20}
        />
        {' '}to{' '}
        <TextBlank
          {...blank('budgetMax', 'Highest budget in rupees')}
          words={budgetWords(film.budgetMax)}
          prefix="₹"
          inputMode="numeric"
          maxLength={20}
        />
        , and it’s made for <TextBlank {...blank('target', 'Festival or audience')} maxLength={120} />.
      </div>
      <FilmTags film={film} afterPress={afterPress} onChange={onChange} />
      <p className="film-need" id="film-details-note" role="status" data-wrong={shown.length > 0 || undefined}>
        {shown.length > 0
          ? shown.map((problem) => problem.message).join(' ')
          : 'Only the genre and the city are needed. Anything else you leave blank stays off your page.'}
      </p>
    </section>
  )
}
