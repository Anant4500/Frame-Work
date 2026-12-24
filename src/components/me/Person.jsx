import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AVAILABILITY_OPTIONS, EXPERIENCE_OPTIONS } from '../../data/profileSkills'
import { validateAvatarFile } from '../../utils/profileHelpers'
import { ChoiceBlank, LocationBlank, TextBlank } from '../blanks/Blanks'
import { toOptions, toWords } from '../blanks/choices'
import { ONE_PLACE } from '../project/locationSuggestions'
import { FileInput } from '../site/FileInput'

/** A long name gets smaller letters */
const sizeOf = (name) => (name.length <= 22 ? 'large' : name.length <= 40 ? 'medium' : 'small')

/**
 * Who you are: photo, name and one sentence, with what is underlined in gold to be changed
 * @param picture - the address of a photo that was just chosen
 * @param blank - makes the props of a blank, from its field and label
 */
export function Person({ user, profile, picture, blank, onChange }) {
  const isCreator = user.role === 'creator'
  return (
    <section className="me-person" aria-label="About your profile">
      <Photo src={picture || profile.photo} name={profile.name} isChosen={Boolean(picture)} onChange={onChange} />
      <div className="me-id">
        <p className="me-kind">{isCreator ? 'Creator' : 'Collaborator'}</p>
        <h1 className="me-name" data-size={sizeOf(profile.name)}>
          <TextBlank {...blank('name', 'Your name')} hint="your name" maxLength={80} autoComplete="name" />
        </h1>
      </div>
      <div className="me-say">
        <ChoiceBlank
          {...blank('experience', 'Your experience')}
          words={toWords(profile.experience)}
          hint="experience"
          options={toOptions(EXPERIENCE_OPTIONS, profile.experience)}
        />
        {' '}level, based in{' '}
        <LocationBlank {...blank('location', 'Your city')} hint="city" places={ONE_PLACE} maxLength={100} />
        .{' '}
        <ChoiceBlank
          {...blank('availability', 'Your availability')}
          words={toWords(profile.availability)}
          hint="availability"
          options={toOptions(AVAILABILITY_OPTIONS, profile.availability)}
        />
        {' '}for work.
      </div>
      <div className="me-actions">
        <Link to={isCreator ? '/create-project' : '/explore'} className="site-button">
          {isCreator ? 'Start a Project' : 'Find Projects'}
        </Link>
        <Link to={`/profile/${user.id}`} className="site-button site-button--line">See Public Profile</Link>
      </div>
    </section>
  )
}

function Photo({ src, name, isChosen, onChange }) {
  const [problem, setProblem] = useState('')
  const [failed, setFailed] = useState(null) // the address that could not be loaded

  const pick = (file) => {
    const { valid, error } = validateAvatarFile(file)
    setProblem(valid ? '' : error)
    if (valid) onChange({ photo: file })
  }

  const handleError = () => {
    if (!isChosen) {
      setFailed(src)
      return
    }
    onChange({ photo: undefined })
    setProblem('This picture can’t be opened. Please choose another one.')
  }

  return (
    <>
      <div className="me-photo" data-empty={!src || undefined}>
        {!src && <svg viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M11 3V19M3 11H19" /></svg>}
        {src && (src === failed
          ? <span aria-hidden="true">{name.trim().charAt(0).toUpperCase()}</span>
          : <img src={src} alt="Your photo" onError={handleError} />)}
        <FileInput
          id="me-photo"
          label={src ? 'Change your photo' : 'Add your photo'}
          accept="image/jpeg,image/png,image/webp"
          describedBy="me-photo-note"
          onPick={pick}
        />
      </div>
      <div className="me-under-photo">
        <label htmlFor="me-photo" className="site-underlined" aria-hidden="true">
          {src ? 'Change' : 'Add'}<span>{src ? ' photo' : ' your photo'}</span>
        </label>
        <p id="me-photo-note" role="status">{problem}</p>
      </div>
    </>
  )
}
